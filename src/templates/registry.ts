import type { CSSProperties, ComponentType } from 'react'
import type { CoverLetterData, DocStyle, DocType, ListLayout, PhotoSettings, PhotoShape, Profile, ResumeData } from '../types'
import ClassicCoverLetter from './coverLetter/Classic'
import BannerCoverLetter from './coverLetter/Banner'
import CenteredCoverLetter from './coverLetter/Centered'
import SimpleResume from './resume/Simple'
import ElegantResume from './resume/Elegant'
import BannerResume from './resume/Banner'

export interface TemplateProps<D> {
  profile: Profile
  data: D
  /** 这份文档自己的照片（简历和求职信各一份）；缩略图不传 = 没照片 */
  photo?: PhotoSettings
  /**
   * 只有编辑页的预览会传：每个区块标题旁边显示一个铅笔按钮，点了打开这个区块的编辑弹窗。
   * 按钮带 app-chrome，打印 / PDF 里不出现；模版缩略图不传，也就没有按钮
   */
  onEditSection?: (id: string) => void
  /**
   * 只有编辑页的预览会传（有照片的模板才用）：
   * onEditPhoto = 点照片本身，重新剪裁当前照片（还没照片时等于上传）；
   * onUploadPhoto = 点照片右下角的上传圆标，选一张新照片
   */
  onEditPhoto?: () => void
  onUploadPhoto?: () => void
  /** 只有编辑页的预览会传（photoSides 的模版）：照片换到页眉另一边 */
  onSwapPhotoSide?: () => void
}

export interface TemplateDef<D> {
  id: string
  name: string
  component: ComponentType<TemplateProps<D>>
  /** 第一页顶部不留边距（顶部有通栏色块的模版用） */
  fullBleedTop?: boolean
  /**
   * 版面上有照片时填支持的照片形状：circle 圆形 / square 圆角方框（比例默认 1:1），第一个是默认。
   * 填了侧栏的 Personal info 里才显示 Photo；支持不止一种时，Edit photo 里可以选形状。
   * 剪裁框、侧栏缩略图、模版里的照片都按实际形状（resolvePhotoShape）显示；模版组件自己也要按 photo.shape 画对应的形状
   */
  photoShapes?: readonly PhotoShape[]
  /** 允许用户在 Edit photo 里调整方框照片的比例；模版组件要按 photo.ratio 画照片。照片宽度由模版自己定 */
  photoCustom?: boolean
  /** 预览里可以用 ⇄ 按钮把照片换到页眉另一边（photo.side） */
  photoSides?: boolean
  /** Simple list 的默认排法，用户可按区块修改（section.listLayout）。不填 = lines */
  listLayout?: ListLayout
  /** 区块标题默认显示图标，用户可按区块关闭（section.showIcon） */
  sectionIcons?: boolean
}

/**
 * 新增模版：写一个组件，然后在这里登记即可。
 * 显示名字按顺序叫 One、Two、Three……（只是界面上的名字；id 会存进用户数据，不要改）
 * 模版只负责结构和样式；颜色、字体、行距等通过 CSS 变量传入（见 styleToCssVars）。
 */
export const coverLetterTemplates: TemplateDef<CoverLetterData>[] = [
  { id: 'classic', name: 'One', component: ClassicCoverLetter, photoShapes: ['circle'] },
  { id: 'banner', name: 'Two', component: BannerCoverLetter, fullBleedTop: true, photoShapes: ['square', 'circle'], photoCustom: true, photoSides: true },
  { id: 'centered', name: 'Three', component: CenteredCoverLetter },
]

export const resumeTemplates: TemplateDef<ResumeData>[] = [
  { id: 'simple', name: 'One', component: SimpleResume, fullBleedTop: true, sectionIcons: true },
  { id: 'elegant', name: 'Two', component: ElegantResume, photoShapes: ['square', 'circle'], photoCustom: true },
  { id: 'banner', name: 'Three', component: BannerResume, fullBleedTop: true, photoShapes: ['square', 'circle'], photoCustom: true, photoSides: true, listLayout: 'inline' },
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
