/** Agent tool exposing the same operations as the panel. No destructive actions exist. */
import { NovelStudioError, invalid } from './errors.js'

const ACTIONS = [
  'list_models', 'list_books', 'get_book', 'create_book', 'update_book',
  'save_character', 'save_relationship', 'save_storyline', 'save_world_entry',
  'create_chapter', 'update_chapter', 'get_versions',
  'save_outline', 'save_content', 'select_version',
  'generate_outline', 'generate_content',
]

const DESCRIPTION = [
  'Read and write Novel Studio data in the current DSH profile: books, characters, relationships, storylines, world-bible entries, chapters, and append-only outline/prose versions.',
  'Use action=list_books or get_book first to discover ids. Write entities with action=save_* and a payload object; generation needs a configured LLM route.',
  'Outline and prose generation always uses the whole active world bible, plus characters, relationships, storylines, the selected outline, and prior chapters. Prose generation requires a selected outline.',
  'Books cannot be deleted. Versions cannot be edited or deleted: save_outline/save_content append a new version and select it; use select_version to switch. Use get_versions to read history.',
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
  const { action: _action, bookId, chapterId, versionId, kind, provider, model, focus, targetWords, content, ...rest } = args
  return rest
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
    const outlineWords = new Map()
    const contentWords = new Map()
    for (const version of state.outlineVersions) outlineWords.set(version.chapterId, (outlineWords.get(version.chapterId) ?? 0) + 1)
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
          outlineVersions: state.chapters.filter(item => item.bookId === book.id).reduce((sum, chapter) => sum + (outlineWords.get(chapter.id) ?? 0), 0),
          contentVersions: state.chapters.filter(item => item.bookId === book.id).reduce((sum, chapter) => sum + (contentWords.get(chapter.id) ?? 0), 0),
        },
      })),
    }
  }
  if (action === 'get_book') {
    if (!bookId) throw invalid('bookId 不能为空。')
    return service.getBookDossier(bookId)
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
    return { chapter: await service.createChapter({ ...payload, bookId }) }
  }
  if (action === 'update_chapter') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    return { chapter: await service.updateChapter(chapterId, payloadOf(args)) }
  }
  if (action === 'get_versions') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    const state = await service.listState()
    if (!state.chapters.some(item => item.id === chapterId)) throw invalid('章节不存在。')
    return {
      outlineVersions: state.outlineVersions.filter(item => item.chapterId === chapterId),
      chapterVersions: state.chapterVersions.filter(item => item.chapterId === chapterId),
    }
  }
  if (action === 'save_outline') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    if (typeof args.content !== 'string') throw invalid('content 不能为空。')
    return service.saveOutlineVersion(chapterId, { content: args.content })
  }
  if (action === 'save_content') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    if (typeof args.content !== 'string') throw invalid('content 不能为空。')
    return service.saveChapterVersion(chapterId, { content: args.content })
  }
  if (action === 'select_version') {
    if (!chapterId || !args.versionId) throw invalid('chapterId 和 versionId 不能为空。')
    return { chapter: await service.selectVersion(chapterId, args.kind, String(args.versionId)) }
  }
  if (action === 'generate_outline') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    return service.generateOutline(chapterId, { focus: args.focus, provider: args.provider, model: args.model })
  }
  if (action === 'generate_content') {
    if (!chapterId) throw invalid('chapterId 不能为空。')
    return service.generateContent(chapterId, {
      focus: args.focus, provider: args.provider, model: args.model, targetWords: args.targetWords,
    })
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
        chapterId: { type: 'string', description: 'Chapter id for outline, content, version, and generation actions.' },
        versionId: { type: 'string', description: 'Version id for select_version.' },
        kind: { type: 'string', enum: ['outline', 'content'], description: 'Version kind for select_version.' },
        provider: { type: 'string', description: 'Optional LLM provider route id. Omit for the configured/default route.' },
        model: { type: 'string', description: 'Optional LLM model id. Omit for the configured/default route.' },
        focus: { type: 'string', description: 'Optional creative instruction for generation.' },
        targetWords: { type: 'integer', minimum: 300, maximum: 15000, description: 'Target prose length; default 2500.' },
        content: { type: 'string', description: 'Complete outline or prose text for save_outline/save_content.' },
        payload: {
          type: 'object',
          description: 'Field object for save_*/create_book/update_book/chapter actions. Do not supply ids here when the same id is passed at top level.',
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
