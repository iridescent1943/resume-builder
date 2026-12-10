import type {
  BulletStyle,
  CoverLetterData,
  DocStyle,
  Entry,
  ListItem,
  ListLayout,
  NumberingStyle,
  PhotoRatio,
  PhotoShape,
  Profile,
  ResumeData,
  ResumeSection,
  SectionKind,
} from './types'

export const uid = () => Math.random().toString(36).slice(2, 10)

export const FONT_OPTIONS = [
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
] as const satisfies readonly { label: string; value: string }[]

export type FontLabel = (typeof FONT_OPTIONS)[number]['label']

/** 按字体名称取 CSS font-family，不依赖列表顺序（名称写错会在编译时报错） */
export const fontFamily = (label: FontLabel): string => FONT_OPTIONS.find((f) => f.label === label)!.value

// 第一个是默认颜色：和界面里选中状态一样的绿色
export const COLOR_PRESETS = ['#16a34a', '#2563eb', '#334155', '#7c3aed', '#db2777', '#ea580c']

/**
 * 必填的个人信息：默认留空，输入框里显示占位文字；
 * 没填时预览 / 打印也用占位文字顶上（见 withPlaceholders），简历上不会空一块
 */
export const PROFILE_PLACEHOLDERS = {
  name: 'Full Name',
  location: 'City, Country',
  phone: '000 000 0000',
  email: 'just@example.com',
  // 下面三个是选填项：编辑区照样显示灰色占位文字，但预览里不补（withPlaceholders 不处理），没填就不出现
  jobTitle: 'Job Title',
  tagline: 'Personal motto',
  website: 'https://github.com/username',
} satisfies Partial<Profile>

export const withPlaceholders = (p: Profile): Profile => ({
  ...p,
  name: (p.name ?? '').trim() || PROFILE_PLACEHOLDERS.name,
  location: (p.location ?? '').trim() || PROFILE_PLACEHOLDERS.location,
  phone: (p.phone ?? '').trim() || PROFILE_PLACEHOLDERS.phone,
  email: (p.email ?? '').trim() || PROFILE_PLACEHOLDERS.email,
})

/** 照片实际用的形状：用户选过、且模版支持的就用它，否则用模版支持的第一个（默认形状） */
export const resolvePhotoShape = (shapes: readonly PhotoShape[], chosen?: PhotoShape): PhotoShape =>
  chosen && shapes.includes(chosen) ? chosen : shapes[0]

/** 方框照片可选的比例；hw = 高 / 宽 */
export const PHOTO_RATIOS: { value: PhotoRatio; hw: number }[] = [
  { value: '1:1', hw: 1 },
  { value: '4:5', hw: 5 / 4 },
  { value: '3:4', hw: 4 / 3 },
  { value: '2:3', hw: 3 / 2 },
]
export const DEFAULT_PHOTO_RATIO: PhotoRatio = '1:1'
/** 照片的高 / 宽：圆形是 1，方框按选的比例 */
export const photoHW = (shape: PhotoShape, ratio?: PhotoRatio) =>
  shape === 'circle' ? 1 : (PHOTO_RATIOS.find((r) => r.value === (ratio ?? DEFAULT_PHOTO_RATIO))?.hw ?? 1)

export const defaultProfile: Profile = {
  name: '',
  tagline: '',
  jobTitle: '',
  location: '',
  phone: '',
  email: '',
  website: '',
  letterWebsite: '',
}

export const defaultCoverLetterStyle: DocStyle = {
  color: COLOR_PRESETS[0],
  fontFamily: fontFamily('Arial'),
  fontSize: 11,
  lineHeight: 1.25,
  paragraphSpacing: 10,
  marginX: 15,
  marginY: 15,
}

export const defaultResumeStyle: DocStyle = {
  color: COLOR_PRESETS[0],
  fontFamily: fontFamily('Arial'),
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
  start: '',
  end: '',
  title: '',
  subtitle: '',
  details: '',
})

/**
 * 经历 Details 可选的要点符号（Content 里的 bullet 菜单、模版都从这里读）；symbol 为空 = 不加符号。
 * 默认不加符号（None 排第一个）：没选过的条目在编辑区和预览里都是 None
 */
export const BULLETS: { value: BulletStyle; symbol: string; label: string }[] = [
  { value: 'none', symbol: '', label: 'None' },
  { value: 'dot', symbol: '•', label: 'Dot' },
  { value: 'circle', symbol: '◦', label: 'Circle' },
  { value: 'square', symbol: '▪', label: 'Square' },
  { value: 'dash', symbol: '-', label: 'Dash' }, // 普通连字符：比 en dash（–）短，所有字体都有
  { value: 'triangle', symbol: '▸', label: 'Triangle' },
  { value: 'arrow', symbol: '→', label: 'Arrow' },
  { value: 'check', symbol: '✓', label: 'Check' },
]

/** 求职信编号列表可选的样式（Edit letter 工具栏的编号列表菜单、模板都从这里读） */
export const NUMBERINGS: { value: NumberingStyle; symbol: string; label: string }[] = [
  { value: 'decimal', symbol: '1.', label: 'Numbers' },
  { value: 'lower-alpha', symbol: 'a.', label: 'Lowercase letters' },
  { value: 'upper-alpha', symbol: 'A.', label: 'Uppercase letters' },
  { value: 'lower-roman', symbol: 'i.', label: 'Lowercase Roman' },
  { value: 'upper-roman', symbol: 'I.', label: 'Uppercase Roman' },
]

export const bulletSymbol = (b: BulletStyle | undefined) => BULLETS.find((x) => x.value === b)?.symbol ?? ''

/** 模版里每个条目的 CSS 变量：--bullet 用作 list-style-type 或 ::before 的 content；没有符号时不留缩进 */
export const bulletVars = (b: BulletStyle | undefined) => {
  const sym = bulletSymbol(b)
  return { '--bullet': sym ? `"${sym} "` : 'none', '--bullet-indent': sym ? '4mm' : '0' } as Record<string, string>
}

/**
 * 要点符号的设置位置改过两次：整份简历一个（resume.style.bullet）→ 每个区块一个（section.bullet）→ 每个条目一个（entry.bullet）。
 * 旧设置一层层往下复制到还没设置过的条目上，然后删掉旧字段。存储迁移和导入 JSON 都用，重复执行不会出错
 */
export function moveBulletToEntries(resume: { style?: object; data?: ResumeData } | undefined) {
  const style = resume?.style as { bullet?: BulletStyle } | undefined
  for (const sec of resume?.data?.sections ?? []) {
    const b = sec.bullet ?? style?.bullet
    if (b) for (const e of sec.entries ?? []) e.bullet ??= b
    delete sec.bullet
  }
  if (style) delete style.bullet
}

/**
 * 旧数据只有一个 date 字段（如 “2019 – 2022”），拆成 start / end。
 * 优先按长短破折号拆；其次是两边带空格的 “ - ” 或 “ to ”；再其次是年份后紧跟的连字符（2019-2022）。
 * 不拆 2023-05 这种年月里的连字符；拆不开就整段当开始时间
 */
export function splitDate(date: string): { start: string; end: string } {
  const m =
    date.match(/^(.*?)\s*[–—]\s*(.*)$/) ??
    date.match(/^(.*?)\s+(?:-|to)\s+(.*)$/i) ??
    date.match(/^(.*\d{4})-(\d{4}.*|[a-z].*)$/i) // 2019-2022、Jan 2020-Mar 2021
  return m ? { start: m[1].trim(), end: m[2].trim() } : { start: date.trim(), end: '' }
}

/**
 * 经历 Details 拆成一条条要点：空一行 = 新的一条；
 * 同一条里单独的换行保留为这条要点内的换行（模版里用 white-space: pre-line 显示）
 */
export const detailItems = (details: string) =>
  details
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)

/**
 * 把简历数据里旧格式的经历条目升级成新格式；存储迁移和导入 JSON 都用，重复执行也不会出错：
 * - 时间：一个 date → start / end
 * - Details：旧版每行一条，现在要空一行。只处理有换行、但还没有空行的内容，把换行改成空一行
 */
export function upgradeEntries(data: ResumeData | undefined) {
  for (const sec of data?.sections ?? []) {
    for (const e of (sec.entries ?? []) as (Entry & { date?: string })[]) {
      if (e.start === undefined) Object.assign(e, splitDate(e.date ?? ''))
      e.end ??= ''
      delete e.date
      const d = e.details ?? ''
      if (d.includes('\n') && !/\n\s*\n/.test(d)) {
        e.details = d
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .join('\n\n')
      }
    }
  }
  return data
}

export const newSection = (title: string, kind: SectionKind, icon = 'star'): ResumeSection => ({
  id: uid(),
  title,
  kind,
  icon,
  visible: true,
  text: '',
  items: kind === 'list' || kind === 'detailed' ? [newListItem()] : [],
  entries: kind === 'entries' ? [newEntry()] : [],
})

/** 默认区块只给标题和图标，内容留空（各带一条空白条目），让用户自己填 */
export const defaultResume: ResumeData = {
  sections: [
    newSection('Skills', 'list', 'puzzle'),
    newSection('Education', 'entries', 'graduation'),
    newSection('Experience', 'entries', 'briefcase'),
    // 项目：Detailed list（项目名 + 斜体副标签 + Links + 要点），不需要日期；Links 是 Detailed list 都有的一栏
    newSection('Projects', 'detailed', 'project'),
  ],
}

/**
 * 求职信正文没写时，预览 / 打印用这段占位文字顶上（不写进用户数据），只为看出信的版式。
 * 内容是《The Wind in the Willows》（Kenneth Grahame, 1908，公版）第一章开头，原文第一段较长，这里拆成两段。
 * 落款上面一行注明出处，按出版规范只有书名用斜体，作者名用正体
 */
export const LETTER_PLACEHOLDER = [
  'Dear You',
  'The Mole had been working very hard all the morning, spring-cleaning his little home. First with brooms, then with dusters; then on ladders and steps and chairs, with a brush and a pail of whitewash; till he had dust in his throat and eyes, and splashes of whitewash all over his black fur, and an aching back and weary arms. Spring was moving in the air above and in the earth below and around him, penetrating even his dark and lowly little house with its spirit of divine discontent and longing.',
  'It was small wonder, then, that he suddenly flung down his brush on the floor, said ‘Bother!’ and ‘O blow!’ and also ‘Hang spring-cleaning!’ and bolted out of the house without even waiting to put on his coat. Something up above was calling him imperiously, and he made for the steep little tunnel. So he scraped and scratched and scrabbled and scrooged, working busily with his little paws and muttering to himself, ‘Up we go! Up we go!’ till at last, pop! his snout came out into the sunlight, and he found himself rolling in the warm grass of a great meadow.',
  '‘This is fine!’ he said to himself. ‘This is better than whitewashing!’ The sunshine struck hot on his fur, soft breezes caressed his heated brow, and after the seclusion of the cellarage he had lived in so long the carol of happy birds fell on his dulled hearing almost like a shout. Jumping off all his four legs at once, in the joy of living and the delight of spring without its cleaning, he pursued his way across the meadow till he reached the hedge on the further side.',
  'From *The Wind in the Willows* by Kenneth Grahame (1908)',
  'Best regards,',
].join('\n\n')

/** 正文为空时换成占位文字，落款签上名字（name 传预览里用的名字，没填就是 Full Name） */
export const withLetterPlaceholder = (d: CoverLetterData, name: string): CoverLetterData => ({
  ...d,
  body: d.body?.trim() ? d.body : `${LETTER_PLACEHOLDER}\n${name}`,
})

export const resolveListLayout = (s: ResumeSection, templateDefault: ListLayout = 'lines'): ListLayout => s.listLayout ?? templateDefault
