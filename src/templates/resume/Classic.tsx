import { createElement } from 'react'
import { iconFor } from '../../icons'
import { bulletVars, detailItems } from '../../defaults'
import type { ResumeData, ResumeSection } from '../../types'
import type { TemplateProps } from '../registry'
import './classic.css'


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
            <div className="rc-entry rc-marker" key={e.id} style={bulletVars(e.bullet)}>
              {/* 时间分两行：第一行开始，第二行结束 */}
              <div className="rc-date">
                {e.start && <div>{e.start}</div>}
                {e.end && <div>{e.end}</div>}
              </div>
              <div className="rc-entry-main">
                <div className="rc-entry-title">{e.title}</div>
                {e.subtitle && <div className="rc-entry-sub">{e.subtitle}</div>}
                {detailItems(e.details).length > 0 && (
                  <ul>
                    {detailItems(e.details).map((l, i) => (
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

/** 时间轴式的区块列表；Timeline 模版也复用这一部分 */
export function ClassicBody({ data }: { data: ResumeData }) {
  return (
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
  )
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

      <ClassicBody data={data} />
    </div>
  )
}
