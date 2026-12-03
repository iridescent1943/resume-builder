import { createElement } from 'react'
import { iconFor } from '../../icons'
import type { ResumeData, ResumeSection } from '../../types'
import type { TemplateProps } from '../registry'
import './classic.css'

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="rc-text rc-marker">{section.text}</p>

    case 'list':
      return (
        <ul className="rc-list">
          {section.items.map((it) => (
            <li key={it.id} className="rc-marker">
              {it.label && <strong>{it.label}: </strong>}
              {it.text}
            </li>
          ))}
        </ul>
      )

    case 'entries':
      return (
        <div className="rc-entries">
          {section.entries.map((e) => (
            <div className="rc-entry rc-marker" key={e.id}>
              <div className="rc-date">{e.date}</div>
              <div className="rc-entry-main">
                <div className="rc-entry-title">{e.title}</div>
                {e.subtitle && <div className="rc-entry-sub">{e.subtitle}</div>}
                {lines(e.details).length > 0 && (
                  <ul>
                    {lines(e.details).map((l, i) => (
                      <li key={i}>{l}</li>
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

export default function ClassicResume({ profile, data }: TemplateProps<ResumeData>) {
  return (
    <div className="rc">
      <header className="rc-header">
        <h1>{profile.name}</h1>
        {profile.website && <div className="rc-link">{profile.website}</div>}
        <dl className="rc-contact">
          {profile.location && (<div><dt>Address</dt><dd>{profile.location}</dd></div>)}
          {profile.phone && (<div><dt>Phone</dt><dd>{profile.phone}</dd></div>)}
          {profile.email && (<div><dt>E-mail</dt><dd>{profile.email}</dd></div>)}
        </dl>
      </header>

      <div className="rc-body">
        {data.sections
          .filter((s) => s.visible)
          .map((s) => (
            <section className="rc-section" key={s.id}>
              <h2>
                <span className="rc-icon" aria-hidden>
                  {createElement(iconFor(s.icon), { strokeWidth: 2 })}
                </span>
                {s.title}
              </h2>
              <SectionBody section={s} />
            </section>
          ))}
      </div>
    </div>
  )
}
