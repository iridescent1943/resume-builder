import { createElement, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import { Pencil, RotateCw } from 'lucide-react'
import { NumberInput } from '../components/fields'
import Select from '../components/Select'
import { COLOR_PRESETS, FONT_OPTIONS } from '../defaults'
import { useStore } from '../store'
import { styleToCssVars, templatesFor, type TemplateProps } from '../templates/registry'
import { sampleCoverLetter, sampleProfile, sampleResume } from '../templates/samples'
import type { DocType } from '../types'

/** 模版名字最多多少个字符：卡片比较窄 */
const NAME_MAX = 20

/**
 * 模版缩略图：直接用模版组件渲染一整页 A4，再缩小放进卡片里。
 * 个人信息和正文都用示例内容（见 samples.ts），和编辑页的实时预览分开；颜色、字体用当前设置，能看出换模版后的样子。
 */
const A4_WIDTH_PX = 793.7 // 210mm
type AnyTemplate = ComponentType<TemplateProps<unknown>>

/** 选择模版弹窗：左边缩略图的宽度，以及缩略图列表（两列）占的总宽度 */
const PICKER_THUMB_W = 96
const PICKER_LIST_W = (PICKER_THUMB_W + 18) * 2 + 10

function TemplateThumb({ doc, component, width }: { doc: DocType; component: AnyTemplate; width: number }) {
  // 缩略图只看版式：个人信息和正文都用示例内容，不用用户填的；颜色、字体等排版设置跟着当前设置
  const data = doc === 'resume' ? sampleResume : sampleCoverLetter
  const style = useStore((s) => s[doc].style)
  return (
    <div className="template-thumb" style={{ width, height: (width * 297) / 210 }} aria-hidden>
      <div className="page template-thumb-page" style={{ ...styleToCssVars(style), zoom: width / A4_WIDTH_PX }}>
        {createElement(component, { profile: sampleProfile, data })}
      </div>
    </div>
  )
}

/** 模版显示的名字：用户改过的优先，否则用 registry.ts 里的默认名字 */
function useTemplateName(doc: DocType) {
  const names = useStore((s) => s.templateNames[doc])
  return (t: { id: string; name: string }) => names?.[t.id] || t.name
}

/**
 * 选择模版弹窗里大预览上方的名字：旁边一个铅笔，点了原地改名。
 * 回车或点别处保存，Esc 取消（不会关掉整个弹窗）；清空 = 恢复默认名字
 */
function TemplateNameEditor({ doc, template }: { doc: DocType; template: { id: string; name: string } }) {
  const setTemplateName = useStore((s) => s.setTemplateName)
  const name = useTemplateName(doc)(template)
  const [draft, setDraft] = useState<string | null>(null) // null = 没在编辑

  if (draft === null) {
    return (
      <div className="template-rename">
        <span className="template-rename-name">{name}</span>
        {/* 和 Letter 的 “Click to write” 同一种文字按钮：绿色铅笔 + Rename，悬停时浅灰底、颜色深一点 */}
        <button type="button" className="text-btn template-rename-btn" title="Rename template" onClick={() => setDraft(name)}>
          <Pencil size={14} />
          Rename
        </button>
      </div>
    )
  }
  const save = () => {
    setTemplateName(doc, template.id, draft)
    setDraft(null)
  }
  return (
    <div className="template-rename">
      <input
        className="template-rename-input"
        autoFocus
        maxLength={NAME_MAX}
        placeholder={template.name}
        aria-label="Template name"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
          if (e.key === 'Escape') {
            e.preventDefault() // 只取消改名，不关弹窗
            e.stopPropagation()
            setDraft(null)
          }
        }}
      />
    </div>
  )
}

export default function StylePanel({ doc }: { doc: DocType }) {
  const { templateId, style } = useStore((s) => s[doc])
  const setTemplate = useStore((s) => s.setTemplate)
  const setStyle = useStore((s) => s.setStyle)
  const resetStyle = useStore((s) => s.resetStyle)
  const set = (patch: Parameters<typeof setStyle>[1]) => setStyle(doc, patch)

  // 点模版卡片：弹窗左边是所有模版的缩略图，右边是点中那个的大预览图，选好后点 Use template
  const templates = templatesFor(doc)
  const current = templates.find((t) => t.id === templateId) ?? templates[0]
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [pickedId, setPickedId] = useState(current.id) // 弹窗里点中的（还没确认）
  const [bigWidth, setBigWidth] = useState(420)
  const picked = templates.find((t) => t.id === pickedId) ?? current
  const openPicker = (id = current.id) => {
    setPickedId(id)
    // 大预览图尽量大：整张纸要能在窗口高度里放下，宽度上也要给左边的缩略图列留位置
    const byHeight = ((window.innerHeight - 240) * 210) / 297 // 多减的 40px 是大预览上方的名字那一行
    const byWidth = window.innerWidth - 48 - 40 - PICKER_LIST_W - 24
    setBigWidth(Math.round(Math.max(200, Math.min(560, byHeight, byWidth))))
    dialogRef.current?.showModal()
  }
  const closePicker = () => dialogRef.current?.close()
  const nameOf = useTemplateName(doc)
  // 当前在用的模版排第一个（Style 面板的卡片和选择弹窗的列表都按这个顺序）
  const ordered = [current, ...templates.filter((t) => t.id !== current.id)]

  return (
    <div className="panel style-panel">
      <h3>Template</h3>
      {/* 模版卡片：缩略图 + 名字在同一张卡片里，当前在用的排第一个；点卡片弹出大预览图，在弹窗里确认使用 */}
      <div className="template-grid">
        {ordered.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`template-card ${t.id === current.id ? 'active' : ''}`}
            title={`Preview ${nameOf(t)}`}
            onClick={() => openPicker(t.id)}
          >
            <TemplateThumb doc={doc} component={t.component as AnyTemplate} width={36} />
            <span className="template-name">{nameOf(t)}</span>
          </button>
        ))}
      </div>

      {/* 选择模版的弹窗：点 Cancel 或按 Esc 关闭（点遮罩不关闭） */}
      <dialog
        ref={dialogRef}
        className="modal template-modal"
      >
        <div className="modal-body">
          <h2>Choose a template</h2>
          <div className="template-picker">
            {/* 左：缩略图列表，单击切换右边的大预览，双击直接使用。当前在用的排第一个，左上角一个绿色 Current 标签 */}
            <div className="template-picker-list" style={{ maxHeight: (bigWidth * 297) / 210 + 28 + 40 }}>
              {ordered.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`template-card ${t.id === pickedId ? 'active' : ''}`}
                  aria-pressed={t.id === pickedId}
                  onClick={() => setPickedId(t.id)}
                  onDoubleClick={() => {
                    setTemplate(doc, t.id)
                    closePicker()
                  }}
                >
                  {t.id === current.id && <span className="template-current-badge">Current</span>}
                  <TemplateThumb doc={doc} component={t.component as AnyTemplate} width={PICKER_THUMB_W} />
                  <span className="template-name">{nameOf(t)}</span>
                </button>
              ))}
            </div>

            {/* 右：点中模版的名字（可以改名）+ 大预览 */}
            <div className="template-picker-preview">
              <TemplateNameEditor key={picked.id} doc={doc} template={picked} />
              <TemplateThumb doc={doc} component={picked.component as AnyTemplate} width={bigWidth} />
            </div>
          </div>
          <div className="modal-actions">
            <button type="button" onClick={closePicker}>Cancel</button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setTemplate(doc, pickedId)
                closePicker()
              }}
            >
              Use template
            </button>
          </div>
        </div>
      </dialog>

      <h3>Color</h3>
      <div className="color-row">
        {COLOR_PRESETS.map((c) => (
          <button
            key={c}
            className={`swatch ${c === style.color ? 'active' : ''}`}
            style={{ background: c, '--swatch': c } as CSSProperties}
            onClick={() => set({ color: c })}
            aria-label={c}
          />
        ))}
        {/* 自定义颜色：彩虹色的圆点，一看就知道可以选任意颜色；选了自定义色时中间显示这个颜色 */}
        <label
          className={`swatch color-picker ${COLOR_PRESETS.includes(style.color) ? '' : 'active'}`}
          style={{ '--swatch': style.color } as CSSProperties}
          title="Custom color"
        >
          {!COLOR_PRESETS.includes(style.color) && <span className="color-picker-dot" style={{ background: style.color }} />}
          <input
            type="color"
            aria-label="Custom color"
            value={style.color}
            onChange={(e) => set({ color: e.target.value })}
          />
        </label>
      </div>

      <h3>Typography</h3>
      <Select
        label="Font"
        value={style.fontFamily}
        options={FONT_OPTIONS.map((f) => ({ value: f.value, label: f.label, style: { fontFamily: f.value } }))}
        onChange={(fontFamily) => set({ fontFamily })}
      />
      <NumberInput label="Font size" unit="pt" value={style.fontSize} min={8} max={14} step={0.5} onChange={(v) => set({ fontSize: v })} />
      <NumberInput label="Line height" value={style.lineHeight} min={1} max={2} step={0.05} onChange={(v) => set({ lineHeight: v })} />
      <NumberInput label="Paragraph spacing" unit="pt" value={style.paragraphSpacing} min={0} max={24} onChange={(v) => set({ paragraphSpacing: v })} />

      <h3>Page</h3>
      <NumberInput label="Left / right margin" unit="mm" value={style.marginX} min={5} max={30} onChange={(v) => set({ marginX: v })} />
      <NumberInput label="Top / bottom margin" unit="mm" value={style.marginY} min={5} max={30} onChange={(v) => set({ marginY: v })} />

      {/* 和 Add section 同一种文字按钮；是“撤销”类操作，所以用橙色（主题色预设里的那个）而不是绿色 */}
      <button className="text-btn warn reset-style-btn" onClick={() => resetStyle(doc)}>
        <RotateCw size={15} /> Reset style
      </button>
    </div>
  )
}
