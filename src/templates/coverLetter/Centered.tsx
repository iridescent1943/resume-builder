import type { CoverLetterData } from '../../types'
import type { TemplateProps } from '../registry'
import { LetterBody } from '../letterText'
import SectionEditButton from '../SectionEditButton'
import { urlText } from '../richText'
import './letterBody.css'
import './centered.css'

/** Cover letter · Centered：传统商务信件，页眉居中，无照片 */
export default function CenteredCoverLetter({ profile, data, onEditSection }: TemplateProps<CoverLetterData>) {
  const contacts = [profile.location, profile.phone, profile.email, profile.letterWebsite && urlText(profile.letterWebsite)].filter(Boolean)

  return (
    <div className="clm">
      <header className="clm-header">
        <h1 className="clm-name">{profile.name}</h1>
        {profile.tagline && <p className="clm-tagline">{profile.tagline}</p>}
        {contacts.length > 0 && (
          <ul className="clm-contact">
            {contacts.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        )}
      </header>

      <div className="cl-letter clm-letter">
        {onEditSection && (
          <span className="cl-letter-edit">
            <SectionEditButton title="letter" onClick={() => onEditSection('letter')} />
          </span>
        )}
        <LetterBody className="cl-body clm-body" text={data.body} bullet={data.bullet} numbering={data.numbering} />
      </div>
    </div>
  )
}
