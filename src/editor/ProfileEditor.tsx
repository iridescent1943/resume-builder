import { TextInput } from '../components/fields'
import { PROFILE_PLACEHOLDERS as PH } from '../defaults'
import { useStore } from '../store'

/**
 * 个人信息在简历和求职信之间共用，但两边显示的栏目不同：
 * 求职信 = 显示 Tagline（座右铭）、不显示 Website；简历 = 显示 Job title（意向职位）和 Website
 */
export default function ProfileEditor({ forCoverLetter = false }: { forCoverLetter?: boolean }) {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)

  return (
    // 不用卡片边框，只有一个标题，下面直接是输入框
    <div className="group">
      <h4 className="group-title">Personal info</h4>
      <TextInput label="Name" placeholder={PH.name} value={profile.name} onChange={(name) => setProfile({ name })} />
      {!forCoverLetter && (
        <TextInput label="Headline / Job title" optional placeholder={PH.jobTitle} value={profile.jobTitle} onChange={(jobTitle) => setProfile({ jobTitle })} />
      )}
      {forCoverLetter && (
        <TextInput label="Tagline" optional placeholder={PH.tagline} value={profile.tagline} onChange={(tagline) => setProfile({ tagline })} />
      )}
      <TextInput label="Location" placeholder={PH.location} value={profile.location} onChange={(location) => setProfile({ location })} />
      <TextInput label="Phone" placeholder={PH.phone} value={profile.phone} onChange={(phone) => setProfile({ phone })} />
      <TextInput label="Email" placeholder={PH.email} value={profile.email} onChange={(email) => setProfile({ email })} />
      {!forCoverLetter && (
        <TextInput label="Website" optional placeholder={PH.website} value={profile.website} onChange={(website) => setProfile({ website })} />
      )}
    </div>
  )
}
