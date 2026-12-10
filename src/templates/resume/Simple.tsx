import { createElement, type ReactNode } from 'react'
import { iconFor, showSectionIcon } from '../../icons'
import SectionEditButton from '../SectionEditButton'
import { bulletVars, detailItems, resolveListLayout } from '../../defaults'
import type { Profile, ResumeData, ResumeSection } from '../../types'
import { richText, urlText } from '../richText'
import { linkItems } from '../../sectionLabels'
import Links from '../Links'
import type { TemplateProps } from '../registry'
import './simple.css'

/**
 * Resume · Simple
 * - 页眉：主题色通栏 + 白字，名字、意向职位、一行联系方式（用 • 分隔）
 * - 区块：左侧竖线时间轴，区块标题是大菱形图标，条目是小菱形
 */

function SectionBody({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case 'text':
      return <p className="rc-text rc-marker">{richText(section.text)}</p>

    // 横排时整组只放一个菱形
    case 'list':
      if (resolveListLayout(section) === 'inline')
        return (
          <ul className="rc-list inline rc-marker">
            {section.items.map((it) => (
              <li key={it.id}>
                {it.label && <strong>{it.label}: </strong>}
                {richText(it.text)}
              </li>
            ))}
          </ul>
        )
      return (
        <ul className="rc-list">
          {section.items.map((it) => (
            <li key={it.id} className="rc-marker">
              {it.label && <strong>{it.label}: </strong>}
              {richText(it.text)}
            </li>
          ))}
        </ul>
      )

    // 标签单独一行，下面是要点列表（和经历的 Details 一样）
    case 'detailed':
      return (
        <div className="rc-groups">
          {section.items.map((it) => (
            <div className="rc-group rc-marker" key={it.id} style={bulletVars(it.bullet)}>
              {/* 标签加粗、副标签斜体，后面紧跟 Links（前面一个小链接图标），排在同一行 */}
              {(it.label || it.sublabel || linkItems(it.links).length > 0) && (
                <div className="rc-group-head">
                  {it.label && <span className="rc-group-title">{it.label}</span>}
                  {it.sublabel && <span className="rc-group-sub">{it.sublabel}</span>}
                  <Links className="rc-links" items={linkItems(it.links)} icon />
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
        <div className="rc-entries">
          {section.entries.map((e) => (
            <div className="rc-entry rc-marker" key={e.id} style={bulletVars(e.bullet)}>
              {/* 时间分两行：第一行开始，第二行结束 */}
              <div className="rc-date">
                {e.start && <div>{e.end ? `${e.start} -` : e.start}</div>}
                {e.end && <div>{e.end}</div>}
              </div>
              <div className="rc-entry-main">
                <div className="rc-entry-title">{e.title}</div>
                {e.subtitle && <div className="rc-entry-sub">{e.subtitle}</div>}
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

/** 页眉：名字、意向职位、一行联系方式 */
function Header({ profile }: { profile: Profile }) {
  const contacts = [profile.location, profile.phone, profile.email].filter(Boolean) as ReactNode[]
  if (profile.website) contacts.push(urlText(profile.website))
  return (
    <header className="rc-header">
      <h1>{profile.name}</h1>
      {profile.jobTitle && <div className="rc-tagline">{profile.jobTitle}</div>}
      {contacts.length > 0 && (
        <ul className="rc-contact">
          {contacts.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
    </header>
  )
}

export default function SimpleResume({ profile, data, onEditSection }: TemplateProps<ResumeData>) {
  return (
    <div className="rc">
      <Header profile={profile} />
      <div className="rc-body">
        {data.sections
          .filter((s) => s.visible)
          .map((s) => (
            <section className="rc-section" key={s.id}>
              <h2>
                {showSectionIcon(s, true) && (
                  <span className="rc-icon" aria-hidden>
                    {createElement(iconFor(s.icon), { strokeWidth: 2 })}
                  </span>
                )}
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
