import { ArrowLeftRight, ImagePlus, User } from 'lucide-react'
import type { PhotoSettings, PhotoShape } from '../types'
import './bannerPhoto.css'

/**
 * 色块上的选填照片（简历 Three、求职信 Two）。没上传时只在预览里显示占位，打印时隐藏。
 * 尺寸由模版通过 --photo-size（宽）和 --photo-hw（方框高 / 宽）设置。
 */
export default function BannerPhoto({
  photo,
  onEditPhoto,
  onUploadPhoto,
  onSwapSide,
  className = '',
  defaultShape,
}: {
  photo?: PhotoSettings
  defaultShape: PhotoShape
  onEditPhoto?: () => void
  onUploadPhoto?: () => void
  onSwapSide?: () => void
  className?: string
}) {
  const hasPhoto = !!photo?.image
  const shape = photo?.shape ?? defaultShape
  const content = hasPhoto ? <img src={photo.image} alt="" /> : <User className="bp-ph-icon" />
  const cls = `bp-photo ${shape}${hasPhoto ? '' : ' bp-ph app-chrome'}`

  return (
    <div className={`bp ${className}`}>
      {onEditPhoto ? (
        <>
          <button
            type="button"
            className={`${cls} bp-btn`}
            title={hasPhoto ? 'Edit photo' : 'Upload photo (optional)'}
            aria-label={hasPhoto ? 'Edit photo' : 'Upload photo (optional)'}
            onClick={onEditPhoto}
          >
            {content}
          </button>
          <button type="button" className="bp-upload app-chrome" title="Upload a new photo" aria-label="Upload a new photo" onClick={onUploadPhoto}>
            <ImagePlus />
          </button>
          {onSwapSide && (
            <button
              type="button"
              className="bp-swap app-chrome"
              title={photo?.side === 'left' ? 'Move photo to the right' : 'Move photo to the left'}
              aria-label={photo?.side === 'left' ? 'Move photo to the right' : 'Move photo to the left'}
              onClick={onSwapSide}
            >
              <ArrowLeftRight />
            </button>
          )}
        </>
      ) : (
        <div className={cls} aria-hidden>
          {content}
        </div>
      )}
    </div>
  )
}
