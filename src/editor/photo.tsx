import { ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { useStore } from '../store'

/** 剪好的头像存成边长最多 480px 的正方形 JPEG：模板里头像只有 32mm，这个尺寸打印也够清楚，存进 localStorage 也不会太大 */
const PHOTO_MAX = 480
/** 剪裁窗口里取景区的边长（px） */
const VIEW = 280
const MAX_ZOOM = 4
const ERROR_MSG = "Couldn't read this image. Try a JPG or PNG."

interface Source {
  url: string
  img: HTMLImageElement
}

function loadImage(file: File): Promise<Source> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ url, img })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

/**
 * 剪裁弹窗：照片铺满取景区，上面盖一个圆形取景框（和模板里的圆形头像一样）。
 * 拖动照片调整位置，滑块或滚轮缩放；Save 只保存取景框里的正方形部分
 */
function CropDialog({ src, onSave, onClose }: { src: Source; onSave: (dataUrl: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { naturalWidth: w, naturalHeight: h } = src.img
  // 缩放为 1 时照片的短边正好铺满取景区
  const base = VIEW / Math.min(w, h)
  const [zoom, setZoom] = useState(1)
  // 照片中心相对取景区中心的偏移（px）
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const scale = base * zoom
  /** 限制偏移，让照片始终盖满取景区，不露出空白 */
  const clamp = (x: number, y: number, s = scale) => {
    const mx = (w * s - VIEW) / 2
    const my = (h * s - VIEW) / 2
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) }
  }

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
    setOffset(clamp(d.x + e.clientX - d.px, d.y + e.clientY - d.py))
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    zoomTo(zoom * Math.exp(-e.deltaY * 0.002))
  }

  const close = () => ref.current?.close() // 触发 onClose
  const save = () => {
    // 取景区在原图里对应的正方形
    const side = VIEW / scale
    const sx = w / 2 - offset.x / scale - side / 2
    const sy = h / 2 - offset.y / scale - side / 2
    const out = Math.round(Math.min(PHOTO_MAX, side))
    const canvas = document.createElement('canvas')
    canvas.width = out
    canvas.height = out
    const ctx = canvas.getContext('2d')
    if (!ctx) return close()
    // 透明 PNG 转 JPEG 时底色是黑的，先铺白底
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, out, out)
    ctx.drawImage(src.img, sx, sy, side, side, 0, 0, out, out)
    onSave(canvas.toDataURL('image/jpeg', 0.85))
    close()
  }

  return (
    <dialog ref={ref} className="modal crop-modal" aria-labelledby="crop-title" onClose={onClose}>
      <div className="modal-body">
        <h2 id="crop-title">Edit photo</h2>
        <div
          className="crop-view"
          style={{ width: VIEW, height: VIEW }}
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
          {/* 圆形取景框：圈外变暗 */}
          <div className="crop-mask" />
        </div>
        <p className="crop-hint">Drag to move · scroll or use the slider to zoom</p>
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
 * 选照片：返回 element（隐藏的文件输入框 + 剪裁弹窗，放进页面里，不要放在 <label> 或预览纸张里面）和打开选择窗口的 pick()。
 * 选好图片后先弹出剪裁窗口，Save 后存进 profile.photo；侧栏的 Photo 和预览里的头像圆圈都用它
 */
export function usePhotoPicker({ alertOnError = false } = {}) {
  const setProfile = useStore((s) => s.setProfile)
  const ref = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [source, setSource] = useState<Source | null>(null)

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
            setSource(await loadImage(file))
          } catch {
            // 预览里的头像圆圈旁边没地方放提示，直接弹窗告诉用户
            if (alertOnError) alert(ERROR_MSG)
            else setError(ERROR_MSG)
          }
        }}
      />
      {source && (
        <CropDialog
          key={source.url}
          src={source}
          onSave={(photo) => setProfile({ photo })}
          onClose={() => {
            URL.revokeObjectURL(source.url)
            setSource(null)
          }}
        />
      )}
    </>
  )
  return { element, pick: () => ref.current?.click(), error }
}
