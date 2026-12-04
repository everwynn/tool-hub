// ============================================================
// ambientAudio — 「三分钟暂停」环境音引擎
// 全部用 Web Audio 实时合成，不加载任何音频文件、不发起网络请求
//   · drizzle 细雨：轻柔的高通白噪声 + 缓慢音量起伏
//   · stream  溪流：带通白噪声 + 缓慢频率摆动
//   · wind    风声：低通白噪声 + 缓慢频率摆动
//   · forest  林间：轻风 + 树叶沙沙 + 稀疏鸟鸣（随机合成）
//   · pad     暖垫：三个正弦波低频和弦 + 缓慢音量起伏
// 首次播放必须由用户手势触发（点击「开始」），避免被浏览器静音策略拦截
// ============================================================

export type SoundId = 'drizzle' | 'stream' | 'wind' | 'forest' | 'pad'

export interface AmbientEngine {
  readonly supported: boolean
  /** 播放指定音景（重复调用同一种会淡入恢复，不重建节点） */
  play(id: SoundId): void
  /** 淡出并停止，随后挂起 AudioContext 释放 CPU */
  stop(fadeSeconds?: number): void
  /** 静音只把主音量降到 0，音景节点继续运行，恢复时无需重建 */
  setMuted(muted: boolean): void
  /** 调整音量系数（0–1），播放中的音景会平滑过渡 */
  setVolume(level: number): void
  /** 彻底释放（组件卸载时调用） */
  dispose(): void
}

const TARGET_VOLUME = 0.3

interface Layer {
  nodes: AudioNode[]
  sources: AudioScheduledSourceNode[]
  timers: ReturnType<typeof setTimeout>[]
}

export function createAmbientEngine(): AmbientEngine {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let layer: Layer | null = null
  let current: SoundId | null = null
  let muted = false
  let volume = 0.7
  let suspendTimer: ReturnType<typeof setTimeout> | null = null

  const Ctor: typeof AudioContext | undefined =
    typeof window === 'undefined'
      ? undefined
      : window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  function ensureContext(): AudioContext | null {
    if (ctx) return ctx
    if (!Ctor) return null
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    return ctx
  }

  function targetGain() {
    return muted ? 0 : TARGET_VOLUME * volume
  }

  function rampVolume(value: number, seconds: number) {
    if (!ctx || !master) return
    const now = ctx.currentTime
    const gain = master.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(value, now + seconds)
  }

  function noiseSource(context: AudioContext): AudioBufferSourceNode {
    const length = context.sampleRate * 2
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
    const src = context.createBufferSource()
    src.buffer = buffer
    src.loop = true
    return src
  }

  /** 低频振荡器直接调制音频参数，制造自然的缓慢起伏 */
  function slowLfo(context: AudioContext, rate: number, depth: number, target: AudioParam): OscillatorNode {
    const osc = context.createOscillator()
    osc.frequency.value = rate
    const gain = context.createGain()
    gain.gain.value = depth
    osc.connect(gain).connect(target)
    return osc
  }

  /** 单声鸟鸣：短促的频率滑动 + 快速音量包络，随机声像 */
  function chirp(context: AudioContext, out: GainNode, when: number) {
    const osc = context.createOscillator()
    osc.type = 'sine'
    const base = 2000 + Math.random() * 1400
    const peak = base + 300 + Math.random() * 500
    osc.frequency.setValueAtTime(base, when)
    osc.frequency.exponentialRampToValueAtTime(peak, when + 0.06)
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, when + 0.17)

    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0.0001, when)
    envelope.gain.exponentialRampToValueAtTime(0.05, when + 0.02)
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.19)

    const pan = context.createStereoPanner()
    pan.pan.value = Math.random() * 1.2 - 0.6

    osc.connect(envelope).connect(pan).connect(out)
    osc.start(when)
    osc.stop(when + 0.22)
    osc.onended = () => {
      osc.disconnect()
      envelope.disconnect()
      pan.disconnect()
    }
  }

  /** 稀疏鸟鸣：每 4～9 秒一小串 2～4 声，音量克制、不抢注意力 */
  function scheduleChirps(
    context: AudioContext,
    out: GainNode,
    timers: ReturnType<typeof setTimeout>[],
  ) {
    const spawn = () => {
      const count = 2 + Math.floor(Math.random() * 3)
      for (let i = 0; i < count; i += 1) {
        chirp(context, out, context.currentTime + 0.1 + i * (0.22 + Math.random() * 0.2))
      }
      timers.push(setTimeout(spawn, 4000 + Math.random() * 5000))
    }
    timers.push(setTimeout(spawn, 1500 + Math.random() * 2500))
  }

  function buildLayer(context: AudioContext, id: SoundId, out: GainNode): Layer {
    const nodes: AudioNode[] = []
    const sources: AudioScheduledSourceNode[] = []
    const timers: ReturnType<typeof setTimeout>[] = []
    const mix = context.createGain()
    mix.connect(out)
    nodes.push(mix)

    if (id === 'drizzle') {
      // 细雨：把噪声压得更窄、更轻，再叠加极缓慢的音量起伏
      const high = context.createBiquadFilter()
      high.type = 'highpass'
      high.frequency.value = 900
      high.Q.value = 0.3
      const soft = context.createBiquadFilter()
      soft.type = 'lowpass'
      soft.frequency.value = 5200
      const bed = context.createGain()
      bed.gain.value = 0.55
      const src = noiseSource(context)
      src.connect(high).connect(soft).connect(bed).connect(mix)
      mix.gain.value = 0.22
      nodes.push(high, soft, bed)
      sources.push(src, slowLfo(context, 0.07, 0.05, bed.gain))
    } else if (id === 'stream') {
      const band = context.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 780
      band.Q.value = 0.9
      const src = noiseSource(context)
      src.connect(band).connect(mix)
      mix.gain.value = 0.32
      nodes.push(band)
      sources.push(src, slowLfo(context, 0.05, 140, band.frequency))
    } else if (id === 'wind') {
      const low = context.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.value = 360
      low.Q.value = 0.7
      const src = noiseSource(context)
      src.connect(low).connect(mix)
      mix.gain.value = 0.34
      nodes.push(low)
      sources.push(src, slowLfo(context, 0.045, 90, low.frequency))
    } else if (id === 'forest') {
      // 林间：柔和气流 + 树叶沙沙 + 稀疏鸟鸣，鸟鸣不抢占注意力
      const breeze = context.createBiquadFilter()
      breeze.type = 'lowpass'
      breeze.frequency.value = 480
      breeze.Q.value = 0.6
      const breezeGain = context.createGain()
      breezeGain.gain.value = 0.42
      const breezeSrc = noiseSource(context)
      breezeSrc.connect(breeze).connect(breezeGain).connect(mix)

      const leaves = context.createBiquadFilter()
      leaves.type = 'bandpass'
      leaves.frequency.value = 2600
      leaves.Q.value = 0.9
      const leavesGain = context.createGain()
      leavesGain.gain.value = 0.05
      const leavesSrc = noiseSource(context)
      leavesSrc.connect(leaves).connect(leavesGain).connect(mix)

      mix.gain.value = 0.5
      nodes.push(breeze, breezeGain, leaves, leavesGain)
      sources.push(
        breezeSrc,
        leavesSrc,
        slowLfo(context, 0.04, 80, breeze.frequency),
        slowLfo(context, 0.09, 0.02, leavesGain.gain),
      )
      scheduleChirps(context, mix, timers)
    } else {
      const low = context.createBiquadFilter()
      low.type = 'lowpass'
      low.frequency.value = 1200
      low.connect(mix)
      nodes.push(low)
      // F3 - A3 - C4：F 大三和弦，音色干净、无旋律走向
      ;[174.61, 220, 261.63].forEach((freq) => {
        const osc = context.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq
        const gain = context.createGain()
        gain.gain.value = 0.07
        osc.connect(gain).connect(low)
        sources.push(osc)
        nodes.push(gain)
      })
      mix.gain.value = 0.55
      sources.push(slowLfo(context, 0.1, 0.02, mix.gain))
    }

    return { nodes, sources, timers }
  }

  function releaseLayer(fadeSeconds: number) {
    if (!ctx || !master || !layer) {
      layer = null
      current = null
      return
    }
    const context = ctx
    const now = context.currentTime
    const gain = master.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(0, now + fadeSeconds)
    const { nodes, sources, timers } = layer
    timers.forEach((timer) => clearTimeout(timer))
    const stopAt = now + fadeSeconds + 0.05
    sources.forEach((source) => {
      try {
        source.stop(stopAt)
      } catch {
        // 已经停止的节点重复 stop 会抛异常，忽略即可
      }
    })
    setTimeout(() => nodes.forEach((node) => node.disconnect()), (fadeSeconds + 0.15) * 1000)
    layer = null
    current = null
  }

  function play(id: SoundId) {
    if (!ensureContext() || !ctx || !master) return
    const context = ctx
    void context.resume()
    if (suspendTimer) {
      clearTimeout(suspendTimer)
      suspendTimer = null
    }
    if (current === id && layer) {
      rampVolume(targetGain(), 0.6)
      return
    }
    releaseLayer(0.2)
    layer = buildLayer(context, id, master)
    current = id
    layer.sources.forEach((source) => source.start())
    rampVolume(targetGain(), 2.4)
  }

  function stop(fadeSeconds = 1.2) {
    if (!ctx || !layer) return
    const context = ctx
    releaseLayer(fadeSeconds)
    if (suspendTimer) clearTimeout(suspendTimer)
    suspendTimer = setTimeout(() => {
      suspendTimer = null
      if (context.state === 'running') void context.suspend()
    }, (fadeSeconds + 0.2) * 1000)
  }

  function setMuted(next: boolean) {
    muted = next
    if (ctx && layer) rampVolume(targetGain(), 0.4)
  }

  function setVolume(next: number) {
    volume = Math.min(1, Math.max(0, next))
    if (ctx && layer) rampVolume(targetGain(), 0.15)
  }

  function dispose() {
    if (suspendTimer) {
      clearTimeout(suspendTimer)
      suspendTimer = null
    }
    releaseLayer(0.05)
    if (ctx) {
      const context = ctx
      setTimeout(() => void context.close().catch(() => undefined), 300)
      ctx = null
      master = null
    }
  }

  return { supported: Boolean(Ctor), play, stop, setMuted, setVolume, dispose }
}
