// ---------- 共享 ----------

export type DocType = 'coverLetter' | 'resume'

/** 排版设置：每种文档各一份，所有模版都读取这些值 */
export interface DocStyle {
  color: string // 主题色
  fontFamily: string // CSS font-family
  fontSize: number // pt
  lineHeight: number // 倍数，例如 1.3
  paragraphSpacing: number // pt，段落/区块之间的间距
  marginX: number // mm，左右页边距
  marginY: number // mm，上下页边距
}

export type BulletStyle = 'dot' | 'circle' | 'square' | 'dash' | 'triangle' | 'arrow' | 'check' | 'none'
/** 编号列表的样式：值就是 CSS 的 list-style-type（1. / a. / A. / i. / I.） */
export type NumberingStyle = 'decimal' | 'lower-alpha' | 'upper-alpha' | 'lower-roman' | 'upper-roman'

/** 照片的形状：圆形，或圆角方框（比例默认 1:1，模版允许时可选）；模版决定支持哪几种（见 templates/registry.ts 的 photoShapes），支持多种时用户在 Edit photo 里选 */
export type PhotoShape = 'circle' | 'square'
/** 方框照片的宽高比（宽:高），见 defaults.ts 的 PHOTO_RATIOS */
export type PhotoRatio = '1:1' | '4:5' | '3:4' | '2:3'
export type PhotoSide = 'left' | 'right'

/** 照片上次剪裁的位置和缩放：取景中心在原图里的比例位置（0–1）和缩放倍数，再次编辑时还原 */
export interface PhotoCrop {
  cx: number
  cy: number
  zoom: number
}

/** 个人信息：Cover Letter 和 Resume 共用 */
export interface Profile {
  name: string
  tagline: string // 求职信用：座右铭
  jobTitle: string // 简历用：意向职位
  location: string
  phone: string
  email: string
  website: string // 简历用
  /** 求职信用的网址，和简历的 website 分开填 */
  letterWebsite?: string
}

/**
 * 照片：简历和求职信各存一份（在 store 的 resume.photo / coverLetter.photo），互不影响，
 * 因为两边可能用不同的模版、不同的照片
 */
export interface PhotoSettings {
  /** 剪好的照片（压缩后的 data URL）；没有就显示占位（求职信显示名字首字母） */
  image?: string
  /** 上传的原图（缩小过的 data URL）：点照片再次编辑时从它重新剪，不用重新上传 */
  source?: string
  crop?: PhotoCrop
  /** 用户在 Edit photo 里选的形状；只在模版支持这个形状时生效，否则用模版的默认形状（见 resolvePhotoShape） */
  shape?: PhotoShape
  /** 方框照片的比例，没设过 = 1:1；只在模版允许调整（photoCustom）时生效 */
  ratio?: PhotoRatio
  /** 照片在页眉的哪一边，默认右边；模版允许时生效（photoSides） */
  side?: PhotoSide
}

// ---------- Cover Letter ----------

export interface CoverLetterData {
  /** 正文：空行分段 */
  body: string
  /** 申请的职位（选填）；填了会接在下载的 PDF 文件名里 */
  position?: string
  /** 投递的公司（选填）；填了会接在下载的 PDF 文件名里 */
  company?: string
  /** 正文里圆点列表的符号（编号列表不受影响）；没设过 = 圆点 */
  bullet?: BulletStyle
  /** 正文里编号列表的样式；没设过 = 1. 2. 3. */
  numbering?: NumberingStyle
}

// ---------- Resume ----------

/**
 * 区块的四种形态：
 * - text:     一段文字（如 Summary）
 * - list:     条目列表，每条可带一个加粗的标签，标签和文字排在同一行（如 Skills: "Adaptable: ..."）
 * - detailed: 条目列表，标签单独一行作小标题，下面是可换行、带要点符号的 details（和 entries 的 Details 一样，只是没有日期）
 * - entries:  带日期的经历（如 Education / Experience）
 * list 和 detailed 共用 items，两者之间切换只换排版，内容不变
 */
export type SectionKind = 'text' | 'list' | 'detailed' | 'entries'

export interface ListItem {
  id: string
  label: string
  text: string
  /** 只在 detailed 里用：斜体的副标签，和标签排在同一行（如 "Project A  Team lead"）；没有 = 不显示 */
  sublabel?: string
  /** 只在 detailed 里用：Sub label 下面的链接，空一行分条（可写 [文字](网址)），简历上排成一行用圆点隔开 */
  links?: string
  /** 只在 detailed 里用：Details 的要点符号，每条单独设置；没有 = None */
  bullet?: BulletStyle
}

export interface Entry {
  id: string
  start: string // 开始时间，如 “Feb 2023”
  end: string // 结束时间，如 “Present”；可以留空
  title: string
  subtitle: string
  /** 每行一个要点 */
  details: string
  /** Details 的要点符号，每个条目单独设置；没有这个字段 = 默认不加符号（None） */
  bullet?: BulletStyle
}

export type ListLayout = 'inline' | 'lines'

export interface ResumeSection {
  id: string
  title: string
  kind: SectionKind
  /** 图标 key，见 src/icons.ts */
  icon: string
  /** 是否显示标题图标；不设 = 跟随模版（sectionIcons） */
  showIcon?: boolean
  /** Simple list 排法：inline 横排 / lines 一条一行；不设 = 跟随模版（listLayout） */
  listLayout?: ListLayout
  visible: boolean
  /** 旧版数据：要点符号曾经按区块设置，读取时会移到每个条目上（见 moveBulletToEntries），新数据不再有这个字段 */
  bullet?: BulletStyle
  text: string // kind === 'text' 时使用
  items: ListItem[] // kind === 'list' / 'detailed' 时使用
  entries: Entry[] // kind === 'entries' 时使用
}

export interface ResumeData {
  sections: ResumeSection[]
}
