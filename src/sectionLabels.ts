import { LINK } from './templates/richText'
import type { ResumeData, ResumeSection } from './types'
import { normalizeUrl } from './url'

/**
 * 区块里各个输入框的占位文字，编辑区和预览共用。
 * 规则和个人信息一样：必填字段没填时，预览里用占位文字顶上；选填字段（编辑区标了 optional 的）留空就是留空
 */
export const SECTION_PLACEHOLDERS = {
  name: 'Section name',
  paragraph: 'Write a short paragraph',
  itemLabel: 'Label',
  itemSublabel: 'Sub label',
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
 * Links 拆成一条条：每条一行（旧数据空一行分隔也照样拆开），模版里排成一行，用圆点 “•” 隔开。
 * 每条一般是 [文字](网址) 或 [文字](网址 "icon")（编辑区的 Add link 弹窗生成，见 editor/LinksInput.tsx）
 */
export const linkItems = (links: string | undefined) =>
  (links ?? '')
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean)

export interface LinkItem {
  /** 显示的文字；空 = 显示网址本身 */
  text: string
  url: string
  icon: boolean
}

const WHOLE_LINK = new RegExp(`^(?:${LINK.source})$`)

/** 一条 Links 拆成文字、网址、要不要图标。整条不是 [文字](网址) 写法的旧数据：像网址就当网址，否则当文字 */
export function parseLinkItem(item: string): LinkItem {
  const m = item.trim().match(WHOLE_LINK)
  if (m?.groups) {
    const url = m.groups.url ?? m.groups.alt
    const text = m.groups.text === url ? '' : m.groups.text
    return { text, url, icon: !!m.groups.icon }
  }
  return normalizeUrl(item) ? { text: '', url: item.trim(), icon: false } : { text: item.trim(), url: '', icon: false }
}

/**
 * 文字、网址、图标 → 一条 Links：[文字](网址) 或 [文字](网址 "icon")。文字里不能有 ]、换行；网址里的 ) 转成 %29。
 * 没有网址的（旧数据里的普通文字）原样保留
 */
export function formatLinkItem({ text, url, icon }: LinkItem): string {
  if (!url) return text
  const href = url.replace(/\)/g, '%29')
  const label = (text || url).replace(/[\]\n]/g, ' ').trim()
  return `[${label}](${href}${icon ? ' "icon"' : ''})`
}

/**
 * 存储升级（版本 27）用：撤销版本 26 给每个条目第一个链接加的 "icon" 标记（简历的链接图标还是整组前面一个，由模板加）。
 * 版本 26 把原来的普通网址文字改成了 [网址](网址 "icon")，这种还原成原来的普通文字；其他链接只去掉 "icon"，内容不动
 */
export function removeLinkIcons(data: ResumeData | undefined) {
  for (const sec of data?.sections ?? []) {
    for (const it of sec.items ?? []) {
      if (!it.links?.includes(' "icon")')) continue
      it.links = it.links
        .split('\n')
        .map((line) => {
          const m = line.trim().match(/^\[([^\]\n]+)\]\(([^)\s]+) "icon"\)$/)
          if (m && m[1] === m[2]) return m[1]
          return line.replace(/ "icon"\)/g, ')')
        })
        .join('\n')
    }
  }
}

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
