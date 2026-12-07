import type { CSSProperties, ComponentType } from 'react'
import type { CoverLetterData, DocStyle, DocType, Profile, ResumeData } from '../types'
import ClassicCoverLetter from './coverLetter/Classic'
import ClassicResume from './resume/Classic'
import ProfessionalResume from './resume/Professional'
import TimelineResume from './resume/Timeline'

export interface TemplateProps<D> {
  profile: Profile
  data: D
  /**
   * 只有编辑页的预览会传：每个区块标题旁边显示一个铅笔按钮，点了打开这个区块的编辑弹窗。
   * 按钮带 app-chrome，打印 / PDF 里不出现；模版缩略图不传，也就没有按钮
   */
  onEditSection?: (id: string) => void
  /** 只有编辑页的预览会传：头像圆圈可以点，点了选照片（有头像的模板才用） */
  onPickPhoto?: () => void
}

export interface TemplateDef<D> {
  id: string
  name: string
  component: ComponentType<TemplateProps<D>>
  /** 第一页顶部不留边距（顶部有通栏色块的模版用） */
  fullBleedTop?: boolean
}

/**
 * 新增模版：写一个组件，然后在这里登记即可。
 * 模版只负责结构和样式；颜色、字体、行距等通过 CSS 变量传入（见 styleToCssVars）。
 */
export const coverLetterTemplates: TemplateDef<CoverLetterData>[] = [
  { id: 'classic', name: 'Simple', component: ClassicCoverLetter },
]

export const resumeTemplates: TemplateDef<ResumeData>[] = [
  { id: 'classic', name: 'Simple', component: ClassicResume, fullBleedTop: true },
  { id: 'professional', name: 'Professional', component: ProfessionalResume },
  { id: 'timeline', name: 'Timeline', component: TimelineResume, fullBleedTop: true },
]

export const templatesFor = (doc: DocType) =>
  doc === 'resume' ? resumeTemplates : coverLetterTemplates

/** DocStyle → CSS 自定义属性，模版 CSS 里用 var(--accent) 等读取 */
export const styleToCssVars = (s: DocStyle): CSSProperties =>
  ({
    '--accent': s.color,
    '--font': s.fontFamily,
    '--font-size': `${s.fontSize}pt`,
    '--line-height': s.lineHeight,
    '--gap': `${s.paragraphSpacing}pt`,
    '--margin-x': `${s.marginX}mm`,
    '--margin-y': `${s.marginY}mm`,
  }) as CSSProperties
