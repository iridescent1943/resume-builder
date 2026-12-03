import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  defaultCoverLetter,
  defaultCoverLetterStyle,
  defaultProfile,
  defaultResume,
  defaultResumeStyle,
  FONT_OPTIONS,
} from './defaults'
import type {
  CoverLetterData,
  DocStyle,
  DocType,
  Profile,
  ResumeData,
  ResumeSection,
} from './types'

interface DocState<T> {
  templateId: string
  style: DocStyle
  data: T
}

interface AppState {
  docType: DocType
  profile: Profile
  coverLetter: DocState<CoverLetterData>
  resume: DocState<ResumeData>

  setDocType: (t: DocType) => void
  setProfile: (patch: Partial<Profile>) => void
  setTemplate: (doc: DocType, templateId: string) => void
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
  resume: { templateId: 'classic', style: defaultResumeStyle, data: defaultResume },
}

// persist：所有内容自动存到 localStorage，刷新页面不会丢
export const useStore = create<AppState>()(
  persist(
    (set) => ({
      ...initial,

      setDocType: (docType) => set({ docType }),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      setTemplate: (doc, templateId) => set((s) => ({ [doc]: { ...s[doc], templateId } })),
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
        set((s) => ({
          profile: j.profile ?? s.profile,
          coverLetter: j.coverLetter ?? s.coverLetter,
          resume: j.resume ?? s.resume,
        }))
      },
    }),
    {
      name: 'resume-builder',
      version: 16,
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
          if (st?.resume?.style?.fontFamily === FONT_OPTIONS[0].value) st.resume.style.fontFamily = FONT_OPTIONS[5].value
          if (st?.coverLetter?.style?.fontFamily === FONT_OPTIONS[3].value) st.coverLetter.style.fontFamily = FONT_OPTIONS[5].value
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
        return st
      },
    },
  ),
)
