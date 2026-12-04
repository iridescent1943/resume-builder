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

/** 个人信息：Cover Letter 和 Resume 共用 */
export interface Profile {
  name: string
  tagline: string // 求职信用：座右铭
  jobTitle: string // 简历用：意向职位
  location: string
  phone: string
  email: string
  website: string
}

// ---------- Cover Letter ----------

export interface CoverLetterData {
  /** 正文：空行分段 */
  body: string
}

// ---------- Resume ----------

/**
 * 区块的三种形态：
 * - text:    一段文字（如 Summary）
 * - list:    条目列表，每条可带一个加粗的标签（如 Skills: "Adaptable: ..."）
 * - entries: 带日期的经历（如 Education / Experience）
 */
export type SectionKind = 'text' | 'list' | 'entries'

export interface ListItem {
  id: string
  label: string
  text: string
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

export interface ResumeSection {
  id: string
  title: string
  kind: SectionKind
  /** 图标 key，见 src/icons.ts */
  icon: string
  visible: boolean
  /** 旧版数据：要点符号曾经按区块设置，读取时会移到每个条目上（见 moveBulletToEntries），新数据不再有这个字段 */
  bullet?: BulletStyle
  text: string // kind === 'text' 时使用
  items: ListItem[] // kind === 'list' 时使用
  entries: Entry[] // kind === 'entries' 时使用
}

export interface ResumeData {
  sections: ResumeSection[]
}
