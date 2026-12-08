import { ImagePlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Field, TextInput } from '../components/fields'
import { PROFILE_PLACEHOLDERS as PH } from '../defaults'
import { useStore } from '../store'
import { URL_ERROR, isValidWebsite } from '../url'
import { usePhotoPicker } from './photo'

/** 头像照片：小圆形缩略图 + 上传 / 更换 / 删除 */
function PhotoInput() {
  const photo = useStore((s) => s.profile.photo)
  const setProfile = useStore((s) => s.setProfile)
  const { element, pick, error } = usePhotoPicker()

  return (
    <>
      <Field label="Photo" optional>
        <div className="photo-input">
          <div className="photo-thumb">{photo && <img src={photo} alt="" />}</div>
          {/* 两个按钮都只放图标，样式一致：上传 / 更换、删除 */}
          <button
            type="button"
            className="icon-btn"
            title={photo ? 'Change photo' : 'Upload photo'}
            aria-label={photo ? 'Change photo' : 'Upload photo'}
            onClick={pick}
          >
            <ImagePlus size={15} />
          </button>
          {photo && (
            <button type="button" className="icon-btn danger" title="Remove photo" aria-label="Remove photo" onClick={() => setProfile({ photo: '' })}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
        {error && <span className="photo-error">{error}</span>}
      </Field>
      {/* 文件输入框和剪裁弹窗放在 <label> 外面：否则在弹窗里点击会被 label 转成点上传按钮 */}
      {element}
    </>
  )
}

/**
 * Website 输入框：离开输入框时检查是不是网址（见 url.ts），不是就用橙色提示；
 * 提示出来以后边改边检查，改对了马上消失。还没离开过输入框时不提示，免得刚开始打字就报错
 */
function WebsiteInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [touched, setTouched] = useState(false)
  return (
    <TextInput
      label="Website"
      optional
      placeholder={PH.website}
      value={value}
      onChange={onChange}
      onBlur={() => setTouched(true)}
      error={touched && !isValidWebsite(value) ? URL_ERROR : undefined}
    />
  )
}

/**
 * 个人信息在简历和求职信之间共用，但两边显示的栏目不同：
 * 求职信 = 显示 Photo（头像）和 Tagline（座右铭）；简历 = 显示 Job title（意向职位）；
 * 两边都有 Website，但分开填（求职信存在 letterWebsite），其余栏目两边共用
 */
export default function ProfileEditor({ forCoverLetter = false }: { forCoverLetter?: boolean }) {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)

  return (
    // 不用卡片边框，只有一个标题，下面直接是输入框
    <div className="group">
      <h4 className="group-title">Personal info</h4>
      {forCoverLetter && <PhotoInput />}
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
      {/* 网址两边分开填：简历和求职信可以放不同的链接 */}
      {forCoverLetter ? (
        <WebsiteInput key="letter" value={profile.letterWebsite ?? ''} onChange={(letterWebsite) => setProfile({ letterWebsite })} />
      ) : (
        <WebsiteInput key="resume" value={profile.website} onChange={(website) => setProfile({ website })} />
      )}
    </div>
  )
}
