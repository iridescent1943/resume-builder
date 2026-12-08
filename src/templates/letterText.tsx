import type { CSSProperties, ReactNode } from 'react'
import { bulletSymbol } from '../defaults'
import type { BulletStyle, NumberingStyle } from '../types'
import { LINK, LinkIcon, linkParts } from './richText'

/**
 * 求职信正文的格式：用简单的 Markdown 写法存成纯文本（编辑弹窗是所见即所得的，保存时由 htmlToLetter 转成这些标记）
 *   **粗体**   *斜体*   ***粗斜体***   __下划线__   [链接文字](网址)   [链接文字](网址 "icon")（前面带链接图标）
 *   链接文字里也可以有粗体、斜体等
 *   - 开头的行是圆点列表，1. 开头的行是编号列表
 * 空一行开始新段落；段内单个换行原样保留
 */

const INLINE = /\*\*\*(?!\s)(.+?)(?<!\s)\*\*\*|\*\*(?!\s)(.+?)(?<!\s)\*\*|\*(?![\s*])(.+?)(?<![\s*])\*|__(?![\s_])(.+?)(?<![\s_])__/g

/** 行内格式解析成树：预览（React）和编辑框（HTML）共用 */
type Inline =
  | string
  | { t: 'b' | 'i' | 'u' | 'bi'; c: Inline[] }
  | { t: 'a'; href: string; icon: boolean; c: Inline[] }

/**
 * 从左往右找最先出现的粗体 / 斜体 / 下划线标记或链接，递归解析里面的内容。
 * 链接先出现时整个链接是一块（文字里的 **粗体** 留在链接里）；粗体先出现时链接在粗体里面
 */
function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  let pos = 0
  while (pos < text.length) {
    const fmtRe = new RegExp(INLINE.source, 'g')
    const linkRe = new RegExp(LINK.source, 'g')
    fmtRe.lastIndex = linkRe.lastIndex = pos
    const f = fmtRe.exec(text)
    const l = linkRe.exec(text)
    const m = l && (!f || l.index <= f.index) ? l : f
    if (!m) break
    if (m.index > pos) out.push(text.slice(pos, m.index))
    if (m === l) {
      const { text: label, href, icon } = linkParts(l)
      // 不安全的网址（如 javascript:）原样当文字
      out.push(href ? { t: 'a', href, icon, c: parseInline(label) } : l[0])
    } else if (m[1] !== undefined) out.push({ t: 'bi', c: parseInline(m[1]) })
    else if (m[2] !== undefined) out.push({ t: 'b', c: parseInline(m[2]) })
    else if (m[3] !== undefined) out.push({ t: 'i', c: parseInline(m[3]) })
    else out.push({ t: 'u', c: parseInline(m[4]) })
    pos = m.index + m[0].length
  }
  if (pos < text.length) out.push(text.slice(pos))
  return out
}

function renderInline(nodes: Inline[], key = 'i'): ReactNode[] {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return n
    const k = `${key}-${i}`
    const c = renderInline(n.c, k)
    if (n.t === 'a')
      return (
        <a key={k} className="doc-link" href={n.href} target="_blank" rel="noopener noreferrer">
          {n.icon && <LinkIcon />}
          {c}
        </a>
      )
    if (n.t === 'bi') return <strong key={k}><em>{c}</em></strong>
    if (n.t === 'b') return <strong key={k}>{c}</strong>
    if (n.t === 'i') return <em key={k}>{c}</em>
    return <u key={k}>{c}</u>
  })
}

const inline = (text: string, key?: string) => renderInline(parseInline(text), key)

const BULLET = /^\s*[-•]\s+/
const NUMBER = /^\s*\d+[.)]\s+/

type Run = { kind: 'p' | 'ul' | 'ol'; lines: string[] }

/** 一个段落里：连续的列表行合成一个列表，其余连续的行合成一段文字 */
function runs(block: string): Run[] {
  const out: Run[] = []
  for (const line of block.split('\n')) {
    const kind = BULLET.test(line) ? 'ul' : NUMBER.test(line) ? 'ol' : 'p'
    const text = kind === 'ul' ? line.replace(BULLET, '') : kind === 'ol' ? line.replace(NUMBER, '') : line
    const prev = out[out.length - 1]
    if (prev?.kind === kind) prev.lines.push(text)
    else out.push({ kind, lines: [text] })
  }
  return out
}

/**
 * 列表样式的 CSS 变量：--bullet 是圆点列表的 list-style-type（字符串符号或 none，没设过 = 圆点）；
 * --numbering 是编号列表的 list-style-type（没设过 = 1. 2. 3.），罗马数字更宽，缩进多留一点
 */
export const letterListVars = (b: BulletStyle | undefined, n: NumberingStyle | undefined): CSSProperties => {
  const sym = bulletSymbol(b ?? 'dot')
  const numbering = n ?? 'decimal'
  return {
    '--bullet': sym ? `"${sym} "` : 'none',
    '--bullet-indent': sym ? '5mm' : '0',
    '--numbering': numbering,
    '--numbering-indent': numbering.endsWith('roman') ? '7mm' : '5mm',
  } as CSSProperties
}

export function LetterBody({
  text,
  bullet,
  numbering,
  className,
}: {
  text: string
  bullet?: BulletStyle
  numbering?: NumberingStyle
  className?: string
}) {
  const blocks = text.split(/\n\s*\n/).filter((b) => b.trim())
  return (
    <div className={className} style={letterListVars(bullet, numbering)}>
      {blocks.map((b, i) => (
        <div key={i} className="letter-block">
          {runs(b).map((r, j) => {
            const key = `${i}-${j}`
            if (r.kind === 'p') return <p key={key}>{inline(r.lines.join('\n'), key)}</p>
            const List = r.kind
            return (
              <List key={key}>
                {r.lines.map((l, n) => (
                  <li key={n}>{inline(l, `${key}-${n}`)}</li>
                ))}
              </List>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/* ---------- 编辑弹窗（editor/LetterRichInput.tsx）用：纯文本格式 ⇄ 可编辑的 HTML ---------- */

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function htmlInline(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      if (typeof n === 'string') return esc(n)
      const c = htmlInline(n.c)
      if (n.t === 'a') return `<a href="${esc(n.href)}"${n.icon ? ' data-icon=""' : ''}>${c}</a>`
      if (n.t === 'bi') return `<b><i>${c}</i></b>`
      return `<${n.t}>${c}</${n.t}>`
    })
    .join('')
}

const inlineHtml = (text: string) => htmlInline(parseInline(text))

/** 纯文本 → 编辑框里的 HTML：每段一个 <p>（段内换行用 <br>），列表是 <ul> / <ol> */
export function letterToHtml(text: string): string {
  const blocks = text.split(/\n\s*\n/).filter((b) => b.trim())
  const html = blocks
    .flatMap((b) =>
      runs(b).map((r) =>
        r.kind === 'p'
          ? `<p>${r.lines.map(inlineHtml).join('<br>')}</p>`
          : `<${r.kind}>${r.lines.map((l) => `<li>${inlineHtml(l) || '<br>'}</li>`).join('')}</${r.kind}>`,
      ),
    )
    .join('')
  return html || '<p><br></p>'
}

const BLOCK = new Set(['P', 'DIV', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE'])

/** 加粗 / 斜体标记：首尾空格放在标记外面（"**word **" 不算粗体），空的不加；跨了换行就每行分别加 */
function mark(inner: string, m: string): string {
  if (inner.includes('\n')) return inner.split('\n').map((l) => mark(l, m)).join('\n')
  const t = inner.trim()
  if (!t) return inner
  const lead = inner.slice(0, inner.length - inner.trimStart().length)
  const trail = inner.slice(inner.trimEnd().length)
  return lead + m + t + m + trail
}

/** 行内内容 → 纯文本：<b>/<strong> → **，<i>/<em> → *，<u> → __，<a> → [文字](网址)（带图标的加 "icon"），<br> → 换行 */
function inlineText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/\u00a0/g, ' ')
  if (!(node instanceof HTMLElement)) return ''
  if (node.tagName === 'BR') return '\n'
  const inner = Array.from(node.childNodes).map(inlineText).join('')
  const st = node.style
  const bold = node.tagName === 'B' || node.tagName === 'STRONG' || st.fontWeight === 'bold' || Number(st.fontWeight) >= 600
  const italic = node.tagName === 'I' || node.tagName === 'EM' || st.fontStyle === 'italic'
  const underline = node.tagName === 'U' || /underline/.test(st.textDecoration || st.textDecorationLine)
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') ?? ''
    const label = inner.replace(/\s*\n\s*/g, ' ')
    // 勾了“显示链接图标”的链接带 data-icon，存成 [文字](网址 "icon")
    const icon = node.hasAttribute('data-icon') ? ' "icon"' : ''
    return href && label.trim() ? `[${label.trim()}](${href}${icon})` : inner
  }
  let out = inner
  if (underline) out = mark(out, '__')
  if (italic) out = mark(out, '*')
  if (bold) out = mark(out, '**')
  return out
}

/** 编辑框里的 HTML → 纯文本格式。段落之间空一行；列表紧跟在前面那段后面（和模板里的排法一致） */
export function htmlToLetter(root: HTMLElement): string {
  const parts: { kind: 'p' | 'list'; text: string }[] = []
  let inline: Node[] = []
  const flushInline = () => {
    const t = inline.map(inlineText).join('')
    inline = []
    if (t.trim()) parts.push({ kind: 'p', text: t })
  }
  const listLines = (list: HTMLElement, ordered: boolean): string[] => {
    const lines: string[] = []
    let n = 0
    for (const li of Array.from(list.children)) {
      const own = Array.from(li.childNodes).filter((c) => !(c instanceof HTMLElement && (c.tagName === 'UL' || c.tagName === 'OL')))
      const text = own.map(inlineText).join('').replace(/\s*\n\s*/g, ' ').trim()
      if (text) lines.push(`${ordered ? `${++n}.` : '-'} ${text}`)
      // 嵌套的列表拉平成同一级
      for (const sub of Array.from(li.children)) {
        if (sub.tagName === 'UL' || sub.tagName === 'OL') lines.push(...listLines(sub as HTMLElement, sub.tagName === 'OL'))
      }
    }
    return lines
  }
  const walk = (parent: Node) => {
    for (const node of Array.from(parent.childNodes)) {
      if (node instanceof HTMLElement && BLOCK.has(node.tagName)) {
        flushInline()
        if (node.tagName === 'UL' || node.tagName === 'OL') {
          const lines = listLines(node, node.tagName === 'OL')
          if (lines.length) parts.push({ kind: 'list', text: lines.join('\n') })
        } else if (Array.from(node.children).some((c) => BLOCK.has(c.tagName))) {
          walk(node)
        } else {
          inline = [node]
          flushInline()
        }
      } else {
        inline.push(node)
      }
    }
  }
  walk(root)
  flushInline()
  return parts
    .map((p, i) => {
      // 段尾多余的换行（浏览器留的占位 <br>）去掉；相邻两个粗体 **a****b**、下划线 __a____b__ 合成一个
      const text = p.text.replace(/\n+$/, '').replace(/\*\*\*\*|____/g, '')
      if (i === 0) return text
      return (p.kind === 'list' ? '\n' : '\n\n') + text
    })
    .join('')
}
