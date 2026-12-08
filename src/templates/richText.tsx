import { Link } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * 简历文字里的链接：用 Markdown 写法 [显示的文字](网址)，如 [Live demo](https://example.com)；
 * 也认 [显示的文字][网址]（方括号里要像网址：带 . 或 : ，免得把普通的 [a][b] 当成链接）。
 * 简历上只显示 “Live demo”，可以点击；Download PDF（浏览器打印成 PDF）后链接也还能点。
 * 网址没写 http(s):// 时自动补上 https://；只认 http / https / mailto，其他（如 javascript:）原样当文字显示。
 * 网址后面加 "icon"（[文字](网址 "icon")）：链接文字前面显示一个小链接图标（求职信 Add link 弹窗里勾选）
 */
export const LINK = /\[(?<text>[^\]\n]+)\](?:\((?<url>[^)\s]+)(?<icon> "icon")?\)|\[(?<alt>[^\]\s]*[.:][^\]\s]*)\])/g

/** LINK 匹配结果 → 链接文字、可以点的网址（不安全的为 null）、要不要图标 */
export function linkParts(m: RegExpMatchArray) {
  const g = m.groups ?? {}
  return { text: g.text, href: safeHref(g.url ?? g.alt), icon: !!g.icon }
}

/** 链接文字前面的小链接图标（和 Detailed list 的 Links 图标同一个样式） */
export const LinkIcon = () => <Link className="links-icon" aria-hidden />

export function safeHref(url: string): string | null {
  const href = /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`
  return /^(https?:|mailto:)/i.test(href) ? href : null
}

export function richText(text: string): ReactNode {
  if (!text.includes('](') && !text.includes('][')) return text
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LINK)) {
    const { text: label, href, icon } = linkParts(m)
    if (!href) continue
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <a key={m.index} className="doc-link" href={href} target="_blank" rel="noopener noreferrer">
        {icon && <LinkIcon />}
        {label}
      </a>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/**
 * 整段就是一个网址的字段（如 Profile 的 Website）：直接整段变成可点的链接，显示原文。
 * 也可以写成 [显示的文字](网址)，按 richText 处理；不像网址（没有 . 或 :）就当普通文字
 */
export function urlText(text: string): ReactNode {
  const t = text.trim()
  if (t.includes('](') || t.includes('][')) return richText(t)
  const href = /\s/.test(t) || !/[.:]/.test(t) ? null : safeHref(t)
  if (!href) return text
  return (
    <a className="doc-link url-link" href={href} target="_blank" rel="noopener noreferrer">
      {t}
    </a>
  )
}
