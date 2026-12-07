import { Bold, Italic, Link, List, ListOrdered } from 'lucide-react'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'

/**
 * 带格式工具栏的信件输入框。格式用 Markdown 写法存成纯文本（渲染见 templates/letterText.tsx）：
 *   **粗体**  *斜体*  [文字](网址)  - 圆点列表  1. 编号列表
 * 快捷键：⌘/Ctrl+B 粗体、⌘/Ctrl+I 斜体、⌘/Ctrl+K 链接；在列表行里按回车会自动续上下一项，空项再按回车结束列表
 */

const BULLET = /^(\s*)[-•]\s+/
const NUMBER = /^(\s*)(\d+)[.)]\s+/

/**
 * 用浏览器的 insertText 替换选中范围：这样 ⌘Z 撤销还能用，也会触发 onChange。
 * 个别浏览器不支持时退回 setRangeText，再手动通知 onChange
 */
function replaceRange(ta: HTMLTextAreaElement, start: number, end: number, text: string, onChange: (v: string) => void) {
  ta.focus()
  ta.setSelectionRange(start, end)
  if (!document.execCommand('insertText', false, text)) {
    ta.setRangeText(text, start, end, 'end')
    onChange(ta.value)
  }
}

export default function LetterTextarea({
  value,
  onChange,
  className,
  autoFocus,
  labelledBy,
}: {
  value: string
  onChange: (v: string) => void
  className?: string
  autoFocus?: boolean
  labelledBy?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  /** 粗体 / 斜体：选中的文字两边加上标记；已经有标记就去掉。没选中文字时插入一对标记，光标放在中间 */
  const toggleWrap = (mark: string) => {
    const ta = ref.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e, value: v } = ta
    const sel = v.slice(s, e)
    const n = mark.length
    // 标记在选区外面：**|text|**。粗体、斜体都用星号，按两边连着的星号数判断：
    // 1 或 3 个算有斜体，2 个以上算有粗体（*** 是粗斜体）
    let before = 0
    while (v[s - 1 - before] === '*') before++
    let after = 0
    while (v[e + after] === '*') after++
    const stars = Math.min(before, after)
    if (mark === '*' ? stars % 2 === 1 : stars >= 2) {
      replaceRange(ta, s - n, e + n, sel, onChange)
      ta.setSelectionRange(s - n, e - n)
      return
    }
    // 标记包含在选区里：|**text**|
    if (sel.length >= 2 * n && sel.startsWith(mark) && sel.endsWith(mark)) {
      replaceRange(ta, s, e, sel.slice(n, -n), onChange)
      ta.setSelectionRange(s, e - 2 * n)
      return
    }
    // 选区首尾的空格留在标记外面（"**word **" 不算粗体）
    const lead = sel.length - sel.trimStart().length
    const trail = sel.length - sel.trimEnd().length
    const inner = sel.trim()
    replaceRange(ta, s + lead, e - trail, mark + inner + mark, onChange)
    ta.setSelectionRange(s + lead + n, s + lead + n + inner.length)
  }

  /** 列表：把选中的每一行变成列表项；选中的行已经全是这种列表就去掉标记 */
  const toggleList = (ordered: boolean) => {
    const ta = ref.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e, value: v } = ta
    const start = v.lastIndexOf('\n', s - 1) + 1
    const endIdx = v.indexOf('\n', e)
    const end = endIdx === -1 ? v.length : endIdx
    const lines = v.slice(start, end).split('\n')
    const re = ordered ? NUMBER : BULLET
    const allListed = lines.every((l) => re.test(l))
    let i = 0
    const next = lines.map((l) => {
      const bare = l.replace(BULLET, '$1').replace(NUMBER, '$1')
      if (allListed) return bare
      if (!bare.trim()) return bare // 空行不加标记
      i += 1
      return (ordered ? `${i}. ` : '- ') + bare
    })
    const text = next.join('\n')
    replaceRange(ta, start, end, text, onChange)
    ta.setSelectionRange(start, start + text.length)
  }

  /** 链接：选中的文字当链接文字，选中网址部分等着粘贴；没选中就插入一个模板，选中 “link text” */
  const insertLink = () => {
    const ta = ref.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e, value: v } = ta
    const sel = v.slice(s, e)
    const label = sel || 'link text'
    const url = 'https://'
    replaceRange(ta, s, e, `[${label}](${url})`, onChange)
    if (sel) ta.setSelectionRange(s + label.length + 3, s + label.length + 3 + url.length)
    else ta.setSelectionRange(s + 1, s + 1 + label.length)
  }

  const onKeyDown = (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = ev.currentTarget
    if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey) {
      const k = ev.key.toLowerCase()
      if (k === 'b' || k === 'i' || k === 'k') {
        ev.preventDefault()
        if (k === 'b') toggleWrap('**')
        else if (k === 'i') toggleWrap('*')
        else insertLink()
      }
      return
    }
    // 列表里按回车：续上下一项；这一项是空的就结束列表
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing && ta.selectionStart === ta.selectionEnd) {
      const pos = ta.selectionStart
      const lineStart = ta.value.lastIndexOf('\n', pos - 1) + 1
      const line = ta.value.slice(lineStart, pos)
      const b = line.match(BULLET)
      const o = line.match(NUMBER)
      const m = b ?? o
      if (!m) return
      ev.preventDefault()
      if (!line.slice(m[0].length).trim()) {
        replaceRange(ta, lineStart, pos, '', onChange)
        return
      }
      const prefix = o ? `${o[1]}${Number(o[2]) + 1}. ` : m[0]
      replaceRange(ta, pos, pos, '\n' + prefix, onChange)
    }
  }

  const tools: { label: string; keys?: string; icon: ReactNode; run: () => void }[] = [
    { label: 'Bold', keys: '⌘B', icon: <Bold size={15} />, run: () => toggleWrap('**') },
    { label: 'Italic', keys: '⌘I', icon: <Italic size={15} />, run: () => toggleWrap('*') },
    { label: 'Bulleted list', icon: <List size={15} />, run: () => toggleList(false) },
    { label: 'Numbered list', icon: <ListOrdered size={15} />, run: () => toggleList(true) },
    { label: 'Link', keys: '⌘K', icon: <Link size={15} />, run: insertLink },
  ]

  return (
    <div className="letter-editor">
      <div className="format-bar" role="toolbar" aria-label="Formatting">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            className="icon-btn"
            title={t.keys ? `${t.label} (${t.keys})` : t.label}
            aria-label={t.label}
            // 按下时不让输入框失去焦点，选区保持不变
            onMouseDown={(e) => e.preventDefault()}
            onClick={t.run}
          >
            {t.icon}
          </button>
        ))}
      </div>
      <textarea
        ref={ref}
        className={className}
        aria-labelledby={labelledBy}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  )
}
