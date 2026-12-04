/**
 * 构建后自检：确保每个 HTML 都引用了样式表，且引用的 CSS 文件真实存在
 *
 * 背景：Astro 4.16 构建偶发漏掉 <link rel="stylesheet"> 注入，
 * 产物会变成裸样式（2026-12-04 曾出现：80 个页面全部丢失 CSS 引用）。
 * 该脚本在 postbuild 执行，发现问题即让构建失败，避免裸样式产物被部署。
 *
 * 运行方式：node scripts/verify-build.js [--dir dist]
 */

import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, relative, sep } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const root = join(__dirname, '..');

const args = process.argv.slice(2);
const dirIndex = args.indexOf('--dir');
const outDir = dirIndex !== -1 && args[dirIndex + 1]
  ? join(root, args[dirIndex + 1])
  : join(root, 'dist');

// 从 astro.config.mjs 读取 base，供 href → 磁盘路径换算
function readBase() {
  const configPath = join(root, 'astro.config.mjs');
  if (!existsSync(configPath)) return '/';
  const source = readFileSync(configPath, 'utf-8');
  const match = source.match(/base\s*:\s*['"]([^'"]*)['"]/);
  const base = match ? match[1] : '/';
  return base.endsWith('/') ? base : `${base}/`;
}

const base = readBase();

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

if (!existsSync(outDir)) {
  console.error(`❌ 构建产物目录不存在：${outDir}`);
  process.exit(1);
}

// 无需全局样式的页面前缀：
// s/<token>/ 是分享跳转容器页（iframe 加载目标页），自带内联样式，不引 Tailwind
// cards/ 是可下载的单文件卡片，样式全部内联，且要保证下载后离线可用
const NO_STYLE_PREFIXES = ['s/', 'cards/'];

const htmlFiles = walk(outDir).filter((file) => {
  const rel = relative(outDir, file).split(sep).join('/');
  return !NO_STYLE_PREFIXES.some((prefix) => rel.startsWith(prefix));
});
const missingLink = [];
const missingAsset = [];
let checked = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf-8');
  // 重定向页（如 /tools/ → 首页锚点）不需要样式
  if (/<meta[^>]+http-equiv=["']refresh["']/i.test(html)) continue;
  checked++;
  const links = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi)].map((m) => m[0]);
  if (links.length === 0) {
    missingLink.push(relative(outDir, file));
    continue;
  }
  for (const tag of links) {
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href || /^https?:\/\//i.test(href)) continue;
    const pathname = href.split('?')[0];
    const relPath = pathname.startsWith(base)
      ? pathname.slice(base.length)
      : pathname.replace(/^\//, '');
    if (!existsSync(join(outDir, relPath))) {
      missingAsset.push(`${relative(outDir, file)} → ${href}`);
    }
  }
}

const problems = [];
if (missingLink.length) {
  problems.push(
    `缺少 <link rel="stylesheet"> 的页面（${missingLink.length}/${checked}）：\n` +
      missingLink.slice(0, 10).map((f) => `  - ${f}`).join('\n') +
      (missingLink.length > 10 ? `\n  ... 其余 ${missingLink.length - 10} 个略` : '')
  );
}
if (missingAsset.length) {
  problems.push(
    `引用了不存在的 CSS 文件（${missingAsset.length}）：\n` +
      missingAsset.slice(0, 10).map((f) => `  - ${f}`).join('\n') +
      (missingAsset.length > 10 ? `\n  ... 其余 ${missingAsset.length - 10} 个略` : '')
  );
}

if (problems.length) {
  console.error('\n❌ 构建产物样式自检失败：\n');
  console.error(problems.join('\n\n'));
  console.error(
    '\n这通常意味着 Astro 构建漏掉了样式注入（偶发问题）。\n' +
      '处理方式：重新执行 npm run build；若仍失败，删除 dist 后再构建。\n'
  );
  process.exit(1);
}

console.log(`✅ 样式自检通过：${checked} 个页面均引用了存在的 CSS 文件（base ${base}）`);
