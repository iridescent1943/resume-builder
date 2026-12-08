import type { ReactNode } from 'react'

/** 小型表单组件，保持各编辑器写法一致 */

/**
 * optional：标签后面的浅灰括号提示。true = “(optional)”；
 * 也可以传文字，如 'optional, bold' 显示成 “(optional, bold)”，颜色和 “(optional)” 一样
 */
export function Field({ label, optional, children }: { label: ReactNode; optional?: boolean | string; children: ReactNode }) {
  return (
    <label className="field">
      <span>
        {label}
        {optional && <em className="optional-mark"> ({optional === true ? 'optional' : optional})</em>}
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
  error,
  onBlur,
}: {
  label: ReactNode
  value: string
  onChange: (v: string) => void
  placeholder?: string
  /** 选填：标签后加浅灰 “(optional)”（传文字就显示那段文字）；没标的就是必填项（没填时由占位文字顶上） */
  optional?: boolean | string
  /** 有内容时输入框边框变橙色，下面显示这行橙色提示 */
  error?: string
  onBlur?: () => void
}) {
  return (
    <Field label={label} optional={optional}>
      <input value={value} placeholder={placeholder} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      {error && <span className="field-error">{error}</span>}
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
