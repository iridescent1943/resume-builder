import { TextInput } from '../components/fields'
import { useStore } from '../store'

/**
 * 个人信息在简历和求职信之间共用，但两边显示的栏目不同：
 * 求职信 = 显示 Tagline、不显示 Website；简历 = 反过来
 */
export default function ProfileEditor({ forCoverLetter = false }: { forCoverLetter?: boolean }) {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)

  return (
    // 不用卡片边框，只有一个标题，下面直接是输入框
    <div className="group">
      <h4 className="group-title">Personal info</h4>
      <TextInput label="Name" value={profile.name} onChange={(name) => setProfile({ name })} />
      {forCoverLetter && (
        <TextInput label="Tagline" value={profile.tagline} onChange={(tagline) => setProfile({ tagline })} />
      )}
      <TextInput label="Location" value={profile.location} onChange={(location) => setProfile({ location })} />
      <TextInput label="Phone" value={profile.phone} onChange={(phone) => setProfile({ phone })} />
      <TextInput label="Email" value={profile.email} onChange={(email) => setProfile({ email })} />
      {!forCoverLetter && (
        <TextInput label="Website" value={profile.website} onChange={(website) => setProfile({ website })} />
      )}
    </div>
  )
}
