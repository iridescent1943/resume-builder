import { Pencil } from 'lucide-react'

/**
 * 编辑页预览里紧跟在区块标题后面的铅笔按钮（模版收到 onEditSection 时才放）。
 * 没有边框，颜色和区块标题一样；带 app-chrome，打印 / PDF 里隐藏。样式见 index.css 的 .section-edit-btn
 */
export default function SectionEditButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button type="button" className="section-edit-btn app-chrome" title="Edit section" aria-label={`Edit ${title}`} onClick={onClick}>
      <Pencil />
    </button>
  )
}
