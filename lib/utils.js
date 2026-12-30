/** Small pure helpers shared by the Novel Studio Host modules. */
export const MAX_TEXT = 2_000_000

export function nowIso() {
  return new Date().toISOString()
}

export function cleanText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  return String(value).replace(/\r\n?/g, '\n').trim()
}

export function cleanOptional(value) {
  if (value === undefined || value === null) return ''
  return String(value).replace(/\r\n?/g, '\n')
}

export function cleanStringArray(value, splitCommas = false) {
  let source = value
  if (splitCommas && typeof value === 'string') source = value.split(/[,，、\n]/u)
  if (!Array.isArray(source)) return []
  const out = []
  const seen = new Set()
  for (const item of source) {
    const text = String(item ?? '').trim()
    if (!text || seen.has(text)) continue
    seen.add(text)
    out.push(text)
  }
  return out
}

export function countWords(text) {
  return String(text ?? '').replace(/\s+/gu, '').length
}

export function oneOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}

export function assertNonEmpty(value, label, max = 500) {
  const text = cleanText(value)
  if (!text) throw new Error(`${label}不能为空。`)
  if (text.length > max) throw new Error(`${label}不能超过 ${max} 个字符。`)
  return text
}

export function assertMax(value, label, max) {
  const text = String(value ?? '')
  if (text.length > max) throw new Error(`${label}不能超过 ${max} 个字符。`)
  return text
}

export function safeFileStem(title, fallback = 'novel') {
  const cleaned = String(title ?? '')
    .replace(/[\u0000-\u001f\u007f]/gu, ' ')
    .replace(/[\\/:*?"<>|]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/^\.+|\.+$/gu, '')
    .slice(0, 80)
  return cleaned || fallback
}

export function asJson(value) {
  return JSON.parse(JSON.stringify(value))
}

/** A small FIFO that lets callers observe a failure without poisoning later work. */
export class SerialQueue {
  #tail = Promise.resolve()

  /**
   * @template T
   * @param {() => Promise<T> | T} work
   * @returns {Promise<T>}
   */
  run(work) {
    const next = this.#tail.then(() => work())
    this.#tail = next.then(() => undefined, () => undefined)
    return next
  }

  drain() {
    return this.#tail
  }
}
