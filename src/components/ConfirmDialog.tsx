import { useEffect, useRef, type ReactNode } from 'react'

/**
 * 确认弹窗：替代浏览器自带的 confirm()，样式和其他弹窗（.modal）一致。
 * open 为 true 时打开；按 Esc 或点 Cancel 都算取消（点遮罩不关闭）。
 * 默认聚焦在 Cancel 上，误按回车不会直接执行危险操作
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  /** 危险操作（如删除）：确认按钮用橙色 */
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="modal confirm-modal"
      // 弹窗可能套在别的弹窗里（如编辑区块时删除链接）：React 会把 close / cancel 事件沿组件树往上传，
      // 不拦住的话外面的弹窗也会跟着关掉
      onClose={(e) => {
        e.stopPropagation()
        if (open) onCancel()
      }}
      onCancel={(e) => e.stopPropagation()}
    >
      <div className="modal-body">
        <h2>{title}</h2>
        <div className="confirm-message">{children}</div>
        <div className="modal-actions">
          <button type="button" autoFocus onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
