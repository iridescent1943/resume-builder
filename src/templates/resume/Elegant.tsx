import { createElement, type CSSProperties } from 'react'
import { Globe, ImagePlus, Mail, MapPin, Phone, User } from 'lucide-react'
import SectionEditButton from '../SectionEditButton'
import { iconFor, showSectionIcon } from '../../icons'
import { bulletVars, detailItems, photoHW, resolveListLayout } from '../../defaults'
import type { PhotoSettings, Profile, ResumeData, ResumeSection } from '../../types'
import { richText, urlText } from '../richText'
import { linkItems } from '../../sectionLabels'
import Links from '../Links'
import type { TemplateProps } from '../registry'
import './elegant.css'

/**
 * Resume · Elegant
 * - 白底，左右两栏：左栏是照片、区块标题、经历时间（靠右对齐），右栏是正文
 * - 两栏中间一条细竖线贯穿整页，区块标题和每段经历在竖线上有一个主题色圆点
 * - 区块的内容和 Simple 一样（区块是整份简历共用的，换模版不变），只是排版不同
 */

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="re-text">{richText(section.text)}</p>

    // 一条一行按顺序排，前面一个圆点
    case 'list':
      return (
        <ul className={`re-list${resolveListLayout(section) === 'inline' ? ' inline' : ''}`}>
          {section.items.map((it) => (
            <li key={it.id}>
              {it.label && <strong>{it.label}: </strong>}
              {richText(it.text)}
            </li>
          ))}
        </ul>
      )

    case 'detailed':
      return (
        <div className="re-groups">
          {section.items.map((it) => (
            <div className="re-group" key={it.id} style={bulletVars(it.bullet)}>
              {(it.label || it.sublabel || linkItems(it.links).length > 0) && (
                <div className="re-group-head">
                  {it.label && <span className="re-group-title">{it.label}</span>}
                  {it.sublabel && <span className="re-group-sub">{it.sublabel}</span>}
                  <Links className="re-links" items={linkItems(it.links)} icon />
                </div>
              )}
              {detailItems(it.text).length > 0 && (
                <ul>
                  {detailItems(it.text).map((l, i) => (
                    <li key={i}>{richText(l)}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )

    case 'entries':
      return null // 经历是一条一行，见 Entries
  }
}

/** 经历：每段一行，左栏时间、竖线上一个圆点、右栏内容 */
function Entries({ section }: { section: ResumeSection }) {
  return (
    <>
      {section.entries.map((e) => (
        <div className="re-row re-dot re-entry" key={e.id} style={bulletVars(e.bullet)}>
          <div className="re-date">{[e.start, e.end].filter(Boolean).join(' - ')}</div>
          <div>
            <div className="re-entry-title">{e.title}</div>
            {e.subtitle && <div className="re-entry-sub">{e.subtitle}</div>}
            {detailItems(e.details).length > 0 && (
              <ul>
                {detailItems(e.details).map((l, i) => (
                  <li key={i}>{richText(l)}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}
    </>
  )
}

/** 页眉：左栏照片，右栏名字、意向职位、联系方式（每行一个，前面带图标） */
function Header({
  profile,
  photo: settings = {},
  onEditPhoto,
  onUploadPhoto,
}: {
  profile: Profile
  photo?: PhotoSettings
  onEditPhoto?: () => void
  onUploadPhoto?: () => void
}) {
  // 照片选填：没上传时显示灰色占位头像，让版面看得出这里放照片；占位带 app-chrome，打印 / PDF 里不出现
  const hasPhoto = !!settings.image
  const photo = hasPhoto ? <img src={settings.image} alt="" /> : <User className="re-photo-ph-icon" />
  // 形状：方框（默认）或圆形，用户在 Edit photo 里选（支持的形状在 registry.ts 的 photoShapes 里登记）
  const shape = settings.shape === 'circle' ? 'circle' : 'square'
  const cls = `re-photo ${shape}${hasPhoto ? '' : ' re-photo-ph app-chrome'}`
  // 宽度由模版定（见 elegant.css），高度按方框比例（用户在 Edit photo 里选）算出来
  const sizeVars = { '--photo-hw': photoHW(shape, settings.ratio) } as CSSProperties
  return (
    <header className="re-row re-header">
      <div className="re-photo-cell">
        {/* 编辑页预览开着编辑按钮时：点照片 = 重新剪裁（没照片时上传），点右下角上传圆标 = 上传新照片。两个是并排的按钮，不能嵌套 */}
        {onEditPhoto ? (
          <div className="re-photo-wrap" style={sizeVars}>
            <button
              type="button"
              className={`${cls} re-photo-btn`}
              title={hasPhoto ? 'Edit photo' : 'Upload photo (optional)'}
              aria-label={hasPhoto ? 'Edit photo' : 'Upload photo (optional)'}
              onClick={onEditPhoto}
            >
              {photo}
            </button>
            <button
              type="button"
              className="re-photo-camera app-chrome"
              title="Upload a new photo"
              aria-label="Upload a new photo"
              onClick={onUploadPhoto}
            >
              <ImagePlus />
            </button>
          </div>
        ) : (
          <div className={cls} style={sizeVars}>{photo}</div>
        )}
      </div>
      <div className="re-dot re-head-main">
        <h1>{profile.name}</h1>
        {profile.jobTitle && <div className="re-tagline">{profile.jobTitle}</div>}
        <ul className="re-contact">
          {profile.location && <li><span className="re-icon"><MapPin /></span>{profile.location}</li>}
          {profile.phone && <li><span className="re-icon"><Phone /></span>{profile.phone}</li>}
          {profile.email && <li><span className="re-icon"><Mail /></span>{profile.email}</li>}
          {profile.website && <li><span className="re-icon"><Globe /></span><span>{urlText(profile.website)}</span></li>}
        </ul>
      </div>
    </header>
  )
}

export default function ElegantResume({ profile, data, photo, onEditSection, onEditPhoto, onUploadPhoto }: TemplateProps<ResumeData>) {
  return (
    <div className="re">
      <Header profile={profile} photo={photo} onEditPhoto={onEditPhoto} onUploadPhoto={onUploadPhoto} />
      {data.sections
        .filter((s) => s.visible)
        .map((s) => {
          const title = (
            <h2>
              {showSectionIcon(s, false) && (
                <span className="re-section-icon" aria-hidden>
                  {createElement(iconFor(s.icon), { strokeWidth: 2 })}
                </span>
              )}
              {s.title}
              {onEditSection && <SectionEditButton title={s.title} onClick={() => onEditSection(s.id)} />}
            </h2>
          )
          // 经历区块：标题单独一行，下面每段经历一行；其它区块：标题和内容并排
          return s.kind === 'entries' ? (
            <section className="re-section" key={s.id}>
              <div className="re-row re-dot re-dot-lg re-section-head">
                {title}
                <div />
              </div>
              <Entries section={s} />
            </section>
          ) : (
            <section className="re-section re-row re-dot re-dot-lg" key={s.id}>
              {title}
              <SectionBody section={s} />
            </section>
          )
        })}
    </div>
  )
}
