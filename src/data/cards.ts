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
  /** 所属分组：tool 工具 / learn 图解数学 */
  category: 'tool' | 'learn';
}

export interface CardCategory {
  id: 'tool' | 'learn';
  name: string;
  desc: string;
}

export const cardCategories: CardCategory[] = [
  { id: 'tool', name: '工具卡片', desc: '日常用得上的单文件小工具' },
  { id: 'learn', name: '图解数学', desc: '可交互的数学概念演示：手动一步步操作，也可以自动播放' },
];

export const cards: HtmlCard[] = [
  {
    slug: 'calendar',
    name: '日历表',
    icon: '📅',
    desc: '月视图日历：农历与节气、传统节日标注，支持本地备忘、备忘导出/导入。点击任意日期就能写一条记录，有备忘的日期会显示圆点。',
    tags: ['农历节气', '本地备忘', '导出导入'],
    category: 'tool',
  },
  {
    slug: 'timestamp',
    name: '时间戳转换',
    icon: '🕐',
    desc: 'Unix 时间戳与本地时间双向转换，自动识别秒/毫秒，附带 8 个常用时区对照、当前时间偏移计算和相对时间。点击任意结果值即可复制。',
    tags: ['秒/毫秒识别', '时区对照', '时间偏移'],
    category: 'tool',
  },
  {
    slug: 'wheel',
    name: '转盘',
    icon: '🎯',
    desc: '犹豫不决时转一下。选项可增删改、支持批量粘贴；不重复模式抽过的选项本轮不再出现，最近结果可回看。点盘面或按钮都能转，选项保存在本机浏览器。',
    tags: ['随机决策', '不重复抽取', '批量编辑'],
    category: 'tool',
  },
  {
    slug: 'stopwatch',
    name: '秒表计时',
    icon: '⏱️',
    desc: '带记录管理的秒表：开始计时、暂停继续、计次分段；停止后自动保存记录，名称可改，支持导出导入，计时中刷新不丢。',
    tags: ['计时', '计次记录', '导出导入'],
    category: 'tool',
  },
  {
    slug: 'bookmarks',
    name: '书签整理',
    icon: '🗂️',
    desc: '浏览器导出的书签 HTML 拖进来：多个文件合并、按网址去重，可按文件夹逐层浏览、搜索，移动书签或整个文件夹整理分类，粗略检测死链，再导出成标准 HTML 导回任意浏览器。数据只保存在本机浏览器，不会上传。',
    tags: ['文件夹浏览', '批量整理', '合并去重'],
    category: 'tool',
  },
  {
    slug: 'moneybook',
    name: '记账本',
    icon: '💰',
    desc: '快速记一笔：金额、分类、备注，默认记到今天。按月汇总支出/收入/结余，展示支出分类占比，流水按天分组、删错可撤销，支持 CSV 导出导入（Excel 直接打开）。数据只保存在本机浏览器，不会上传。',
    tags: ['月度统计', '分类占比', 'CSV 导出'],
    category: 'tool',
  },
  {
    slug: 'habits',
    name: '习惯打卡',
    icon: '✅',
    desc: '多习惯管理：点「今天打卡」记录，点格子补卡或取消；连续天数、本月完成率与近 26 周热力图一目了然，习惯可改名删除，数据支持 JSON 导出导入。只保存在本机浏览器，不会上传。',
    tags: ['每日打卡', '连续天数', '热力图'],
    category: 'tool',
  },
  {
    slug: 'idiom',
    name: '猜成语',
    icon: '🀄',
    desc: '每天一句释义当谜面，猜出对应的四字成语：六次机会，绿黄灰反馈（字对位置对 / 字对位置错 / 不含这个字），词典校验、重复提示；猜完复制表情方块成绩分享，连续天数、胜率本地统计。同一天所有设备同一题，单文件离线可玩。',
    tags: ['每日一题', '释义谜面', '成绩分享'],
    category: 'tool',
  },
  {
    slug: 'poetry',
    name: '诗文默写',
    icon: '📜',
    desc: '古诗文默写练习：内置 40 首常见古诗，可按标题、作者、诗句搜索，也可按内置/我的筛选；全文逐句默写或上下句填空，自动判分并指出第一个错字。支持自建诗文库（一行一句），JSON 导出导入、按标题和内容去重；单文件离线可用，数据只保存在本机浏览器。',
    tags: ['全文/单句默写', '自动判分', '自建诗库'],
    category: 'tool',
  },
  {
    slug: 'countdown',
    name: '倒数日',
    icon: '⏳',
    desc: '重要日子倒计时：记录生日、纪念日、考试等，支持公历与农历、每年重复、置顶；自动显示剩余天数、已过天数与本轮进度，过期自动归入「已过去」。数据 JSON 导出导入、按标题和日期去重，只保存在本机浏览器，单文件离线可用。',
    tags: ['公历/农历', '每年重复', '本地保存'],
    category: 'tool',
  },
  {
    slug: 'math-parallelogram',
    name: '平行四边形面积',
    icon: '📐',
    desc: '把平行四边形沿高剪开、平移拼成长方形：可以手动一步步操作，也可以点「自动演示」30 秒看懂「面积 = 底 × 高」。附倾斜滑块，验证为什么不是底 × 邻边。单文件离线可用。',
    tags: ['五年级', '面积剪拼', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-meeting',
    name: '相遇问题',
    icon: '🚶',
    desc: '相距 300 米，小明 2m/s、小红 3m/s 相向而行，几秒相遇？点「出发」看两人边走边缩短距离，得出「路程 ÷ 速度和」；拖动速度滑块，相遇时间和相遇点实时变化。可自动演示，单文件离线可用。',
    tags: ['四~五年级', '行程问题', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-chicken-rabbit',
    name: '鸡兔同笼',
    icon: '🐔',
    desc: '8 个头、26 只脚，鸡兔各几只？先假设全是鸡（16 只脚），再一只只换成兔，每换一只多 2 只脚，凑够 26 只就得到 5 兔 3 鸡；还能切换「抬脚法」验证答案。可自动演示，单文件离线可用。',
    tags: ['四~五年级', '假设法', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-fraction-division',
    name: '分数除法',
    icon: '➗',
    desc: '2 里面有几个 1/3？把 2 个整体各切成 3 个 1/3，再一份份圈起来：2 ÷ 1/3 = 6；换成每份 2/3，正好 3 份。被除数滑块可试 1~3，自动演示，单文件离线可用。',
    tags: ['六年级', '分数除法', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-circle-area',
    name: '圆面积',
    icon: '⭕',
    desc: '半径 1 分米的圆，面积是多少？把圆剪成 8、16、32、64 个小扇形，一上一下拼起来：份数越多越接近长方形——长 ≈ 半个圆周 πr，宽 = r，所以面积 = πr²。可自动演示，单文件离线可用。',
    tags: ['六年级', '圆的面积', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-triangle-area',
    name: '三角形面积',
    icon: '🔺',
    desc: '底 6 厘米、高 4 厘米的三角形，面积怎么算？复制一个翻转 180° 拼成平行四边形——底和高都没变，三角形正好是它的一半：底 × 高 ÷ 2。可调底和高，自动演示，单文件离线可用。',
    tags: ['五年级', '三角形面积', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-trapezoid-area',
    name: '梯形面积',
    icon: '🔷',
    desc: '上底 3、下底 6、高 4 的梯形，两个一样的拼成平行四边形：底 = 上底 + 下底，高不变，梯形是它的一半。可调上底和下底，自动演示，单文件离线可用。',
    tags: ['五年级', '梯形面积', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-circle-circumference',
    name: '圆的周长',
    icon: '🎡',
    desc: '直径 1 分米的圆，周长是多少？让它在尺子上滚一圈，滚过的距离就是周长 πd；还能切换「绳测法」用绳子绕一圈拉直验证，两种方法量出来一样长。自动演示，单文件离线可用。',
    tags: ['六年级', '圆的周长', '自动演示'],
    category: 'learn',
  },
  {
    slug: 'math-chase',
    name: '追及问题',
    icon: '🏃',
    desc: '小明在小红后面 120 米同向追赶，小红 2 米/秒、小明 4 米/秒，几秒追上？看距离一点点缩短，得出「路程差 ÷ 速度差」；拖动速度滑块实时变化。可暂停继续，自动演示，单文件离线可用。',
    tags: ['五年级', '行程问题', '自动演示'],
    category: 'learn',
  },
];

export const cardCount = cards.length;
