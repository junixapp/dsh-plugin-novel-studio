/** Extract model prose from the explicit body block required by content prompts. */
import { cleanText } from './utils.js'

export const NOVEL_BODY_OPEN = '<novel_body>'
export const NOVEL_BODY_CLOSE = '</novel_body>'

const OPEN_TAG = /<novel_body>/gi
const CLOSE_TAG = /<\/novel_body>/gi
const BODY_BLOCK = /<novel_body>([\s\S]*?)<\/novel_body>/gi

function failure(reason, message) {
  return { ok: false, reason, message: `生成结果格式异常：${message}` }
}

function isJsonWrapped(text) {
  let candidate = text
  const fenced = /^```[a-zA-Z0-9_-]*\s*\n?([\s\S]*?)\n?```$/u.exec(candidate)
  if (fenced) candidate = fenced[1].trim()
  const bracketed = (candidate.startsWith('{') || candidate.startsWith('['))
    && (candidate.endsWith('}') || candidate.endsWith(']'))
  const quoted = candidate.startsWith('"') && candidate.endsWith('"')
  if (!bracketed && !quoted) return false
  try {
    JSON.parse(candidate)
    return true
  } catch (_error) {
    return false
  }
}

export function extractNovelBody(raw) {
  const text = String(raw ?? '')
  const openCount = [...text.matchAll(OPEN_TAG)].length
  const closeCount = [...text.matchAll(CLOSE_TAG)].length
  const blocks = [...text.matchAll(BODY_BLOCK)]
  if (openCount === 0 && closeCount === 0) return failure('missing', '未找到 <novel_body> 正文区块。')
  if (openCount > 1 || closeCount > 1 || blocks.length > 1) return failure('multiple', '只能包含一个 <novel_body> 正文区块。')
  if (openCount === 1 && closeCount === 0) return failure('unclosed', '<novel_body> 正文区块未闭合。')
  if (openCount === 0 && closeCount === 1) return failure('malformed', '<novel_body> 正文区块格式无效。')
  if (blocks.length !== 1) return failure('malformed', '<novel_body> 正文区块格式无效。')

  if (isJsonWrapped(text.trim())) return failure('json', '检测到 JSON 包装，请只输出 <novel_body> 正文区块。')

  const content = cleanText(blocks[0][1])
  if (!content) return failure('empty', '<novel_body> 正文区块为空。')
  return { ok: true, content }
}
