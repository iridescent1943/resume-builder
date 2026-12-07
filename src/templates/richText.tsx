import type { ReactNode } from 'react'

/**
 * 简历文字里的链接：用 Markdown 写法 [显示的文字](网址)，如 [Live demo](https://example.com)；
 * 也认 [显示的文字][网址]（方括号里要像网址：带 . 或 : ，免得把普通的 [a][b] 当成链接）。
 * 简历上只显示 “Live demo”，可以点击；Download PDF（浏览器打印成 PDF）后链接也还能点。
 * 网址没写 http(s):// 时自动补上 https://；只认 http / https / mailto，其他（如 javascript:）原样当文字显示
 */
const LINK = /\[([^\]\n]+)\](?:\(([^)\s]+)\)|\[([^\]\s]*[.:][^\]\s]*)\])/g

function safeHref(url: string): string | null {
  const href = /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`
  return /^(https?:|mailto:)/i.test(href) ? href : null
}

export function richText(text: string): ReactNode {
  if (!text.includes('](') && !text.includes('][')) return text
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LINK)) {
    const href = safeHref(m[2] ?? m[3])
    if (!href) continue
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <a key={m.index} className="doc-link" href={href} target="_blank" rel="noopener noreferrer">
        {m[1]}
      </a>,
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
