import { ImagePlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Field, TextInput } from '../components/fields'
import { PROFILE_PLACEHOLDERS as PH, photoHW, resolvePhotoShape } from '../defaults'
import { useStore } from '../store'
import { coverLetterTemplates, resumeTemplates } from '../templates/registry'
import type { DocType, PhotoShape } from '../types'
import { URL_ERROR, isValidWebsite } from '../url'
import { usePhotoPicker } from './photo'

/** 删除照片时保留形状、比例和左右位置，占位留在用户选的位置 */
const REMOVE_PHOTO = { image: undefined, source: undefined, crop: undefined }

/**
 * 头像照片：小缩略图（形状跟着当前模版）+ 上传新照片 / 删除。
 * 点缩略图 = 编辑当前照片（重新剪裁，不用重新上传）；还没照片时点缩略图也是上传
 */
function PhotoInput({ doc, shapes, custom }: { doc: DocType; shapes: readonly PhotoShape[]; custom?: boolean }) {
  // 照片是这份文档自己的（简历和求职信各一份）
  const photo = useStore((s) => s[doc].photo?.image)
  const shape = resolvePhotoShape(shapes, useStore((s) => s[doc].photo?.shape))
  const ratio = useStore((s) => s[doc].photo?.ratio)
  // 缩略图高 40px，方框的宽度按比例（模版不允许调比例时用默认 1:1）
  const thumbW = shape === 'square' ? Math.round(40 / photoHW(shape, custom ? ratio : undefined)) : undefined
  const setPhoto = useStore((s) => s.setPhoto)
  const { element, pick, edit, error } = usePhotoPicker({ doc, shapes, custom })

  return (
    <>
      <Field label="Photo" optional>
        <div className="photo-input">
          <button
            type="button"
            className={`photo-thumb ${shape}`}
            style={thumbW ? { width: thumbW } : undefined}
            title={photo ? 'Edit photo' : 'Upload photo'}
            aria-label={photo ? 'Edit photo' : 'Upload photo'}
            onClick={edit}
          >
            {photo && <img src={photo} alt="" />}
          </button>
          {/* 两个按钮都只放图标，样式一致：上传 / 更换、删除 */}
          <button
            type="button"
            className="icon-btn"
            title={photo ? 'Upload a new photo' : 'Upload photo'}
            aria-label={photo ? 'Upload a new photo' : 'Upload photo'}
            onClick={pick}
          >
            <ImagePlus size={15} />
          </button>
          {photo && (
            <button type="button" className="icon-btn danger" title="Remove photo" aria-label="Remove photo" onClick={() => setPhoto(doc, REMOVE_PHOTO)}>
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
 * 求职信 = 显示 Tagline（座右铭）；简历 = 显示 Job title（意向职位）；模版带照片时显示 Photo；
 * 两边都有 Website，但分开填（求职信存在 letterWebsite），其余栏目两边共用
 */
export default function ProfileEditor({ forCoverLetter = false }: { forCoverLetter?: boolean }) {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)
  // 当前模版版面上有照片时才显示 Photo，形状跟着模版；照片简历和求职信各一份，互不影响
  const tpl = useStore((s) =>
    forCoverLetter
      ? coverLetterTemplates.find((t) => t.id === s.coverLetter.templateId)
      : resumeTemplates.find((t) => t.id === s.resume.templateId),
  )

  return (
    // 不用卡片边框，只有一个标题，下面直接是输入框
    <div className="group">
      <h4 className="group-title">Personal info</h4>
      {tpl?.photoShapes && <PhotoInput doc={forCoverLetter ? 'coverLetter' : 'resume'} shapes={tpl.photoShapes} custom={tpl.photoCustom} />}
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
