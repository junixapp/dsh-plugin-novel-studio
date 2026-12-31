/** Agent tool for chapters, entities, prose generation, and prose-version management. */
import { NovelStudioError, invalid } from './errors.js'

const ACTIONS = [
  'list_models', 'list_books', 'get_book', 'create_book', 'update_book',
  'create_volume', 'update_volume',
  'save_character', 'save_relationship', 'save_storyline', 'save_world_entry',
  'create_chapter', 'update_chapter', 'get_versions',
  'save_content', 'use_version', 'rename_version', 'delete_version',
  'generate_content',
]

const DESCRIPTION = [
  'Read and write Novel Studio data in the current DSH profile: books, characters, relationships, storylines, world-bible entries, chapters, and prose versions.',
  'A book is organized into volumes; chapters belong to a volume. Use create_volume and update_volume to add or rename volumes, and pass volumeId when creating or updating a chapter to choose its volume.',
  'Chapter numbers are managed by the system as one continuous sequence ordered by volume order, then chapter order. Use insertAfterChapterId with create_chapter to insert immediately after a chapter in the same volume; omit it to append to the end of the selected volume. Creating or moving a chapter renumbers all chapters in the book from 1. Manual order values are ignored. update_chapter can change title, volume, or archived and can reposition with insertAfterChapterId; pass null or an empty string to move the chapter to the start of the selected volume.',
  'Use action=list_books or get_book first to discover ids. Write entities with action=save_* and a payload object; generation needs a configured LLM route.',
  'Prose generation uses the whole active world bible, plus characters, relationships, storylines, the current chapter prose and outline, volume/chapter structure with active chapter outlines, and prior chapters. The optional focus is the AI prompt. The model must return exactly one <novel_body>...</novel_body> block; only its content is saved. Malformed output creates no version and is returned as formatError with rawContent for review.',
  'Each chapter has one current prose plus optional named prose versions. generate_content appends a new AI version without changing current prose. save_content appends a manual version and makes it current; use_version replaces current prose with a saved version without creating a version; rename_version and delete_version manage saved versions. Use get_versions to list a chapter\'s prose versions.',
  'Books cannot be deleted through this tool; the bookshelf can delete a book only when it has no chapters. Deleting a prose version never deletes the chapter\'s current prose.',
  `Actions: ${ACTIONS.join(', ')}.`,
].join(' ')

function jsonSafe(value) {
  return JSON.parse(JSON.stringify(value))
}

function payloadOf(args) {
  if (args.payload !== undefined) {
    if (args.payload === null || typeof args.payload !== 'object' || Array.isArray(args.payload)) throw invalid('payload 必须是对象。')
    return args.payload
  }
  const { action: _action, bookId, chapterId, volumeId, versionId, name, provider, model, focus, targetWords, content, ...rest } = args
  return rest
}

function publicChapter(chapter) {
  const { selectedOutlineVersionId: _selectedOutline, ...visible } = chapter
  return visible
}

function publicVersion(version) {
  const { outlineVersionId: _outlineVersion, ...visible } = version
  return visible
}

async function executeAction(service, args) {
  const action = args.action
  if (!ACTIONS.includes(action)) throw invalid(`不支持的操作：${String(action)}`)
  const bookId = args.bookId === undefined ? undefined : String(args.bookId)
  const chapterId = args.chapterId === undefined ? undefined : String(args.chapterId)

  if (action === 'list_models') {
    return service.modelData()
  }
  if (action === 'list_books') {
    const state = await service.listState()
    const contentWords = new Map()
    for (const version of state.chapterVersions) contentWords.set(version.chapterId, (contentWords.get(version.chapterId) ?? 0) + 1)
    return {
      books: state.books.map(book => ({
        ...book,
        counts: {
          characters: state.characters.filter(item => item.bookId === book.id && !item.archived).length,
          relationships: state.relationships.filter(item => item.bookId === book.id && !item.archived).length,
          storylines: state.storylines.filter(item => item.bookId === book.id && !item.archived).length,
          worldEntries: state.worldEntries.filter(item => item.bookId === book.id && !item.archived).length,
          chapters: state.chapters.filter(item => item.bookId === book.id && !item.archived).length,
          volumes: state.volumes.filter(item => item.bookId === book.id).length,
          contentVersions: state.chapters.filter(item => item.bookId === book.id).reduce((sum, chapter) => sum + (contentWords.get(chapter.id) ?? 0), 0),
        },
      })),
    }
  }
  if (action === 'get_book') {
    if (!bookId) throw invalid('bookId 不能为空。')
    const dossier = await service.getBookDossier(bookId)
    delete dossier.outlineVersions
    dossier.chapters = dossier.chapters.map(publicChapter)
    dossier.chapterVersions = dossier.chapterVersions.map(publicVersion)
    return dossier
  }
  if (action === 'create_book') {
    const payload = payloadOf(args)
    const book = await service.createBook(payload)
    return { book }
  }
  if (action === 'update_book') {
    if (!bookId) throw invalid('bookId 不能为空。')
    const book = await service.updateBook(bookId, payloadOf(args))
    return { book }
  }
  if (action === 'create_volume') {
    const payload = payloadOf(args)
    if (!bookId) throw invalid('bookId 不能为空。')
    return { volume: await service.createVolume({ ...payload, bookId }) }
  }
  if (action === 'update_volume') {
    if (!args.volumeId) throw invalid('volumeId 不能为空。')
    return { volume: await service.updateVolume(String(args.volumeId), payloadOf(args)) }
  }
  if (action === 'save_character') {
    const payload = payloadOf(args)
    return { character: await service.saveCharacter(bookId ? { ...payload, bookId } : payload) }
  }
  if (action === 'save_relationship') {
    const payload = payloadOf(args)
    return { relationship: await service.saveRelationship(bookId ? { ...payload, bookId } : payload) }
  }
  if (action === 'save_storyline') {
    const payload = payloadOf(args)
    return { storyline: await service.saveStoryline(bookId ? { ...payload, bookId } : payload) }
  }
  if (action === 'save_world_entry') {
    const payload = payloadOf(args)
    return { worldEntry: await service.saveWorldEntry(bookId ? { ...payload, bookId } : payload) }
  }
  if (action === 'create_chapter') {
    const payload = payloadOf(args)
    if (!bookId) throw invalid('bookId 不能为空。')
    return { chapter: publicChapter(await service.createChapter({
      ...payload, bookId, ...(args.volumeId ? { volumeId: String(args.volumeId) } : {}),
      ...(args.insertAfterChapterId ? { insertAfterChapterId: String(args.insertAfterChapterId) } : {}),
    })) }
  }
  if (action === 'update_chapter') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    const hasInsertAfter = Object.prototype.hasOwnProperty.call(args, 'insertAfterChapterId')
    return { chapter: publicChapter(await service.updateChapter(chapterId, {
      ...payloadOf(args), ...(args.volumeId ? { volumeId: String(args.volumeId) } : {}),
      ...(hasInsertAfter ? { insertAfterChapterId: args.insertAfterChapterId === null ? null : String(args.insertAfterChapterId) } : {}),
    })) }
  }
  if (action === 'get_versions') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    const state = await service.listState()
    if (!state.chapters.some(item => item.id === chapterId)) throw invalid('章节不存在。')
    return {
      chapter: publicChapter(state.chapters.find(item => item.id === chapterId)),
      versions: state.chapterVersions.filter(item => item.chapterId === chapterId).map(publicVersion),
    }
  }
  if (action === 'save_content') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    if (typeof args.content !== 'string') throw invalid('content 不能为空。')
    const saved = await service.saveChapterVersion(chapterId, { content: args.content })
    return { version: publicVersion(saved.version), chapter: publicChapter(saved.chapter) }
  }
  if (action === 'use_version') {
    if (!chapterId || !args.versionId) throw invalid('chapterId 和 versionId 不能为空。')
    return { chapter: publicChapter(await service.selectVersion(chapterId, 'content', String(args.versionId))) }
  }
  if (action === 'rename_version') {
    if (!chapterId || !args.versionId) throw invalid('chapterId 和 versionId 不能为空。')
    return { version: publicVersion(await service.renameChapterVersion(chapterId, String(args.versionId), { name: args.name })) }
  }
  if (action === 'delete_version') {
    if (!chapterId || !args.versionId) throw invalid('chapterId 和 versionId 不能为空。')
    const deleted = await service.deleteChapterVersion(chapterId, String(args.versionId))
    return { deletedId: deleted.deletedId, chapter: publicChapter(deleted.chapter) }
  }
  if (action === 'generate_content') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    const generated = await service.generateContent(chapterId, {
      focus: args.focus, provider: args.provider, model: args.model, targetWords: args.targetWords,
    })
    return {
      content: generated.content,
      version: generated.version ? publicVersion(generated.version) : null,
      chapter: publicChapter(generated.chapter),
      ...(generated.formatError ? { formatError: generated.formatError, rawContent: generated.rawContent } : {}),
    }
  }
  throw invalid(`不支持的操作：${action}`)
}

/**
 * Register the Novel Studio tool on an owning context.
 * @param {{tools: {register: (tool: any) => () => void}}} ctx
 * @param {import('./service.js').NovelStudioService} service
 */
export function registerNovelStudioTool(ctx, service) {
  return ctx.tools.register({
    name: 'novel_studio',
    description: DESCRIPTION,
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ACTIONS, description: 'The Novel Studio operation to perform.' },
        bookId: { type: 'string', description: 'Book id for book/chapter/entity operations.' },
        chapterId: { type: 'string', description: 'Chapter id for chapter, prose version, and generation actions.' },
        volumeId: { type: 'string', description: 'Volume id for updating a volume or assigning a chapter.' },
        insertAfterChapterId: {
          type: ['string', 'null'],
          description: 'For create_chapter, insert after this chapter or omit to append. For update_chapter, insert after this chapter; null or an empty string moves it to the start of the selected volume.',
        },
        versionId: { type: 'string', description: 'Version id for use_version, rename_version, and delete_version.' },
        name: { type: 'string', description: 'New version name for rename_version.' },
        provider: { type: 'string', description: 'Optional LLM provider route id. Omit for the configured/default route.' },
        model: { type: 'string', description: 'Optional LLM model id. Omit for the configured/default route.' },
        focus: { type: 'string', description: 'Optional creative instruction for generation.' },
        targetWords: { type: 'integer', minimum: 300, maximum: 15000, description: 'Target prose length; default 2500.' },
        content: { type: 'string', description: 'Complete prose text for save_content.' },
        payload: {
          type: 'object',
          description: 'Field object for save_*/create_book/update_book/chapter/volume actions. Do not supply ids here when the same id is passed at top level.',
        },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object' },
      render(_args, value) {
        return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }]
      },
    },
    async execute(args) {
      try {
        return jsonSafe(await executeAction(service, args ?? {}))
      } catch (error) {
        if (error instanceof NovelStudioError) throw new Error(`[${error.code}] ${error.message}`)
        throw error
      }
    },
  })
}
