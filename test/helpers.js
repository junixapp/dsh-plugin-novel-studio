import { Readable, Writable } from 'node:stream'
import { inflateRawSync } from 'node:zlib'
import { studioSpec } from '../lib/schema.js'
import { NovelStudioService } from '../lib/service.js'

export class FakeDomain {
  constructor(seed = {}) {
    this.data = new Map()
    this.overwrites = []
    this.closed = false
    for (const [name, spec] of Object.entries(studioSpec.tables)) {
      const table = new Map()
      for (const record of seed[name] ?? []) {
        table.set(record.id, spec.valueSchema.parse(record))
      }
      this.data.set(name, table)
    }
  }

  table(name) {
    const table = this.data.get(name)
    if (!table) throw new Error(`unknown table ${name}`)
    const domain = this
    return {
      get: key => table.get(key),
      entries: () => table.entries(),
      keys: () => table.keys(),
      get size() { return table.size },
      put: async (key, value) => {
        if (key !== value.id) throw new Error('key mismatch')
        if (table.has(key)) domain.overwrites.push(`${name}:${key}`)
        table.set(key, value)
      },
      delete: async key => table.delete(key),
      deleteMany: async keys => {
        let count = 0
        for (const key of keys) if (table.delete(key)) count += 1
        return count
      },
      update: async (key, fn) => {
        const next = fn(table.get(key))
        table.set(key, next)
        return next
      },
    }
  }

  async close() {
    this.closed = true
  }
}

export class FakeLlm {
  constructor({ models = [{ id: 'fake-chat', name: 'Fake Chat' }], respond } = {}) {
    this.models = models
    this.calls = []
    this.prompts = []
    this.respond = respond ?? ((options) => {
      const body = options.system.includes('<novel_body>') ? 'chapter body' : 'outline body'
      return {
        text: options.system.includes('<novel_body>') ? novelBody(body) : `FAKE OUTPUT\n${body}`,
        finish: 'stop',
      }
    })
  }

  async listProviders() {
    return [{ id: 'fake-provider', name: 'Fake Provider' }]
  }

  async listModels(provider) {
    if (provider !== 'fake-provider') throw new Error('unknown provider')
    return this.models.map(item => ({ provider, ...item }))
  }

  async prepareCall(config) {
    if (config.model === 'bad-model') throw new Error('unknown model')
    return {
      config: { provider: config.provider, model: config.model, ...(config.maxTokens ? { maxTokens: config.maxTokens } : {}) },
      stream: (options) => this._stream(options),
    }
  }

  async *_stream(options) {
    this.calls.push(options)
    this.prompts.push({ system: options.system, user: options.messages[0].content[0].text })
    try {
      const response = await this.respond(options, this)
      if (response.throw) throw new Error(response.throw)
      if (response.chunks) {
        for (const chunk of response.chunks) yield chunk
        return
      }
      const text = response.text ?? ''
      if (text) yield { type: 'text-delta', index: 0, text }
      yield { type: 'finish', reason: { kind: response.finish ?? 'stop', ...(response.failure ? { failure: { message: response.failure, code: 'fake' } } : {}) } }
    } catch (error) {
      yield { type: 'finish', reason: { kind: 'error', failure: { message: error.message, code: 'fake' } } }
    }
  }
}

export function novelBody(text) {
  return `<novel_body>\n${text}\n</novel_body>`
}

export class FakeOffice {
  constructor() {
    this.requests = []
  }

  async convert(request) {
    this.requests.push(request)
    const { bytes } = await request.source.read(new AbortController().signal, 1_000_000)
    this.lastDocx = Buffer.from(bytes)
    return { pdf: Buffer.from('%PDF-1.7\nfake pdf from office kit\n%%EOF\n'), missingFonts: [] }
  }
}

export function makeService({ domain = new FakeDomain(), llm = new FakeLlm(), office = new FakeOffice(), config = {} } = {}) {
  let tick = Date.parse('2026-01-02T03:04:05.000Z')
  let id = 0
  const service = new NovelStudioService({
    domain,
    config,
    getLlm: () => llm,
    getOfficeKit: () => office,
    now: () => new Date(tick++),
    makeId: prefix => `${prefix}_${String(++id).padStart(4, '0')}`,
  })
  return { service, domain, llm, office }
}

export async function seedBook(service) {
  const book = await service.createBook({ title: '雾海纪事', author: '测试作者', genre: '幻想', tone: '冷峻而克制', styleGuide: '第三人称有限视角', logline: '一名制图师寻找会移动的岛。' })
  const a = await service.saveCharacter({ bookId: book.id, name: '林雾', role: '主角', motivation: '找到失踪的姐姐', arc: '从独行者走向承担者。' })
  const b = await service.saveCharacter({ bookId: book.id, name: '沈砚', role: '对手', motivation: '守住群岛的秘密' })
  const relation = await service.saveRelationship({ bookId: book.id, fromCharacterId: a.id, toCharacterId: b.id, kind: 'rival', label: '亦敌亦友', description: '两人被迫合作。', tension: '目标相悖', development: '从敌对到信任' })
  const world = await service.saveWorldEntry({ bookId: book.id, category: 'system', title: '潮汐契约', summary: '岛屿会回应血誓。', details: '每次启航前必须以真名立誓，毁誓者会被潮水标记。', constraints: '任何人不得在没有立誓的情况下穿越雾墙。', keywords: ['潮汐', '真名'] })
  const world2 = await service.saveWorldEntry({ bookId: book.id, category: 'geography', title: '移动群岛', summary: '岛屿每七日移位。', details: '地图必须随潮汐重绘。', constraints: '岛的位置不可被凡人永久固定。' })
  const line = await service.saveStoryline({ bookId: book.id, title: '寻找姐姐', type: 'main', status: 'active', summary: '林雾追查姐姐留下的海图。', beats: '1. 得到海图\n2. 穿越雾墙\n3. 发现姐姐的选择', characterIds: [a.id], worldEntryIds: [world.id] })
  const outlineRule = await service.saveWorldEntry({ bookId: book.id, category: 'rule', title: '旧档', archived: true })
  const chapter1 = await service.createChapter({ bookId: book.id, title: '雾起', order: 1 })
  const chapter2 = await service.createChapter({ bookId: book.id, title: '潮声', order: 2 })
  return { book, a, b, relation, world, world2, line, outlineRule, chapter1, chapter2 }
}

export class MemoryRequest extends Readable {
  constructor({ method = 'GET', url, body, headers = {} } = {}) {
    const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body), 'utf8')
    super()
    this.method = method
    this.url = url
    this.headers = { ...headers }
    if (payload) {
      this.push(payload)
    }
    this.push(null)
  }
}

export class MemoryResponse extends Writable {
  constructor() {
    super()
    this.statusCode = 200
    this.headersSent = false
    this.headers = {}
    this.chunks = []
    this.on('pipe', () => { this.headersSent = true })
  }

  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value
  }

  getHeader(name) {
    return this.headers[name.toLowerCase()]
  }

  end(chunk, encoding, callback) {
    if (chunk) this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding))
    super.end(callback)
    return this
  }

  _write(chunk, _encoding, callback) {
    this.headersSent = true
    this.chunks.push(Buffer.from(chunk))
    callback()
  }

  get body() {
    return Buffer.concat(this.chunks)
  }

  get json() {
    return JSON.parse(this.body.toString('utf8'))
  }
}

export async function request(handler, { method = 'GET', url, body, peer = { principal: { kind: 'owner' } } } = {}) {
  const req = new MemoryRequest({ method, url, body })
  // MemoryRequest pushes data before a consumer attaches; it is a Readable with
  // its buffer already populated, so createNovelStudioHandler can iterate it.
  const res = new MemoryResponse()
  await handler(req, res, peer)
  return res
}

/** Read a ZIP archive produced by Novel Studio (local headers + central sizes). */
export function readZipEntries(buffer) {
  let eocd = -1
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65_557); i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('not a zip archive')
  const count = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  const result = new Map()
  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error('bad central directory')
    const method = buffer.readUInt16LE(offset + 10)
    const compressed = buffer.readUInt32LE(offset + 20)
    const nameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8')
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('bad local header')
    const localName = buffer.readUInt16LE(localOffset + 26)
    const localExtra = buffer.readUInt16LE(localOffset + 28)
    const start = localOffset + 30 + localName + localExtra
    const compressedBytes = buffer.subarray(start, start + compressed)
    result.set(name, method === 8 ? inflateRawSync(compressedBytes) : Buffer.from(compressedBytes))
    offset += 46 + nameLength + extraLength + commentLength
  }
  return result
}
