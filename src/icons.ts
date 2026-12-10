import {
  Award,
  BadgeCheck,
  BookOpen,
  Brain,
  Briefcase,
  Cloud,
  Code,
  Database,
  FlaskConical,
  FolderGit2,
  Globe,
  GraduationCap,
  HandHeart,
  Handshake,
  Heart,
  Languages,
  Laptop,
  Lightbulb,
  Medal,
  MessageSquare,
  Microscope,
  Palette,
  Pin,
  Plane,
  Puzzle,
  Rocket,
  ScrollText,
  Server,
  Sparkles,
  Star,
  Target,
  Trophy,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { ResumeSection } from './types'

export interface IconOption {
  key: string
  label: string
  Icon: LucideIcon
  /** 标题里出现这些词时，自动推荐这个图标 */
  keywords?: string[]
}

/**
 * 提供给用户选择的图标（来自 https://lucide.dev）。
 * key 会存进简历数据里：不要随意改已有的 key，否则旧数据会退回默认图标。
 * 想加图标：在 lucide.dev 找到名字，import 进来，在下面加一行即可。
 */
export const ICON_OPTIONS: IconOption[] = [
  // 技能
  { key: 'puzzle', label: 'Skills', Icon: Puzzle, keywords: ['programming', 'technical', 'skill'] },
  { key: 'code', label: 'Code', Icon: Code, keywords: ['code', 'coding', 'developer'] },
  { key: 'laptop', label: 'Laptop', Icon: Laptop, keywords: ['software', 'computer'] },
  { key: 'database', label: 'Database', Icon: Database, keywords: ['database', 'data', 'sql'] },
  { key: 'cloud', label: 'Cloud', Icon: Cloud, keywords: ['cloud', 'devops', 'aws'] },
  { key: 'server', label: 'Server', Icon: Server, keywords: ['backend', 'infrastructure'] },
  { key: 'wrench', label: 'Tools', Icon: Wrench, keywords: ['tool', 'tools'] },
  { key: 'pin', label: 'Pin', Icon: Pin, keywords: ['competenc', 'soft skill'] },
  { key: 'brain', label: 'Mind', Icon: Brain, keywords: ['strength', 'personal'] },
  { key: 'lightbulb', label: 'Ideas', Icon: Lightbulb, keywords: ['idea', 'innovation'] },
  { key: 'languages', label: 'Languages', Icon: Languages, keywords: ['language'] },
  { key: 'message', label: 'Communication', Icon: MessageSquare, keywords: ['communication'] },
  // 经历 / 教育
  { key: 'briefcase', label: 'Work', Icon: Briefcase, keywords: ['experience', 'employment', 'work', 'career'] },
  { key: 'graduation', label: 'Education', Icon: GraduationCap, keywords: ['education', 'qualification', 'degree'] },
  { key: 'book', label: 'Courses', Icon: BookOpen, keywords: ['course', 'training', 'publication'] },
  { key: 'badge', label: 'Certificates', Icon: BadgeCheck, keywords: ['certific', 'licen'] },
  { key: 'project', label: 'Projects', Icon: FolderGit2, keywords: ['project', 'portfolio'] },
  { key: 'rocket', label: 'Launch', Icon: Rocket, keywords: ['startup', 'launch'] },
  { key: 'flask', label: 'Lab', Icon: FlaskConical, keywords: ['lab', 'science'] },
  { key: 'microscope', label: 'Research', Icon: Microscope, keywords: ['research'] },
  // 成就
  { key: 'award', label: 'Award', Icon: Award, keywords: ['award', 'honour', 'honor', 'scholarship'] },
  { key: 'trophy', label: 'Trophy', Icon: Trophy, keywords: ['achievement', 'competition'] },
  { key: 'medal', label: 'Medal', Icon: Medal },
  { key: 'target', label: 'Goals', Icon: Target, keywords: ['objective', 'goal'] },
  { key: 'sparkles', label: 'Highlights', Icon: Sparkles, keywords: ['highlight'] },
  // 其他
  { key: 'user', label: 'About', Icon: User, keywords: ['about', 'profile', 'summary'] },
  { key: 'users', label: 'References', Icon: Users, keywords: ['referee', 'reference'] },
  { key: 'handshake', label: 'Leadership', Icon: Handshake, keywords: ['leadership', 'teamwork', 'membership'] },
  { key: 'handheart', label: 'Volunteer', Icon: HandHeart, keywords: ['volunteer', 'community'] },
  { key: 'heart', label: 'Interests', Icon: Heart, keywords: ['interest', 'hobb'] },
  { key: 'palette', label: 'Creative', Icon: Palette, keywords: ['design', 'creative', 'art'] },
  { key: 'plane', label: 'Travel', Icon: Plane, keywords: ['travel'] },
  { key: 'globe', label: 'Globe', Icon: Globe, keywords: ['international', 'website'] },
  { key: 'scroll', label: 'Document', Icon: ScrollText, keywords: ['statement', 'cover'] },
  { key: 'star', label: 'Star', Icon: Star },
]

export const DEFAULT_ICON = 'star'

const BY_KEY = new Map(ICON_OPTIONS.map((o) => [o.key, o]))

export const iconFor = (key: string | undefined): LucideIcon =>
  (BY_KEY.get(key ?? DEFAULT_ICON) ?? BY_KEY.get(DEFAULT_ICON)!).Icon

export const showSectionIcon = (s: ResumeSection, templateDefault: boolean) => s.showIcon ?? templateDefault

/**
 * 根据区块标题推荐图标，跳过已被其他区块使用的（used）。
 * 取标题里最先出现的关键词："Volunteer Experience" → handheart，"Work Experience" → briefcase
 */
export function suggestIcon(title: string, used: readonly string[] = []): string {
  const t = title.toLowerCase()
  const taken = new Set(used)
  let best: { key: string; pos: number } | null = null
  for (const o of ICON_OPTIONS) {
    if (taken.has(o.key)) continue
    for (const k of o.keywords ?? []) {
      const pos = t.indexOf(k)
      if (pos !== -1 && (!best || pos < best.pos)) best = { key: o.key, pos }
    }
  }
  if (best) return best.key
  if (!taken.has(DEFAULT_ICON)) return DEFAULT_ICON
  return ICON_OPTIONS.find((o) => !taken.has(o.key))?.key ?? DEFAULT_ICON
}
