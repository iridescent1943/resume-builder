import { createElement, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, Ban, Eye, EyeOff, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { TextArea, TextInput } from '../components/fields'
import ConfirmDialog from '../components/ConfirmDialog'
import Select from '../components/Select'
import { BULLETS, newEntry, newListItem, newSection, resolveListLayout } from '../defaults'
import { DEFAULT_ICON, ICON_OPTIONS, showSectionIcon, suggestIcon } from '../icons'
import { useStore } from '../store'
import { resumeTemplates } from '../templates/registry'
import { useUi } from '../uiStore'
import type { ListLayout, ResumeSection, SectionKind } from '../types'
import LinksInput from './LinksInput'
import ListStylePicker from './ListStylePicker'
import ProfileEditor from './ProfileEditor'
import { SECTION_PLACEHOLDERS as PH, entryLabels } from '../sectionLabels'

const KIND_LABEL: Record<SectionKind, string> = {
  text: 'Paragraph',
  list: 'Simple list',
  detailed: 'Detailed list',
  entries: 'Dated items',
}

const KIND_OPTIONS = (Object.keys(KIND_LABEL) as SectionKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))

const LAYOUT_OPTIONS: { value: ListLayout; label: string }[] = [
  { value: 'inline', label: 'Side by side' },
  { value: 'lines', label: 'One per line' },
]

/**
 * 切换区块类型：三种内容（text / items / entries）是分开存的，切换不会丢数据，切回来原样还在（list 和 detailed 共用 items）；
 * 切到还没有内容的类型时补一条空白条目，方便直接填
 */
function kindPatch(s: ResumeSection, kind: SectionKind): Partial<ResumeSection> {
  const p: Partial<ResumeSection> = { kind }
  if ((kind === 'list' || kind === 'detailed') && !s.items?.length) p.items = [newListItem()]
  if (kind === 'entries' && !s.entries?.length) p.entries = [newEntry()]
  return p
}

/** 数组中把第 i 项和 i+d 项交换 */
function move<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}


/** 区块里的具体内容（段落 / 列表项 / 经历条目）。改动通过 patch 交给外面（编辑弹窗里的草稿） */
function SectionContent({ section, patch }: { section: ResumeSection; patch: (p: Partial<ResumeSection>) => void }) {
  if (section.kind === 'text') {
    return (
      <>
        <TextArea label="Details" className="details-input" placeholder={PH.paragraph} value={section.text} onChange={(text) => patch({ text })} />
      </>
    )
  }

  if (section.kind === 'list' || section.kind === 'detailed') {
    const items = section.items
    const setItem = (id: string, p: Partial<(typeof items)[number]>) =>
      patch({ items: items.map((x) => (x.id === id ? { ...x, ...p } : x)) })
    return (
      <>
        {items.map((it, i) => (
          <div className="item" key={it.id}>
            <div className="item-fields">
              <TextInput label="Label" optional="optional, bold" placeholder={PH.itemLabel} value={it.label} onChange={(label) => setItem(it.id, { label })} />
              {section.kind === 'detailed' && (
                <TextInput label="Sub label" optional="optional, italic" placeholder={PH.itemSublabel} value={it.sublabel ?? ''} onChange={(sublabel) => setItem(it.id, { sublabel })} />
              )}
              {section.kind === 'detailed' && (
                <LinksInput value={it.links ?? ''} onChange={(links) => setItem(it.id, { links })} />
              )}
              {section.kind === 'list' ? (
                <TextArea label="Details" className="details-input" placeholder={PH.itemText} value={it.text} onChange={(text) => setItem(it.id, { text })} />
              ) : (
                // Detailed list：和 Dated items 的 Details 一样，空一行分条，右边选要点符号
                <div className="field">
                  <div className="field-head">
                    <span>Details (blank line between items)</span>
                    <ListStylePicker options={BULLETS} value={it.bullet ?? 'none'} onChange={(bullet) => setItem(it.id, { bullet })} />
                  </div>
                  <textarea
                    className="details-input"
                    rows={3}
                    aria-label="Details (blank line between items)"
                    placeholder={PH.itemText}
                    value={it.text}
                    onChange={(ev) => setItem(it.id, { text: ev.target.value })}
                  />
                </div>
              )}
            </div>
            <ItemActions
              index={i}
              count={items.length}
              onUp={() => patch({ items: move(items, i, -1) })}
              onDown={() => patch({ items: move(items, i, 1) })}
              onDelete={() => patch({ items: items.filter((x) => x.id !== it.id) })}
            />
          </div>
        ))}
      </>
    )
  }

  const entries = section.entries
  const labels = entryLabels(section)
  const setEntry = (id: string, p: Partial<(typeof entries)[number]>) =>
    patch({ entries: entries.map((x) => (x.id === id ? { ...x, ...p } : x)) })
  return (
    <>
      {entries.map((e, i) => (
        <div className="item" key={e.id}>
          <div className="item-fields">
            {/* 开始 / 结束并排两个输入框 */}
            <div className="field-row">
              <TextInput label="From" optional={labels.startOptional} value={e.start} placeholder={PH.start} onChange={(start) => setEntry(e.id, { start })} />
              <TextInput label="To" value={e.end} placeholder={PH.end} onChange={(end) => setEntry(e.id, { end })} />
            </div>
            <TextInput label={labels.title} value={e.title} placeholder={labels.titlePh} onChange={(title) => setEntry(e.id, { title })} />
            <TextInput label={labels.subtitle} value={e.subtitle} placeholder={labels.subtitlePh} onChange={(subtitle) => setEntry(e.id, { subtitle })} />
            {/* 不用 <label> 包：里面有切换按钮，点按钮不应该跳到输入框 */}
            <div className="field">
              <div className="field-head">
                <span>Details (blank line between items)</span>
                <ListStylePicker options={BULLETS} value={e.bullet ?? 'none'} onChange={(bullet) => setEntry(e.id, { bullet })} />
              </div>
              <textarea
                className="details-input"
                rows={3}
                aria-label="Details (blank line between items)"
                placeholder={PH.itemText} // 和 Simple list 的 Details 同一个占位文字
                value={e.details}
                onChange={(ev) => setEntry(e.id, { details: ev.target.value })}
              />
            </div>
          </div>
          <ItemActions
            index={i}
            count={entries.length}
            onUp={() => patch({ entries: move(entries, i, -1) })}
            onDown={() => patch({ entries: move(entries, i, 1) })}
            onDelete={() => patch({ entries: entries.filter((x) => x.id !== e.id) })}
          />
        </div>
      ))}
    </>
  )
}

/** 小图标按钮：和区块图标一样用 Lucide 线条图标，无边框，悬停时出现浅灰底 */
function IconButton({
  icon,
  title,
  onClick,
  danger,
  disabled,
}: {
  icon: LucideIcon
  title: string
  onClick: () => void
  danger?: boolean
  /** 不能用时（如第一个不能再上移）变淡、不可点 */
  disabled?: boolean
}) {
  return (
    <button type="button" className={`icon-btn${danger ? ' danger' : ''}`} title={title} aria-label={title} onClick={onClick} disabled={disabled}>
      {createElement(icon, { size: 15, strokeWidth: 2 })}
    </button>
  )
}

function ItemActions({
  index,
  count,
  onUp,
  onDown,
  onDelete,
}: {
  index: number
  count: number
  onUp: () => void
  onDown: () => void
  onDelete: () => void
}) {
  return (
    <div className="item-actions">
      <IconButton icon={ArrowUp} title="Move up" onClick={onUp} disabled={index === 0} />
      <IconButton icon={ArrowDown} title="Move down" onClick={onDown} disabled={index === count - 1} />
      <IconButton icon={Trash2} title="Delete" onClick={onDelete} danger />
    </div>
  )
}

const useResumeTemplate = () => useStore((s) => resumeTemplates.find((t) => t.id === s.resume.templateId) ?? resumeTemplates[0])

const useSectionIcons = () => !!useResumeTemplate().sectionIcons

/** 和模版默认一致时不存 showIcon，换模版时跟随新模版的默认 */
function iconPatch(icon: string | null, templateDefault: boolean): Partial<ResumeSection> {
  const show = icon !== null
  return { ...(icon !== null && { icon }), showIcon: show === templateDefault ? undefined : show }
}

const NO_ICON_LABEL = 'None'

/** value 为 null = 不显示图标 */
function IconPicker({ value, onChange, hint }: { value: string | null; onChange: (icon: string | null) => void; hint?: string }) {
  const accent = useStore((s) => s.resume.style.color)
  const current = ICON_OPTIONS.find((o) => o.key === value)
  return (
    <div className="field">
      <span>
        Icon: <b>{value === null ? NO_ICON_LABEL : (current?.label ?? value)}</b>
        {hint && <em className="icon-hint"> {hint}</em>}
      </span>
      <div className="icon-picker" role="radiogroup" style={{ '--accent': accent } as CSSProperties}>
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          aria-label={NO_ICON_LABEL}
          title={NO_ICON_LABEL}
          className={`icon-none${value === null ? ' active' : ''}`}
          onClick={() => onChange(null)}
        >
          <Ban size={16} />
        </button>
        {ICON_OPTIONS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={key === value}
            aria-label={label}
            title={label}
            className={key === value ? 'active' : ''}
            onClick={() => onChange(key)}
          >
            <Icon size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}

function SegmentedField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const accent = useStore((s) => s.resume.style.color)
  return (
    <div className="field segmented-field">
      <span>{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label} style={{ '--accent': accent } as CSSProperties}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={o.value === value ? 'active' : ''}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * 区块编辑弹窗：内容多的区块在侧栏里展开不方便，所以放进一个大弹窗里编辑。
 * 和 Letter 弹窗一样改的是草稿：Save 才写进简历；Cancel、Esc 放弃修改（点遮罩不关闭，免得误点丢掉内容）。
 * 弹窗本身固定高度，中间内容区单独滚动，标题和底部按钮一直看得到
 */
function SectionEditDialog({ section, onClose }: { section: ResumeSection; onClose: () => void }) {
  const update = useStore((st) => st.updateSection)
  const ref = useRef<HTMLDialogElement>(null)
  // 打开时把当前区块复制一份当草稿（每次打开都重新挂载这个组件，见外面的 key）
  const [draft, setDraft] = useState(section)
  const sectionIcons = useSectionIcons()
  const tplLayout = useResumeTemplate().listLayout ?? 'lines'
  const patch = (p: Partial<ResumeSection>) => setDraft((d) => ({ ...d, ...p }))

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const save = () => {
    update(draft.id, draft)
    onClose()
  }

  // Add item 放在底部按钮栏（段落类型没有）；加完把内容区滚到最下面，新条目马上看得到
  const scrollRef = useRef<HTMLDivElement>(null)
  const addItem = () => {
    if (draft.kind === 'list') patch({ items: [...draft.items, newListItem()] })
    else if (draft.kind === 'detailed') patch({ items: [...draft.items, { ...newListItem(), bullet: draft.items.at(-1)?.bullet }] })
    else if (draft.kind === 'entries') patch({ entries: [...draft.entries, { ...newEntry(), bullet: draft.entries.at(-1)?.bullet }] })
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }))
  }

  return (
    <dialog
      ref={ref}
      className="modal section-modal"
      aria-labelledby="section-modal-title"
      onClose={onClose}
    >
      <div className="section-modal-inner">
        <h2 id="section-modal-title">Edit section</h2>
        <div className="section-modal-scroll" ref={scrollRef}>
          <div className="field-row">
            <TextInput label="Section name" placeholder={PH.name} value={draft.title} onChange={(title) => patch({ title })} />
            <Select label="Type" value={draft.kind} options={KIND_OPTIONS} onChange={(kind) => patch(kindPatch(draft, kind))} />
          </div>
          <IconPicker
            value={showSectionIcon(draft, sectionIcons) ? (draft.icon ?? DEFAULT_ICON) : null}
            onChange={(icon) => patch(iconPatch(icon, sectionIcons))}
          />
          {draft.kind === 'list' && (
            <SegmentedField
              label="Item layout"
              value={resolveListLayout(draft, tplLayout)}
              options={LAYOUT_OPTIONS}
              onChange={(v) => patch({ listLayout: v === tplLayout ? undefined : v })}
            />
          )}
          <SectionContent section={draft} patch={patch} />
        </div>
        {/* 底部一栏：左边 Add item，右边 Cancel / Save */}
        <div className="modal-actions">
          {draft.kind !== 'text' && (
            <button type="button" className="text-btn add-item-btn" onClick={addItem}>
              <Plus size={15} /> Add item
            </button>
          )}
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary" onClick={save}>
            Save
          </button>
        </div>
      </div>
    </dialog>
  )
}

/**
 * 侧栏里的一个区块：一行卡片，整行都可以拖动排序；单击打开编辑弹窗
 */
function SortableSection({
  section: s,
  index: i,
  onEdit,
  onDelete,
}: {
  section: ResumeSection
  index: number
  onEdit: () => void
  /** 点删除按钮：由外面弹出确认框 */
  onDelete: () => void
}) {
  const setSections = useStore((st) => st.setSections)
  const update = useStore((st) => st.updateSection)
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: s.id })

  return (
    <div
      ref={setNodeRef}
      className={`card section-row ${s.visible ? '' : 'hidden-section'} ${isDragging ? 'dragging' : ''}`}
      // 用 Translate 而不是 Transform：区块高度不同时不会被拉伸变形
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={`Edit ${s.title || PH.name}`}
      // 拖动松手后 dnd-kit 会拦下补发的 click，所以这里只会收到真正的单击
      onClick={onEdit}
      onKeyDown={(e) => {
        // 键盘：Enter / 空格打开编辑；Alt + ↑ / ↓ 移动
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onEdit()
        } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault()
          setSections((ss) => move(ss, i, e.key === 'ArrowUp' ? -1 : 1))
        }
      }}
    >
      <span className="section-title">{s.title || PH.name}</span>
      <span className="kind-badge">{KIND_LABEL[s.kind]}</span>
      {/* 按钮上按下鼠标不触发拖动，点按钮也不打开编辑 */}
      <span className="section-actions" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
        {/* 隐藏、删除；编辑不单独放按钮：单击整行就打开编辑弹窗（键盘：聚焦后按 Enter） */}
        <IconButton
          icon={s.visible ? Eye : EyeOff}
          title={s.visible ? 'Hide on resume' : 'Show on resume'}
          onClick={() => update(s.id, { visible: !s.visible })}
        />
        <IconButton icon={Trash2} title="Delete section" danger onClick={onDelete} />
      </span>
    </div>
  )
}

/** 区块编辑弹窗的挂载点（放在 App 上）：侧栏点区块行、预览里点铅笔都会设置 editingSectionId，这里打开对应区块的弹窗 */
export function SectionEditorHost() {
  const id = useUi((s) => s.editingSectionId)
  const editSection = useUi((s) => s.editSection)
  const section = useStore((s) => s.resume.data.sections.find((x) => x.id === id))
  // 每次打开都重新挂载，草稿从当前内容开始
  return section ? <SectionEditDialog key={section.id} section={section} onClose={() => editSection(null)} /> : null
}

export default function ResumeEditor() {
  const sections = useStore((s) => s.resume.data.sections)
  const setSections = useStore((s) => s.setSections)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newKind, setNewKind] = useState<SectionKind>('list')
  // undefined = 未选择（按模版默认），null = None
  const [newIcon, setNewIcon] = useState<string | null | undefined>(undefined)
  // 等待确认删除的区块（null = 没有弹窗）
  const [pendingDelete, setPendingDelete] = useState<ResumeSection | null>(null)
  // 正在编辑的区块（null = 编辑弹窗关着）
  const editSection = useUi((s) => s.editSection)
  const sectionIcons = useSectionIcons()
  const suggestedNewIcon = suggestIcon(newTitle, sections.map((s) => s.icon))
  const shownNewIcon = newIcon === undefined ? (sectionIcons ? suggestedNewIcon : null) : newIcon

  // 拖动排序（dnd-kit）：鼠标按下后移动 5px 才算开始拖，单击仍然是打开编辑；
  // 触屏要长按 200ms 才开始拖，不影响正常上下滑动页面
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    setSections((ss) =>
      arrayMove(
        ss,
        ss.findIndex((x) => x.id === active.id),
        ss.findIndex((x) => x.id === over.id),
      ),
    )
  }

  // 新建后直接打开它的编辑弹窗，接着填内容
  const addSection = () => {
    // 选了 None 也存推荐图标，换到带图标的模版时使用
    const sec = {
      ...newSection(newTitle.trim() || 'New Section', newKind, newIcon || suggestedNewIcon),
      ...iconPatch(shownNewIcon, sectionIcons),
    }
    setSections((ss) => [...ss, sec])
    closeDialog()
    editSection(sec.id)
  }

  const openDialog = () => dialogRef.current?.showModal()
  const closeDialog = () => {
    dialogRef.current?.close()
    setNewTitle('')
    setNewKind('list')
    setNewIcon(undefined)
  }

  return (
    <div className="panel">
      <ProfileEditor />

      {/* Sections 和 Personal info 同一级：只有标题，不加边框；下面每个区块是一行卡片，点开弹窗编辑 */}
      <div className="group">
        <h4 className="group-title">
          Sections <span className="group-hint">Click to edit, drag to reorder</span>
        </h4>

        {/* 拖动时其他区块实时让位（带动画），只能上下移动 */}
        <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis, restrictToParentElement]} onDragEnd={onDragEnd}>
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div>
              {sections.map((s, i) => (
                <SortableSection key={s.id} section={s} index={i} onEdit={() => editSection(s.id)} onDelete={() => setPendingDelete(s)} />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <button className="text-btn" onClick={openDialog}>
          <Plus size={15} /> Add section
        </button>
      </div>


      {/* 删除区块的确认弹窗 */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete section?"
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const id = pendingDelete?.id
          setSections((ss) => ss.filter((x) => x.id !== id))
          setPendingDelete(null)
        }}
      >
        <b>{pendingDelete?.title || PH.name}</b> and everything in it will be removed. This can't be undone.
      </ConfirmDialog>

      {/* 新建区块的弹窗：点 Cancel 或按 Esc 关闭（点遮罩不关闭） */}
      <dialog
        ref={dialogRef}
        className="modal"
        onClose={closeDialog}
      >
        <form
          className="modal-body"
          onSubmit={(e) => {
            e.preventDefault()
            addSection()
          }}
        >
          <h2>Add section</h2>
          <label className="field">
            <span>Title</span>
            <input autoFocus placeholder="e.g. Projects" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </label>
          <Select
            label="Type"
            value={newKind}
            options={KIND_OPTIONS}
            onChange={setNewKind}
          />
          <IconPicker
            value={shownNewIcon}
            onChange={setNewIcon}
            hint={newIcon === undefined && shownNewIcon !== null ? '(suggested from title)' : undefined}
          />
          <div className="modal-actions">
            <button type="button" onClick={closeDialog}>Cancel</button>
            <button type="submit" className="primary">Add section</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
