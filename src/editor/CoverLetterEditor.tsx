import { Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import { useStore } from '../store'
import ProfileEditor from './ProfileEditor'

export default function CoverLetterEditor() {
  const body = useStore((s) => s.coverLetter.data.body)
  const setCoverLetter = useStore((s) => s.setCoverLetter)
  const dialogRef = useRef<HTMLDialogElement>(null)
  // 弹窗里改的是草稿：点 Save 才写进去；Cancel、Esc、点遮罩空白处都放弃修改
  const [draft, setDraft] = useState('')

  const open = () => {
    setDraft(body)
    dialogRef.current?.showModal()
  }
  const close = () => dialogRef.current?.close()
  const save = () => {
    setCoverLetter({ body: draft })
    close()
  }

  return (
    <div className="panel">
      <ProfileEditor forCoverLetter />
      {/* 和 Personal info 一样：只有标题；旁边一支笔，点开弹窗编辑 */}
      <div className="group">
        <div className="group-head">
          <h4 className="group-title">Letter</h4>
          <button type="button" className="icon-btn" title="Edit letter" aria-label="Edit letter" onClick={open}>
            <Pencil size={15} />
          </button>
        </div>
        {/* 侧栏里只显示信件开头几行，点一下也能打开弹窗 */}
        <button type="button" className={`letter-snippet${body.trim() ? '' : ' empty'}`} onClick={open}>
          {body.trim() || 'Click to write.'}
        </button>
      </div>

      {/* 编辑弹窗：Save 保存并关闭；Cancel、Esc、点遮罩空白处关闭且不保存 */}
      <dialog ref={dialogRef} className="modal letter-modal" onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="modal-body">
          <h2 id="letter-title">Letter</h2>
          <textarea
            className="letter-input"
            aria-labelledby="letter-title"
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="modal-actions">
            <button type="button" onClick={close}>Cancel</button>
            <button type="button" className="primary" onClick={save}>Save</button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
