import { Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { useUi } from '../uiStore'
import LetterTextarea from './LetterTextarea'
import ProfileEditor from './ProfileEditor'

/** Edit letter 弹窗：改的是草稿，点 Save 才写进去；Cancel、Esc 放弃修改（点遮罩不关闭） */
function LetterEditDialog({ onClose }: { onClose: () => void }) {
  const body = useStore((s) => s.coverLetter.data.body)
  const setCoverLetter = useStore((s) => s.setCoverLetter)
  const ref = useRef<HTMLDialogElement>(null)
  // 每次打开都重新挂载，草稿从当前内容开始
  const [draft, setDraft] = useState(body)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const close = () => ref.current?.close() // 触发 onClose
  const save = () => {
    setCoverLetter({ body: draft })
    close()
  }

  return (
    <dialog ref={ref} className="modal letter-modal" onClose={onClose}>
      <div className="modal-body">
        <h2 id="letter-title">Edit letter</h2>
        {/* 上面一排格式按钮：粗体、斜体、列表、链接 */}
        <LetterTextarea className="letter-input" labelledBy="letter-title" autoFocus value={draft} onChange={setDraft} />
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

  return (
    <div className="panel">
      <ProfileEditor forCoverLetter />
      {/* 和 Personal info 一样：只有标题；旁边一支笔，点开弹窗编辑 */}
      <div className="group">
        <div className="group-head">
          <h4 className="group-title">Letter</h4>
          <button type="button" className="icon-btn" title="Edit letter" aria-label="Edit letter" onClick={() => editLetter(true)}>
            <Pencil size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
