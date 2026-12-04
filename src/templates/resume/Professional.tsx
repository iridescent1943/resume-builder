import { bulletVars, detailItems } from '../../defaults'
import type { Profile, ResumeData, ResumeSection } from '../../types'
import type { TemplateProps } from '../registry'
import './professional.css'


function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="rp-text">{section.text}</p>

    case 'list': {
      // 每条都有标签（如 "Languages: ..."）时排成一行，用 • 分隔；否则排成技能格子
      const items = section.items.filter((it) => it.label || it.text)
      const inline = items.length > 0 && items.every((it) => it.label)
      return (
        <ul className={inline ? 'rp-inline' : 'rp-grid'}>
          {items.map((it) => (
            <li key={it.id}>
              {it.label && `${it.label}: `}
              {it.text}
            </li>
          ))}
        </ul>
      )
    }

    case 'entries':
      return (
        <div className="rp-entries">
          {section.entries.map((e) => (
            <div className="rp-entry" key={e.id} style={bulletVars(e.bullet)}>
              <div className="rp-entry-title">
                {[e.title, e.subtitle].filter(Boolean).join(' | ')}
              </div>
              {(e.start || e.end) && <div className="rp-date">{[e.start, e.end].filter(Boolean).join(' – ')}</div>}
              {detailItems(e.details).length > 0 && (
                <ul>
                  {detailItems(e.details).map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )
  }
}

/** 页眉：名字、意向职位、一行联系方式；Timeline 模版也复用这一部分 */
export function ProfessionalHeader({ profile }: { profile: Profile }) {
  const contacts = [profile.location, profile.phone, profile.email, profile.website].filter(Boolean)
  return (
    <header className="rp-header">
      <h1>{profile.name}</h1>
      {profile.jobTitle && <div className="rp-tagline">{profile.jobTitle}</div>}
      {contacts.length > 0 && (
        <ul className="rp-contact">
          {contacts.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
    </header>
  )
}

export default function ProfessionalResume({ profile, data }: TemplateProps<ResumeData>) {
  return (
    <div className="rp">
      <ProfessionalHeader profile={profile} />

      {data.sections
        .filter((s) => s.visible)
        .map((s) => (
          <section className="rp-section" key={s.id}>
            <h2>{s.title}</h2>
            <SectionBody section={s} />
          </section>
        ))}
    </div>
  )
}
