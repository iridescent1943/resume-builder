import { createElement, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, type LucideIcon } from 'lucide-react'
import { TextArea, TextInput } from '../components/fields'
import Select from '../components/Select'
import { newEntry, newListItem, newSection } from '../defaults'
import { DEFAULT_ICON, ICON_OPTIONS, suggestIcon } from '../icons'
import { useStore } from '../store'
import type { ResumeSection, SectionKind } from '../types'
import ProfileEditor from './ProfileEditor'

const KIND_LABEL: Record<SectionKind, string> = {
  text: 'Paragraph',
  list: 'Bullet list',
  entries: 'Dated entries',
}

/** 数组中把第 i 项和 i+d 项交换 */
function move<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

function SectionContent({ section }: { section: ResumeSection }) {
  const update = useStore((s) => s.updateSection)
  const patch = (p: Partial<ResumeSection>) => update(section.id, p)

  if (section.kind === 'text') {
    return <TextArea label="Text" rows={5} value={section.text} onChange={(text) => patch({ text })} />
  }

  if (section.kind === 'list') {
    const items = section.items
    return (
      <>
        {items.map((it, i) => (
          <div className="item" key={it.id}>
            <div className="item-fields">
              <TextInput label="Label (optional, bold)" value={it.label} onChange={(label) => patch({ items: items.map((x) => (x.id === it.id ? { ...x, label } : x)) })} />
              <TextArea label="Text" rows={2} value={it.text} onChange={(text) => patch({ items: items.map((x) => (x.id === it.id ? { ...x, text } : x)) })} />
            </div>
            <ItemActions
              onUp={() => patch({ items: move(items, i, -1) })}
              onDown={() => patch({ items: move(items, i, 1) })}
              onDelete={() => patch({ items: items.filter((x) => x.id !== it.id) })}
            />
          </div>
        ))}
        <button className="text-btn" onClick={() => patch({ items: [...items, newListItem()] })}>
          <Plus size={15} /> Add item
        </button>
      </>
    )
  }

  const entries = section.entries
  const setEntry = (id: string, p: Partial<(typeof entries)[number]>) =>
    patch({ entries: entries.map((x) => (x.id === id ? { ...x, ...p } : x)) })
  return (
    <>
      {entries.map((e, i) => (
        <div className="item" key={e.id}>
          <div className="item-fields">
            <TextInput label="Date" value={e.date} placeholder="Apr 2024 – Now" onChange={(date) => setEntry(e.id, { date })} />
            <TextInput label="Title" value={e.title} onChange={(title) => setEntry(e.id, { title })} />
            <TextInput label="Subtitle" value={e.subtitle} placeholder="Organisation, City" onChange={(subtitle) => setEntry(e.id, { subtitle })} />
            <TextArea label="Details (one bullet per line)" rows={4} value={e.details} onChange={(details) => setEntry(e.id, { details })} />
          </div>
          <ItemActions
            onUp={() => patch({ entries: move(entries, i, -1) })}
            onDown={() => patch({ entries: move(entries, i, 1) })}
            onDelete={() => patch({ entries: entries.filter((x) => x.id !== e.id) })}
          />
        </div>
      ))}
      <button className="text-btn" onClick={() => patch({ entries: [...entries, newEntry()] })}>
        <Plus size={15} /> Add entry
      </button>
    </>
  )
}

/** 小图标按钮：和区块图标一样用 Lucide 线条图标，无边框，悬停时出现浅灰底 */
function IconButton({ icon, title, onClick, danger }: { icon: LucideIcon; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" className={`icon-btn${danger ? ' danger' : ''}`} title={title} aria-label={title} onClick={onClick}>
      {createElement(icon, { size: 15, strokeWidth: 2 })}
    </button>
  )
}

function ItemActions({ onUp, onDown, onDelete }: { onUp: () => void; onDown: () => void; onDelete: () => void }) {
  return (
    <div className="item-actions">
      <IconButton icon={ArrowUp} title="Move up" onClick={onUp} />
      <IconButton icon={ArrowDown} title="Move down" onClick={onDown} />
      <IconButton icon={Trash2} title="Delete" onClick={onDelete} danger />
    </div>
  )
}

function IconPicker({ value, onChange, hint }: { value: string; onChange: (icon: string) => void; hint?: string }) {
  const accent = useStore((s) => s.resume.style.color)
  const current = ICON_OPTIONS.find((o) => o.key === value)
  return (
    <div className="field">
      <span>
        Icon: <b>{current?.label ?? value}</b>
        {hint && <em className="icon-hint"> {hint}</em>}
      </span>
      <div className="icon-picker" role="radiogroup" style={{ '--accent': accent } as CSSProperties}>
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

export default function ResumeEditor() {
  const sections = useStore((s) => s.resume.data.sections)
  const setSections = useStore((s) => s.setSections)
  const update = useStore((s) => s.updateSection)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newKind, setNewKind] = useState<SectionKind>('entries')
  // null = 根据标题自动推荐；用户点选过之后就固定为选中的图标
  const [newIcon, setNewIcon] = useState<string | null>(null)
  const effectiveNewIcon = newIcon ?? suggestIcon(newTitle)

  const addSection = () => {
    setSections((ss) => [...ss, newSection(newTitle.trim() || 'New Section', newKind, effectiveNewIcon)])
    closeDialog()
  }

  const openDialog = () => dialogRef.current?.showModal()
  const closeDialog = () => {
    dialogRef.current?.close()
    setNewTitle('')
    setNewKind('entries')
    setNewIcon(null)
  }

  return (
    <div className="panel">
      <ProfileEditor />

      {/* Sections 和 Personal info 同一级：只有标题，不加边框；下面的各个区块才是可折叠的卡片 */}
      <div className="group">
        <h4 className="group-title">Sections</h4>

        {sections.map((s, i) => (
          <details className={`card ${s.visible ? '' : 'hidden-section'}`} key={s.id}>
            <summary>
              <span className="section-title">{s.title || 'Untitled'}</span>
              <span className="kind-badge">{KIND_LABEL[s.kind]}</span>
              <span className="section-actions" onClick={(e) => e.preventDefault()}>
                <IconButton icon={ArrowUp} title="Move up" onClick={() => setSections((ss) => move(ss, i, -1))} />
                <IconButton icon={ArrowDown} title="Move down" onClick={() => setSections((ss) => move(ss, i, 1))} />
                <IconButton
                  icon={s.visible ? Eye : EyeOff}
                  title={s.visible ? 'Hide on resume' : 'Show on resume'}
                  onClick={() => update(s.id, { visible: !s.visible })}
                />
                <IconButton
                  icon={Trash2}
                  title="Delete section"
                  danger
                  onClick={() => {
                    if (confirm(`Delete "${s.title}"?`)) setSections((ss) => ss.filter((x) => x.id !== s.id))
                  }}
                />
              </span>
            </summary>
            <TextInput label="Section title" value={s.title} onChange={(title) => update(s.id, { title })} />
            <IconPicker value={s.icon ?? DEFAULT_ICON} onChange={(icon) => update(s.id, { icon })} />
            <SectionContent section={s} />
          </details>
        ))}

        <button className="text-btn" onClick={openDialog}>
          <Plus size={15} /> Add section
        </button>
      </div>

      {/* 新建区块的弹窗：点遮罩空白处或按 Esc 关闭 */}
      <dialog
        ref={dialogRef}
        className="modal"
        onClose={closeDialog}
        onClick={(e) => e.target === e.currentTarget && closeDialog()}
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
            options={(Object.keys(KIND_LABEL) as SectionKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))}
            onChange={setNewKind}
          />
          <IconPicker
            value={effectiveNewIcon}
            onChange={setNewIcon}
            hint={newIcon === null ? '(suggested from title)' : undefined}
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
