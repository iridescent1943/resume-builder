import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { formatLinkItem, linkItems, parseLinkItem } from '../sectionLabels'
import ConfirmDialog from '../components/ConfirmDialog'
import LinkDialog from './LinkDialog'

/**
 * Detailed list 的 Links：不再手写 [text](URL)，和求职信一样用 Add link 弹窗（LinkDialog）添加、修改。
 * 一个和输入框一样的框：每个链接是框里的一个浅色小标签（链接文字 + 改 / 删两个小图标），
 * 放不下就换行；删除前弹出确认窗口。最后面是浅灰的 “Click to add a link”，剩下的地方放得下才显示。点这段提示或框里空白处都是添加链接。
 * 悬停标签时提示网址。
 * 链接图标还是模板里整组前面固定一个，所以弹窗里没有 Show link icon? 开关。
 * 存储格式不变：每条一行的纯文本；没改动的条目原样保留，只有新加、改过的写成 [文字](网址)
 */
export default function LinksInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const raw = linkItems(value)
  const items = raw.map(parseLinkItem)
  // null = 弹窗关着；-1 = 新建；其他 = 正在改第几条
  const [editing, setEditing] = useState<number | null>(null)
  // 等待确认删除的是第几条；null = 确认窗口关着
  const [removing, setRemoving] = useState<number | null>(null)

  const save = (next: string[]) => onChange(next.join('\n'))
  const current = editing !== null && editing >= 0 ? items[editing] : undefined

  return (
    <div className="field">
      <span>
        Links<em className="optional-mark"> (optional)</em>
      </span>
      {/* 点框里的空白处也是添加链接（点到标签上的按钮不算） */}
      <div className="links-box" onClick={(e) => e.target === e.currentTarget && setEditing(-1)}>
        {items.map((l, i) => (
          <span key={i} className="link-chip" title={l.url || undefined}>
            <span className="link-chip-label">{l.text || l.url}</span>
            <button type="button" className="icon-btn" title="Edit link" aria-label={`Edit link ${l.text || l.url}`} onClick={() => setEditing(i)}>
              <Pencil size={12} />
            </button>
            <button type="button" className="icon-btn danger" title="Remove link" aria-label={`Remove link ${l.text || l.url}`} onClick={() => setRemoving(i)}>
              <Trash2 size={12} />
            </button>
          </span>
        ))}
        <button type="button" className="links-box-add" onClick={() => setEditing(-1)}>
          <span>Click to add a link</span>
        </button>
      </div>
      <ConfirmDialog
        open={removing !== null}
        title="Remove link?"
        confirmLabel="Remove"
        danger
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          save(raw.filter((_, j) => j !== removing))
          setRemoving(null)
        }}
      >
        <b>{removing !== null ? items[removing]?.text || items[removing]?.url : ''}</b> will be removed from the links.
      </ConfirmDialog>
      {editing !== null && (
        <LinkDialog
          editing={!!current}
          iconOption={false}
          initialText={current?.text ?? ''}
          initialUrl={current?.url ?? ''}
          onCancel={() => setEditing(null)}
          onSubmit={(url, text) => {
            const item = formatLinkItem({ text, url, icon: false })
            save(current ? raw.map((r, j) => (j === editing ? item : r)) : [...raw, item])
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}
