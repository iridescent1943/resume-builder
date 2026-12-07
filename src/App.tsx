import { Download, FileDown, FileUp, Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import Preview from './components/Preview'
import { PROFILE_PLACEHOLDERS, withPlaceholders } from './defaults'
import { withSectionPlaceholders } from './sectionLabels'
import Runner from './components/Runner'
import CoverLetterEditor from './editor/CoverLetterEditor'
import ResumeEditor, { SectionEditorHost } from './editor/ResumeEditor'
import StylePanel from './editor/StylePanel'
import { useStore } from './store'
import { useUi } from './uiStore'
import { coverLetterTemplates, resumeTemplates } from './templates/registry'
import type { DocType } from './types'

const DOC_LABEL: Record<DocType, string> = { resume: 'Resume', coverLetter: 'Cover Letter' }
// tab 顺序：Resume 在左，Cover Letter 在右
const DOC_ORDER: DocType[] = ['resume', 'coverLetter']

function DocumentPreview({ doc }: { doc: DocType }) {
  // 必填项没填时用占位文字顶上
  const profile = withPlaceholders(useStore((s) => s.profile))
  const coverLetter = useStore((s) => s.coverLetter)
  const resume = useStore((s) => s.resume)
  const showEdit = useStore((s) => s.showEditButtons)
  const setShowEdit = useStore((s) => s.setShowEditButtons)
  const editSection = useUi((s) => s.editSection)

  if (doc === 'coverLetter') {
    const T = (coverLetterTemplates.find((t) => t.id === coverLetter.templateId) ?? coverLetterTemplates[0]).component
    return (
      <Preview style={coverLetter.style} maxPages={1}>
        <T profile={profile} data={coverLetter.data} />
      </Preview>
    )
  }
  const tpl = resumeTemplates.find((t) => t.id === resume.templateId) ?? resumeTemplates[0]
  const T = tpl.component
  return (
    <Preview
      style={resume.style}
      maxPages={2}
      fullBleedTop={tpl.fullBleedTop}
      controls={
        // 预览里区块旁边的铅笔按钮：显示 / 隐藏。只放图标：开着是绿色铅笔，关掉变灰
        <button
          type="button"
          className={`preview-toggle${showEdit ? ' active' : ''}`}
          aria-pressed={showEdit}
          aria-label={showEdit ? 'Hide edit buttons in the preview' : 'Show edit buttons in the preview'}
          onClick={() => setShowEdit(!showEdit)}
        >
          <Pencil size={14} />
        </button>
      }
    >
      {/* 区块里必填项没填时用占位文字顶上；开着编辑按钮时，点区块旁边的铅笔打开它的编辑弹窗 */}
      <T profile={profile} data={withSectionPlaceholders(resume.data)} onEditSection={showEdit ? editSection : undefined} />
    </Preview>
  )
}

export default function App() {
  // 旧版本存过 null（首页），兜底为 resume
  const docType = useStore((s) => s.docType) ?? 'resume'
  const setDocType = useStore((s) => s.setDocType)
  const name = useStore((s) => s.profile.name).trim() || PROFILE_PLACEHOLDERS.name
  const importAll = useStore((s) => s.importAll)
  const [tab, setTab] = useState<'content' | 'style'>('content')
  const fileRef = useRef<HTMLInputElement>(null)

  // 浏览器“另存为 PDF”时默认用 document.title 作为文件名
  const downloadPdf = () => {
    const prev = document.title
    document.title = `${name.replace(/\s+/g, '_')}_${DOC_LABEL[docType].replace(' ', '_')}`
    window.print()
    document.title = prev
  }

  const exportJson = () => {
    const { profile, coverLetter, resume } = useStore.getState()
    const blob = new Blob([JSON.stringify({ profile, coverLetter, resume }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'resume-builder-data.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importJson = async (file: File) => {
    try {
      importAll(JSON.parse(await file.text()))
    } catch {
      alert('Could not read this file.')
    }
  }

  return (
    <div className="layout">
      <header className="topbar app-chrome">
        <div className="bar-inner">
          {/* Logo：全小写连写，中间的 "it" 用界面绿色；后面跟一行灰色小字说明这是什么（keepitup | Resume Builder） */}
          <h1 className="brand" aria-label="keepitup Resume Builder">
            <span aria-hidden>
              keep<span className="brand-accent">it</span>up
            </span>
            <span className="brand-sub" aria-hidden>
              Resume Builder
            </span>
          </h1>
          <Runner />
        </div>
      </header>

      {/* 工具栏：文档切换 + 导入导出/下载，在 Content / Style 和 Preview 上方 */}
      <div className="toolbar app-chrome">
        {/* 左格和编辑栏同宽（含滚动条位置），切换按钮和 Content / Style 一样宽 */}
        <div className="toolbar-left">
          <nav className="doc-tabs tabs-line" role="tablist">
            {DOC_ORDER.map((d) => (
              <button
                key={d}
                role="tab"
                aria-selected={d === docType}
                className={d === docType ? 'active' : ''}
                onClick={() => {
                  // 切换 Resume / Cover Letter 时，侧栏默认回到 Content
                  setDocType(d)
                  setTab('content')
                }}
              >
                {DOC_LABEL[d]}
              </button>
            ))}
          </nav>
        </div>
        {/* 右格和预览区同宽，按钮右边缘对齐 A4 纸 */}
        <div className="toolbar-right">
          <div className="topbar-actions">
            {/* 次要操作：无边框的文字按钮；主要操作 Download PDF：实心绿色 */}
            <button className="ghost-btn" title="Save all your content to a file" onClick={exportJson}>
              <FileDown size={15} /> Export JSON
            </button>
            <button className="ghost-btn" title="Load content from a saved file" onClick={() => fileRef.current?.click()}>
              <FileUp size={15} /> Import JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) importJson(f)
                e.target.value = ''
              }}
            />
            <button className="primary" onClick={downloadPdf}>
              <Download size={15} /> Download PDF
            </button>
          </div>
        </div>
      </div>

      {/* 主要内容居中，顶栏背景横向铺满 */}
      <div className="workspace">
        <aside className="sidebar app-chrome">
          <div className="side-tabs">
            <div className="tabs-pill">
              <button className={tab === 'content' ? 'active' : ''} onClick={() => setTab('content')}>Content</button>
              <button className={tab === 'style' ? 'active' : ''} onClick={() => setTab('style')}>Style</button>
            </div>
          </div>
          {tab === 'style' ? (
            <StylePanel doc={docType} />
          ) : docType === 'resume' ? (
            <ResumeEditor />
          ) : (
            <CoverLetterEditor />
          )}
        </aside>

        <main className="preview-area">
          <DocumentPreview doc={docType} />
        </main>
        {/* 区块编辑弹窗：侧栏和预览里的铅笔按钮共用，放在这里，切到 Style 也能打开 */}
        <SectionEditorHost />
      </div>
    </div>
  )
}
