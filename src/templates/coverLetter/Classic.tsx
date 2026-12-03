import { Mail, MapPin, Phone } from 'lucide-react'
import type { CoverLetterData } from '../../types'
import type { TemplateProps } from '../registry'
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

export default function ClassicCoverLetter({ profile, data }: TemplateProps<CoverLetterData>) {
  const paragraphs = data.body.split(/\n\s*\n/).filter((p) => p.trim())

  return (
    <div className="clc">
      <aside className="clc-side">
        <ul className="clc-contacts">
          {/* 联系方式图标固定，不让用户自定义 */}
          {profile.location && <li><span className="clc-icon"><MapPin /></span>{profile.location}</li>}
          {profile.phone && <li><span className="clc-icon"><Phone /></span>{profile.phone}</li>}
          {profile.email && <li><span className="clc-icon"><Mail /></span>{profile.email}</li>}
        </ul>
      </aside>

      <main className="clc-main">
        <header className="clc-header">
          <div className="clc-avatar">{initials(profile.name)}</div>
          <div>
            <Name name={profile.name} />
            {profile.tagline && <p className="clc-tagline">"{profile.tagline}"</p>}
          </div>
        </header>

        <div className="clc-body">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </main>
    </div>
  )
}
