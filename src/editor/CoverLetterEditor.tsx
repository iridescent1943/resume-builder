import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Field } from '../components/fields'
import { useStore } from '../store'
import { useUi } from '../uiStore'
import LetterRichInput from './LetterRichInput'
import ProfileEditor from './ProfileEditor'

/** Edit letter 弹窗：改的是草稿，点 Save 才写进去；Cancel、Esc 放弃修改（点遮罩不关闭） */
function LetterEditDialog({ onClose }: { onClose: () => void }) {
  const data = useStore((s) => s.coverLetter.data)
  const setCoverLetter = useStore((s) => s.setCoverLetter)
  const ref = useRef<HTMLDialogElement>(null)
  // 每次打开都重新挂载，草稿从当前内容开始
  const [draft, setDraft] = useState(data.body)
  const [bullet, setBullet] = useState(data.bullet)
  const [numbering, setNumbering] = useState(data.numbering)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const close = () => ref.current?.close() // 触发 onClose
  const save = () => {
    setCoverLetter({ body: draft, bullet, numbering })
    close()
  }

  return (
    <dialog ref={ref} className="modal letter-modal" onClose={onClose}>
      <div className="modal-body">
        <h2 id="letter-title">Edit letter</h2>
        {/* 所见即所得：上面一排格式按钮（粗体、斜体、下划线、列表和圆点符号、链接），不显示 Markdown 标记 */}
        <LetterRichInput
          className="letter-input"
          labelledBy="letter-title"
          autoFocus
          value={draft}
          onChange={setDraft}
          bullet={bullet}
          onBulletChange={setBullet}
          numbering={numbering}
          onNumberingChange={setNumbering}
        />
        <div className="modal-actions">
          <button type="button" onClick={close}>Cancel</button>
          <button type="button" className="primary" onClick={save}>Save</button>
        </div>
      </div>
    </dialog>
  )
}

/** Edit letter 弹窗的挂载点（放在 App 上）：侧栏和预览里的铅笔都通过 editLetter(true) 打开它，切到 Style 也能打开 */
export function LetterEditorHost() {
  const open = useUi((s) => s.editingLetter)
  const editLetter = useUi((s) => s.editLetter)
  return open ? <LetterEditDialog onClose={() => editLetter(false)} /> : null
}

export default function CoverLetterEditor() {
  const editLetter = useUi((s) => s.editLetter)
  const position = useStore((s) => s.coverLetter.data.position ?? '')
  const company = useStore((s) => s.coverLetter.data.company ?? '')
  const setCoverLetter = useStore((s) => s.setCoverLetter)

  return (
    <div className="panel">
      <ProfileEditor forCoverLetter />
      {/* 标题右边同一行一个文字按钮：铅笔 + “Click to write”，点开弹窗编辑 */}
      <div className="group">
        <div className="group-head">
          <h4 className="group-title">Letter</h4>
          <button type="button" className="text-btn" onClick={() => editLetter(true)}>
            <Pencil size={14} />
            Click to write
          </button>
        </div>
        {/* 这封信投递的公司和申请的职位：选填，只用在下载的 PDF 文件名里，信里不显示。
            用途说明和 optional 写在标题后同一个括号里；两项在同一个框里上下两行（中间一条短横线隔开），名字长也放得下，顺序和文件名里一样：公司在前 */}
        <Field label="Company / Position" optional="optional, for PDF file name">
          <div className="stacked-inputs">
            <input aria-label="Company" placeholder="Company" value={company} onChange={(e) => setCoverLetter({ company: e.target.value })} />
            <input aria-label="Position" placeholder="Position" value={position} onChange={(e) => setCoverLetter({ position: e.target.value })} />
          </div>
        </Field>
      </div>
    </div>
  )
}
