/**
 * Novel Studio domain service.
 *
 * All durable writes go through the DSH storage domain. A book can only be
 * deleted when it has no chapters, including archived chapters. A chapter keeps
 * one auto-saved current prose (proseContent) plus
 * optional named prose snapshots; versions can be renamed, deleted, or loaded
 * back without creating another snapshot. Generation calls the model outside
 * the write queue, then appends the complete result as a new version without
 * changing current prose. Auto-saving only updates current prose; versions are
 * created only by an explicit save or AI generation. Chapter numbers are one
 * continuous sequence ordered by volume, then position within the volume;
 * creating or moving a chapter renumbers the whole book from 1.
 */
import { randomUUID } from 'node:crypto'
import { NovelStudioError, invalid, notFound, conflict } from './errors.js'
import { buildOutlinePrompt, buildContentPrompt } from './prompts.js'
import { extractNovelBody } from './content-format.js'
import { createDocx, createDocxDocument, DOCX_MIME } from './docx.js'
import { createZip } from './zip.js'
import { buildBookArchiveDocuments, renderMarkdownBook, renderMarkdownDocument } from './book-export.js'
import {
  bookSchema, characterSchema, relationshipSchema, storylineSchema, worldEntrySchema,
  volumeSchema, chapterSchema, outlineVersionSchema, chapterVersionSchema,
} from './schema.js'
import {
  SerialQueue, cleanOptional, cleanStringArray, cleanText, countWords as count,
  oneOf, safeFileStem,
} from './utils.js'

export const BOOK_STATUSES = ['planning', 'writing', 'revising', 'done', 'paused']
export const STORYLINE_STATUSES = ['planned', 'active', 'resolved', 'paused']
export const STORYLINE_TYPES = ['main', 'subplot', 'character', 'romance', 'foreshadow', 'other']
export const WORLD_CATEGORIES = ['geography', 'history', 'system', 'faction', 'rule', 'culture', 'item', 'other']

const RELATION_KIND_DEFAULT = 'other'
const PDF_UNAVAILABLE = '当前环境未提供 Office 转换组件，无法生成 PDF。仍可导出 Word 或 Markdown；或启用宿主 Office Kit 后重试。'
const MARKDOWN_MIME = 'text/markdown; charset=utf-8'
const ZIP_MIME = 'application/zip'

function exportFormat(value) {
  if (value === 'pdf') return 'pdf'
  if (value === 'docx' || value === 'word') return 'docx'
  if (value === 'md' || value === 'markdown') return 'md'
  return null
}

function objectArg(raw, label = '请求') {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw invalid(`${label}格式不正确。`)
  return raw
}

function requireId(value, label) {
  const id = cleanText(value)
  if (!id) throw invalid(`${label}不能为空。`)
  if (id.length > 200) throw invalid(`${label}过长。`)
  return id
}

function field(input, existing, key, fallback = '') {
  if (input[key] !== undefined) return cleanOptional(input[key])
  if (existing && existing[key] !== undefined) return existing[key]
  return fallback
}

function boolField(input, existing, key, fallback = false) {
  if (input[key] === undefined) return existing?.[key] ?? fallback
  if (typeof input[key] !== 'boolean') throw invalid(`${key} 必须是布尔值。`)
  return input[key]
}

function intField(input, existing, key, fallback) {
  if (input[key] === undefined) return existing?.[key] ?? fallback
  const value = Number(input[key])
  if (!Number.isSafeInteger(value)) throw invalid(`${key} 必须是整数。`)
  return value
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value)
}

function byOrderThenCreation(a, b) {
  return (Number(a.order) || 0) - (Number(b.order) || 0)
    || String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    || String(a.id || '').localeCompare(String(b.id || ''))
}

function chapterGroups(volumes, chapters) {
  const groups = volumes.slice().sort(byOrderThenCreation).map(volume => ({ volume, chapters: [] }))
  if (groups.length === 0) return groups
  const byVolume = new Map(groups.map(group => [group.volume.id, group]))
  for (const chapter of chapters.slice().sort(byOrderThenCreation)) {
    // Legacy chapters without a valid volume are shown in the first volume;
    // include them in that volume's numbering so the order stays contiguous.
    const group = byVolume.get(chapter.volumeId) || groups[0]
    group.chapters.push(chapter)
  }
  return groups
}

function zodMessage(error) {
  if (error && Array.isArray(error.issues) && error.issues.length > 0) {
    return error.issues.map(issue => `${issue.path.join('.') || '数据'}: ${issue.message}`).join('; ')
  }
  return error instanceof Error ? error.message : String(error)
}

function cleanListInput(value, splitCommas = false) {
  return cleanStringArray(value, splitCommas)
}

function proseOf(chapter, contentById) {
  if (typeof chapter.proseContent === 'string') return chapter.proseContent
  const selected = chapter.selectedContentVersionId ? contentById.get(chapter.selectedContentVersionId) : null
  if (selected && selected.chapterId === chapter.id) return selected.content
  let latest = null
  for (const version of contentById.values()) {
    if (version.chapterId === chapter.id && (!latest || version.versionNo > latest.versionNo)) latest = version
  }
  return latest?.content ?? ''
}

async function convertDocxToPdf(office, docx) {
  try {
    const result = await office.convert({
      extension: 'docx',
      priority: 'foreground',
      source: {
        key: `novel-studio-${randomUUID()}`,
        version: '1',
        bytes: docx.length,
        read: async () => ({ bytes: docx, version: '1' }),
      },
    })
    const bytes = result?.pdf instanceof Uint8Array ? Buffer.from(result.pdf) : Buffer.from(result?.pdf ?? [])
    if (bytes.length < 5 || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new Error('converter did not return a PDF document')
    }
    return bytes
  } catch (error) {
    if (error instanceof NovelStudioError) throw error
    throw new NovelStudioError('pdf_failed', `PDF 转换失败：${cleanText(error?.message ?? error)}。可先导出 Word 文件。`, 502)
  }
}

export class NovelStudioService {
  /**
   * @param {object} options
   * @param {any} options.domain opened DSH storage domain
   * @param {() => any} [options.getLlm]
   * @param {() => any} [options.getOfficeKit]
   * @param {() => any} [options.getLogger]
   * @param {object} [options.config]
   * @param {() => Date} [options.now]
   * @param {(prefix: string) => string} [options.makeId]
   */
  constructor({ domain, getLlm = () => undefined, getOfficeKit = () => undefined, getLogger = () => undefined, config = {}, now = () => new Date(), makeId = prefix => `${prefix}_${randomUUID()}` }) {
    this.domain = domain
    this.getLlm = getLlm
    this.getOfficeKit = getOfficeKit
    this.getLogger = getLogger
    this.now = now
    this.makeId = makeId
    this.queue = new SerialQueue()
    const timeout = Number(config.generationTimeoutMs)
    this.config = {
      provider: cleanText(config.provider),
      model: cleanText(config.model),
      generationTimeoutMs: Number.isFinite(timeout) && timeout >= 1000 ? Math.min(Math.floor(timeout), 1_800_000) : 300_000,
      outlineMaxTokens: 4096,
    }
  }

  table(name) {
    return this.domain.table(name)
  }

  all(name) {
    return [...this.table(name).entries()].map(([, value]) => value)
  }

  async put(name, schema, record) {
    let parsed
    try {
      parsed = schema.parse(record)
    } catch (error) {
      throw invalid(`数据校验失败：${zodMessage(error)}`)
    }
    await this.table(name).put(parsed.id, parsed)
    return parsed
  }

  async writeChaptersAtomically(records) {
    const table = this.table('chapters')
    const prepared = records.map(record => {
      let parsed
      try {
        parsed = chapterSchema.parse(record)
      } catch (error) {
        throw invalid(`数据校验失败：${zodMessage(error)}`)
      }
      return { previous: table.get(parsed.id), record: parsed }
    })
    const written = []
    try {
      for (const item of prepared) {
        await table.put(item.record.id, item.record)
        written.push(item)
      }
    } catch (error) {
      for (const item of written.reverse()) {
        try {
          if (item.previous) await table.put(item.previous.id, item.previous)
          else await table.delete(item.record.id)
        } catch (rollbackError) {
          this.getLogger()?.warn?.(`novel-studio: chapter numbering rollback failed for ${item.record.id}: ${String(rollbackError)}`)
        }
      }
      throw error
    }
    return prepared.map(item => item.record)
  }

  stamp(existing) {
    const time = this.now().toISOString()
    return { createdAt: existing?.createdAt ?? time, updatedAt: time }
  }

  contentStamp() {
    const time = this.now().toISOString()
    return { proseUpdatedAt: time, updatedAt: time }
  }

  proseUpdatedAtOf(chapter) {
    return chapter.proseUpdatedAt ?? chapter.updatedAt ?? chapter.createdAt ?? null
  }

  getBookRaw(bookId) {
    const book = this.table('books').get(bookId)
    if (!book) throw notFound('书籍')
    return book
  }

  getChapterRaw(chapterId) {
    const chapter = this.table('chapters').get(chapterId)
    if (!chapter) throw notFound('章节')
    return chapter
  }

  requireBookFor(parent, bookId) {
    const book = this.getBookRaw(bookId)
    return book
  }

  // ---------------------------------------------------------------------------
  // Read surfaces
  // ---------------------------------------------------------------------------

  async defaultVolumeForBook(bookId) {
    const existing = this.all('volumes')
      .filter(item => item.bookId === bookId)
      .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))[0]
    if (existing) return existing
    return this.put('volumes', volumeSchema, {
      id: this.makeId('vol'),
      bookId,
      title: '第一卷',
      order: 1,
      ...this.stamp(),
    })
  }

  async ensureVolumeDefaults() {
    return this.queue.run(async () => {
      for (const book of this.all('books')) {
        const fallback = await this.defaultVolumeForBook(book.id)
        const knownVolumes = new Set(this.all('volumes').filter(item => item.bookId === book.id).map(item => item.id))
        for (const chapter of this.all('chapters')) {
          if (chapter.bookId !== book.id) continue
          if (chapter.volumeId && knownVolumes.has(chapter.volumeId)) continue
          await this.put('chapters', chapterSchema, {
            ...chapter,
            volumeId: fallback.id,
            proseUpdatedAt: this.proseUpdatedAtOf(chapter),
            updatedAt: this.now().toISOString(),
          })
        }
      }
    })
  }

  async listState() {
    await this.ensureVolumeDefaults()
    const byTime = (a, b) => a.createdAt.localeCompare(b.createdAt)
    const chapterVersions = this.all('chapter_versions').slice().sort((a, b) => a.chapterId.localeCompare(b.chapterId) || a.versionNo - b.versionNo)
    const contentById = new Map(chapterVersions.map(item => [item.id, item]))
    return {
      books: this.all('books').slice().sort(byTime),
      characters: this.all('characters').slice().sort(byTime),
      relationships: this.all('relationships').slice().sort(byTime),
      storylines: this.all('storylines').slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)),
      worldEntries: this.all('world_entries').slice().sort((a, b) => a.category.localeCompare(b.category) || a.createdAt.localeCompare(b.createdAt)),
      volumes: this.all('volumes').slice().sort((a, b) => a.bookId.localeCompare(b.bookId) || a.order - b.order || a.createdAt.localeCompare(b.createdAt)),
      chapters: this.all('chapters').map(item => ({
        ...item,
        proseContent: proseOf(item, contentById),
        proseUpdatedAt: item.proseUpdatedAt ?? item.updatedAt ?? item.createdAt ?? null,
        outline: item.outline ?? '',
      })).sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)),
      outlineVersions: this.all('outline_versions').slice().sort((a, b) => a.chapterId.localeCompare(b.chapterId) || a.versionNo - b.versionNo),
      chapterVersions,
      meta: { schemaVersion: 1, generatedAt: this.now().toISOString() },
    }
  }

  async getBookDossier(bookId) {
    const state = await this.listState()
    const book = state.books.find(item => item.id === bookId)
    if (!book) throw notFound('书籍')
    const data = {
      book,
      characters: state.characters.filter(item => item.bookId === bookId),
      relationships: state.relationships.filter(item => item.bookId === bookId),
      storylines: state.storylines.filter(item => item.bookId === bookId),
      worldEntries: state.worldEntries.filter(item => item.bookId === bookId),
      volumes: state.volumes.filter(item => item.bookId === bookId),
      chapters: state.chapters.filter(item => item.bookId === bookId),
      outlineVersions: state.outlineVersions.filter(item => item.bookId === bookId),
      chapterVersions: state.chapterVersions.filter(item => item.bookId === bookId),
    }
    return data
  }

  async backup() {
    const state = await this.listState()
    return {
      format: 'novel-studio-backup',
      formatVersion: 1,
      exportedAt: this.now().toISOString(),
      note: '本备份包含 Novel Studio 的全部本地数据表。请妥善保存。',
      data: state,
    }
  }

  // ---------------------------------------------------------------------------
  // Books: create, update, and conditional deletion when no chapters remain.
  // ---------------------------------------------------------------------------

  async createBook(raw) {
    const input = objectArg(raw)
    const title = cleanText(input.title)
    if (!title) throw invalid('书名不能为空。')
    if (title.length > 200) throw invalid('书名不能超过 200 个字符。')
    const time = this.stamp()
    const record = {
      id: this.makeId('bk'),
      createdAt: time.createdAt,
      updatedAt: time.updatedAt,
      title,
      author: cleanText(input.author),
      genre: cleanText(input.genre),
      status: oneOf(input.status, BOOK_STATUSES, 'planning'),
      logline: cleanOptional(input.logline).trim(),
      synopsis: cleanOptional(input.synopsis).trim(),
      tone: cleanOptional(input.tone).trim(),
      styleGuide: cleanOptional(input.styleGuide).trim(),
    }
    for (const [key, max] of [['author', 200], ['genre', 200], ['logline', 5000], ['synopsis', 100_000], ['tone', 5000], ['styleGuide', 20_000]]) {
      if (record[key].length > max) throw invalid(`${key} 不能超过 ${max} 个字符。`)
    }
    const saved = await this.queue.run(async () => {
      const book = await this.put('books', bookSchema, record)
      await this.defaultVolumeForBook(book.id)
      return book
    })
    return clone(saved)
  }

  async updateBook(bookId, raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = this.getBookRaw(bookId)
      const title = input.title === undefined ? existing.title : cleanText(input.title)
      if (!title) throw invalid('书名不能为空。')
      if (title.length > 200) throw invalid('书名不能超过 200 个字符。')
      const time = this.stamp(existing)
      const record = {
        ...existing,
        ...time,
        title,
        author: cleanText(field(input, existing, 'author')),
        genre: cleanText(field(input, existing, 'genre')),
        status: oneOf(field(input, existing, 'status'), BOOK_STATUSES, existing.status),
        logline: cleanOptional(field(input, existing, 'logline')).trim(),
        synopsis: cleanOptional(field(input, existing, 'synopsis')).trim(),
        tone: cleanOptional(field(input, existing, 'tone')).trim(),
        styleGuide: cleanOptional(field(input, existing, 'styleGuide')).trim(),
      }
      for (const [key, max] of [['author', 200], ['genre', 200], ['logline', 5000], ['synopsis', 100_000], ['tone', 5000], ['styleGuide', 20_000]]) {
        if (record[key].length > max) throw invalid(`${key} 不能超过 ${max} 个字符。`)
      }
      const saved = await this.put('books', bookSchema, record)
      return clone(saved)
    })
  }

  async deleteBook(bookId) {
    const id = requireId(bookId, '书籍 ID')
    return this.queue.run(async () => {
      const book = this.getBookRaw(id)
      const chapterCount = this.all('chapters').filter(item => item.bookId === id).length
      if (chapterCount > 0) {
        throw conflict(`该书仍有 ${chapterCount} 章，只有章节数量为 0 时才能删除。`)
      }
      const ownedTables = [
        'chapter_versions', 'outline_versions', 'chapters', 'volumes',
        'relationships', 'storylines', 'world_entries', 'characters',
      ]
      for (const tableName of ownedTables) {
        const records = this.all(tableName).filter(item => item.bookId === id)
        for (const record of records) await this.table(tableName).delete(record.id)
      }
      await this.table('books').delete(id)
      return { deletedId: id, title: book.title }
    })
  }

  // ---------------------------------------------------------------------------
  // Characters and relationships
  // ---------------------------------------------------------------------------

  async saveCharacter(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = input.id ? this.table('characters').get(requireId(input.id, '人物 ID')) : undefined
      const bookId = existing?.bookId ?? requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const name = input.name === undefined && existing ? existing.name : cleanText(input.name)
      if (!name) throw invalid('人物姓名不能为空。')
      if (name.length > 120) throw invalid('人物姓名不能超过 120 个字符。')
      const time = this.stamp(existing)
      const record = {
        ...(existing ?? {}),
        ...time,
        id: existing?.id ?? this.makeId('ch'),
        bookId,
        name,
        role: cleanText(field(input, existing, 'role')),
        aliases: cleanListInput(input.aliases === undefined ? existing?.aliases ?? [] : input.aliases, true),
        identity: cleanOptional(field(input, existing, 'identity')).trim(),
        gender: cleanText(field(input, existing, 'gender')),
        age: cleanText(field(input, existing, 'age')),
        appearance: cleanOptional(field(input, existing, 'appearance')).trim(),
        personality: cleanOptional(field(input, existing, 'personality')).trim(),
        motivation: cleanOptional(field(input, existing, 'motivation')).trim(),
        abilities: cleanOptional(field(input, existing, 'abilities')).trim(),
        background: cleanOptional(field(input, existing, 'background')).trim(),
        arc: cleanOptional(field(input, existing, 'arc')).trim(),
        secrets: cleanOptional(field(input, existing, 'secrets')).trim(),
        speechStyle: cleanOptional(field(input, existing, 'speechStyle')).trim(),
        archived: boolField(input, existing, 'archived'),
      }
      for (const key of ['identity', 'appearance', 'personality', 'motivation', 'abilities', 'background', 'arc', 'secrets', 'speechStyle']) {
        if (record[key].length > 20_000) throw invalid(`${key} 不能超过 20000 个字符。`)
      }
      const saved = await this.put('characters', characterSchema, record)
      return clone(saved)
    })
  }

  async saveRelationship(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = input.id ? this.table('relationships').get(requireId(input.id, '关系 ID')) : undefined
      const bookId = existing?.bookId ?? requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const fromCharacterId = existing?.fromCharacterId ?? requireId(input.fromCharacterId, '关系起点')
      const toCharacterId = existing?.toCharacterId ?? requireId(input.toCharacterId, '关系终点')
      if (input.fromCharacterId !== undefined) requireId(input.fromCharacterId, '关系起点')
      if (input.toCharacterId !== undefined) requireId(input.toCharacterId, '关系终点')
      const from = this.table('characters').get(fromCharacterId)
      const to = this.table('characters').get(toCharacterId)
      if (!from || !to) throw invalid('关系两端的角色必须存在。')
      if (from.bookId !== bookId || to.bookId !== bookId) throw invalid('关系两端的角色必须属于同一本书。')
      if (fromCharacterId === toCharacterId) throw invalid('人物不能与自己建立关系。')
      const actualFrom = input.fromCharacterId ?? fromCharacterId
      const actualTo = input.toCharacterId ?? toCharacterId
      if (actualFrom === actualTo) throw invalid('人物不能与自己建立关系。')
      const actualFromChar = this.table('characters').get(actualFrom)
      const actualToChar = this.table('characters').get(actualTo)
      if (!actualFromChar || !actualToChar) throw invalid('关系两端的角色必须存在。')
      if (actualFromChar.bookId !== bookId || actualToChar.bookId !== bookId) throw invalid('关系两端的角色必须属于同一本书。')
      const time = this.stamp(existing)
      const record = {
        ...(existing ?? {}),
        ...time,
        id: existing?.id ?? this.makeId('rel'),
        bookId,
        fromCharacterId: actualFrom,
        toCharacterId: actualTo,
        kind: cleanText(field(input, existing, 'kind', RELATION_KIND_DEFAULT)) || RELATION_KIND_DEFAULT,
        label: cleanText(field(input, existing, 'label')),
        description: cleanOptional(field(input, existing, 'description')).trim(),
        tension: cleanOptional(field(input, existing, 'tension')).trim(),
        development: cleanOptional(field(input, existing, 'development')).trim(),
        archived: boolField(input, existing, 'archived'),
      }
      for (const key of ['label', 'description', 'tension', 'development']) {
        if (record[key].length > 20_000) throw invalid(`${key} 不能超过 20000 个字符。`)
      }
      const saved = await this.put('relationships', relationshipSchema, record)
      return clone(saved)
    })
  }

  // ---------------------------------------------------------------------------
  // Storylines and the world bible
  // ---------------------------------------------------------------------------

  verifyLinkedIds(list, tableName, bookId, label) {
    for (const id of list) {
      const record = this.table(tableName).get(id)
      if (!record) throw invalid(`${label}中包含不存在的条目：${id}`)
      if (record.bookId !== bookId) throw invalid(`${label}只能引用同一本书中的条目。`)
    }
  }

  async saveStoryline(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = input.id ? this.table('storylines').get(requireId(input.id, '故事线 ID')) : undefined
      const bookId = existing?.bookId ?? requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const title = input.title === undefined && existing ? existing.title : cleanText(input.title)
      if (!title) throw invalid('故事线标题不能为空。')
      if (title.length > 200) throw invalid('故事线标题不能超过 200 个字符。')
      const characterIds = cleanListInput(input.characterIds === undefined ? existing?.characterIds ?? [] : input.characterIds)
      const worldEntryIds = cleanListInput(input.worldEntryIds === undefined ? existing?.worldEntryIds ?? [] : input.worldEntryIds)
      this.verifyLinkedIds(characterIds, 'characters', bookId, '关联人物')
      this.verifyLinkedIds(worldEntryIds, 'world_entries', bookId, '关联世界观')
      const maxOrder = Math.max(0, ...this.all('storylines').filter(item => item.bookId === bookId).map(item => item.order))
      const time = this.stamp(existing)
      const record = {
        ...(existing ?? {}),
        ...time,
        id: existing?.id ?? this.makeId('line'),
        bookId,
        title,
        type: cleanText(field(input, existing, 'type', 'main')) || 'main',
        status: oneOf(field(input, existing, 'status', 'planned'), STORYLINE_STATUSES, 'planned'),
        summary: cleanOptional(field(input, existing, 'summary')).trim(),
        beats: cleanOptional(field(input, existing, 'beats')).trim(),
        characterIds,
        worldEntryIds,
        archived: boolField(input, existing, 'archived'),
        order: intField(input, existing, 'order', existing ? existing.order : maxOrder + 1),
      }
      for (const key of ['summary', 'beats']) {
        if (record[key].length > 100_000) throw invalid(`${key} 不能超过 100000 个字符。`)
      }
      const saved = await this.put('storylines', storylineSchema, record)
      return clone(saved)
    })
  }

  async saveWorldEntry(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = input.id ? this.table('world_entries').get(requireId(input.id, '世界观条目 ID')) : undefined
      const bookId = existing?.bookId ?? requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const category = cleanText(input.category === undefined && existing ? existing.category : input.category)
      const title = cleanText(input.title === undefined && existing ? existing.title : input.title)
      if (!category) throw invalid('世界观分类不能为空。')
      if (!title) throw invalid('世界观标题不能为空。')
      if (title.length > 200) throw invalid('世界观标题不能超过 200 个字符。')
      if (category.length > 80) throw invalid('世界观分类不能超过 80 个字符。')
      const time = this.stamp(existing)
      const record = {
        ...(existing ?? {}),
        ...time,
        id: existing?.id ?? this.makeId('world'),
        bookId,
        category,
        title,
        summary: cleanOptional(field(input, existing, 'summary')).trim(),
        details: cleanOptional(field(input, existing, 'details')).trim(),
        constraints: cleanOptional(field(input, existing, 'constraints')).trim(),
        keywords: cleanListInput(input.keywords === undefined ? existing?.keywords ?? [] : input.keywords, true),
        archived: boolField(input, existing, 'archived'),
      }
      for (const [key, max] of [['summary', 20_000], ['details', 200_000], ['constraints', 100_000]]) {
        if (record[key].length > max) throw invalid(`${key} 不能超过 ${max} 个字符。`)
      }
      const saved = await this.put('world_entries', worldEntrySchema, record)
      return clone(saved)
    })
  }

  // ---------------------------------------------------------------------------
  // Chapters: current prose and manual snapshots
  // ---------------------------------------------------------------------------

  async resolveVolumeId(bookId, rawVolumeId) {
    if (rawVolumeId === undefined || rawVolumeId === null || rawVolumeId === '') {
      return (await this.defaultVolumeForBook(bookId)).id
    }
    const volumeId = requireId(rawVolumeId, '卷 ID')
    const volume = this.table('volumes').get(volumeId)
    if (!volume || volume.bookId !== bookId) throw invalid('所属卷不存在或不属于当前书籍。')
    return volumeId
  }

  chapterGroupsForBook(bookId, chapters = null) {
    const volumes = this.all('volumes').filter(item => item.bookId === bookId)
    const bookChapters = chapters ?? this.all('chapters').filter(item => item.bookId === bookId)
    return chapterGroups(volumes, bookChapters)
  }

  async createChapter(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const bookId = requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const title = cleanText(input.title)
      if (!title) throw invalid('章节标题不能为空。')
      if (title.length > 200) throw invalid('章节标题不能超过 200 个字符。')
      await this.defaultVolumeForBook(bookId)
      const volumeId = await this.resolveVolumeId(bookId, input.volumeId)
      const rawTarget = cleanText(input.insertAfterChapterId)
      const targetId = rawTarget ? requireId(rawTarget, '插入目标章节 ID') : null
      const groups = this.chapterGroupsForBook(bookId)
      const targetVolume = groups.find(group => group.volume.id === volumeId)
      if (!targetVolume) throw invalid('所属卷不存在或不属于当前书籍。')
      let insertAt = targetVolume.chapters.length
      if (targetId) {
        let found = false
        for (const group of groups) {
          const index = group.chapters.findIndex(item => item.id === targetId)
          if (index < 0) continue
          found = true
          if (group.volume.id !== volumeId) throw invalid('插入目标章节必须属于所选卷。')
          insertAt = index + 1
          break
        }
        if (!found) throw invalid('插入目标章节不存在或不属于当前书籍。')
      }
      const time = this.stamp()
      const draft = {
        id: this.makeId('chp'),
        bookId,
        title,
        order: 0,
        volumeId,
        archived: false,
        proseContent: null,
        proseUpdatedAt: time.updatedAt,
        outline: '',
        selectedOutlineVersionId: null,
        selectedContentVersionId: null,
        ...time,
      }
      targetVolume.chapters.splice(insertAt, 0, draft)
      const desired = []
      let sequence = 0
      for (const group of groups) {
        for (const chapter of group.chapters) {
          sequence += 1
          const isNew = chapter.id === draft.id
          const changed = isNew || chapter.order !== sequence || chapter.volumeId !== group.volume.id
          if (!changed) continue
          desired.push({
            ...chapter,
            order: sequence,
            volumeId: group.volume.id,
            updatedAt: time.updatedAt,
          })
        }
      }
      const saved = await this.writeChaptersAtomically(desired)
      return clone(saved.find(item => item.id === draft.id))
    })
  }

  async updateChapter(chapterId, raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      const title = input.title === undefined ? existing.title : cleanText(input.title)
      if (!title) throw invalid('章节标题不能为空。')
      if (title.length > 200) throw invalid('章节标题不能超过 200 个字符。')
      const insertionProvided = input.insertAfterChapterId !== undefined
      const rawTarget = insertionProvided ? cleanText(input.insertAfterChapterId) : ''
      const targetId = rawTarget ? requireId(rawTarget, '插入目标章节 ID') : null
      if (insertionProvided && targetId === existing.id) throw invalid('不能把章节插入到自身之后。')
      const volumeId = await this.resolveVolumeId(existing.bookId, input.volumeId === undefined ? existing.volumeId : input.volumeId)
      const archived = boolField(input, existing, 'archived')
      const time = this.stamp(existing)
      const updated = {
        ...existing,
        ...time,
        title,
        volumeId,
        archived,
        proseUpdatedAt: this.proseUpdatedAtOf(existing),
      }
      const groups = this.chapterGroupsForBook(existing.bookId)
      const destination = groups.find(group => group.volume.id === volumeId)
      if (!destination) throw invalid('所属卷不存在或不属于当前书籍。')
      if (targetId) {
        const targetGroup = groups.find(group => group.chapters.some(item => item.id === targetId))
        if (!targetGroup) throw invalid('插入目标章节不存在或不属于当前书籍。')
        if (targetGroup.volume.id !== volumeId) throw invalid('插入目标章节必须属于所选卷。')
      }
      const moved = volumeId !== existing.volumeId
      if (moved || insertionProvided) {
        for (const group of groups) {
          group.chapters = group.chapters.filter(item => item.id !== existing.id)
        }
        if (insertionProvided && targetId) {
          const targetGroup = groups.find(group => group.chapters.some(item => item.id === targetId))
          const targetIndex = targetGroup.chapters.findIndex(item => item.id === targetId)
          targetGroup.chapters.splice(targetIndex + 1, 0, updated)
        } else if (insertionProvided) {
          destination.chapters.unshift(updated)
        } else {
          destination.chapters.push(updated)
        }
      } else {
        for (const group of groups) {
          const index = group.chapters.findIndex(item => item.id === existing.id)
          if (index >= 0) group.chapters[index] = updated
        }
      }
      const desired = []
      let sequence = 0
      for (const group of groups) {
        for (const chapter of group.chapters) {
          sequence += 1
          const changed = chapter.id === existing.id || chapter.order !== sequence || chapter.volumeId !== group.volume.id
          if (!changed) continue
          desired.push({
            ...chapter,
            order: sequence,
            volumeId: group.volume.id,
            updatedAt: time.updatedAt,
          })
        }
      }
      const saved = await this.writeChaptersAtomically(desired)
      return clone(saved.find(item => item.id === existing.id))
    })
  }

  async createVolume(raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const bookId = requireId(input.bookId, '书籍 ID')
      this.requireBookFor(null, bookId)
      const title = cleanText(input.title)
      if (!title) throw invalid('卷名不能为空。')
      if (title.length > 120) throw invalid('卷名不能超过 120 个字符。')
      await this.defaultVolumeForBook(bookId)
      const maxOrder = Math.max(0, ...this.all('volumes').filter(item => item.bookId === bookId).map(item => item.order))
      const record = {
        id: this.makeId('vol'),
        bookId,
        title,
        order: maxOrder + 1,
        ...this.stamp(),
      }
      const saved = await this.put('volumes', volumeSchema, record)
      return clone(saved)
    })
  }

  async updateVolume(volumeId, raw) {
    const input = objectArg(raw)
    return this.queue.run(async () => {
      const existing = this.table('volumes').get(requireId(volumeId, '卷 ID'))
      if (!existing) throw notFound('卷')
      const title = input.title === undefined ? existing.title : cleanText(input.title)
      if (!title) throw invalid('卷名不能为空。')
      if (title.length > 120) throw invalid('卷名不能超过 120 个字符。')
      const saved = await this.put('volumes', volumeSchema, {
        ...existing,
        ...(input.title === undefined ? {} : { title }),
        updatedAt: this.now().toISOString(),
      })
      return clone(saved)
    })
  }

  async nextVersionNo(tableName, chapterId) {
    const numbers = this.all(tableName).filter(item => item.chapterId === chapterId).map(item => item.versionNo)
    return (numbers.length ? Math.max(...numbers) : 0) + 1
  }

  async appendVersion(kind, chapter, payload, options = {}) {
    const isOutline = kind === 'outline'
    const tableName = isOutline ? 'outline_versions' : 'chapter_versions'
    const schema = isOutline ? outlineVersionSchema : chapterVersionSchema
    const versionNo = await this.nextVersionNo(tableName, chapter.id)
    const time = this.stamp()
    const version = {
      id: this.makeId(isOutline ? 'outv' : 'chv'),
      bookId: chapter.bookId,
      chapterId: chapter.id,
      versionNo,
      content: payload.content,
      wordCount: count(payload.content),
      origin: payload.origin ?? 'manual',
      instruction: payload.instruction ?? '',
      sourceWorldIds: payload.sourceWorldIds ?? [],
      sourceCharacterIds: payload.sourceCharacterIds ?? [],
      sourceRelationshipIds: payload.sourceRelationshipIds ?? [],
      sourceStorylineIds: payload.sourceStorylineIds ?? [],
      provider: payload.provider ?? '',
      model: payload.model ?? '',
      ...time,
    }
    if (!isOutline) {
      version.name = payload.name ?? ''
      version.outlineVersionId = payload.outlineVersionId ?? null
    }
    let resolvedProse = chapter.proseContent
    if (!isOutline && options.applyToProse === false && resolvedProse == null) {
      const existing = this.all('chapter_versions').filter(item => item.chapterId === chapter.id)
      const selected = existing.find(item => item.id === chapter.selectedContentVersionId)
      const latest = existing.slice().sort((a, b) => b.versionNo - a.versionNo)[0]
      resolvedProse = selected ? selected.content : (latest?.content ?? '')
    }
    const savedVersion = await this.put(tableName, schema, version)
    const pointer = isOutline ? 'selectedOutlineVersionId' : 'selectedContentVersionId'
    const chapterUpdatedAt = this.now().toISOString()
    const updatedChapter = await this.put('chapters', chapterSchema, {
      ...chapter,
      ...(isOutline
        ? { [pointer]: savedVersion.id }
        : options.applyToProse === false
          ? { proseContent: resolvedProse }
          : { [pointer]: savedVersion.id, proseContent: savedVersion.content }),
      proseUpdatedAt: isOutline || options.applyToProse === false ? this.proseUpdatedAtOf(chapter) : chapterUpdatedAt,
      updatedAt: chapterUpdatedAt,
    })
    return { version: clone(savedVersion), chapter: clone(updatedChapter) }
  }

  async saveOutlineVersion(chapterId, raw) {
    const input = objectArg(raw)
    const content = cleanText(input.content)
    if (!content) throw invalid('大纲内容不能为空。')
    if (content.length > 2_000_000) throw invalid('大纲内容过长。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      return this.appendVersion('outline', chapter, {
        content,
        origin: 'manual',
        instruction: cleanOptional(input.note).trim(),
      })
    })
  }

  async saveChapterVersion(chapterId, raw) {
    const input = objectArg(raw)
    const content = cleanOptional(input.content)
    if (!content.trim()) throw invalid('正文内容不能为空。')
    if (content.length > 2_000_000) throw invalid('正文内容过长。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      return this.appendVersion('content', chapter, {
        content,
        origin: 'manual',
        instruction: cleanOptional(input.note).trim(),
      })
    })
  }

  async autosaveProse(chapterId, raw) {
    const input = objectArg(raw)
    if (typeof input.content !== 'string') throw invalid('正文内容不能为空。')
    const content = cleanOptional(input.content)
    if (content.length > 2_000_000) throw invalid('正文内容过长。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      const saved = await this.put('chapters', chapterSchema, {
        ...chapter,
        proseContent: content,
        ...this.contentStamp(),
      })
      return { chapter: clone(saved), version: null }
    })
  }

  async autosaveChapterOutline(chapterId, raw) {
    const input = objectArg(raw)
    if (typeof input.content !== 'string') throw invalid('章节大纲内容不能为空。')
    const content = cleanOptional(input.content)
    if (content.length > 2_000_000) throw invalid('章节大纲内容过长。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      const saved = await this.put('chapters', chapterSchema, {
        ...chapter,
        outline: content,
        proseUpdatedAt: this.proseUpdatedAtOf(chapter),
        updatedAt: this.now().toISOString(),
      })
      return { chapter: clone(saved) }
    })
  }

  async autosaveChapterVersion(chapterId, versionId, raw) {
    const input = objectArg(raw)
    if (typeof input.content !== 'string') throw invalid('版本内容不能为空。')
    const content = cleanOptional(input.content)
    if (content.length > 2_000_000) throw invalid('版本内容过长。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      const id = requireId(versionId, '版本 ID')
      const version = this.table('chapter_versions').get(id)
      if (!version) throw notFound('版本')
      if (version.chapterId !== chapter.id) throw invalid('该版本不属于当前章节。')
      const saved = await this.put('chapter_versions', chapterVersionSchema, {
        ...version,
        content,
        wordCount: count(content),
        updatedAt: this.now().toISOString(),
      })
      return { chapter: clone(chapter), version: clone(saved) }
    })
  }

  async replaceProseLine(chapterId, raw) {
    const input = objectArg(raw)
    const lineNumber = input.lineNumber
    if (!Number.isInteger(lineNumber) || lineNumber < 1) throw invalid('行号必须是正整数。')
    if (typeof input.expectedLine !== 'string' || typeof input.replacementLine !== 'string') throw invalid('行替换内容不完整。')
    if (/[\r\n]/u.test(input.expectedLine) || /[\r\n]/u.test(input.replacementLine)) throw invalid('行替换内容不能包含换行符。')
    if (typeof input.expectedProseUpdatedAt !== 'string' || !input.expectedProseUpdatedAt) throw invalid('正文修改时间不能为空。')
    const expectedLine = cleanOptional(input.expectedLine)
    const replacementLine = cleanOptional(input.replacementLine)
    if (expectedLine.length > 2_000_000 || replacementLine.length > 2_000_000) throw invalid('行内容过长。')
    const sourceVersionId = input.sourceVersionId === undefined || input.sourceVersionId === null || input.sourceVersionId === ''
      ? null
      : requireId(input.sourceVersionId, '版本 ID')
    if (sourceVersionId && (typeof input.expectedVersionUpdatedAt !== 'string' || !input.expectedVersionUpdatedAt)) {
      throw invalid('版本修改时间不能为空。')
    }

    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (chapter.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      if (this.proseUpdatedAtOf(chapter) !== input.expectedProseUpdatedAt) {
        throw conflict('正文内容已发生变化，请刷新对比后再试。')
      }
      const contentById = new Map(this.all('chapter_versions').map(item => [item.id, item]))
      const proseLines = proseOf(chapter, contentById).split('\n')
      if (lineNumber > proseLines.length) throw conflict(`正文没有第 ${lineNumber} 行，请刷新对比后再试。`)
      if (proseLines[lineNumber - 1] !== expectedLine) {
        throw conflict('正文对应行已发生变化，请刷新对比后再试。')
      }

      if (sourceVersionId) {
        const version = this.table('chapter_versions').get(sourceVersionId)
        if (!version) throw notFound('版本')
        if (version.chapterId !== chapter.id) throw invalid('该版本不属于当前章节。')
        if (version.updatedAt !== input.expectedVersionUpdatedAt) {
          throw conflict('版本内容已发生变化，请刷新对比后再试。')
        }
        const versionLines = String(version.content ?? '').split('\n')
        if (lineNumber > versionLines.length) throw conflict(`版本没有第 ${lineNumber} 行，请刷新对比后再试。`)
        if (versionLines[lineNumber - 1] !== replacementLine) {
          throw conflict('版本对应行已发生变化，请刷新对比后再试。')
        }
      }

      const nextLines = proseLines.slice()
      nextLines[lineNumber - 1] = replacementLine
      const nextContent = nextLines.join('\n')
      if (nextContent.length > 2_000_000) throw invalid('正文内容过长。')
      const now = this.now().toISOString()
      const saved = await this.put('chapters', chapterSchema, {
        ...chapter,
        proseContent: nextContent,
        proseUpdatedAt: now,
        updatedAt: now,
      })
      return { chapter: clone(saved), lineNumber, replacedLine: replacementLine }
    })
  }

  async renameChapterVersion(chapterId, versionId, raw) {
    const input = objectArg(raw)
    const name = cleanText(input.name)
    if (!name) throw invalid('版本名称不能为空。')
    if (name.length > 120) throw invalid('版本名称不能超过 120 个字符。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      const id = requireId(versionId, '版本 ID')
      const version = this.table('chapter_versions').get(id)
      if (!version) throw notFound('版本')
      if (version.chapterId !== chapter.id) throw invalid('该版本不属于当前章节。')
      const saved = await this.put('chapter_versions', chapterVersionSchema, {
        ...version,
        name,
        updatedAt: this.now().toISOString(),
      })
      return clone(saved)
    })
  }

  async deleteChapterVersion(chapterId, versionId) {
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      const id = requireId(versionId, '版本 ID')
      const version = this.table('chapter_versions').get(id)
      if (!version) throw notFound('版本')
      if (version.chapterId !== chapter.id) throw invalid('该版本不属于当前章节。')
      await this.table('chapter_versions').delete(id)
      const updatedChapter = chapter.selectedContentVersionId === id
        ? await this.put('chapters', chapterSchema, {
            ...chapter,
            selectedContentVersionId: null,
            proseUpdatedAt: this.proseUpdatedAtOf(chapter),
            updatedAt: this.now().toISOString(),
          })
        : chapter
      return { deletedId: id, chapter: clone(updatedChapter) }
    })
  }

  async selectVersion(chapterId, kind, versionId) {
    if (kind !== 'outline' && kind !== 'content') throw invalid('版本类型必须是 outline 或 content。')
    return this.queue.run(async () => {
      const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      const id = requireId(versionId, '版本 ID')
      const tableName = kind === 'outline' ? 'outline_versions' : 'chapter_versions'
      const version = this.table(tableName).get(id)
      if (!version) throw notFound('版本')
      if (version.chapterId !== chapter.id) throw invalid('该版本不属于当前章节。')
      const pointer = kind === 'outline' ? 'selectedOutlineVersionId' : 'selectedContentVersionId'
      const now = this.now().toISOString()
      const record = {
        ...chapter,
        [pointer]: version.id,
        ...(kind === 'content' ? { proseContent: version.content } : {}),
        proseUpdatedAt: kind === 'content' ? now : this.proseUpdatedAtOf(chapter),
        updatedAt: now,
      }
      const saved = await this.put('chapters', chapterSchema, record)
      return clone(saved)
    })
  }

  // ---------------------------------------------------------------------------
  // Model discovery and generation
  // ---------------------------------------------------------------------------

  async modelData() {
    const llm = this.getLlm()
    if (!llm || typeof llm.listProviders !== 'function' || typeof llm.listModels !== 'function') {
      return { available: false, models: [], default: null, configured: false }
    }
    let providers = []
    try {
      providers = await llm.listProviders()
    } catch (error) {
      this.getLogger()?.warn?.(`novel-studio: listProviders failed: ${String(error)}`)
      return { available: false, models: [], default: null, configured: false }
    }
    const models = []
    for (const provider of providers) {
      let list = []
      try {
        list = await llm.listModels(provider.id)
      } catch (error) {
        this.getLogger()?.warn?.(`novel-studio: listModels failed for ${provider.id}: ${String(error)}`)
        continue
      }
      for (const model of list) {
        const haystack = `${model.id} ${model.name ?? ''}`.toLowerCase()
        if (/embed|rerank|moderation|speech|audio|image/.test(haystack)) continue
        models.push({ provider: provider.id, providerName: provider.name ?? provider.id, model: model.id, name: model.name ?? model.id })
      }
    }
    const defaultModel = this.chooseDefault(models)
    return { available: models.length > 0, models, default: defaultModel, configured: Boolean(this.config.provider || this.config.model) }
  }

  chooseDefault(models) {
    if (models.length === 0) return null
    if (this.config.provider && this.config.model) {
      const configured = models.find(item => item.provider === this.config.provider && item.model === this.config.model)
      if (configured) return { provider: configured.provider, model: configured.model }
    }
    const scored = models.map((item, index) => {
      const provider = `${item.provider} ${item.providerName}`.toLowerCase()
      const model = `${item.model} ${item.name}`.toLowerCase()
      let score = 0
      if (provider.includes('deepseek')) score += 20
      if (model.includes('chat')) score += 4
      if (model.includes('reasoner') || model.includes('thinking')) score += 2
      return { item, index, score }
    })
    scored.sort((a, b) => b.score - a.score || a.index - b.index)
    return { provider: scored[0].item.provider, model: scored[0].item.model }
  }

  async resolveRoute(provider, model) {
    let chosenProvider = cleanText(provider) || this.config.provider
    let chosenModel = cleanText(model) || this.config.model
    if (!chosenProvider || !chosenModel) {
      // Never pair a caller-supplied provider with another provider's default
      // model. Omission of either half selects the default route as a whole.
      const data = await this.modelData()
      if (data.default) {
        chosenProvider = data.default.provider
        chosenModel = data.default.model
      }
    }
    if (!chosenProvider || !chosenModel) {
      throw new NovelStudioError('no_model', '没有可用的语言模型。请先在 DSH 中配置模型提供方，再重试。', 503)
    }
    const llm = this.getLlm()
    if (!llm || typeof llm.prepareCall !== 'function') {
      throw new NovelStudioError('llm_unavailable', '当前环境未提供语言模型服务，无法生成内容。请先配置 DSH 模型。', 503)
    }
    return { provider: chosenProvider, model: chosenModel, llm }
  }

  async generateText({ provider, model, system, user, maxTokens, signal }) {
    const route = await this.resolveRoute(provider, model)
    const { llm } = route
    const timeoutController = new AbortController()
    const timer = setTimeout(() => timeoutController.abort(new Error('generation timeout')), this.config.generationTimeoutMs)
    timer.unref?.()
    const combinedSignal = signal ? AbortSignal.any([timeoutController.signal, signal]) : timeoutController.signal
    try {
      let call
      try {
        call = await llm.prepareCall({ provider: route.provider, model: route.model, maxTokens }, combinedSignal)
      } catch (error) {
        try {
          call = await llm.prepareCall({ provider: route.provider, model: route.model }, combinedSignal)
        } catch (retryError) {
          throw new NovelStudioError('llm_failed', `无法调用模型 ${route.provider}/${route.model}：${cleanText(retryError?.message ?? retryError)}`, 502)
        }
      }
      if (!call || typeof call.stream !== 'function') throw new NovelStudioError('llm_failed', '模型路由未返回可用的流式调用。', 502)
      const options = {
        ...call.config,
        messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
        system,
        purpose: 'novel-studio',
        signal: combinedSignal,
      }
      let text = ''
      const blockTexts = []
      let finishKind = 'stop'
      let finishFailure = ''
      try {
        for await (const chunk of call.stream(options)) {
          if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
          else if (chunk?.type === 'block-end' && chunk.block?.type === 'text' && typeof chunk.block.text === 'string') blockTexts.push(chunk.block.text)
          else if (chunk?.type === 'finish') {
            finishKind = chunk.reason?.kind ?? 'stop'
            if (finishKind === 'error' || finishKind === 'aborted') {
              finishFailure = chunk.reason?.failure?.message ?? chunk.reason?.kind ?? 'model error'
            }
          }
        }
      } catch (error) {
        if (timeoutController.signal.aborted) throw new NovelStudioError('generation_timeout', `生成超时（${Math.round(this.config.generationTimeoutMs / 1000)} 秒），未保存不完整版本。`, 504)
        if (signal?.aborted) throw new NovelStudioError('generation_cancelled', '生成已取消。', 499)
        throw new NovelStudioError('llm_failed', `模型生成失败：${cleanText(error?.message ?? error)}`, 502)
      }
      if (timeoutController.signal.aborted) throw new NovelStudioError('generation_timeout', `生成超时（${Math.round(this.config.generationTimeoutMs / 1000)} 秒），未保存不完整版本。`, 504)
      if (finishKind === 'max-tokens') throw new NovelStudioError('truncated', '模型在输出上限处停止，内容不完整，未保存为版本。请降低目标字数后重试。', 502)
      if (finishKind !== 'stop') {
        throw new NovelStudioError('llm_failed', `模型未正常完成（${finishKind}${finishFailure ? `：${finishFailure}` : ''}），未保存不完整版本。`, 502)
      }
      // Some adapters deliver text only as completed blocks. Prefer deltas when
      // present so a stream that emits both forms is never double-counted.
      const content = cleanText(text || blockTexts.join(''))
      if (!content) throw new NovelStudioError('llm_empty', '模型没有返回正文，未创建版本。请重试或更换模型。', 502)
      return { content, provider: route.provider, model: route.model }
    } finally {
      clearTimeout(timer)
    }
  }

  async generateOutline(chapterId, raw = {}) {
    const input = objectArg(raw, '生成请求')
    const focus = cleanOptional(input.focus).trim()
    if (focus.length > 8000) throw invalid('补充创作要求过长，请控制在 8000 字以内。')
    const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
    if (chapter.archived) throw conflict('章节已归档，请先恢复后再生成。')
    const state = await this.listState()
    const prompt = buildOutlinePrompt(state, chapter.id, focus)
    const result = await this.generateText({
      provider: input.provider,
      model: input.model,
      system: prompt.system,
      user: prompt.user,
      maxTokens: this.config.outlineMaxTokens,
      signal: input.signal,
    })
    return this.queue.run(async () => {
      const current = this.getChapterRaw(chapter.id)
      if (current.archived) throw conflict('章节已归档，生成结果未写入。')
      return this.appendVersion('outline', current, {
        content: result.content,
        origin: 'ai',
        instruction: focus,
        ...prompt.sourceIds,
        provider: result.provider,
        model: result.model,
      })
    })
  }

  async generateContent(chapterId, raw = {}) {
    const input = objectArg(raw, '生成请求')
    const focus = cleanOptional(input.focus).trim()
    if (focus.length > 8000) throw invalid('补充创作要求过长，请控制在 8000 字以内。')
    const taskMode = input.taskMode === undefined || input.taskMode === null || input.taskMode === ''
      ? 'generate'
      : input.taskMode
    if (taskMode !== 'generate' && taskMode !== 'polish') throw invalid('任务模式仅支持 generate 或 polish。')
    if (input.referenceVersionId !== undefined && input.referenceVersionId !== null && typeof input.referenceVersionId !== 'string') {
      throw invalid('参考版本 ID 格式不正确。')
    }
    const referenceVersionId = input.referenceVersionId === undefined || input.referenceVersionId === null || input.referenceVersionId.trim() === ''
      ? null
      : requireId(input.referenceVersionId, '参考版本 ID')
    const requestedWords = Number(input.targetWords ?? 2500)
    if (!Number.isFinite(requestedWords)) throw invalid('目标字数必须是数字。')
    const targetWords = Math.max(300, Math.min(15_000, Math.round(requestedWords)))
    const chapter = this.getChapterRaw(requireId(chapterId, '章节 ID'))
    if (chapter.archived) throw conflict('章节已归档，请先恢复后再生成。')
    const state = await this.listState()
    let referenceVersion = null
    if (referenceVersionId) {
      referenceVersion = state.chapterVersions.find(item => item.id === referenceVersionId) || null
      if (!referenceVersion) throw notFound('参考版本')
      if (referenceVersion.chapterId !== chapter.id) throw invalid('参考版本不属于当前章节。')
    }
    const prompt = buildContentPrompt(state, chapter.id, focus, targetWords, { taskMode, referenceVersion })
    if (taskMode === 'polish' && !prompt.currentProse.trim()) throw invalid('当前正文为空，无法润色。')
    const result = await this.generateText({
      provider: input.provider,
      model: input.model,
      system: prompt.system,
      user: prompt.user,
      maxTokens: Math.min(8192, Math.max(1200, Math.ceil(targetWords * 1.8))),
      signal: input.signal,
    })
    const extracted = extractNovelBody(result.content)
    return this.queue.run(async () => {
      const current = this.getChapterRaw(chapter.id)
      if (current.archived) throw conflict('章节已归档，生成结果未写入。')
      if (!extracted.ok) {
        return {
          content: null,
          version: null,
          chapter: clone(current),
          rawContent: result.content,
          formatError: { code: 'content_format', reason: extracted.reason, message: extracted.message },
          provider: result.provider,
          model: result.model,
        }
      }
      const appended = await this.appendVersion('content', current, {
        content: extracted.content,
        origin: 'ai',
        instruction: focus,
        ...prompt.sourceIds,
        provider: result.provider,
        model: result.model,
      }, { applyToProse: false })
      return { content: extracted.content, version: appended.version, chapter: appended.chapter }
    })
  }

  async saveRawAiVersion(chapterId, raw) {
    const input = objectArg(raw)
    if (typeof input.content !== 'string') throw invalid('使用全文时内容不能为空。')
    const content = cleanText(input.content)
    if (!content) throw invalid('使用全文时内容不能为空。')
    if (content.length > 2_000_000) throw invalid('正文内容过长。')
    const focus = cleanOptional(input.focus).trim()
    if (focus.length > 8000) throw invalid('补充创作要求过长，请控制在 8000 字以内。')
    const provider = cleanText(input.provider)
    const model = cleanText(input.model)
    if (provider.length > 200 || model.length > 200) throw invalid('模型信息过长。')
    return this.queue.run(async () => {
      const current = this.getChapterRaw(requireId(chapterId, '章节 ID'))
      if (current.archived) throw conflict('章节已归档，请先恢复后再编辑。')
      const appended = await this.appendVersion('content', current, {
        content,
        origin: 'ai',
        instruction: focus,
        provider,
        model,
      }, { applyToProse: false })
      return { content, version: appended.version, chapter: appended.chapter }
    })
  }

  // ---------------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------------

  async exportChapters(raw) {
    const input = objectArg(raw, '导出请求')
    const bookId = requireId(input.bookId, '书籍 ID')
    const format = exportFormat(input.format)
    if (!format) throw invalid('导出格式仅支持 PDF、Word 或 Markdown。')
    const book = this.getBookRaw(bookId)
    const allChapters = this.all('chapters').filter(item => item.bookId === bookId).slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
    const requestedIds = input.chapterIds === undefined || input.chapterIds === null
      ? allChapters.map(item => item.id)
      : Array.isArray(input.chapterIds) ? input.chapterIds.map(id => requireId(id, '章节 ID')) : null
    if (!requestedIds) throw invalid('chapterIds 必须是数组。')
    const wanted = new Set(requestedIds)
    for (const id of requestedIds) {
      const chapter = this.table('chapters').get(id)
      if (!chapter) throw notFound('章节')
      if (chapter.bookId !== bookId) throw invalid('只能导出当前书籍的章节。')
    }
    const contents = new Map(this.all('chapter_versions').filter(item => item.bookId === bookId).map(item => [item.id, item]))
    const chapters = []
    const skipped = []
    for (const chapter of allChapters) {
      if (!wanted.has(chapter.id)) continue
      const prose = proseOf(chapter, contents)
      if (!prose.trim()) {
        skipped.push({ chapterId: chapter.id, title: chapter.title })
        continue
      }
      chapters.push({
        chapterId: chapter.id,
        title: chapter.title,
        order: chapter.order,
        content: prose,
        wordCount: count(prose),
      })
    }
    if (chapters.length === 0) throw invalid('所选章节都还没有正文，暂时无法导出。请先写入正文。')
    const when = this.now()
    const stem = safeFileStem(book.title, 'novel')
    if (format === 'md') {
      return {
        bytes: Buffer.from(renderMarkdownBook({ title: book.title, chapters, when }), 'utf8'),
        mime: MARKDOWN_MIME,
        filename: `${stem}.md`,
        count: chapters.length,
        skipped,
      }
    }
    const docx = createDocx({
      title: book.title,
      chapters,
      when,
    })
    if (format === 'docx') {
      return {
        bytes: docx,
        mime: DOCX_MIME,
        filename: `${stem}.docx`,
        count: chapters.length,
        skipped,
      }
    }
    const office = this.getOfficeKit()
    if (!office || typeof office.convert !== 'function') {
      throw new NovelStudioError('pdf_unavailable', PDF_UNAVAILABLE, 503)
    }
    const bytes = await convertDocxToPdf(office, docx)
    return {
      bytes,
      mime: 'application/pdf',
      filename: `${stem}.pdf`,
      count: chapters.length,
      skipped,
    }
  }

  async exportBook(raw) {
    const input = objectArg(raw, '导出请求')
    const bookId = requireId(input.bookId, '书籍 ID')
    const format = exportFormat(input.format)
    if (!format) throw invalid('导出格式仅支持 PDF、Word 或 Markdown。')
    const book = this.getBookRaw(bookId)
    const state = await this.listState()
    const archive = buildBookArchiveDocuments({
      book,
      volumes: state.volumes,
      chapters: state.chapters,
      versions: state.chapterVersions,
      characters: state.characters,
      relationships: state.relationships,
      storylines: state.storylines,
      worldEntries: state.worldEntries,
    })
    const office = format === 'pdf' ? this.getOfficeKit() : null
    if (format === 'pdf' && (!office || typeof office.convert !== 'function')) {
      throw new NovelStudioError('pdf_unavailable', PDF_UNAVAILABLE, 503)
    }
    const when = this.now()
    const entries = []
    for (const directory of archive.directories) {
      entries.push({ name: `${directory.join('/')}/`, data: '' })
    }
    for (const document of archive.documents) {
      const base = document.path.join('/')
      if (format === 'md') {
        entries.push({ name: `${base}.md`, data: Buffer.from(renderMarkdownDocument(document), 'utf8') })
        continue
      }
      const docx = createDocxDocument({ title: document.title, sections: document.sections, when })
      if (format === 'docx') {
        entries.push({ name: `${base}.docx`, data: docx })
        continue
      }
      const pdf = await convertDocxToPdf(office, docx)
      entries.push({ name: `${base}.pdf`, data: pdf })
    }
    return {
      bytes: createZip(entries, when),
      mime: ZIP_MIME,
      filename: `${archive.bookDirectory}.zip`,
      count: archive.chapterDocumentCount,
      skipped: [],
      documentCount: archive.documents.length,
    }
  }
}
