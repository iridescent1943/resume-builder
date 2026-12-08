import { Link } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { URL_ERROR, normalizeUrl } from '../url'

/**
 * 插入 / 修改链接的弹窗，替代浏览器自带的 prompt()，样式和其他弹窗（.modal）一致。
 * 用在 Edit letter 工具栏的链接按钮、⌘K，和简历 Detailed list 的 Links（editor/LinksInput.tsx）。
 * 两栏：Text（链接显示的文字，不填就显示网址本身）和 URL。打开前选中了文字，就自动填进 Text，光标放在 URL 上；
 * 没选中就光标放在 Text 上。URL 标题后面 “Show link icon?” + 小开关：打开就在链接文字前面显示小链接图标，
 * 下面的 URL 输入框里也马上在左边出现这个图标，提前看到效果。
 * 打开时挂载、关闭时卸载，每次都从头开始。网址检查见 url.ts：没写 http(s):// 时自动补上 https://，不像网址就提示、不插入。
 * Esc、Cancel 只关这个弹窗，回到外面的编辑弹窗（点遮罩不关闭）
 */
export default function LinkDialog({
  initialText,
  initialUrl = '',
  initialIcon = false,
  editing = false,
  iconOption = true,
  onSubmit,
  onCancel,
}: {
  /** 打开前选中的文字，填进 Text 一栏；没选中就是空的 */
  initialText: string
  /** 修改已有链接时：原来的网址、要不要图标 */
  initialUrl?: string
  initialIcon?: boolean
  /** 修改已有链接：标题是 Edit link，按钮是 Save */
  editing?: boolean
  /** 要不要 Show link icon? 开关（简历的 Links 不要：整组前面固定一个图标） */
  iconOption?: boolean
  onSubmit: (href: string, text: string, icon: boolean) => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState(initialUrl)
  const [text, setText] = useState(initialText)
  const [icon, setIcon] = useState(initialIcon)
  const [error, setError] = useState(false)
  // 点了 Add link 也会关闭弹窗（发 close 事件），这时不当成取消
  const submitted = useRef(false)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const href = normalizeUrl(url)
    if (!href) return setError(true)
    submitted.current = true
    // 先关弹窗再插入：弹窗开着时外面的编辑框是 inert 的（不能获得焦点、不能编辑），插入会没有效果
    ref.current?.close()
    onSubmit(href, text.trim(), icon)
  }

  return (
    <dialog
      ref={ref}
      className="modal confirm-modal"
      aria-labelledby="link-title"
      onClose={(e) => {
        // React 会把 close 事件沿组件树往上传，不拦住的话外面的 Edit letter 弹窗也会跟着关掉
        e.stopPropagation()
        if (!submitted.current) onCancel()
      }}
      onCancel={(e) => e.stopPropagation()}
    >
      <form className="modal-body" onSubmit={submit} noValidate>
        <h2 id="link-title">{editing ? 'Edit link' : 'Add link'}</h2>
        <label className="field">
          <span>
            Text<em className="optional-mark"> (optional)</em>
          </span>
          <input value={text} placeholder="Leave blank to show the URL" autoFocus={!initialText} onChange={(e) => setText(e.target.value)} />
        </label>
        {/* 标题行：URL 后面 Show link icon? + 小开关；下面一行只有输入框。
            不用 <label> 包住整栏，免得两个 label 套在一起 */}
        <div className="field">
          <span className="link-url-head">
            <label htmlFor="link-url">URL</label>
            {iconOption && (
              <label className="link-icon-toggle optional-mark">
                Show link icon?
                <input type="checkbox" role="switch" className="switch" checked={icon} onChange={(e) => setIcon(e.target.checked)} />
              </label>
            )}
          </span>
          <div className={`url-input${icon ? ' with-icon' : ''}`}>
            {icon && <Link className="url-input-icon" size={14} aria-hidden />}
            <input
              id="link-url"
              value={url}
              placeholder="https://example.com"
              // Text 已经填好（选中了文字）就直接从 URL 开始填
              autoFocus={!!initialText}
              aria-invalid={error}
              onChange={(e) => {
                setUrl(e.target.value)
                setError(false)
              }}
            />
          </div>
          {error && <span className="field-error">{URL_ERROR}</span>}
        </div>
        <div className="modal-actions">
          <button type="button" onClick={() => ref.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="primary">
            {editing ? 'Save' : 'Add link'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
