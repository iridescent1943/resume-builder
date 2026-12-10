import { Bold, Italic, Link, List, ListOrdered, Underline } from 'lucide-react'
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { BULLETS, NUMBERINGS } from '../defaults'
import { htmlToLetter, letterListVars, letterToHtml } from '../templates/letterText'
import type { BulletStyle, NumberingStyle } from '../types'
import LinkDialog from './LinkDialog'
import ListStylePicker from './ListStylePicker'

/**
 * Edit letter 弹窗里的输入框：所见即所得，粗体、斜体、下划线、列表、链接直接显示效果，看不到 ** 、- 这些标记。
 * 圆点列表的符号、编号列表的样式（1. / a. / A. / i. / I.）在工具栏里选（和简历 Details 的 Bullet 选择一样），整封信都用它。
 * 内容仍然存成纯文本格式（见 templates/letterText.tsx）：打开时 letterToHtml 转成 HTML，每次输入用 htmlToLetter 转回去。
 * 回车开始新段落，Shift+回车段内换行；列表里回车续下一项，空项再按回车结束列表（浏览器自带的行为）。
 * 快捷键：⌘/Ctrl+B 粗体、⌘/Ctrl+I 斜体、⌘/Ctrl+U 下划线、⌘/Ctrl+K 链接
 */

type Tool = 'bold' | 'italic' | 'underline' | 'insertUnorderedList' | 'insertOrderedList' | 'link'

/** 快捷键提示里的修饰键：Mac 上是 ⌘，其他系统是 Ctrl */
const MOD_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

const run = (cmd: string, arg?: string) => document.execCommand(cmd, false, arg)

/** 光标 / 选区所在的链接 */
function linkAtSelection(root: HTMLElement): HTMLAnchorElement | null {
  const node = window.getSelection()?.anchorNode
  const el = node instanceof HTMLElement ? node : node?.parentElement
  const a = el?.closest('a')
  return a && root.contains(a) ? a : null
}

export default function LetterRichInput({
  value,
  onChange,
  bullet,
  onBulletChange,
  numbering,
  onNumberingChange,
  className,
  autoFocus,
  labelledBy,
}: {
  value: string
  onChange: (v: string) => void
  bullet: BulletStyle | undefined
  onBulletChange: (b: BulletStyle) => void
  numbering: NumberingStyle | undefined
  onNumberingChange: (n: NumberingStyle) => void
  className?: string
  autoFocus?: boolean
  labelledBy?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  // 工具栏按钮的选中状态（光标在粗体里，B 就高亮）
  const [active, setActive] = useState<Set<Tool>>(new Set())

  // 只在挂载时写入初始内容；之后由浏览器管理编辑框，不再从 value 回写（否则光标会跳）
  const initial = useRef(value)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = letterToHtml(initial.current)
    // 段落用 <p>，加粗用 <b> 而不是 style
    run('defaultParagraphSeparator', 'p')
    run('styleWithCSS', 'false')
    if (autoFocus) {
      el.focus()
      // 光标放到最后
      const range = document.createRange()
      range.selectNodeContents(el)
      range.collapse(false)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    }
  }, [autoFocus])

  useEffect(() => {
    const update = () => {
      const el = ref.current
      if (!el || !el.contains(window.getSelection()?.anchorNode ?? null)) return
      const next = new Set<Tool>()
      for (const t of ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'] as const) {
        if (document.queryCommandState(t)) next.add(t)
      }
      if (linkAtSelection(el)) next.add('link')
      setActive(next)
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  const emit = () => {
    if (ref.current) onChange(htmlToLetter(ref.current))
  }

  // 插入链接弹窗：打开时记下编辑框里的选区（焦点进弹窗后选区会丢），关闭后放回去
  const [linkAt, setLinkAt] = useState<Range | null>(null)

  /** 选中的文字，放进链接弹窗的 Text 一栏：换行、多余空格合成一个空格 */
  const selectedText = (range: Range) => range.toString().replace(/\s+/g, ' ').trim()

  const restoreSelection = (range: Range) => {
    ref.current?.focus()
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }

  /**
   * 弹窗里点 Add link：插入显示 Text 的链接（Text 没填就显示网址本身），选中的文字被它替换。
   * Text 和选中的文字一样（没改过）就直接把选中的文字变成链接，里面的粗体、斜体等格式保留
   */
  const insertLink = (href: string, text: string, icon: boolean) => {
    const range = linkAt
    setLinkAt(null)
    const el = ref.current
    if (!range || !el) return
    restoreSelection(range)
    if (!range.collapsed && text === selectedText(range)) {
      run('createLink', href)
      // createLink 没法带属性：选区里刚建好的链接再补上 data-icon（显示链接图标）
      const sel = window.getSelection()
      if (icon && sel?.rangeCount) {
        const r = sel.getRangeAt(0)
        el.querySelectorAll('a').forEach((a) => {
          if (r.intersectsNode(a) && a.getAttribute('href') === href) a.setAttribute('data-icon', '')
        })
      }
    } else {
      const link = document.createElement('a')
      link.href = href
      link.textContent = text || href
      if (icon) link.setAttribute('data-icon', '')
      run('insertHTML', link.outerHTML)
    }
    emit()
  }

  const cancelLink = () => {
    const range = linkAt
    setLinkAt(null)
    if (range) restoreSelection(range)
  }

  /** 链接：光标在链接里就取消链接；否则打开插入链接的弹窗 */
  const toggleLink = () => {
    const el = ref.current
    if (!el) return
    const a = linkAtSelection(el)
    if (a) {
      const range = document.createRange()
      range.selectNodeContents(a)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      run('unlink')
      emit()
      return
    }
    const sel = window.getSelection()
    if (sel?.rangeCount && el.contains(sel.anchorNode)) setLinkAt(sel.getRangeAt(0).cloneRange())
    else {
      // 光标不在编辑框里：链接放到最后
      const range = document.createRange()
      range.selectNodeContents(el)
      range.collapse(false)
      setLinkAt(range)
    }
  }

  const apply = (t: Tool) => {
    ref.current?.focus()
    if (t === 'link') return toggleLink()
    run(t)
    emit()
  }

  /** 选了列表样式后：光标不在这种列表里，就把这几行变成这种列表 */
  const ensureList = (t: 'insertUnorderedList' | 'insertOrderedList') => {
    ref.current?.focus()
    if (!document.queryCommandState(t)) apply(t)
  }

  /**
   * 编辑框里点链接只会放光标（方便改文字），⌘ / Ctrl + 点击才在新标签页打开。
   * 鼠标移到链接上时提示网址和打开方式（title 只在编辑时临时加，保存的内容里没有）
   */
  const linkFromEvent = (ev: MouseEvent<HTMLDivElement>) => {
    const a = (ev.target as HTMLElement).closest('a')
    return a && ev.currentTarget.contains(a) ? a : null
  }
  const onClick = (ev: MouseEvent<HTMLDivElement>) => {
    const a = linkFromEvent(ev)
    if (!a || !(ev.metaKey || ev.ctrlKey)) return
    ev.preventDefault()
    window.open(a.href, '_blank', 'noopener,noreferrer')
  }
  const onMouseOver = (ev: MouseEvent<HTMLDivElement>) => {
    const a = linkFromEvent(ev)
    if (a) a.title = `${a.getAttribute('href') ?? ''}\n${MOD_KEY}+click to open`
  }

  const onKeyDown = (ev: KeyboardEvent<HTMLDivElement>) => {
    if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey) {
      const k = ev.key.toLowerCase()
      const t: Tool | undefined = k === 'b' ? 'bold' : k === 'i' ? 'italic' : k === 'u' ? 'underline' : k === 'k' ? 'link' : undefined
      if (t) {
        ev.preventDefault()
        apply(t)
      }
    }
  }

  /** 粘贴：不带别处的字体、颜色，只保留文字；文字里的 **粗体**、- 列表 这些写法照样识别 */
  const onPaste = (ev: ClipboardEvent<HTMLDivElement>) => {
    ev.preventDefault()
    const text = ev.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n')
    if (!text) return
    // 单行就当普通文字插进当前段落；多行按段落、列表转换
    if (!text.includes('\n')) run('insertText', text)
    else run('insertHTML', letterToHtml(text))
    emit()
  }

  const tools: { id: Tool; label: string; keys?: string; icon: ReactNode }[] = [
    { id: 'bold', label: 'Bold', keys: '⌘B', icon: <Bold size={15} /> },
    { id: 'italic', label: 'Italic', keys: '⌘I', icon: <Italic size={15} /> },
    { id: 'underline', label: 'Underline', keys: '⌘U', icon: <Underline size={15} /> },
    // 圆点列表、编号列表：渲染成 ListStylePicker（点开选样式），见下面
    { id: 'insertUnorderedList', label: 'Bulleted list', icon: null },
    { id: 'insertOrderedList', label: 'Numbered list', icon: null },
    { id: 'link', label: 'Link', keys: '⌘K', icon: <Link size={15} /> },
  ]

  return (
    <div className="letter-editor">
      <div className="format-bar" role="toolbar" aria-label="Formatting">
        {tools.map((t) =>
          t.id === 'insertUnorderedList' ? (
            // 圆点列表按钮：点开选符号（整封信的圆点列表都用它）；光标不在圆点列表里时，选了顺便把这几行变成圆点列表
            <ListStylePicker
              key={t.id}
              variant="toolbar"
              icon={List}
              label={t.label}
              options={BULLETS}
              hint="Applies to all bulleted lists"
              value={bullet ?? 'dot'}
              active={active.has(t.id)}
              onChange={(b) => {
                onBulletChange(b)
                ensureList('insertUnorderedList')
              }}
              onRemove={active.has(t.id) ? () => apply(t.id) : undefined}
            />
          ) : t.id === 'insertOrderedList' ? (
            // 编号列表按钮：一样，点开选编号样式（1. / a. / A. / i. / I.）
            <ListStylePicker
              key={t.id}
              variant="toolbar"
              icon={ListOrdered}
              label={t.label}
              options={NUMBERINGS}
              hint="Applies to all numbered lists"
              value={numbering ?? 'decimal'}
              active={active.has(t.id)}
              onChange={(n) => {
                onNumberingChange(n)
                ensureList('insertOrderedList')
              }}
              onRemove={active.has(t.id) ? () => apply(t.id) : undefined}
            />
          ) : (
            <button
              key={t.id}
              type="button"
              className={`icon-btn${active.has(t.id) ? ' active' : ''}`}
              title={t.keys ? `${t.label} (${t.keys})` : t.label}
              aria-label={t.label}
              aria-pressed={active.has(t.id)}
              // 按下时不让编辑框失去焦点，选区保持不变
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(t.id)}
            >
              {t.icon}
            </button>
          ),
        )}
      </div>
      <div
        ref={ref}
        className={`letter-rich ${className ?? ''}`}
        role="textbox"
        aria-multiline
        aria-labelledby={labelledBy}
        style={letterListVars(bullet, numbering)}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onInput={emit}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onClick={onClick}
        onMouseOver={onMouseOver}
      />
      <p className="format-hint">Shift+Enter for a new line without spacing</p>
      {linkAt && <LinkDialog initialText={selectedText(linkAt)} onSubmit={insertLink} onCancel={cancelLink} />}
    </div>
  )
}
