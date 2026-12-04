import { newEntry, newListItem, newSection } from '../defaults'
import type { CoverLetterData, ResumeData } from '../types'

/**
 * 模版缩略图用的示例内容（只在 Style 面板的缩略图里显示，不会进入用户的数据）。
 * 用户的内容默认是空的，缩略图里放一些占位文字，才能看出模版的版式。
 */

const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'

const entry = (start: string, end: string, title: string) => ({
  ...newEntry(),
  start,
  end,
  title,
  subtitle: 'Organisation, City',
  details: 'Lorem ipsum dolor sit amet\n\nConsectetur adipiscing elit\n\nSed do eiusmod tempor',
})

export const sampleResume: ResumeData = {
  sections: [
    { ...newSection('Profile', 'text', 'user'), text: LOREM },
    {
      ...newSection('Skills', 'list', 'puzzle'),
      items: ['Lorem ipsum dolor', 'Sit amet consectetur', 'Adipiscing elit sed'].map((text) => ({ ...newListItem(), text })),
    },
    {
      ...newSection('Experience', 'entries', 'briefcase'),
      entries: [entry('2022', 'Present', 'Job Title'), entry('2019', '2022', 'Job Title')],
    },
    { ...newSection('Education', 'entries', 'graduation'), entries: [entry('2015', '2019', 'Degree')] },
  ],
}

export const sampleCoverLetter: CoverLetterData = {
  body: ['Dear Hiring Manager,', LOREM + ' ' + LOREM, LOREM, LOREM + ' ' + LOREM, 'Best regards,'].join('\n\n'),
}
