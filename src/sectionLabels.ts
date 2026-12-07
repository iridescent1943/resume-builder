import type { ResumeData, ResumeSection } from './types'

/**
 * 区块里各个输入框的占位文字，编辑区和预览共用。
 * 规则和个人信息一样：必填字段没填时，预览里用占位文字顶上；选填字段（编辑区标了 optional 的）留空就是留空
 */
export const SECTION_PLACEHOLDERS = {
  name: 'Section name',
  paragraph: 'Write a short paragraph',
  itemLabel: 'Label',
  itemSublabel: 'Sub label',
  links: 'Links',
  itemText: 'Item text',
  start: 'Month, Year',
  end: 'Month, Year or Present',
}

/**
 * 经历条目的字段名：数据里统一是 title / subtitle，编辑区按区块标题换成更贴切的说法
 * （如 Education → Qualification / Institution）。只改显示，不影响存储和模版。
 * 先看标题里的关键词；标题看不出来时，再看区块图标（毕业帽 / 公文包）
 */
export const ENTRY_LABELS = [
  {
    match: /\b(educat|stud(y|ies)|academ|qualif|school|universit|college|degree)/,
    icon: 'graduation',
    title: 'Qualification',
    subtitle: 'Institution',
    titlePh: 'Field of study',
    subtitlePh: 'Institution, City',
    startOptional: true, // 教育经历常常只写毕业年份
  },
  {
    match: /\b(experien|work\b|employ|career|jobs?\b|intern|position)/,
    icon: 'briefcase',
    title: 'Job title',
    subtitle: 'Company',
    titlePh: 'Job title',
    subtitlePh: 'Company, City',
    startOptional: false,
  },
]
const DEFAULT_ENTRY_LABELS = { title: 'Title', subtitle: 'Subtitle', titlePh: 'Title', subtitlePh: 'Additional info', startOptional: false }

export function entryLabels(section: ResumeSection) {
  const t = section.title.toLowerCase()
  return ENTRY_LABELS.find((l) => l.match.test(t)) ?? ENTRY_LABELS.find((l) => l.icon === section.icon) ?? DEFAULT_ENTRY_LABELS
}

/**
 * Projects 类区块（标题里有 project / portfolio，或用了 Projects 图标）：subtitle / Sub label 下面多一栏 Links。
 * 编辑区和模版都用它判断，区块改名不再是 Projects 时，Links 一起隐藏（数据保留，改回来还在）
 */
export const hasLinks = (section: ResumeSection) => /\b(project|portfolio)/.test(section.title.toLowerCase()) || section.icon === 'project'

/** Links 拆成一条条：和 Details 一样空一行分隔（只换一行也算分开），模版里排成一行，用圆点 “•” 隔开 */
export const linkItems = (links: string | undefined) =>
  (links ?? '')
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean)

/** 预览用：必填字段没填的，换成占位文字（不改存储的数据） */
export function withSectionPlaceholders(data: ResumeData): ResumeData {
  const PH = SECTION_PLACEHOLDERS
  return {
    ...data,
    sections: data.sections.map((sec) => {
      const labels = entryLabels(sec)
      return {
        ...sec,
        title: sec.title.trim() || PH.name,
        text: sec.text?.trim() ? sec.text : PH.paragraph,
        items: (sec.items ?? []).map((it) => ({ ...it, text: it.text.trim() ? it.text : PH.itemText })),
        entries: (sec.entries ?? []).map((e) => ({
          ...e,
          title: e.title.trim() || labels.titlePh,
          start: e.start.trim() || (labels.startOptional ? '' : PH.start),
          end: e.end.trim() || PH.end, // To 必填：没填时显示占位文字
          // 下面两项也补上，让预览看起来像一份完整的简历
          subtitle: e.subtitle.trim() || labels.subtitlePh,
          details: e.details.trim() ? e.details : PH.itemText, // 和 Bullet list 一样
        })),
      }
    }),
  }
}
