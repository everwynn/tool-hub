/**
 * HTML 卡片数据源
 * 每个卡片对应 public/cards/<slug>.html 的一个自包含单文件，
 * 构建时原样复制到 dist，供用户下载后离线打开
 */

export interface HtmlCard {
  /** 文件名（不含 .html） */
  slug: string;
  name: string;
  icon: string;
  desc: string;
  tags: string[];
}

export const cards: HtmlCard[] = [
  {
    slug: 'calendar',
    name: '日历表',
    icon: '📅',
    desc: '月视图日历：农历与节气、传统节日标注，支持本地备忘、备忘导出/导入。点击任意日期就能写一条记录，有备忘的日期会显示圆点。',
    tags: ['农历节气', '本地备忘', '导出导入'],
  },
  {
    slug: 'timestamp',
    name: '时间戳转换',
    icon: '🕐',
    desc: 'Unix 时间戳与本地时间双向转换，自动识别秒/毫秒，附带 8 个常用时区对照、当前时间偏移计算和相对时间。点击任意结果值即可复制。',
    tags: ['秒/毫秒识别', '时区对照', '时间偏移'],
  },
  {
    slug: 'wheel',
    name: '转盘',
    icon: '🎯',
    desc: '犹豫不决时转一下。选项可增删改、支持批量粘贴；不重复模式抽过的选项本轮不再出现，最近结果可回看。点盘面或按钮都能转，选项保存在本机浏览器。',
    tags: ['随机决策', '不重复抽取', '批量编辑'],
  },
  {
    slug: 'stopwatch',
    name: '秒表计时',
    icon: '⏱️',
    desc: '带记录管理的秒表：开始计时、暂停继续、计次分段；停止后自动保存记录，名称可改，支持导出导入，计时中刷新不丢。',
    tags: ['计时', '计次记录', '导出导入'],
  },
  {
    slug: 'bookmarks',
    name: '书签整理',
    icon: '🗂️',
    desc: '浏览器导出的书签 HTML 拖进来：多个文件合并、按网址去重，可按文件夹逐层浏览、搜索，移动书签或整个文件夹整理分类，粗略检测死链，再导出成标准 HTML 导回任意浏览器。数据只保存在本机浏览器，不会上传。',
    tags: ['文件夹浏览', '批量整理', '合并去重'],
  },
  {
    slug: 'moneybook',
    name: '记账本',
    icon: '💰',
    desc: '快速记一笔：金额、分类、备注，默认记到今天。按月汇总支出/收入/结余，展示支出分类占比，流水按天分组、删错可撤销，支持 CSV 导出导入（Excel 直接打开）。数据只保存在本机浏览器，不会上传。',
    tags: ['月度统计', '分类占比', 'CSV 导出'],
  },
];

export const cardCount = cards.length;
