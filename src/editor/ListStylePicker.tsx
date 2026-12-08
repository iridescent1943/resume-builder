import { List, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

export interface ListStyleOption<T extends string> {
  value: T
  /** 菜单和按钮上显示的符号（如 “•”、“a.”）；空 = 没有符号 */
  symbol: string
  label: string
}

/**
 * 列表符号选择，点开是一列选项，当前用的那个高亮。
 * 菜单用 position: fixed 按按钮位置摆放，不会被编辑弹窗的滚动区裁掉；下方放不下时往上弹。
 * - 简历 Details 的要点符号（放在 Details 标签右边）：小按钮，列表图标 + 当前符号（None 没有符号就只有图标），
 *   名字只在菜单里显示；每个条目单独设置，只改正在编辑的这一条。
 * - 求职信 Edit letter 工具栏里的圆点列表、编号列表按钮：只有图标，点开选圆点符号 / 编号样式，整封信都用它。
 */
export default function ListStylePicker<T extends string>({
  value,
  options,
  onChange,
  hint = 'Applies to this item',
  variant = 'field',
  icon: Icon = List,
  label = 'Bullet style',
  active = false,
  onRemove,
}: {
  value: T
  options: ListStyleOption<T>[]
  onChange: (v: T) => void
  /** 菜单顶上的小字说明 */
  hint?: string
  /** field：表单标签旁的小按钮（列表图标 + 当前符号）；toolbar：格式工具栏里的图标按钮（只有列表图标，和旁边的按钮一样） */
  variant?: 'field' | 'toolbar'
  /** 按钮上的图标 */
  icon?: LucideIcon
  /** 按钮的名字（悬停提示、读屏） */
  label?: string
  /** toolbar：光标在这种列表里时高亮 */
  active?: boolean
  /** toolbar：传了就在菜单最后加一项 Remove list */
  onRemove?: () => void
}) {
  // null = 菜单关着；否则是菜单的位置
  const [pos, setPos] = useState<CSSProperties | null>(null)
  const open = pos !== null
  const rootRef = useRef<HTMLSpanElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)

  const toggle = () => {
    if (open) return setPos(null)
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const MENU_H = 60 + options.length * 30 // 菜单大致高度（提示 + 选项）
    const right = window.innerWidth - r.right
    const below = window.innerHeight - r.bottom
    setPos(below < MENU_H && r.top > below ? { right, bottom: window.innerHeight - r.top + 4 } : { right, top: r.bottom + 4 })
  }

  // 点菜单外面、按 Esc、或滚动 / 改窗口大小（菜单会和按钮错位）时关闭
  useEffect(() => {
    if (!open) return
    const close = () => setPos(null)
    const onDown = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && close()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (e.preventDefault(), close()) // 只关菜单，不关整个编辑弹窗
    const onScroll = (e: Event) => !rootRef.current?.contains(e.target as Node) && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const current = options.find((o) => o.value === value) ?? options[0]
  return (
    <span className="bullet-picker" ref={rootRef}>
      <button
        type="button"
        className={variant === 'toolbar' ? `icon-btn${active ? ' active' : ''}` : 'bullet-picker-btn'}
        title={label}
        aria-label={`${label}: ${current.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        ref={btnRef}
        // 按下时不让焦点离开原处（Edit letter 的编辑框里的选区要留着）
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
      >
        {variant === 'toolbar' ? (
          <Icon size={15} />
        ) : (
          <>
            <Icon size={12} />
            {current.symbol && <span className="bullet-picker-current">{current.symbol}</span>}
          </>
        )}
      </button>
      {open && (
        <div className="bullet-menu" role="menu" style={pos}>
          <div className="bullet-menu-hint">{hint}</div>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              className={o.value === value ? 'active' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(o.value)
                setPos(null)
              }}
            >
              <span className="bullet-menu-symbol">{o.symbol}</span>
              {o.label}
            </button>
          ))}
          {onRemove && (
            <button
              type="button"
              role="menuitem"
              className="bullet-menu-remove"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onRemove()
                setPos(null)
              }}
            >
              <span className="bullet-menu-symbol" />
              Remove list
            </button>
          )}
        </div>
      )}
    </span>
  )
}
