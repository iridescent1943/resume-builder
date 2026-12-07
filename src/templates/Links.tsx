import { Fragment } from 'react'
import { Link } from 'lucide-react'
import { richText } from './richText'

/**
 * Detailed list 的 Links：跟在标签（和副标签）后面，同一行；icon 为 true 时最前面加一个小链接图标。
 * 多条之间用圆点 “•” 隔开，每条里的 [文字](网址) 变成可点的链接。没有内容时什么都不显示
 */
export default function Links({ items, className, icon }: { items: string[]; className: string; icon?: boolean }) {
  if (!items.length) return null
  return (
    <span className={className}>
      {icon && <Link className="links-icon" aria-hidden />}
      {items.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="links-sep"> • </span>}
          {richText(l)}
        </Fragment>
      ))}
    </span>
  )
}
