import type { ReactNode } from 'react'
import { richText } from './richText'

/**
 * 求职信正文的格式：用简单的 Markdown 写法存成纯文本（编辑弹窗的格式按钮会帮忙插入这些标记）
 *   **粗体**   *斜体*   ***粗斜体***   [链接文字](网址)
 *   - 开头的行是圆点列表，1. 开头的行是编号列表
 * 空一行开始新段落；段内单个换行原样保留
 */

const INLINE = /\*\*\*(?!\s)(.+?)(?<!\s)\*\*\*|\*\*(?!\s)(.+?)(?<!\s)\*\*|\*(?![\s*])(.+?)(?<![\s*])\*/g

function inline(text: string, key = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(...wrap(richText(text.slice(last, m.index))))
    const k = `${key}-${m.index}`
    // 粗体里可以再有斜体（反过来也行），递归处理
    if (m[1] !== undefined) out.push(<strong key={k}><em>{inline(m[1], k)}</em></strong>)
    else if (m[2] !== undefined) out.push(<strong key={k}>{inline(m[2], k)}</strong>)
    else out.push(<em key={k}>{inline(m[3], k)}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(...wrap(richText(text.slice(last))))
  return out
}
const wrap = (n: ReactNode): ReactNode[] => (Array.isArray(n) ? n : [n])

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

export function LetterBody({ text, className }: { text: string; className?: string }) {
  const blocks = text.split(/\n\s*\n/).filter((b) => b.trim())
  return (
    <div className={className}>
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
