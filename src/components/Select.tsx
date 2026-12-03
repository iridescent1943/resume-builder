import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'

export interface SelectOption<T extends string> {
  value: T
  label: string
  /** 选项自己的样式，比如字体列表里每项用对应字体显示 */
  style?: CSSProperties
}

/**
 * 自定义下拉框：代替浏览器原生 <select>。
 * 原生下拉在 macOS 上是蓝色高亮、而且会盖在输入框上；这里改成在输入框正下方展开，高亮用界面绿色。
 * 键盘：↑ ↓ 移动，Enter / 空格 选中，Esc 关闭。
 */
export default function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: SelectOption<T>[]
  onChange: (value: T) => void
}) {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0) // 键盘高亮的是第几项
  const current = options.find((o) => o.value === value) ?? options[0]

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const choose = (v: T) => {
    onChange(v)
    setOpen(false)
  }

  // 点下拉框以外的地方就收起
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // 键盘移动时，让高亮项保持在可见范围内
  useEffect(() => {
    if (open) document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, id])

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openList()
      }
      return
    }
    if (e.key === 'ArrowDown') setActive((i) => Math.min(options.length - 1, i + 1))
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1))
    else if (e.key === 'Enter' || e.key === ' ') choose(options[active].value)
    else if (e.key === 'Escape') setOpen(false) // 在弹窗里时只收起下拉，不关闭弹窗
    else if (e.key === 'Tab') return setOpen(false)
    else return
    e.preventDefault()
  }

  return (
    <div className="field select" ref={rootRef}>
      <span id={`${id}-label`}>{label}</span>
      <button
        type="button"
        className={`select-trigger${open ? ' open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label`}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        <span style={current?.style}>{current?.label}</span>
        <ChevronDown size={16} className="select-arrow" />
      </button>
      {open && (
        <ul className="select-list" role="listbox" id={`${id}-list`} aria-labelledby={`${id}-label`}>
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={i === active ? 'active' : ''}
              style={o.style}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()} // 不让按钮失去焦点
              onClick={() => choose(o.value)}
            >
              {o.label}
              {o.value === value && <Check size={15} className="select-check" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
