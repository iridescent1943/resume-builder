import type {
  CoverLetterData,
  DocStyle,
  Entry,
  ListItem,
  Profile,
  ResumeData,
  ResumeSection,
  SectionKind,
} from './types'

export const uid = () => Math.random().toString(36).slice(2, 10)

export const FONT_OPTIONS: { label: string; value: string }[] = [
  { label: 'Montserrat', value: 'Montserrat, Arial, sans-serif' },
  { label: 'Open Sans', value: '"Open Sans", Arial, sans-serif' },
  { label: 'Lato', value: 'Lato, Arial, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Garamond', value: 'Garamond, "EB Garamond", serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Helvetica', value: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { label: 'Calibri', value: 'Calibri, Carlito, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
]

// 第一个是默认颜色：和界面里选中状态一样的绿色
export const COLOR_PRESETS = ['#16a34a', '#2563eb', '#334155', '#7c3aed', '#db2777', '#ea580c']

export const defaultProfile: Profile = {
  name: 'Full Name',
  tagline: 'Personal motto',
  location: 'City, Postcode',
  phone: '000 000 0000',
  email: 'just@example.com',
  website: 'https://github.com/username',
}

export const defaultCoverLetterStyle: DocStyle = {
  color: COLOR_PRESETS[0],
  fontFamily: FONT_OPTIONS[5].value, // Garamond
  fontSize: 11,
  lineHeight: 1.2,
  paragraphSpacing: 6,
  marginX: 15,
  marginY: 15,
}

export const defaultResumeStyle: DocStyle = {
  color: COLOR_PRESETS[0],
  fontFamily: FONT_OPTIONS[5].value, // Garamond
  fontSize: 10,
  lineHeight: 1.35,
  paragraphSpacing: 10,
  marginX: 10,
  marginY: 10,
}

// 求职信正文默认留空，由用户自己写
export const defaultCoverLetter: CoverLetterData = {
  body: '',
}

export const newListItem = (): ListItem => ({ id: uid(), label: '', text: '' })

export const newEntry = (): Entry => ({
  id: uid(),
  date: '',
  title: '',
  subtitle: '',
  details: '',
})

export const newSection = (title: string, kind: SectionKind, icon = 'star'): ResumeSection => ({
  id: uid(),
  title,
  kind,
  icon,
  visible: true,
  text: '',
  items: kind === 'list' ? [newListItem()] : [],
  entries: kind === 'entries' ? [newEntry()] : [],
})

/** 默认区块只给标题和图标，内容留空（各带一条空白条目），让用户自己填 */
export const defaultResume: ResumeData = {
  sections: [
    newSection('Education', 'entries', 'graduation'),
    newSection('Experience', 'entries', 'briefcase'),
    newSection('Skills', 'list', 'puzzle'),
  ],
}
