# ToolHub

在线开发工具箱，纯前端、零后端、数据不上传。

ToolHub 提供日常开发中高频使用的纯前端工具，原为 TechHub 站的 `/tools` 模块，2026-11 拆分独立为独立站点。

- 在线地址：https://everwynn.github.io/tool-hub/（GitHub Pages 子路径部署）

## 工具列表（37 个 · 7 大分类）

- **编码转换**：Base64 编解码、URL 编解码、进制转换、命名风格转换
- **文本格式**：JSON 格式化、YAML ↔ JSON、Markdown 预览、文本 Diff、JSONPath 查询、CSV ↔ JSON、SQL 格式化、环境变量格式转换
- **时间随机**：Unix 时间戳、UUID、二维码、随机密码
- **图片工具**：图片涂抹修复（去水印）、图片压缩/格式转换、图片加水印、Favicon 生成、图片裁剪旋转
- **安全加密**：JWT 解码、JWT 生成、AES 加解密、哈希计算
- **运维部署**：Nginx 配置生成、Cron 解析、Docker Run 转 Compose、端口速查、chmod 权限计算、IP/CIDR 计算、cURL 转代码
- **开发辅助**：正则测试、HTTP 状态码、颜色格式转换、CSS 生成、JSON 转 TypeScript

分类与工具的映射维护在 `src/data/tools.ts`（`tools` 数组 + `categoryMeta`），首页分组、筛选、详情页徽章都由它驱动。

所有工具均运行在浏览器端（Web Crypto / Canvas），无需后端服务，数据不会上传服务器。

## 页面结构

| 路径 | 说明 |
|---|---|
| `/` | 工具箱首页：居中搜索框 + 常用工具快捷行 + 7 大分类总览（锚点 `#tool-catalog`）+ 按分类分组的全量列表，无分页 |
| `/tools/{slug}/` | 单个工具页，底部 `PageShareBar` 提供返回目录与分享入口 |
| `/tools/` | 原「全部工具」列表页已下线，仅保留跳转页兼容老链接，自动跳转首页 `#tool-catalog` |
| `/cards/` | HTML 卡片目录：工具卡片与图解数学分组展示，页内 iframe 预览 + 下载 / 新窗口打开 |

首页快捷键：`/` 或 `Ctrl/⌘ + K` 聚焦搜索；点击分类卡即筛选并定位到分组列表。

## 页面分享

- 公开分享：`/s/{token}` 短链，iframe 加载工具页（`?mode=share` 隐藏导航）
- 加密分享：AES-256-GCM + PBKDF2 加密目标路径，密文放入 `/share#v=1&d=...`

share-map 由 `scripts/generate-share-map.js` 在 prebuild 阶段生成，**已有 token 稳定复用**（重新构建不会使已分享链接失效）。

## HTML 卡片

`/cards/` 收录单文件 HTML 卡片：功能、样式、脚本全部内联在一个 HTML 文件里，零外部请求、`file://` 可离线打开、可单独下载。卡片分两组：

- **工具卡片**（14 张）：日历表、时间戳转换、转盘、活动抽奖、秒表计时、书签整理、记账本、习惯打卡、猜成语、诗文默写、倒数日、房龄计算器、看房记录、签名工坊
- **图解数学**（19 张）：平行四边形面积、相遇问题、鸡兔同笼、分数除法、圆面积、三角形面积、梯形面积、圆的周长、追及问题、异分母分数加减、植树问题、乘法分配律、平均数、长方体体积、圆柱体积、圆锥体积、百分数·折扣、按比例分配、负数与数轴——每张按「问题 → 操作 → 结论 → 口诀/易错点」四段式组织，支持手动操作与「▶ 自动演示」双模式，手动操作会自动中断播放

卡片文件在 `public/cards/{slug}.html`，目录页在 `src/pages/cards/index.astro`，元数据维护在 `src/data/cards.ts`（`cards` 数组 + `cardCategories` 分组，`category: 'tool' | 'learn'`）。

新增卡片只需两步：把单文件 HTML 放进 `public/cards/`，在 `cards.ts` 注册一条记录（`slug` 与文件名一致）。

## 技术栈

- [Astro](https://astro.build/) 4 — 静态站点生成器
- [Vue](https://vuejs.org/) 3 — 交互式组件
- [Tailwind CSS](https://tailwindcss.com/) 3 — 样式框架
- [TypeScript](https://www.typescriptlang.org/) — 类型安全
- [qrcode](https://github.com/soldair/node-qrcode) — 二维码生成

## 项目结构

```text
/
├── .github/workflows/
│   └── deploy.yml       # GitHub Pages 自动部署
├── public/
│   ├── cards/           # 单文件 HTML 卡片（14 工具卡 + 19 图解数学）
│   └── ...              # favicon 等静态资源
├── scripts/
│   └── generate-share-map.js  # 生成分享 token 映射（prebuild）
├── src/
│   ├── components/
│   │   ├── tools/       # HomeCatalog + 37 个工具组件
│   │   └── ...          # Header/Footer/VisitCounter/分享组件
│   ├── data/
│   │   ├── tools.ts     # 工具数据源（37 工具 + 7 分类 + 常用排序）
│   │   ├── cards.ts     # HTML 卡片数据源（33 张卡 + 2 个分组）
│   │   └── share-map.json     # 分享 token 映射（自动生成）
│   ├── integrations/
│   │   └── fixBaseLinks.mjs   # 构建后为静态链接补 /tool-hub/ 前缀
│   ├── pages/
│   │   ├── index.astro  # 工具箱首页（搜索 / 分类总览 / 分组全量展示）
│   │   ├── tools/       # 37 个工具页 + 列表页跳转（老链接兼容）
│   │   ├── cards/       # HTML 卡片目录页（列表 + iframe 预览）
│   │   ├── s/           # 公开分享短链
│   │   └── share.astro  # 加密分享页
│   └── layouts/ styles/
├── astro.config.mjs
├── package.json
├── tailwind.config.mjs
└── tsconfig.json
```

## 本地开发

```sh
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产站点
npm run build

# 本地预览构建结果
npm run preview
```

开发服务器默认运行在 http://localhost:4321。

## 部署

部署目标为 GitHub Pages（项目子路径），对应仓库 `everwynn/tool-hub`：

- 构建产物 `./dist` 由 `.github/workflows/deploy.yml` 在 push main 后自动发布（需在仓库 Settings → Pages → Source 选择「GitHub Actions」）
- 子路径配置：`astro.config.mjs` 中 `site: 'https://everwynn.github.io/'`、`base: '/tool-hub/'`、`trailingSlash: 'always'`
- `fixBaseLinks` 集成在构建后为静态链接自动追加 `/tool-hub/` 前缀；Vue 组件内的动态路径统一用 `import.meta.env.BASE_URL` 拼接

> 若更换仓库名或绑定自定义域名，需同步修改 `base` 与 `fixBaseLinks('/tool-hub/')` 参数。

## 访问统计

页脚访问量由独立的 Cloudflare Worker（visit-stats，`https://stats.everwynn.me`）统计：

- `VisitCounter.astro` 仅在生产域名 `everwynn.github.io` 上报（本地/预览不计数），尊重 DoNotTrack 与全局隐私控制（GPC）
- site 标识为 `tool-hub`，需在 visit-stats 仓库 `src/lib/normalize.js` 的 `SITE_IDS` 白名单中注册后才会计数
- 统计按天聚合 PV/UV：路径自动去掉 `/tool-hub` 前缀，保留 35 天明细，聚合表长期保留

## 工具维护

1. 在 `src/components/tools/` 新建 Vue 工具组件
2. 在 `src/pages/tools/` 新建对应 Astro 页面（含 `PageShareBar`，提供返回目录与分享）
3. 在 `src/data/tools.ts` 注册工具数据（名称/图标/分类/描述/标签），分类取值见 `categoryMeta`（7 类）
4. 需要出现在首页「常用」行时，在工具上加 `popular: true`，并在 `POPULAR_ORDER` 中排定展示顺序
5. 重新构建，share-map 会为新工具自动分配 token（已有工具 token 不变）
