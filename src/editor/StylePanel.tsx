import { createElement, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import { RotateCw } from 'lucide-react'
import { NumberInput } from '../components/fields'
import Select from '../components/Select'
import { COLOR_PRESETS, FONT_OPTIONS } from '../defaults'
import { useStore } from '../store'
import { styleToCssVars, templatesFor, type TemplateProps } from '../templates/registry'
import { sampleCoverLetter, sampleResume } from '../templates/samples'
import type { DocType } from '../types'

/**
 * 模版缩略图：直接用模版组件渲染一整页 A4，再缩小放进卡片里。
 * 名字、联系方式、颜色、字体用当前设置；正文用示例占位内容，这样即使还没填内容也能看出版式。
 */
const A4_WIDTH_PX = 793.7 // 210mm
type AnyTemplate = ComponentType<TemplateProps<unknown>>

function TemplateThumb({ doc, component, width }: { doc: DocType; component: AnyTemplate; width: number }) {
  const profile = useStore((s) => s.profile)
  const data = doc === 'resume' ? sampleResume : sampleCoverLetter
  const style = useStore((s) => s[doc].style)
  return (
    <div className="template-thumb" style={{ width, height: (width * 297) / 210 }} aria-hidden>
      <div className="page template-thumb-page" style={{ ...styleToCssVars(style), zoom: width / A4_WIDTH_PX }}>
        {createElement(component, { profile, data })}
      </div>
    </div>
  )
}

export default function StylePanel({ doc }: { doc: DocType }) {
  const { templateId, style } = useStore((s) => s[doc])
  const setTemplate = useStore((s) => s.setTemplate)
  const setStyle = useStore((s) => s.setStyle)
  const resetStyle = useStore((s) => s.resetStyle)
  const set = (patch: Parameters<typeof setStyle>[1]) => setStyle(doc, patch)

  // 点模版卡片：弹出所有模版的大预览图，选好后点 Use template
  const templates = templatesFor(doc)
  const current = templates.find((t) => t.id === templateId) ?? templates[0]
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [pickedId, setPickedId] = useState(current.id) // 弹窗里点中的（还没确认）
  const [bigWidth, setBigWidth] = useState(240)
  const openPicker = (id = current.id) => {
    setPickedId(id)
    // 预览图尽量大，但整张纸要能在窗口高度里放下
    setBigWidth(Math.round(Math.min(260, ((window.innerHeight - 230) * 210) / 297)))
    dialogRef.current?.showModal()
  }
  const closePicker = () => dialogRef.current?.close()

  return (
    <div className="panel style-panel">
      <h3>Template</h3>
      {/* 模版卡片：缩略图 + 名字在同一张卡片里；点卡片弹出大预览图，在弹窗里确认使用 */}
      <div className="template-grid">
        {templates.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`template-card ${t.id === current.id ? 'active' : ''}`}
            title={`Preview ${t.name}`}
            onClick={() => openPicker(t.id)}
          >
            <TemplateThumb doc={doc} component={t.component as AnyTemplate} width={36} />
            <span className="template-name">{t.name}</span>
          </button>
        ))}
      </div>

      {/* 选择模版的弹窗：点遮罩空白处或按 Esc 关闭 */}
      <dialog
        ref={dialogRef}
        className="modal template-modal"
        onClick={(e) => e.target === e.currentTarget && closePicker()}
      >
        <div className="modal-body">
          <h2>Choose a template</h2>
          <div className="template-grid">
            {templates.map((t) => (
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
                <TemplateThumb doc={doc} component={t.component as AnyTemplate} width={bigWidth} />
                <span className="template-name">
                  {t.name}
                  {t.id === current.id && <em className="template-current-tag"> · current</em>}
                </span>
              </button>
            ))}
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
