<script setup lang="ts">
// ============================================================
// PauseBreathing — 「三分钟暂停」呼吸引导
// 设计定稿：
//   · 节奏：平静 4-4 / 箱式 4-4-4-4（默认）/ 4-7-8
//   · 时长：1 / 3 / 5 分钟
//   · 环境音：细雨 / 溪流 / 风声 / 林间 / 暖垫，Web Audio 本地合成
//   · 圆环随呼吸缩放，阶段文字 + 剩余秒数
//   · prefers-reduced-motion 时不做缩放，仅保留文字引导
//   · 无分数、无打卡、不会输；纯本地运行，不采集任何数据
// ============================================================

import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { createAmbientEngine, type AmbientEngine, type SoundId } from '../../lib/ambientAudio'

type PhaseKey = 'inhale' | 'holdIn' | 'exhale' | 'holdOut'
type PaceId = 'calm' | 'box' | 'sleep478'
type Stage = 'idle' | 'running' | 'done'

interface Phase {
  key: PhaseKey
  label: string
  seconds: number
}

interface Pace {
  id: PaceId
  name: string
  hint: string
  phases: Phase[]
}

type SoundChoice = 'none' | SoundId

const PACES: Pace[] = [
  {
    id: 'calm',
    name: '平静',
    hint: '4 秒吸 · 4 秒呼',
    phases: [
      { key: 'inhale', label: '吸气', seconds: 4 },
      { key: 'exhale', label: '呼气', seconds: 4 },
    ],
  },
  {
    id: 'box',
    name: '箱式',
    hint: '吸 4 · 屏 4 · 呼 4 · 屏 4',
    phases: [
      { key: 'inhale', label: '吸气', seconds: 4 },
      { key: 'holdIn', label: '屏息', seconds: 4 },
      { key: 'exhale', label: '呼气', seconds: 4 },
      { key: 'holdOut', label: '屏息', seconds: 4 },
    ],
  },
  {
    id: 'sleep478',
    name: '4-7-8',
    hint: '吸 4 · 屏 7 · 呼 8',
    phases: [
      { key: 'inhale', label: '吸气', seconds: 4 },
      { key: 'holdIn', label: '屏息', seconds: 7 },
      { key: 'exhale', label: '呼气', seconds: 8 },
    ],
  },
]

const DURATIONS = [60, 180, 300]

const SOUNDS: { id: SoundChoice; name: string }[] = [
  { id: 'none', name: '关闭' },
  { id: 'drizzle', name: '细雨' },
  { id: 'stream', name: '溪流' },
  { id: 'wind', name: '风声' },
  { id: 'forest', name: '林间' },
  { id: 'pad', name: '暖垫' },
]

// 结束语：克制、无压力、不说教；不出现任何疗效类表述
const ENDINGS = [
  '你已经做完了，现在可以回到刚才的事情里了。',
  '能停下来这三分钟，本身就不容易。',
  '刚刚那三分钟，是你留给自己的。',
  '如果还是有点乱，也没关系。',
  '慢慢来，不用一次解决所有事。',
  '你已经在这里了，这就够了。',
  '不用急着变好，先停一停。',
  '这一次的呼吸，身体会记得。',
  '如果还需要，随时可以再来。',
  '剩下的时间，一点一点来。',
  '什么都不想，也是一种休息。',
  '你今天已经做得够多了。',
  '让肩膀再松一点，然后继续。',
  '事情可以先放一放。',
  '呼吸是你随身带着的休息键。',
  '不需要理由，就可以休息三分钟。',
  '这一小段安静，没有人会知道。',
  '不急，路还长。',
  '把刚才的烦躁，留在这一页里。',
  '你可以随时回来。',
]

const stage = ref<Stage>('idle')
const paceId = ref<PaceId>('box')
const duration = ref(180)
const phaseIndex = ref(0)
const phaseRemaining = ref(0)
const totalRemaining = ref(0)
const ending = ref('')
const reduceMotion = ref(false)
const soundId = ref<SoundChoice>('none')
const audioMuted = ref(false)
const audioSupported = ref(false)
const volume = ref(70)
const endedEarly = ref(false)

const startButtonRef = ref<HTMLButtonElement | null>(null)
const runningHeadingRef = ref<HTMLElement | null>(null)
const doneMessageRef = ref<HTMLElement | null>(null)

let phaseTimer: ReturnType<typeof setTimeout> | null = null
let tickTimer: ReturnType<typeof setInterval> | null = null
let phaseEndAt = 0
let sessionEndAt = 0
let engine: AmbientEngine | null = null

const pace = computed(() => PACES.find((p) => p.id === paceId.value)!)
const phase = computed(() => pace.value.phases[phaseIndex.value]!)
const durationLabel = computed(() => `${duration.value / 60} 分钟`)
const soundName = computed(() => SOUNDS.find((s) => s.id === soundId.value)?.name ?? '环境音')
const isSilent = computed(() => audioMuted.value || volume.value === 0)
const audioStatusLabel = computed(() =>
  isSilent.value ? '环境音已静音 · 点击恢复' : `环境音 · ${soundName.value} · 点击静音`,
)

// 圆环缩放：吸气/屏息保持放大，呼气/屏息保持收缩；idle 与 done 停在收缩态
const ringScale = computed(() => {
  if (reduceMotion.value) return 0.86
  if (stage.value !== 'running') return 0.72
  return phase.value.key === 'inhale' || phase.value.key === 'holdIn' ? 1 : 0.72
})
const ringStyle = computed(() => ({
  transform: `scale(${ringScale.value})`,
  transitionProperty: 'transform',
  transitionTimingFunction: 'ease-in-out',
  transitionDuration:
    reduceMotion.value || stage.value !== 'running' ? '0s' : `${phase.value.seconds}s`,
}))

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

// ============================================================
// 计时：setTimeout 管阶段推进，setInterval 管秒数显示
// 剩余时间均基于时间戳计算，标签页切后台被节流后回来仍可自愈
// ============================================================

function clearTimers() {
  if (phaseTimer) {
    clearTimeout(phaseTimer)
    phaseTimer = null
  }
  if (tickTimer) {
    clearInterval(tickTimer)
    tickTimer = null
  }
}

function start() {
  clearTimers()
  endedEarly.value = false
  stage.value = 'running'
  phaseIndex.value = 0
  const now = performance.now()
  sessionEndAt = now + duration.value * 1000
  totalRemaining.value = duration.value
  runPhase(0, now)
  tickTimer = setInterval(tick, 200)
  if (soundId.value !== 'none') engine?.play(soundId.value)
  nextTick(() => runningHeadingRef.value?.focus({ preventScroll: true }))
}

function runPhase(index: number, from = performance.now()) {
  const phases = pace.value.phases
  phaseIndex.value = index % phases.length
  const seconds = phases[phaseIndex.value]!.seconds
  phaseEndAt = from + seconds * 1000
  phaseRemaining.value = seconds
  phaseTimer = setTimeout(() => {
    if (performance.now() >= sessionEndAt) {
      finish()
      return
    }
    runPhase(phaseIndex.value + 1)
  }, seconds * 1000)
}

function tick() {
  const now = performance.now()
  if (now >= sessionEndAt) {
    finish()
    return
  }
  totalRemaining.value = Math.max(0, Math.ceil((sessionEndAt - now) / 1000))
  phaseRemaining.value = Math.max(0, Math.ceil((phaseEndAt - now) / 1000))
}

function resetAudioState() {
  audioMuted.value = false
  engine?.setMuted(false)
}

function finish() {
  clearTimers()
  engine?.stop(1.6)
  resetAudioState()
  stage.value = 'done'
  totalRemaining.value = 0
  const pool = ENDINGS.filter((m) => m !== ending.value)
  ending.value = pool[Math.floor(Math.random() * pool.length)]!
  nextTick(() => doneMessageRef.value?.focus({ preventScroll: true }))
}

function backToIdle(early = false) {
  clearTimers()
  engine?.stop(0.6)
  resetAudioState()
  stage.value = 'idle'
  endedEarly.value = early
  nextTick(() => startButtonRef.value?.focus({ preventScroll: true }))
}

function selectPace(id: PaceId) {
  if (stage.value !== 'running') paceId.value = id
}

function selectDuration(sec: number) {
  if (stage.value !== 'running') duration.value = sec
}

function selectSound(id: SoundChoice) {
  if (stage.value !== 'running') soundId.value = id
}

function toggleAudioMuted() {
  if (isSilent.value) {
    audioMuted.value = false
    if (volume.value === 0) {
      volume.value = 70
      engine?.setVolume(0.7)
    }
    engine?.setMuted(false)
    return
  }
  audioMuted.value = true
  engine?.setMuted(true)
}

function onVolumeInput(event: Event) {
  const next = Number((event.target as HTMLInputElement).value)
  volume.value = next
  engine?.setVolume(next / 100)
  if (next > 0 && audioMuted.value) {
    audioMuted.value = false
    engine?.setMuted(false)
  }
}

// ============================================================
// 无障碍：跟随系统「减少动态效果」偏好
// ============================================================

let motionQuery: MediaQueryList | null = null
const onMotionChange = (e: MediaQueryListEvent) => {
  reduceMotion.value = e.matches
}

onMounted(() => {
  engine = createAmbientEngine()
  audioSupported.value = engine.supported
  engine.setVolume(volume.value / 100)
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduceMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
})

onBeforeUnmount(() => {
  clearTimers()
  engine?.dispose()
  engine = null
  motionQuery?.removeEventListener('change', onMotionChange)
})
</script>

<template>
  <div class="rounded-3xl overflow-hidden border border-slate-800 shadow-xl shadow-slate-950/20">
    <div class="relative flex flex-col items-center justify-center min-h-[420px] px-4 py-10 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 overflow-hidden sm:min-h-[460px] sm:px-6 sm:py-14">
      <!-- 氛围光斑（静态装饰） -->
      <div aria-hidden="true" class="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl"></div>
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-28 -right-16 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl"></div>

      <!-- 准备 -->
      <template v-if="stage === 'idle'">
        <p aria-hidden="true" class="text-[11px] tracking-[0.35em] text-slate-500 select-none">PAUSE</p>
        <h2 class="mt-3 text-2xl font-semibold text-slate-100">停 {{ duration / 60 }} 分钟</h2>
        <p class="mt-2 max-w-sm text-center text-sm leading-relaxed text-slate-400">
          选一个时长，跟着圆环呼吸。没有分数，没有打卡，也不会输。
        </p>

        <div class="mt-8 w-full max-w-md">
          <p id="pace-label" class="mb-2 text-center text-xs text-slate-500">节奏</p>
          <div role="group" aria-labelledby="pace-label" class="flex justify-center gap-2">
            <button
              v-for="p in PACES"
              :key="p.id"
              type="button"
              @click="selectPace(p.id)"
              :aria-pressed="paceId === p.id"
              :class="[
                'min-h-11 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 sm:min-h-0 sm:py-1.5',
                paceId === p.id
                  ? 'border-sky-400/60 bg-sky-400/10 text-sky-200'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300',
              ]"
            >
              {{ p.name }}
            </button>
          </div>
          <p class="mt-2 text-center text-xs text-slate-500 tabular-nums">{{ pace.hint }}</p>
          <p v-if="paceId !== 'calm'" class="mt-1 text-center text-[11px] text-slate-500">
            屏息阶段如果难受，直接恢复自然呼吸。
          </p>

          <p id="duration-label" class="mb-2 mt-6 text-center text-xs text-slate-500">时长</p>
          <div role="group" aria-labelledby="duration-label" class="flex justify-center gap-2">
            <button
              v-for="d in DURATIONS"
              :key="d"
              type="button"
              @click="selectDuration(d)"
              :aria-pressed="duration === d"
              :class="[
                'min-h-11 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 sm:min-h-0 sm:py-1.5',
                duration === d
                  ? 'border-sky-400/60 bg-sky-400/10 text-sky-200'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300',
              ]"
            >
              {{ d / 60 }} 分钟
            </button>
          </div>

          <template v-if="audioSupported">
            <p id="sound-label" class="mb-2 mt-6 text-center text-xs text-slate-500">环境音（可选）</p>
            <div role="group" aria-labelledby="sound-label" class="flex flex-wrap justify-center gap-2">
              <button
                v-for="s in SOUNDS"
                :key="s.id"
                type="button"
                @click="selectSound(s.id)"
                :aria-pressed="soundId === s.id"
                :class="[
                  'min-h-11 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 sm:min-h-0 sm:px-3.5 sm:py-1.5',
                  soundId === s.id
                    ? 'border-sky-400/60 bg-sky-400/10 text-sky-200'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300',
                ]"
              >
                {{ s.name }}
              </button>
            </div>
            <div class="mx-auto mt-4 w-full max-w-xs">
              <div class="flex items-center justify-between text-[11px] text-slate-500">
                <label for="volume-range">音量</label>
                <span class="tabular-nums">{{ volume }}%</span>
              </div>
              <input
                id="volume-range"
                type="range"
                min="0"
                max="100"
                step="5"
                :value="volume"
                @input="onVolumeInput"
                aria-describedby="audio-hint"
                class="mt-1 h-11 w-full accent-sky-400"
              />
            </div>
            <p id="audio-hint" class="mt-1 text-center text-[11px] text-slate-500">
              浏览器实时合成，不加载音频文件；默认偏轻，可自行调整。
            </p>
          </template>
        </div>

        <button
          ref="startButtonRef"
          type="button"
          @click="start"
          :aria-describedby="endedEarly ? 'early-end-note' : undefined"
          class="mt-8 min-h-11 rounded-full bg-sky-400/90 px-8 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:bg-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          开始
        </button>

        <p v-if="endedEarly" id="early-end-note" class="mt-3 text-[11px] text-slate-500">
          已提前结束，随时可以再来。
        </p>

        <p v-if="reduceMotion" class="mt-4 text-[11px] text-slate-500">
          已按系统设置减少动效，将以文字引导呼吸。
        </p>
      </template>

      <!-- 进行中 -->
      <template v-else-if="stage === 'running'">
        <h3 ref="runningHeadingRef" tabindex="-1" class="sr-only">呼吸练习进行中</h3>
        <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {{ phase.label }} {{ phase.seconds }} 秒
        </p>
        <div class="relative flex h-56 w-56 items-center justify-center sm:h-72 sm:w-72">
          <div aria-hidden="true" class="absolute h-48 w-48 rounded-full bg-sky-400/10 blur-2xl sm:h-64 sm:w-64"></div>
          <div
            class="flex h-44 w-44 flex-col items-center justify-center rounded-full bg-gradient-to-br from-sky-300 via-sky-400 to-indigo-400 will-change-transform sm:h-56 sm:w-56"
            :style="ringStyle"
          >
            <span class="text-xl font-medium text-slate-900/90">{{ phase.label }}</span>
            <span class="mt-1 text-sm tabular-nums text-slate-900/60">{{ phaseRemaining }} 秒</span>
          </div>
        </div>

        <p class="mt-8 text-sm tabular-nums text-slate-400">
          <span class="sr-only">剩余时间 </span>还剩 {{ formatClock(totalRemaining) }}
        </p>
        <button
          v-if="audioSupported && soundId !== 'none'"
          type="button"
          @click="toggleAudioMuted"
          :aria-pressed="isSilent"
          class="mt-3 inline-flex min-h-11 items-center justify-center px-2 text-[11px] text-slate-500 underline underline-offset-4 transition-colors hover:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          {{ audioStatusLabel }}
        </button>
        <button
          type="button"
          @click="backToIdle(true)"
          class="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-slate-700 px-5 py-2 text-xs text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          提前结束
        </button>
        <p v-if="reduceMotion" class="mt-4 text-[11px] text-slate-500">已按系统设置减少动效</p>
      </template>

      <!-- 结束 -->
      <template v-else>
        <p aria-hidden="true" class="text-[11px] tracking-[0.35em] text-slate-500 select-none">DONE</p>
        <p
          ref="doneMessageRef"
          tabindex="-1"
          class="mt-5 max-w-md text-center text-lg leading-relaxed text-slate-200 focus:outline-none"
        >
          {{ ending }}
        </p>
        <p class="mt-2 text-xs text-slate-500">{{ durationLabel }}的暂停，完成了。</p>
        <button
          type="button"
          @click="start"
          class="mt-8 min-h-11 rounded-full bg-sky-400/90 px-7 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          再来一次
        </button>
        <button
          type="button"
          @click="backToIdle(false)"
          class="mt-3 inline-flex min-h-11 items-center justify-center px-2 text-xs text-slate-500 underline underline-offset-4 transition-colors hover:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          调整节奏或时长
        </button>
      </template>
    </div>

    <!-- 底部常驻声明 -->
    <div class="border-t border-slate-800/80 bg-slate-950 px-6 py-3 text-center">
      <p class="text-[11px] text-slate-500">放松练习工具 · 不能替代专业帮助 · 不收集任何数据</p>
    </div>
  </div>
</template>
