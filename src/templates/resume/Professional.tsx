import type { ReactNode } from 'react'
import { bulletVars, detailItems } from '../../defaults'
import type { Profile, ResumeData, ResumeSection } from '../../types'
import type { TemplateProps } from '../registry'
import { richText, urlText } from '../richText'
import { linkItems } from '../../sectionLabels'
import Links from '../Links'
import SectionEditButton from '../SectionEditButton'
import './professional.css'


function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="rp-text">{richText(section.text)}</p>

    case 'list': {
      // 每条都有标签（如 "Languages: ..."）时排成一行，用 • 分隔；否则排成技能格子
      const items = section.items.filter((it) => it.label || it.text)
      const inline = items.length > 0 && items.every((it) => it.label)
      return (
        <ul className={inline ? 'rp-inline' : 'rp-grid'}>
          {items.map((it) => (
            <li key={it.id}>
              {it.label && `${it.label}: `}
              {richText(it.text)}
            </li>
          ))}
        </ul>
      )
    }

    // 标签单独一行，下面是要点列表：直接用经历条目的样式，只是没有日期
    case 'detailed':
      return (
        <div className="rp-entries">
          {section.items.map((it) => (
            <div className="rp-entry" key={it.id} style={bulletVars(it.bullet)}>
              {/* 标签加粗、副标签斜体，后面紧跟 Links（前面一个小链接图标），排在同一行 */}
              {(it.label || it.sublabel || linkItems(it.links).length > 0) && (
                <div className="rp-group-head">
                  {it.label && <span className="rp-entry-title">{it.label}</span>}
                  {it.sublabel && <span className="rp-group-sub">{it.sublabel}</span>}
                  <Links className="rp-links" items={linkItems(it.links)} icon />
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
                    <li key={i}>{richText(l)}</li>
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
  const contacts = [profile.location, profile.phone, profile.email].filter(Boolean) as ReactNode[]
  if (profile.website) contacts.push(urlText(profile.website))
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

export default function ProfessionalResume({ profile, data, onEditSection }: TemplateProps<ResumeData>) {
  return (
    <div className="rp">
      <ProfessionalHeader profile={profile} />

      {data.sections
        .filter((s) => s.visible)
        .map((s) => (
          <section className="rp-section" key={s.id}>
            <h2>
              {s.title}
              {onEditSection && <SectionEditButton title={s.title} onClick={() => onEditSection(s.id)} />}
            </h2>
            <SectionBody section={s} />
          </section>
        ))}
    </div>
  )
}
