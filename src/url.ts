/**
 * 网址检查：插入链接弹窗（editor/LinkDialog.tsx）和 Personal info 的 Website 都用它。
 * 接受 http(s) 网址（没写 http(s):// 自动补上 https://）和 mailto: 邮箱；
 * 域名至少两段、最后一段是 2 个以上字母（如 github.com），也接受 localhost 和 IP 地址
 */

const EMAIL = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/
const LABEL = /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i
const TLD = /^(?:[a-z]{2,}|xn--[a-z\d-]+)$/i

/** 把填的网址整理成可以点的 href；不像网址就返回 null */
export function normalizeUrl(input: string): string | null {
  const t = input.trim()
  if (!t || /\s/.test(t)) return null
  if (/^mailto:/i.test(t)) return EMAIL.test(t.slice(7)) ? t : null
  // 有协议的只认 http / https；“localhost:3000” 这种冒号前面不是协议
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(t)
  const href = hasScheme ? t : `https://${t}`
  if (!/^https?:\/\//i.test(href)) return null
  let host: string
  try {
    host = new URL(href).hostname
  } catch {
    return null
  }
  if (host === 'localhost' || IPV4.test(host)) return href
  const labels = host.split('.')
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return null
  return TLD.test(labels[labels.length - 1]) ? href : null
}

/**
 * Website 栏的内容是否合格：空的算合格（选填）；也可以写成 [显示的文字](网址) 或 [显示的文字][网址]，
 * 这时检查括号里的网址（显示见 templates/richText.tsx 的 urlText）
 */
export function isValidWebsite(input: string): boolean {
  const t = input.trim()
  if (!t) return true
  const m = t.match(/^\[[^\]\n]+\](?:\(([^)\s]+)\)|\[([^\]\s]+)\])$/)
  return normalizeUrl(m ? (m[1] ?? m[2]) : t) !== null
}

export const URL_ERROR = 'Enter a valid web address'
