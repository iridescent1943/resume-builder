import type { ReactNode } from 'react'

/** 小型表单组件，保持各编辑器写法一致 */

/** 链接写法提示，放在 Links 输入框的标签里（Details 也支持链接，只是不再提示）（链接的解析见 templates/richText.tsx） */
export const LinkHint = () => (
  <>
    use <code className="hint-code">[text](URL)</code> to add a link
  </>
)

export function Field({ label, optional, children }: { label: ReactNode; optional?: boolean; children: ReactNode }) {
  return (
    <label className="field">
      <span>
        {label}
        {optional && <em className="optional-mark"> (optional)</em>}
      </span>
      {children}
    </label>
  )
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  optional,
}: {
  label: ReactNode
  value: string
  onChange: (v: string) => void
  placeholder?: string
  /** 选填：标签后加灰色 “(optional)”；没标的就是必填项（没填时由占位文字顶上） */
  optional?: boolean
}) {
  return (
    <Field label={label} optional={optional}>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

export function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
  className,
}: {
  label: ReactNode
  value: string
  onChange: (v: string) => void
  rows?: number
  placeholder?: string
  className?: string
}) {
  return (
    <Field label={label}>
      <textarea
        className={className}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

export function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  unit?: string
}) {
  return (
    <Field label={`${label}${unit ? ` (${unit})` : ''}`}>
      <div className="range-row">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </Field>
  )
}
