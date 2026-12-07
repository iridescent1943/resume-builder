import { create } from 'zustand'

/**
 * 只在当前页面有效的界面状态（不存进 localStorage，也不导出）。
 * editingSectionId：正在编辑的简历区块；侧栏的区块行和预览里的铅笔按钮都通过它打开同一个编辑弹窗（弹窗挂在 App 上，切到 Style 也能打开）
 * editingLetter：求职信的 Edit letter 弹窗开着没有，同样侧栏和预览的铅笔共用
 */
interface UiState {
  editingSectionId: string | null
  editSection: (id: string | null) => void
  editingLetter: boolean
  editLetter: (open: boolean) => void
}

export const useUi = create<UiState>()((set) => ({
  editingSectionId: null,
  editSection: (editingSectionId) => set({ editingSectionId }),
  editingLetter: false,
  editLetter: (editingLetter) => set({ editingLetter }),
}))
