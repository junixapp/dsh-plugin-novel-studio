/** HTTP API adapter for the Novel Studio main panel. All routes are owner-only. */
import { NovelStudioError, invalid, notFound } from './errors.js'

const PREFIX = '/api/novel-studio'
const MAX_BODY_BYTES = 4 * 1024 * 1024

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('content-length', String(body.length))
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(body)
}

function sendFailure(res, error, logger) {
  if (error instanceof NovelStudioError) {
    sendJson(res, error.status, { error: { code: error.code, message: error.message } })
    return
  }
  logger?.error?.('novel-studio: unhandled API failure', error)
  sendJson(res, 500, { error: { code: 'internal', message: '服务器内部错误，请稍后重试。' } })
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      req.resume()
      throw new NovelStudioError('body_too_large', '请求内容过大。', 413)
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size).toString('utf8')
}

async function readJson(req) {
  const text = await readBody(req)
  try {
    const value = JSON.parse(text)
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error('object expected')
    return value
  } catch {
    throw new NovelStudioError('invalid_json', '请求不是有效的 JSON 对象。', 400)
  }
}

function decodeSegment(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    throw invalid('无效的资源 ID。')
  }
}

function attachment(res, result, extra = {}) {
  const bytes = Buffer.isBuffer(result.bytes) ? result.bytes : Buffer.from(result.bytes)
  res.statusCode = 200
  res.setHeader('content-type', result.mime)
  res.setHeader('content-length', String(bytes.length))
  res.setHeader('content-disposition', `attachment; filename*=UTF-8''${encodeURIComponent(result.filename)}`)
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  if (extra.skipped !== undefined) res.setHeader('x-novel-studio-skipped', String(extra.skipped))
  if (extra.count !== undefined) res.setHeader('x-novel-studio-exported', String(extra.count))
  res.end(bytes)
}

/**
 * @param {import('./service.js').NovelStudioService} service
 * @param {{logger?: any}} [options]
 */
export function createNovelStudioHandler(service, options = {}) {
  const logger = options.logger
  return async function handleNovelStudio(req, res, peer) {
    try {
      if (peer?.principal?.kind !== 'owner') {
        sendJson(res, 403, { error: { code: 'forbidden', message: '仅限本机所有者访问。' } })
        return
      }
      const method = req.method ?? 'GET'
      if (method !== 'GET' && method !== 'POST') {
        res.setHeader('allow', 'GET, POST')
        sendJson(res, 405, { error: { code: 'method_not_allowed', message: '不支持的请求方法。' } })
        return
      }
      const url = new URL(req.url ?? '/', 'http://dsh.local')
      let path
      if (url.pathname === PREFIX) path = '/'
      else if (url.pathname.startsWith(`${PREFIX}/`)) path = url.pathname.slice(PREFIX.length)
      else throw notFound('接口')

      if (method === 'GET') {
        if (path === '/health') {
          sendJson(res, 200, { ok: true, plugin: 'novel-studio', service: 'ready' })
          return
        }
        if (path === '/state') {
          sendJson(res, 200, await service.listState())
          return
        }
        if (path === '/models') {
          sendJson(res, 200, await service.modelData())
          return
        }
        if (path === '/backup') {
          const backup = await service.backup()
          const stamp = backup.exportedAt.replace(/[-:]/gu, '').replace(/\.\d+Z$/u, 'Z').replace('T', '-')
          attachment(res, {
            bytes: Buffer.from(JSON.stringify(backup, null, 2), 'utf8'),
            mime: 'application/json; charset=utf-8',
            filename: `novel-studio-backup-${stamp}.json`,
          })
          return
        }
        throw notFound('接口')
      }

      const body = await readJson(req)
      if (path === '/books') {
        const result = body.id ? await service.updateBook(String(body.id), body) : await service.createBook(body)
        sendJson(res, 200, result)
        return
      }
      const bookDeleteMatch = /^\/books\/([^/]+)\/delete$/u.exec(path)
      if (bookDeleteMatch) {
        sendJson(res, 200, await service.deleteBook(decodeSegment(bookDeleteMatch[1])))
        return
      }
      if (path === '/characters') {
        sendJson(res, 200, await service.saveCharacter(body))
        return
      }
      if (path === '/relationships') {
        sendJson(res, 200, await service.saveRelationship(body))
        return
      }
      if (path === '/storylines') {
        sendJson(res, 200, await service.saveStoryline(body))
        return
      }
      if (path === '/world-entries') {
        sendJson(res, 200, await service.saveWorldEntry(body))
        return
      }
      if (path === '/volumes') {
        sendJson(res, 200, await service.createVolume(body))
        return
      }
      const volumeMatch = /^\/volumes\/([^/]+)$/u.exec(path)
      if (volumeMatch) {
        sendJson(res, 200, await service.updateVolume(decodeSegment(volumeMatch[1]), body))
        return
      }
      if (path === '/chapters') {
        sendJson(res, 200, await service.createChapter(body))
        return
      }
      if (path === '/export') {
        const result = await service.exportChapters(body)
        attachment(res, result, { skipped: result.skipped.length, count: result.count })
        return
      }
      if (path === '/export-book') {
        const result = await service.exportBook(body)
        attachment(res, result, { skipped: result.skipped.length, count: result.count })
        return
      }
      const versionAction = /^\/chapters\/([^/]+)\/versions\/([^/]+)\/(rename|delete|autosave)$/u.exec(path)
      if (versionAction) {
        const chapterId = decodeSegment(versionAction[1])
        const versionId = decodeSegment(versionAction[2])
        if (versionAction[3] === 'autosave') {
          sendJson(res, 200, await service.autosaveChapterVersion(chapterId, versionId, body))
          return
        }
        if (versionAction[3] === 'rename') {
          sendJson(res, 200, await service.renameChapterVersion(chapterId, versionId, body))
          return
        }
        sendJson(res, 200, await service.deleteChapterVersion(chapterId, versionId))
        return
      }
      const match = /^\/chapters\/([^/]+)(?:\/(prose|chapter-outline|outline|content|select-outline|select-content|replace-prose-line|ai-raw-content|generate-outline|generate-content))?$/u.exec(path)
      if (match) {
        const chapterId = decodeSegment(match[1])
        const action = match[2]
        if (action === undefined) {
          sendJson(res, 200, await service.updateChapter(chapterId, body))
          return
        }
        if (action === 'outline') {
          sendJson(res, 200, await service.saveOutlineVersion(chapterId, body))
          return
        }
        if (action === 'content') {
          sendJson(res, 200, await service.saveChapterVersion(chapterId, body))
          return
        }
        if (action === 'prose') {
          sendJson(res, 200, await service.autosaveProse(chapterId, body))
          return
        }
        if (action === 'chapter-outline') {
          sendJson(res, 200, await service.autosaveChapterOutline(chapterId, body))
          return
        }
        if (action === 'replace-prose-line') {
          sendJson(res, 200, await service.replaceProseLine(chapterId, body))
          return
        }
        if (action === 'ai-raw-content') {
          sendJson(res, 200, await service.saveRawAiVersion(chapterId, body))
          return
        }
        if (action === 'select-outline') {
          sendJson(res, 200, await service.selectVersion(chapterId, 'outline', body.versionId))
          return
        }
        if (action === 'select-content') {
          sendJson(res, 200, await service.selectVersion(chapterId, 'content', body.versionId))
          return
        }
        if (action === 'generate-outline') {
          sendJson(res, 200, await service.generateOutline(chapterId, body))
          return
        }
        if (action === 'generate-content') {
          sendJson(res, 200, await service.generateContent(chapterId, body))
          return
        }
      }
      throw notFound('接口')
    } catch (error) {
      sendFailure(res, error, logger)
    }
  }
}

export const NOVEL_STUDIO_PREFIX = PREFIX
