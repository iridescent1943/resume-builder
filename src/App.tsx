import { Download, FileInput, FileOutput, Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import ConfirmDialog from './components/ConfirmDialog'
import Preview from './components/Preview'
import { withLetterPlaceholder, withPlaceholders } from './defaults'
import { withSectionPlaceholders } from './sectionLabels'
import Runner from './components/Runner'
import { usePhotoPicker } from './editor/photo'
import CoverLetterEditor, { LetterEditorHost } from './editor/CoverLetterEditor'
import ResumeEditor, { SectionEditorHost } from './editor/ResumeEditor'
import StylePanel from './editor/StylePanel'
import { useStore } from './store'
import { useUi } from './uiStore'
import { coverLetterTemplates, resumeTemplates } from './templates/registry'
import type { DocType } from './types'

const DOC_LABEL: Record<DocType, string> = { resume: 'Resume', coverLetter: 'Cover Letter' }
// tab 顺序：Resume 在左，Cover Letter 在右
const DOC_ORDER: DocType[] = ['resume', 'coverLetter']

/** 预览右上角的开关：显示 / 隐藏预览里可编辑区块旁边的铅笔按钮。只放图标：开着是绿色铅笔，关掉变灰（简历和求职信共用一个设置） */
function EditButtonsToggle() {
  const showEdit = useStore((s) => s.showEditButtons)
  const setShowEdit = useStore((s) => s.setShowEditButtons)
  return (
    <button
      type="button"
      className={`preview-toggle${showEdit ? ' active' : ''}`}
      aria-pressed={showEdit}
      aria-label={showEdit ? 'Hide edit buttons in the preview' : 'Show edit buttons in the preview'}
      onClick={() => setShowEdit(!showEdit)}
    >
      <Pencil size={14} />
    </button>
  )
}

function DocumentPreview({ doc }: { doc: DocType }) {
  // 必填项没填时用占位文字顶上
  const profile = withPlaceholders(useStore((s) => s.profile))
  const coverLetter = useStore((s) => s.coverLetter)
  const resume = useStore((s) => s.resume)
  const showEdit = useStore((s) => s.showEditButtons)
  const editSection = useUi((s) => s.editSection)
  const editLetter = useUi((s) => s.editLetter)
  const letterTpl = coverLetterTemplates.find((t) => t.id === coverLetter.templateId) ?? coverLetterTemplates[0]
  const tpl = resumeTemplates.find((t) => t.id === resume.templateId) ?? resumeTemplates[0]
  const { photoShapes, photoCustom, photoSides } = doc === 'coverLetter' ? letterTpl : tpl
  // 带照片的模版：预览里点照片 = 重新剪裁（没照片时选照片），点上传圆标 = 选新照片（失败时弹窗提示，预览里没地方放文字）
  const photoPicker = usePhotoPicker({ doc, alertOnError: true, shapes: photoShapes ?? ['circle'], custom: photoCustom })
  const setPhoto = useStore((s) => s.setPhoto)
  const photoSide = (doc === 'coverLetter' ? coverLetter : resume).photo?.side
  const swapPhotoSide = showEdit && photoSides ? () => setPhoto(doc, { side: photoSide === 'left' ? 'right' : 'left' }) : undefined

  if (doc === 'coverLetter') {
    const T = letterTpl.component
    return (
      <>
        <Preview style={coverLetter.style} maxPages={1} fullBleedTop={letterTpl.fullBleedTop} controls={<EditButtonsToggle />}>
          {/* 开着编辑按钮时：信件正文旁边有铅笔，点了打开 Edit letter 弹窗；头像圆圈可以点着换照片。关掉就是干净的成品样子 */}
          <T
            profile={profile}
            data={withLetterPlaceholder(coverLetter.data, profile.name)}
            photo={coverLetter.photo}
            onEditPhoto={showEdit && photoShapes ? photoPicker.edit : undefined}
            onUploadPhoto={showEdit && photoShapes ? photoPicker.pick : undefined}
            onSwapPhotoSide={swapPhotoSide}
            onEditSection={showEdit ? () => editLetter(true) : undefined}
          />
        </Preview>
        {/* 文件输入框和剪裁弹窗放在预览纸张外面：纸张有缩放，也会参与分页测量 */}
        {photoPicker.element}
      </>
    )
  }
  const T = tpl.component
  return (
    <>
      <Preview
        style={resume.style}
        maxPages={2}
        fullBleedTop={tpl.fullBleedTop}
        controls={<EditButtonsToggle />}
      >
        {/* 区块里必填项没填时用占位文字顶上；开着编辑按钮时，点区块旁边的铅笔打开它的编辑弹窗 */}
        <T
          profile={profile}
          data={withSectionPlaceholders(resume.data)}
          photo={resume.photo}
          onEditSection={showEdit ? editSection : undefined}
          onEditPhoto={showEdit && photoShapes ? photoPicker.edit : undefined}
          onUploadPhoto={showEdit && photoShapes ? photoPicker.pick : undefined}
          onSwapPhotoSide={swapPhotoSide}
        />
      </Preview>
      {photoPicker.element}
    </>
  )
}

/** 文件名用的本地时间戳，精确到秒，如 2026-12-08-143005；放在文件名开头，按文件名排序就是时间顺序 */
function fileStamp(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

/** 文件名里的一段：去掉文件名不能用的字符，空格换成 -，如 “Software Engineer” → Software-Engineer */
const fileNamePart = (s?: string) =>
  (s ?? '')
    .replace(/[\\/:*?"<>|]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')

const HIDE_PRINT_TIP = 'hide-print-tip'

export default function App() {
  // 旧版本存过 null（首页），兜底为 resume
  const docType = useStore((s) => s.docType) ?? 'resume'
  const setDocType = useStore((s) => s.setDocType)
  const importAll = useStore((s) => s.importAll)
  const [tab, setTab] = useState<'content' | 'style'>('content')
  const fileRef = useRef<HTMLInputElement>(null)

  // 浏览器“另存为 PDF”时默认用 document.title 作为文件名：和 Export Data 一样是时间戳加文档类型，
  // 如 2026-12-08-143005-resume、2026-12-08-143005-letter；
  // 求职信填了公司、职位的话也接在后面，如 2026-12-08-143005-letter-Acme-Software-Engineer
  const printPdf = () => {
    const prev = document.title
    const { company, position } = useStore.getState().coverLetter.data
    const extra = docType === 'resume' ? [] : [company, position].map(fileNamePart).filter(Boolean)
    document.title = [fileStamp(new Date()), docType === 'resume' ? 'resume' : 'letter', ...extra].join('-')
    window.print()
    document.title = prev
  }

  // 点 Download PDF 先弹一个小提示，告诉用户打印窗口里怎么存成 PDF；勾了 “Don't show this again” 以后直接打印（记在 localStorage）
  const [printTip, setPrintTip] = useState(false)
  const [hideTip, setHideTip] = useState(false)
  const downloadPdf = () => {
    if (localStorage.getItem(HIDE_PRINT_TIP) === '1') printPdf()
    else setPrintTip(true)
  }
  const continuePrint = () => {
    if (hideTip) localStorage.setItem(HIDE_PRINT_TIP, '1')
    setPrintTip(false)
    // 等提示框关掉、页面重画以后再打开打印窗口，提示框不会被印进 PDF
    setTimeout(printPdf, 50)
  }

  // 导出的文件名是本地时间戳加 resume-data（精确到秒，如 2026-12-08-143005-resume-data.json），和 PDF 区分开；按文件名排序就是时间顺序，同一分钟内多次导出也不会重名；
  // 文件里也记一个 exportedAt（ISO 时间），导入时用不到，不影响
  const exportJson = () => {
    const { profile, coverLetter, resume } = useStore.getState()
    const now = new Date()
    const blob = new Blob([JSON.stringify({ exportedAt: now.toISOString(), profile, coverLetter, resume }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${fileStamp(now)}-resume-data.json`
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
              <FileOutput size={15} /> Export Data
            </button>
            <button className="ghost-btn" title="Load content from a saved file" onClick={() => fileRef.current?.click()}>
              <FileInput size={15} /> Import Data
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
            <ConfirmDialog open={printTip} title="Download PDF" confirmLabel="Continue" onConfirm={continuePrint} onCancel={() => setPrintTip(false)}>
              <p>In the window that opens next:</p>
              <ol className="print-tip-steps">
                <li>Set <strong>Destination</strong> to <strong>Save as PDF</strong>.</li>
                <li>Under <strong>More settings</strong>, uncheck <strong>Headers and footers</strong> if needed to remove the date and web address.</li>
                <li>Click <strong>Save</strong>.</li>
              </ol>
              <label className="print-tip-hide">
                <input type="checkbox" checked={hideTip} onChange={(e) => setHideTip(e.target.checked)} />
                Don't show this again
              </label>
            </ConfirmDialog>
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
        {/* 区块编辑弹窗、Edit letter 弹窗：侧栏和预览里的铅笔按钮共用，放在这里，切到 Style 也能打开 */}
        <SectionEditorHost />
        <LetterEditorHost />
      </div>
    </div>
  )
}
