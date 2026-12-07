import type { ResumeData } from '../../types'
import type { TemplateProps } from '../registry'
import { ClassicBody } from './Classic'
import { ProfessionalHeader } from './Professional'
import './timeline.css'

/**
 * Resume · Timeline
 * 页眉用 Professional 的（名字 + 意向职位 + 一行联系方式），配色改成主题色通栏 + 白字（timeline.css），
 * 区块用 Simple 的（左侧竖线时间轴 + 菱形图标）。
 * 两个模版的 CSS 都由各自的组件文件引入；根节点同时挂 rc 和 rp，两边的 CSS 变量都能读到。
 */
export default function TimelineResume({ profile, data, onEditSection }: TemplateProps<ResumeData>) {
  return (
    <div className="rc rp rt">
      <ProfessionalHeader profile={profile} />
      <ClassicBody data={data} onEditSection={onEditSection} />
    </div>
  )
}
