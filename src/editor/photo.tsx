import { ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { DEFAULT_PHOTO_RATIO, PHOTO_RATIOS, photoHW, resolvePhotoShape } from '../defaults'
import { useStore } from '../store'
import type { DocType, PhotoCrop, PhotoRatio, PhotoShape } from '../types'

/** 剪好的头像存成宽度最多 480px 的 JPEG：模板里头像只有三四厘米，这个尺寸打印也够清楚，存进 localStorage 也不会太大 */
const PHOTO_MAX = 480
/** 剪裁窗口里放照片的区域固定是 STAGE × STAGE（px），换形状 / 比例时弹窗大小不变；
 *  取景框在正中间：圆形直径 FRAME_LONG，方框按比例，长边 FRAME_LONG。框外的照片变暗，方便看到周围还有什么 */
const STAGE = 320
const FRAME_LONG = 280
/** 照片的样子：形状 + 方框比例；取景框按它的大小和形状显示 */
interface Look {
  shape: PhotoShape
  ratio: PhotoRatio
}
const frameSize = ({ shape, ratio }: Look) => {
  if (shape === 'circle') return { w: FRAME_LONG, h: FRAME_LONG }
  const hw = photoHW(shape, ratio)
  return hw >= 1 ? { w: FRAME_LONG / hw, h: FRAME_LONG } : { w: FRAME_LONG, h: FRAME_LONG * hw }
}
const SHAPE_LABELS: Record<PhotoShape, string> = { square: 'Square', circle: 'Circle' }
/** 形状按钮的显示顺序：圆形在左（和模版里登记的默认形状无关） */
const SHAPE_ORDER: PhotoShape[] = ['circle', 'square']
/** 原图另存一份（长边最多 1000px），点照片再次编辑时从它重新剪，不用重新上传 */
const SOURCE_MAX = 1000
const MAX_ZOOM = 4
const ERROR_MSG = "Couldn't read this image. Try a JPG or PNG."

interface Source {
  url: string
  img: HTMLImageElement
  /** 刚选的文件：url 是 object URL，用完要 revoke；保存时另存一份缩小的原图 */
  fromFile: boolean
}

function loadUrl(url: string, fromFile: boolean): Promise<Source> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ url, img, fromFile })
    img.onerror = () => {
      if (fromFile) URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

/** 原图缩小到长边最多 SOURCE_MAX，存成 JPEG data URL */
function shrink(img: HTMLImageElement): string {
  const k = Math.min(1, SOURCE_MAX / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * k)
  canvas.height = Math.round(img.naturalHeight * k)
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}

/**
 * 剪裁弹窗：照片铺满取景区，上面盖一个取景框（圆形 / 圆角长方形）。
 * 模版支持不止一种形状时，上方可以切换形状；模版允许调整（custom）时，方框还能选比例。照片在简历上多大由模版决定。
 * 拖动照片调整位置，滑块或滚轮缩放；Save 保存取景框里的部分、照片设置，以及这次的位置和缩放（下次编辑时还原）
 */
function CropDialog({
  src,
  shapes,
  custom,
  initialLook,
  initialCrop,
  onSave,
  onClose,
}: {
  src: Source
  shapes: readonly PhotoShape[]
  custom: boolean
  initialLook: Look
  initialCrop?: PhotoCrop
  onSave: (dataUrl: string, crop: PhotoCrop, look: Look) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { naturalWidth: w, naturalHeight: h } = src.img
  const [look, setLook] = useState<Look>(initialLook)
  /** 某种样子的取景框大小，和这时照片铺满取景区的缩放（缩放为 1 时照片正好盖满） */
  const frame = (l: Look) => {
    const f = frameSize(l)
    return { ...f, base: Math.max(f.w / w, f.h / h) }
  }
  const { w: VW, h: VH, base } = frame(look)
  /** 限制偏移，让照片始终盖满取景区，不露出空白 */
  const clamp = (x: number, y: number, s: number, l = look) => {
    const f = frameSize(l)
    const mx = (w * s - f.w) / 2
    const my = (h * s - f.h) / 2
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }
  }
  /** 取景中心在原图里的比例位置（0–1） → 某种样子下的偏移（px） */
  const offsetFor = (c: PhotoCrop, l: Look) => {
    const s = frame(l).base * c.zoom
    return clamp((0.5 - c.cx) * w * s, (0.5 - c.cy) * h * s, s, l)
  }
  // 再次编辑：还原上次的缩放和位置（存的是取景中心在原图里的比例位置，和取景框大小无关）
  const [zoom, setZoom] = useState(() => Math.max(1, Math.min(MAX_ZOOM, initialCrop?.zoom ?? 1)))
  // 照片中心相对取景区中心的偏移（px）
  const [offset, setOffset] = useState(() =>
    initialCrop ? offsetFor({ ...initialCrop, zoom: Math.max(1, Math.min(MAX_ZOOM, initialCrop.zoom)) }, look) : { x: 0, y: 0 },
  )
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const scale = base * zoom
  /** 当前的位置和缩放（和取景框大小无关），保存和切换形状时用 */
  const currentCrop = (): PhotoCrop => ({ zoom, cx: 0.5 - offset.x / scale / w, cy: 0.5 - offset.y / scale / h })

  /** 切换形状 / 比例：取景框大小变了，照片看到的中心和缩放保持不变 */
  const changeLook = (patch: Partial<Look>) => {
    const next = { ...look, ...patch }
    setOffset(offsetFor(currentCrop(), next))
    setLook(next)
  }
  const shape = look.shape

  /** 缩放时以取景区中心为准：中心看到的那一点保持不动 */
  const zoomTo = (z: number) => {
    const next = Math.max(1, Math.min(MAX_ZOOM, z))
    setOffset((o) => clamp((o.x * next) / zoom, (o.y * next) / zoom, base * next))
    setZoom(next)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, x: offset.x, y: offset.y }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    setOffset(clamp(d.x + e.clientX - d.px, d.y + e.clientY - d.py, scale))
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    zoomTo(zoom * Math.exp(-e.deltaY * 0.002))
  }

  const close = () => ref.current?.close() // 触发 onClose
  const save = () => {
    // 取景区在原图里对应的矩形
    const sw = VW / scale
    const sh = VH / scale
    const sx = w / 2 - offset.x / scale - sw / 2
    const sy = h / 2 - offset.y / scale - sh / 2
    const outW = Math.round(Math.min(PHOTO_MAX, sw))
    const outH = Math.round((outW * VH) / VW)
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) return close()
    // 透明 PNG 转 JPEG 时底色是黑的，先铺白底
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, outW, outH)
    ctx.drawImage(src.img, sx, sy, sw, sh, 0, 0, outW, outH)
    onSave(canvas.toDataURL('image/jpeg', 0.85), currentCrop(), look)
    close()
  }

  return (
    <dialog ref={ref} className="modal crop-modal" aria-labelledby="crop-title" onClose={onClose}>
      <div className="modal-body">
        <h2 id="crop-title">Edit photo</h2>
        {/* 一行：左边是形状切换（模版支持多种时才有，圆形在前），右边是方框的比例（模版允许调整时才有；圆形时变灰不能点） */}
        {(shapes.length > 1 || custom) && (
          <div className="crop-options">
            {shapes.length > 1 && (
              <div className="crop-toggle" role="radiogroup" aria-label="Photo shape">
                {SHAPE_ORDER.filter((sh) => shapes.includes(sh)).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    role="radio"
                    aria-checked={shape === sh}
                    className={shape === sh ? 'active' : ''}
                    // 切到方框：比例默认 1:1
                    // 只放形状图标，文字放在 title / aria-label 里
                    title={SHAPE_LABELS[sh]}
                    aria-label={SHAPE_LABELS[sh]}
                    onClick={() => sh !== shape && changeLook(sh === 'square' ? { shape: sh, ratio: DEFAULT_PHOTO_RATIO } : { shape: sh })}
                  >
                    <span className={`crop-shape-icon ${sh}`} aria-hidden />
                  </button>
                ))}
              </div>
            )}
            {custom && (
              <div className="crop-ratio" role="radiogroup" aria-label="Photo ratio">
                {PHOTO_RATIOS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={shape === 'square' && look.ratio === r.value}
                    className={shape === 'square' && look.ratio === r.value ? 'active' : ''}
                    disabled={shape !== 'square'}
                    title={shape === 'square' ? undefined : 'Only for square photos'}
                    onClick={() => changeLook({ ratio: r.value })}
                  >
                    {r.value}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div
          className="crop-view"
          style={{ width: STAGE, height: STAGE }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          <img
            src={src.url}
            alt=""
            draggable={false}
            style={{
              width: w * scale,
              height: h * scale,
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
            }}
          />
          {/* 取景框：框外变暗 */}
          <div className={`crop-mask ${shape}`} style={{ width: VW, height: VH }} />
        </div>
        <p className="crop-hint">Drag to move · Scroll or use the slider to zoom</p>
        <div className="crop-zoom">
          <ZoomOut size={15} />
          <input
            type="range"
            aria-label="Zoom"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => zoomTo(Number(e.target.value))}
          />
          <ZoomIn size={15} />
        </div>
        <div className="modal-actions">
          <button type="button" onClick={close}>Cancel</button>
          <button type="button" className="primary" onClick={save}>Save</button>
        </div>
      </div>
    </dialog>
  )
}

/**
 * 选照片 / 编辑照片：返回 element（隐藏的文件输入框 + 剪裁弹窗，放进页面里，不要放在 <label> 或预览纸张里面）、
 * pick()（选新照片）和 edit()（已有照片：直接打开剪裁弹窗重新调整，不用重新上传；还没照片时等于 pick）。
 * shapes 是当前模版支持的照片形状（第一个是默认），剪裁框按实际形状显示，支持多种时弹窗里可以切换；custom 时方框还能选比例。
 * Save 后存进这份文档的 photo：image（剪好的）、source（原图）、crop（位置和缩放），以及 shape / ratio
 */
export function usePhotoPicker({
  doc,
  alertOnError = false,
  shapes,
  custom = false,
}: {
  /** 改哪份文档的照片：简历和求职信各一份 */
  doc: DocType
  alertOnError?: boolean
  shapes: readonly PhotoShape[]
  /** 模版允许调整方框照片的比例（registry.ts 的 photoCustom） */
  custom?: boolean
}) {
  const setPhoto = useStore((s) => s.setPhoto)
  const getPhoto = () => useStore.getState()[doc].photo ?? {}
  const ref = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [source, setSource] = useState<Source | null>(null)

  const fail = () => {
    // 预览里的照片旁边没地方放提示，直接弹窗告诉用户
    if (alertOnError) alert(ERROR_MSG)
    else setError(ERROR_MSG)
  }
  const pick = () => ref.current?.click()
  const edit = async () => {
    const { image, source } = getPhoto()
    // 旧数据没存原图：就拿剪好的照片来剪
    const url = source || image
    if (!url) return pick()
    setError('')
    try {
      setSource(await loadUrl(url, false))
    } catch {
      fail()
    }
  }

  const element = (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // 同一张图删掉后还能再选
          if (!file) return
          setError('')
          try {
            setSource(await loadUrl(URL.createObjectURL(file), true))
          } catch {
            fail()
          }
        }}
      />
      {source && (
        <CropDialog
          key={source.url}
          src={source}
          shapes={shapes}
          custom={custom}
          initialLook={(() => {
            const p = getPhoto()
            return { shape: resolvePhotoShape(shapes, p.shape), ratio: p.ratio ?? DEFAULT_PHOTO_RATIO }
          })()}
          initialCrop={source.fromFile ? undefined : getPhoto().crop}
          onSave={(image, crop, look) =>
            setPhoto(doc, {
              image,
              crop,
              ...(source.fromFile && { source: shrink(source.img) }),
              // 只支持一种形状的模版不改选过的形状：以后换回支持多种形状的模版时，还是原来选的
              ...(shapes.length > 1 && { shape: look.shape }),
              ...(custom && { ratio: look.ratio }),
            })
          }
          onClose={() => {
            if (source.fromFile) URL.revokeObjectURL(source.url)
            setSource(null)
          }}
        />
      )}
    </>
  )
  return { element, pick, edit, error }
}
