import type { CSSProperties, ReactNode } from 'react'
import { Globe, Mail, MapPin, Phone, type LucideIcon } from 'lucide-react'
import BannerPhoto from '../BannerPhoto'
import { photoHW } from '../../defaults'
import type { CoverLetterData } from '../../types'
import type { TemplateProps } from '../registry'
import { LetterBody } from '../letterText'
import SectionEditButton from '../SectionEditButton'
import { urlText } from '../richText'
import './letterBody.css'
import './banner.css'

/** Cover letter · Banner：和简历 Banner 配套，主题色通栏 + 选填照片 + 联系方式栏 */
export default function BannerCoverLetter({ profile, data, photo, onEditPhoto, onUploadPhoto, onSwapPhotoSide, onEditSection }: TemplateProps<CoverLetterData>) {
  const contacts: [string, LucideIcon, ReactNode][] = []
  if (profile.location) contacts.push(['location', MapPin, profile.location])
  if (profile.phone) contacts.push(['phone', Phone, profile.phone])
  if (profile.email) contacts.push(['email', Mail, profile.email])
  if (profile.letterWebsite) contacts.push(['website', Globe, urlText(profile.letterWebsite)])

  return (
    <div className="clb">
      <header className={`clb-banner${photo?.side === 'left' ? ' photo-left' : ''}${photo?.image ? '' : ' photo-empty'}`} style={{ '--photo-hw': photoHW(photo?.shape ?? 'square', photo?.ratio) } as CSSProperties}>
        <div className="clb-banner-text">
          <h1>{profile.name}</h1>
          {profile.tagline && <p className="clb-tagline">{profile.tagline}</p>}
        </div>
        <BannerPhoto defaultShape="square" photo={photo} onEditPhoto={onEditPhoto} onUploadPhoto={onUploadPhoto} onSwapSide={onSwapPhotoSide} />
      </header>
      {contacts.length > 0 && (
        <ul className={`clb-contact${contacts.length >= 4 ? ' spread' : ''}`}>
          {contacts.map(([key, Icon, value]) => (
            <li key={key}>
              <Icon className="clb-contact-icon" aria-hidden />
              <span>{value}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="cl-letter clb-letter">
        {onEditSection && (
          <span className="cl-letter-edit">
            <SectionEditButton title="letter" onClick={() => onEditSection('letter')} />
          </span>
        )}
        <LetterBody className="cl-body clb-body" text={data.body} bullet={data.bullet} numbering={data.numbering} />
      </div>
    </div>
  )
}
