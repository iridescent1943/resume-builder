import { Fragment } from 'react'
import { richText } from './richText'

/** Projects 的 Links：多条排成一行，中间用圆点 “•” 隔开；每条里的 [文字](网址) 变成可点的链接。没有内容时什么都不显示 */
export default function Links({ items, className }: { items: string[]; className: string }) {
  if (!items.length) return null
  return (
    <div className={className}>
      {items.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="links-sep"> • </span>}
          {richText(l)}
        </Fragment>
      ))}
    </div>
  )
}
