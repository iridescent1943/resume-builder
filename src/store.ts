import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  defaultCoverLetter,
  defaultCoverLetterStyle,
  defaultProfile,
  defaultResume,
  defaultResumeStyle,
  fontFamily,
  moveBulletToEntries,
  upgradeEntries,
  COLOR_PRESETS,
} from './defaults'
import { removeLinkIcons } from './sectionLabels'
import type {
  CoverLetterData,
  DocStyle,
  DocType,
  PhotoSettings,
  Profile,
  ResumeData,
  ResumeSection,
} from './types'

interface DocState<T> {
  templateId: string
  style: DocStyle
  data: T
  /** 这份文档的照片，简历和求职信各一份、互不影响 */
  photo?: PhotoSettings
}

/**
 * 旧数据：照片存在 profile 上（photo / photoSource / photoCrop / photoShape / photoRatio / photoSize），简历和求职信共用。
 * 改成两边各一份：复制到 resume.photo 和 coverLetter.photo（还没有的话），再从 profile 上删掉。存储迁移和导入 JSON 都用
 */
function movePhotoToDocs(state: unknown) {
  const st = state as { profile?: Record<string, unknown>; resume?: { photo?: PhotoSettings }; coverLetter?: { photo?: PhotoSettings } } | undefined
  const p = st?.profile
  if (!p) return
  const keys = { photo: 'image', photoSource: 'source', photoCrop: 'crop', photoShape: 'shape', photoRatio: 'ratio' } as const
  const settings: Record<string, unknown> = {}
  for (const [old, key] of Object.entries(keys)) {
    if (p[old] !== undefined && p[old] !== '') settings[key] = p[old]
    delete p[old]
  }
  delete p.photoSize // 照片大小后来改成由模版决定，不再存
  if (!settings.image) return
  for (const d of [st?.resume, st?.coverLetter]) if (d && !d.photo) d.photo = { ...(settings as PhotoSettings) }
}

interface AppState {
  docType: DocType
  profile: Profile
  coverLetter: DocState<CoverLetterData>
  resume: DocState<ResumeData>
  /** 预览里每个区块旁边的编辑（铅笔）按钮是否显示，预览顶栏的开关；界面偏好，不随 Export Data 导出 */
  showEditButtons: boolean
  /** 用户给模版起的名字（按文档类型、模版 id）；没起过的用 registry.ts 里的默认名字。界面偏好，不随 Export Data 导出 */
  templateNames: Partial<Record<DocType, Record<string, string>>>

  setDocType: (t: DocType) => void
  setShowEditButtons: (v: boolean) => void
  /** 给模版改名；空字符串 = 恢复默认名字 */
  setTemplateName: (doc: DocType, id: string, name: string) => void
  setProfile: (patch: Partial<Profile>) => void
  setTemplate: (doc: DocType, templateId: string) => void
  /** 改这份文档的照片设置；null = 删掉照片 */
  setPhoto: (doc: DocType, patch: Partial<PhotoSettings> | null) => void
  setStyle: (doc: DocType, patch: Partial<DocStyle>) => void
  resetStyle: (doc: DocType) => void
  setCoverLetter: (patch: Partial<CoverLetterData>) => void
  setSections: (fn: (sections: ResumeSection[]) => ResumeSection[]) => void
  updateSection: (id: string, patch: Partial<ResumeSection>) => void
  importAll: (json: unknown) => void
}

const initial = {
  docType: 'resume' as DocType,
  profile: defaultProfile,
  coverLetter: { templateId: 'classic', style: defaultCoverLetterStyle, data: defaultCoverLetter },
  resume: { templateId: 'simple', style: defaultResumeStyle, data: defaultResume },
  showEditButtons: false,
  templateNames: {} as Partial<Record<DocType, Record<string, string>>>,
}

// persist：所有内容自动存到 localStorage，刷新页面不会丢
export const useStore = create<AppState>()(
  persist(
    (set) => ({
      ...initial,

      setDocType: (docType) => set({ docType }),
      setShowEditButtons: (showEditButtons) => set({ showEditButtons }),
      setTemplateName: (doc, id, name) =>
        set((s) => {
          const names = { ...s.templateNames[doc] }
          if (name.trim()) names[id] = name.trim()
          else delete names[id]
          return { templateNames: { ...s.templateNames, [doc]: names } }
        }),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      setTemplate: (doc, templateId) => set((s) => ({ [doc]: { ...s[doc], templateId } })),
      setPhoto: (doc, patch) =>
        set((s) => ({ [doc]: { ...s[doc], photo: patch ? { ...s[doc].photo, ...patch } : undefined } })),
      setStyle: (doc, patch) =>
        set((s) => ({ [doc]: { ...s[doc], style: { ...s[doc].style, ...patch } } })),
      resetStyle: (doc) =>
        set((s) => ({
          [doc]: {
            ...s[doc],
            style: doc === 'resume' ? defaultResumeStyle : defaultCoverLetterStyle,
          },
        })),
      setCoverLetter: (patch) =>
        set((s) => ({
          coverLetter: { ...s.coverLetter, data: { ...s.coverLetter.data, ...patch } },
        })),
      setSections: (fn) =>
        set((s) => ({
          resume: { ...s.resume, data: { ...s.resume.data, sections: fn(s.resume.data.sections) } },
        })),
      updateSection: (id, patch) =>
        set((s) => ({
          resume: {
            ...s.resume,
            data: {
              ...s.resume.data,
              sections: s.resume.data.sections.map((sec) =>
                sec.id === id ? { ...sec, ...patch } : sec,
              ),
            },
          },
        })),
      importAll: (json) => {
        const j = json as Partial<typeof initial>
        moveBulletToEntries(j.resume) // 旧版文件：整份简历 / 每个区块的要点符号分到每个条目
        movePhotoToDocs(j) // 旧版文件：照片在 profile 上，分到简历和求职信各一份
        set((s) => ({
          profile: j.profile ?? s.profile,
          coverLetter: j.coverLetter ?? s.coverLetter,
          // 旧版导出的文件：经历的 date 转成 start / end，Details 改成空一行分隔
          resume: j.resume ? { ...j.resume, data: upgradeEntries(j.resume.data) ?? j.resume.data } : s.resume,
        }))
      },
    }),
    {
      name: 'resume-builder',
      version: 32,
      // 旧版的默认值换成新的默认值；用户自己填过的内容不动
      migrate: (persisted, version) => {
        const st = persisted as typeof initial
        if (version < 2 && st?.profile) {
          if (st.profile.name === 'Your Name') st.profile.name = 'Full Name'
          const body = st.coverLetter?.data?.body
          if (body?.endsWith('\nYour Name')) st.coverLetter.data.body = body.replace(/Your Name$/, 'Full Name')
        }
        if (version < 3 && st?.profile?.email === 'you@example.com') st.profile.email = 'info@example.com'
        if (version < 5 && st?.profile?.tagline === 'Say something') st.profile.tagline = 'Personal motto'
        if (version < 6 && st?.profile?.website === 'https://github.com/your-name') st.profile.website = 'https://github.com/username'
        if (version < 7 && st?.profile?.email === 'info@example.com') st.profile.email = 'just@example.com'
        // 旧的求职信模板（含中文提示）还没被改过的话，换成新的模板
        if (version < 8 && st?.coverLetter?.data?.body?.includes('(空一行即开始新段落)')) {
          const b = st.coverLetter.data.body
          const old = /^Dear Hiring Manager,\n\nI am writing to apply for the \[Position\] role at \[Company\]\. \.\.\.\n\n\(空一行即开始新段落\)\n\nYours sincerely,\n(Your|Full) Name$/
          if (old.test(b)) st.coverLetter.data.body = 'Dear Hiring Manager,\n\nYour letter goes here.\n\nYours sincerely,\nFull Name'
        }
        if (version < 9 && st?.coverLetter?.data?.body === 'Dear Hiring Manager,\n\nYour letter goes here.\n\nYours sincerely,\nFull Name') {
          st.coverLetter.data.body = 'Dear Hiring Manager,\n\nSome words here.\n\nBest Regards,\nFull Name'
        }
        if (version < 10 && st?.coverLetter?.data?.body === 'Dear Hiring Manager,\n\nSome words here.\n\nBest Regards,\nFull Name') {
          st.coverLetter.data.body = ''
        }
        // 默认主题色从蓝绿色改成灰黑色：还在用旧默认色的文档一起换掉
        if (version < 11) {
          for (const d of [st?.resume, st?.coverLetter]) if (d?.style?.color === '#14b8a6') d.style.color = '#334155'
        }
        // 默认字体改成 Garamond：还在用旧默认字体（简历 Montserrat、求职信 Times New Roman）的换掉
        if (version < 12) {
          if (st?.resume?.style?.fontFamily === fontFamily('Montserrat')) st.resume.style.fontFamily = fontFamily('Garamond')
          if (st?.coverLetter?.style?.fontFamily === fontFamily('Times New Roman')) st.coverLetter.style.fontFamily = fontFamily('Garamond')
        }
        // 默认的 “Programming Skills” 改名为 “Skills”，并移到最后
        if (version < 13 && st?.resume?.data?.sections) {
          const ss = st.resume.data.sections
          const i = ss.findIndex((x) => x.title === 'Programming Skills')
          if (i !== -1) {
            const [sec] = ss.splice(i, 1)
            ss.push({ ...sec, title: 'Skills' })
          }
        }
        // 默认主题色改成界面绿色，青绿色从预设里去掉：还在用旧默认色（灰黑）或青绿色的换成绿色
        if (version < 14) {
          for (const d of [st?.resume, st?.coverLetter]) {
            if (d?.style && ['#334155', '#14b8a6'].includes(d.style.color)) d.style.color = '#16a34a'
          }
        }
        // 试过浅一档的绿（#22c55e）后又改回界面绿色
        if (version < 16) {
          for (const d of [st?.resume, st?.coverLetter]) if (d?.style?.color === '#22c55e') d.style.color = '#16a34a'
        }
        // 新增意向职位（简历页眉用），旧数据补上默认值
        if (version < 17 && st?.profile && st.profile.jobTitle === undefined) st.profile.jobTitle = defaultProfile.jobTitle
        // 必填项改成默认留空 + 占位文字：还是旧默认值（没改过）的清空，让占位文字显示出来
        if (version < 18 && st?.profile) {
          const p = st.profile
          if (p.name === 'Full Name') p.name = ''
          if (p.location === 'City, Postcode') p.location = ''
          if (p.phone === '000 000 0000') p.phone = ''
          if (p.email === 'just@example.com') p.email = ''
        }
        // 默认字体从 Garamond 改成 Times New Roman：还在用旧默认字体的文档一起换掉
        if (version < 19) {
          for (const d of [st?.resume, st?.coverLetter]) {
            if (d?.style?.fontFamily === fontFamily('Garamond')) d.style.fontFamily = fontFamily('Times New Roman')
          }
        }
        // 经历条目的时间从一个 date 拆成开始 / 结束两个字段
        // 版本 20：时间拆成 start / end；版本 21：Details 改成空一行分隔
        if (version < 21) upgradeEntries(st?.resume?.data)
        // 版本 22：要点符号从整份简历一个设置改成每个区块各自设置；版本 23：再改成每个条目各自设置
        if (version < 23) moveBulletToEntries(st?.resume)
        // 版本 24：选填项（职位、个性签名、网址）也改成默认留空 + 灰色占位文字；还是旧默认值（没改过）的清空
        if (version < 24 && st?.profile) {
          const p = st.profile
          if (p.jobTitle === 'Job Title') p.jobTitle = ''
          if (p.tagline === 'Personal motto') p.tagline = ''
          if (p.website === 'https://github.com/username') p.website = ''
        }
        // 版本 25：默认字体从 Times New Roman 改成 Arial：还在用旧默认字体的文档一起换掉
        if (version < 25) {
          for (const d of [st?.resume, st?.coverLetter]) {
            if (d?.style?.fontFamily === fontFamily('Times New Roman')) d.style.fontFamily = fontFamily('Arial')
          }
        }
        // 版本 26（已撤销）曾给 Links 每条的第一个链接加 "icon" 标记；版本 27：去掉这个标记，Links 恢复原样
        // （链接图标还是模板里整组前面一个）。版本 26 没改过的数据里没有这个标记，什么都不会变
        if (version < 27) removeLinkIcons(st?.resume?.data)
        // 简历只留一个模版：原来的 Simple（classic）、Professional 删掉，Timeline 改名为 Simple（id 是 simple）
        if (version < 28 && st?.resume) st.resume.templateId = 'simple'
        // 预览里的编辑（铅笔）按钮默认改成关闭：旧数据里的开关也一起关掉
        if (version < 29 && st) st.showEditButtons = false
        // 版本 30：求职信默认行高 1.2 → 1.25、段距 6 → 10pt；还是旧默认值（没改过）的一起换掉
        if (version < 30 && st?.coverLetter?.style) {
          const cs = st.coverLetter.style
          if (cs.lineHeight === 1.2) cs.lineHeight = 1.25
          if (cs.paragraphSpacing === 6) cs.paragraphSpacing = 10
        }
        // 版本 31：照片从 profile（两边共用）改成简历、求职信各一份
        if (version < 31) movePhotoToDocs(st)
        // 版本 32：预设色换成低饱和的一组，还在用旧预设的按位置换成对应的新色
        if (version < 32) {
          const old = ['#16a34a', '#2563eb', '#334155', '#7c3aed', '#db2777', '#ea580c']
          for (const d of [st?.resume, st?.coverLetter]) {
            const i = d?.style ? old.indexOf(d.style.color) : -1
            if (i !== -1) d.style.color = COLOR_PRESETS[i]
          }
        }
        return st
      },
    },
  ),
)
