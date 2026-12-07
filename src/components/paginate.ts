/**
 * 屏幕预览里模拟打印时的分页，让预览的页数和分页位置和导出的 PDF 一致。
 *
 * 模版里有些块不能被分页切开（CSS break-inside: avoid，如一段经历、Detailed list 的一条），
 * 区块标题也不能单独留在页底（break-after: avoid）。打印时浏览器会把这样的块整个挪到下一页，
 * 上一页底部留出空白；屏幕上不会，所以单看内容总高度算出来的页数会偏少。
 *
 * 做法：从上往下找第一个跨过分页线的块，给它加上刚好的 margin-top，把它推到下一页顶部，
 * 再重新量一遍，直到没有跨页的块为止。推的距离写在 CSS 变量里，只在屏幕上生效（index.css 的 [data-page-push]），
 * 打印时不加，由浏览器自己分页。
 */

const PX_PER_MM = 96 / 25.4
const PUSH_ATTR = 'data-page-push'

interface Layout {
  /** 内容顶部距第一页纸张顶部（mm） */
  contentTopMm: number
  /** 第一页内容的结束位置，距第一页纸张顶部（mm） */
  firstBreakMm: number
  /** 之后每页能放内容的高度（mm） */
  usableMm: number
}

/** 去掉上一次加的推移，回到原始排版 */
export function clearPagePush(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>(`[${PUSH_ATTR}]`).forEach((el) => {
    el.removeAttribute(PUSH_ATTR)
    el.style.removeProperty('--page-push-mt')
  })
}

/**
 * 一个“不能切开的单元”：el 是要推的元素；top / bottom 是这个单元在内容里的范围。
 * 区块标题（break-after: avoid）和它后面第一块内容算一个单元，推的时候推标题，标题和内容一起到下一页
 */
interface Unit {
  el: HTMLElement
  bottomEl: HTMLElement
}

function collectUnits(root: HTMLElement): Unit[] {
  const units: Unit[] = []
  for (const el of root.querySelectorAll<HTMLElement>('*')) {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') continue
    if (cs.breakInside === 'avoid' || cs.breakInside === 'avoid-page') units.push({ el, bottomEl: el })
    if (cs.breakAfter === 'avoid' || cs.breakAfter === 'avoid-page') {
      // 标题后面第一块内容：它本身或它里面第一个不能切开的块；都没有就只管标题自己
      const next = el.nextElementSibling as HTMLElement | null
      if (!next) continue
      const firstAvoid = [next, ...next.querySelectorAll<HTMLElement>('*')].find((x) => {
        const s = getComputedStyle(x)
        return s.breakInside === 'avoid' || s.breakInside === 'avoid-page'
      })
      units.push({ el, bottomEl: firstAvoid ?? el })
    }
  }
  return units
}

/** 重新计算分页推移；返回推完以后的内容高度（px，未缩放） */
export function applyPagePush(root: HTMLElement, { contentTopMm, firstBreakMm, usableMm }: Layout): number {
  clearPagePush(root)
  const units = collectUnits(root)
  if (!units.length) return root.offsetHeight

  // 预览纸张有 CSS zoom：getBoundingClientRect 是缩放后的值，除以缩放比换回 CSS px
  const toMm = (px: number) => {
    const zoom = root.getBoundingClientRect().height / (root.offsetHeight || 1) || 1
    return px / zoom / PX_PER_MM
  }
  const EPS = 0.3 // mm：贴着分页线的不算跨页

  // 每推一次都重新量（推一个块会让后面所有内容一起往下移）；块数有限，设个上限防止死循环
  for (let guard = 0; guard < 200; guard++) {
    const rootTop = root.getBoundingClientRect().top
    let pushed = false
    for (const u of units) {
      const top = contentTopMm + toMm(u.el.getBoundingClientRect().top - rootTop)
      const bottom = contentTopMm + toMm(u.bottomEl.getBoundingClientRect().bottom - rootTop)
      if (bottom - top > usableMm - EPS) continue // 一页都放不下的块，打印时也只能切开
      // 这个块顶部之后的第一条分页线
      const k = Math.max(0, Math.floor((top - firstBreakMm) / usableMm) + 1)
      const breakAt = firstBreakMm + k * usableMm
      if (top < breakAt - EPS && bottom > breakAt + EPS) {
        const currentMt = parseFloat(getComputedStyle(u.el).marginTop) || 0
        const needPx = (breakAt - top) * PX_PER_MM
        u.el.setAttribute(PUSH_ATTR, '')
        u.el.style.setProperty('--page-push-mt', `${currentMt + needPx + 0.5}px`)
        pushed = true
        break
      }
    }
    if (!pushed) break
  }
  return root.offsetHeight
}
