import { Fragment, type ReactNode } from 'react'
import { Globe, ImagePlus, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react'
import SectionEditButton from '../SectionEditButton'
import { bulletVars, detailItems } from '../../defaults'
import type { PhotoSettings, Profile, ResumeData, ResumeSection } from '../../types'
import { richText, urlText } from '../richText'
import { linkItems } from '../../sectionLabels'
import Links from '../Links'
import type { TemplateProps } from '../registry'
import './banner.css'

/**
 * Resume · Banner（界面上的名字见 registry.ts）
 * - 页眉：主题色通栏，左边白色名字，右边一个白色细圈：上传了头像显示圆形头像，没有就显示姓名首字母（如 Full Name → F | N）
 * - 下面一条浅色的联系方式栏：每项前面一个主题色图标，三项、四项都尽量排在一行
 * - 正文单栏：第一个 Paragraph（一般是 Summary）不显示标题，直接接在页眉下面；
 *   其余区块标题是主题色，下面一条渐渐淡出的银色细线；List 不加框、不加圆点横着排；经历左边是时间（开始、结束分两行）
 */

/** 姓名首字母：第一个词和最后一个词的首字母，大写 */
function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return words.length === 1 ? [words[0][0]] : [words[0][0], words[words.length - 1][0]]
}

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="rb-text">{richText(section.text)}</p>

    // 不加框、不加圆点，一条条横着排，排满一行自动换行
    case 'list':
      return (
        <ul className="rb-chips">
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
        <div>
          {section.items.map((it) => (
            <div className="rb-group" key={it.id} style={bulletVars(it.bullet)}>
              {(it.label || it.sublabel || linkItems(it.links).length > 0) && (
                <div className="rb-group-head">
                  {it.label && <span className="rb-group-title">{it.label}</span>}
                  {it.sublabel && <span className="rb-group-sub">{it.sublabel}</span>}
                  <Links className="rb-links" items={linkItems(it.links)} icon />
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

    // 左边时间（开始、结束分两行，开始后面带 “ -”），右边标题、斜体副标题、要点
    case 'entries':
      return (
        <div>
          {section.entries.map((e) => (
            <div className="rb-entry" key={e.id} style={bulletVars(e.bullet)}>
              <div className="rb-date">
                {e.start && <div>{e.end ? `${e.start} -` : e.start}</div>}
                {e.end && <div>{e.end}</div>}
              </div>
              <div>
                <div className="rb-entry-title">{e.title}</div>
                {e.subtitle && <div className="rb-entry-sub">{e.subtitle}</div>}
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
        </div>
      )
  }
}

/** 页眉：主题色通栏（名字 + 首字母圆圈 / 圆形头像），下面浅色的联系方式栏 */
function Header({
  profile,
  photo,
  onEditPhoto,
  onUploadPhoto,
}: {
  profile: Profile
  photo?: PhotoSettings
  onEditPhoto?: () => void
  onUploadPhoto?: () => void
}) {
  const letters = initials(profile.name)
  // 圆圈里：上传了头像就显示头像，否则显示首字母（如 Full Name → F | N）
  const circle = photo?.image ? (
    <img src={photo.image} alt="" />
  ) : (
    letters.map((l, i) => (
      <Fragment key={i}>
        {i > 0 && <span className="rb-monogram-sep" />}
        <span>{l.toUpperCase()}</span>
      </Fragment>
    ))
  )
  // 联系方式前面用图标，不写 Address / Phone 这样的文字标签
  const contacts: [string, LucideIcon, ReactNode][] = []
  if (profile.location) contacts.push(['location', MapPin, profile.location])
  if (profile.phone) contacts.push(['phone', Phone, profile.phone])
  if (profile.email) contacts.push(['email', Mail, profile.email])
  if (profile.website) contacts.push(['website', Globe, urlText(profile.website)])
  return (
    <header className="rb-header">
      <div className="rb-banner">
        {/* 名字和职位在色块里上下居中；头像（首字母圆圈）放在这一块的右下角，底边和职位（没填职位时是名字）对齐，
            顶部可以伸进色块的上内边距里，不影响文字的位置 */}
        <div className="rb-banner-text">
          <h1>{profile.name}</h1>
          {profile.jobTitle && <div className="rb-tagline">{profile.jobTitle}</div>}
          {/* 编辑页预览开着编辑按钮时：点圆圈 = 编辑头像（没头像时上传），点右下角上传圆标 = 上传新头像。两个是并排的按钮，不能嵌套 */}
          {onEditPhoto ? (
            <div className="rb-photo-slot rb-monogram-wrap">
              <button
                type="button"
                className={`rb-monogram rb-monogram-btn${photo?.image ? ' has-photo' : ''}`}
                title={photo?.image ? 'Edit photo' : 'Upload photo (optional)'}
                aria-label={photo?.image ? 'Edit photo' : 'Upload photo (optional)'}
                onClick={onEditPhoto}
              >
                {circle}
              </button>
              <button type="button" className="rb-photo-upload app-chrome" title="Upload a new photo" aria-label="Upload a new photo" onClick={onUploadPhoto}>
                <ImagePlus />
              </button>
            </div>
          ) : (
            (photo?.image || letters.length > 0) && (
              <div className={`rb-photo-slot rb-monogram${photo?.image ? ' has-photo' : ''}`} aria-hidden>
                {circle}
              </div>
            )
          )}
        </div>
      </div>
      {contacts.length > 0 && (
        // 四项时两端对齐铺满一行；三项及以下居中，项与项之间固定间距，不会隔得太开
        <ul className={`rb-contact${contacts.length >= 4 ? ' spread' : ''}`}>
          {contacts.map(([key, Icon, value]) => (
            <li key={key}>
              <Icon className="rb-contact-icon" aria-hidden />
              <span>{value}</span>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}

export default function BannerResume({ profile, data, photo, onEditSection, onEditPhoto, onUploadPhoto }: TemplateProps<ResumeData>) {
  const visible = data.sections.filter((s) => s.visible)
  // 排在最前面的区块如果是 Paragraph（一般是 Summary），不显示标题，直接接在页眉下面
  const intro = visible[0]?.kind === 'text' ? visible[0] : undefined
  const rest = intro ? visible.slice(1) : visible

  return (
    <div className="rb">
      <Header profile={profile} photo={photo} onEditPhoto={onEditPhoto} onUploadPhoto={onUploadPhoto} />
      <div className="rb-body">
        {intro && (
          <section className="rb-intro">
            <SectionBody section={intro} />
            {onEditSection && <SectionEditButton title={intro.title} onClick={() => onEditSection(intro.id)} />}
          </section>
        )}
        {rest.map((s) => (
          <section className="rb-section" key={s.id}>
            <h2>
              {s.title}
              {onEditSection && <SectionEditButton title={s.title} onClick={() => onEditSection(s.id)} />}
            </h2>
            <SectionBody section={s} />
          </section>
        ))}
      </div>
    </div>
  )
}
