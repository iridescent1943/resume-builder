import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { styleToCssVars } from '../templates/registry'
import { applyPagePush } from './paginate'
import type { DocStyle } from '../types'

const PX_PER_MM = 96 / 25.4
const A4_HEIGHT_MM = 297
const A4_WIDTH_MM = 210

/** 预览缩放：Fit = 一整页正好放进窗口高度；其余是相对 A4 实际大小的百分比（默认 100%） */
type Zoom = 'fit' | 0.5 | 0.75 | 1
const ZOOM_OPTIONS: { value: Zoom; label: string }[] = [
  { value: 'fit', label: 'Fit' },
  { value: 0.5, label: '50%' },
  { value: 0.75, label: '75%' },
  { value: 1, label: '100%' },
]

interface Props {
  style: DocStyle
  maxPages: number
  /** 第一页顶部不留边距（模版的页眉色块会用负 margin 顶到纸张边缘） */
  fullBleedTop?: boolean
  /** 顶栏里缩放选项左边的额外开关（如简历的 Edit buttons） */
  controls?: ReactNode
  children: ReactNode
}

/**
 * A4 纸张预览。
 * - 屏幕上：用 padding 模拟页边距，并画出大致的分页线
 * - 打印时：上下边距由 @page margin 控制（每一页都有），左右边距仍用 padding
 */
export default function Preview({ style, maxPages, fullBleedTop = false, controls, children }: Props) {
  const contentRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(0)
  const [zoom, setZoom] = useState<Zoom>(1)
  // 预览区放得下的最大比例：宽度方向（不出现横向滚动条）和高度方向（一整页刚好放下）
  const [fitWidth, setFitWidth] = useState(1)
  const [fitHeight, setFitHeight] = useState(1)
  const scale = Math.min(fitWidth, zoom === 'fit' ? fitHeight : zoom)

  // 两种情况下，第一页内容都在距纸张顶部 (297 - 下边距) 处结束；
  // 之后每页可用高度为 297 - 2 × 上下边距
  const firstBreakMm = A4_HEIGHT_MM - style.marginY
  const usableMm = A4_HEIGHT_MM - style.marginY * 2
  const contentTopMm = fullBleedTop ? 0 : style.marginY

  // 内容一变（文字、字号、行距……）就重新模拟打印分页（见 paginate.ts），再量内容高度算页数。
  // 推移只改 style 属性，MutationObserver 不监听 style，不会自己触发自己
  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setContentHeight(applyPagePush(el, { contentTopMm, firstBreakMm, usableMm })))
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    const mo = new MutationObserver(update)
    mo.observe(el, { childList: true, subtree: true, characterData: true, attributeFilter: ['class'] })
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      mo.disconnect()
    }
  }, [contentTopMm, firstBreakMm, usableMm])

  // 量出预览区能放下多大的纸（只影响屏幕显示，打印仍是原尺寸）
  useLayoutEffect(() => {
    const area = frameRef.current?.parentElement
    if (!area) return
    const ro = new ResizeObserver(() => {
      const cs = getComputedStyle(area)
      const width = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      setFitWidth(Math.min(1, width / (A4_WIDTH_MM * PX_PER_MM)))
      // 高度：减去顶部标题行和内边距，剩下的放一整页 A4
      const outer = (el: Element | null) =>
        el ? el.getBoundingClientRect().height + parseFloat(getComputedStyle(el).marginTop) + parseFloat(getComputedStyle(el).marginBottom) : 0
      const height =
        area.clientHeight -
        parseFloat(cs.paddingBottom) -
        outer(area.querySelector('.page-status'))
      setFitHeight(Math.max(0.3, Math.min(1, height / (A4_HEIGHT_MM * PX_PER_MM))))
    })
    ro.observe(area)
    return () => ro.disconnect()
  }, [])

  const contentBottomMm = contentTopMm + contentHeight / PX_PER_MM
  const pages = 1 + Math.max(0, Math.ceil((contentBottomMm - firstBreakMm - 0.5) / usableMm))
  const tooLong = pages > maxPages

  const pageRules = [
    `@page { size: A4; margin: ${style.marginY}mm 0; }`,
    fullBleedTop ? '@page :first { margin-top: 0; }' : '',
  ].join('\n')

  return (
    <>
      {/* @page 不支持 CSS 变量，所以动态生成 */}
      <style>{pageRules}</style>

      {/* 标题行放在缩放区域外面，字号不随纸张缩小，和界面其他文字一致；
          宽度固定为预览区能放下的最大纸张宽度，不跟着 Fit / 50% / 75% / 100% 变，切换时这一行不会移动 */}
      <div className="page-status app-chrome" style={{ width: `${A4_WIDTH_MM * fitWidth}mm` }}>
        <span className="preview-title">Preview</span>
        {/* 页数标签：超过建议页数时变橙色 */}
        <span className={`page-count ${tooLong ? 'warn' : ''}`}>
          {pages} {pages === 1 ? 'Page' : 'Pages'}
          {tooLong && ` · Max ${maxPages} recommended`}
        </span>
        {/* 右边：额外开关 + 缩放选项 */}
        {controls && <span className="preview-controls">{controls}</span>}
        <span className="zoom-options" role="group" aria-label="Preview zoom">
          {ZOOM_OPTIONS.map((o) => (
            <button key={o.label} type="button" className={zoom === o.value ? 'active' : ''} aria-pressed={zoom === o.value} onClick={() => setZoom(o.value)}>
              {o.label}
            </button>
          ))}
        </span>
      </div>

      <div className="page-frame" ref={frameRef} style={{ zoom: scale }}>
        <div className="page" style={{ ...styleToCssVars(style), minHeight: `${pages * A4_HEIGHT_MM}mm` }}>
          {Array.from({ length: pages - 1 }, (_, i) => (
            <div
              key={i}
              className="page-guide"
              style={{ top: `${firstBreakMm + i * usableMm}mm` }}
              data-label={`Page ${i + 2}`}
            />
          ))}
          <div ref={contentRef}>{children}</div>
        </div>
      </div>
    </>
  )
}
