import { Globe, ImagePlus, Mail, MapPin, Phone } from 'lucide-react'
import type { CoverLetterData } from '../../types'
import type { TemplateProps } from '../registry'
import { LetterBody } from '../letterText'
import SectionEditButton from '../SectionEditButton'
import { urlText } from '../richText'
import './classic.css'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toLowerCase())
    .slice(0, 3)
    .join('')

/** 名字最后一个词加粗："Jane **Doe**" */
function Name({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/)
  const last = parts.pop() ?? ''
  return (
    <h1 className="clc-name">
      {parts.join(' ')} <strong>{last}</strong>
    </h1>
  )
}

export default function ClassicCoverLetter({ profile, data, photo, onEditPhoto, onUploadPhoto, onEditSection }: TemplateProps<CoverLetterData>) {
  const avatar = photo?.image ? <img src={photo.image} alt="" /> : initials(profile.name)

  return (
    // 三块排成网格：第一行左边联系方式、右边页眉（头像 + 名字），两边互相上下居中；第二行右边是正文
    <div className="clc">
      <aside className="clc-side">
        <ul className="clc-contacts">
          {/* 联系方式图标固定，不让用户自定义 */}
          {profile.location && <li><span className="clc-icon"><MapPin /></span>{profile.location}</li>}
          {profile.phone && <li><span className="clc-icon"><Phone /></span>{profile.phone}</li>}
          {profile.email && <li><span className="clc-icon"><Mail /></span>{profile.email}</li>}
          {profile.letterWebsite && <li><span className="clc-icon"><Globe /></span><span>{urlText(profile.letterWebsite)}</span></li>}
        </ul>
      </aside>

      <header className="clc-header">
        {/* 上传了照片就显示照片，否则显示名字首字母。编辑页预览开着编辑按钮时：
            点头像 = 重新剪裁当前照片（没照片时上传），点右下角的上传圆标 = 上传新照片。两个是并排的按钮，不能嵌套 */}
        {onEditPhoto ? (
          <div className="clc-avatar-wrap">
            <button
              type="button"
              className="clc-avatar clc-avatar-btn"
              title={photo?.image ? 'Edit photo' : 'Upload photo'}
              aria-label={photo?.image ? 'Edit photo' : 'Upload photo'}
              onClick={onEditPhoto}
            >
              {avatar}
            </button>
            <button
              type="button"
              className="clc-avatar-camera app-chrome"
              title="Upload a new photo"
              aria-label="Upload a new photo"
              onClick={onUploadPhoto}
            >
              <ImagePlus />
            </button>
          </div>
        ) : (
          <div className="clc-avatar">{avatar}</div>
        )}
        <div>
          <Name name={profile.name} />
          {profile.tagline && <p className="clc-tagline">{profile.tagline}</p>}
        </div>
      </header>

      {/* 正文支持 **粗体**、*斜体*、- 列表 等写法，见 letterText.tsx。
          编辑页预览开着编辑按钮时，正文右上角有铅笔，点了打开 Edit letter 弹窗 */}
      <div className="clc-letter">
        {onEditSection && (
          <span className="clc-letter-edit">
            <SectionEditButton title="letter" onClick={() => onEditSection('letter')} />
          </span>
        )}
        <LetterBody className="clc-body" text={data.body} bullet={data.bullet} numbering={data.numbering} />
      </div>
    </div>
  )
}
