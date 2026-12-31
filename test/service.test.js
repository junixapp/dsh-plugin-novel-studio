import test from 'node:test'
import assert from 'node:assert/strict'
import { FakeLlm, makeService, seedBook, readZipEntries, request, novelBody } from './helpers.js'
import { NovelStudioService } from '../lib/service.js'
import { createNovelStudioHandler } from '../lib/http.js'
import { buildContentPrompt } from '../lib/prompts.js'
import { buildBookArchiveDocuments } from '../lib/book-export.js'
import { createDocx } from '../lib/docx.js'
import { registerNovelStudioTool } from '../lib/tool.js'

test('books persist and cannot be deleted while any chapter exists, including archived chapters', async () => {
  const { service, domain } = makeService()
  assert.equal(typeof service.deleteBook, 'function')
  const book = await service.createBook({ title: '初始书名', author: '甲', genre: '幻想', logline: '一句话', synopsis: '简介', tone: '克制', styleGuide: '简洁' })
  const updated = await service.updateBook(book.id, { title: '更新后的书名', action: 'delete' })
  assert.equal(updated.id, book.id)
  assert.equal(updated.title, '更新后的书名')
  assert.equal(updated.createdAt, book.createdAt)
  assert.deepEqual((await service.listState()).books.map(item => item.title), ['更新后的书名'])

  // A new service over the same durable domain still sees the book.
  const restarted = new NovelStudioService({ domain, config: {}, getLlm: () => undefined, getOfficeKit: () => undefined })
  assert.equal((await restarted.listState()).books[0].title, '更新后的书名')
  assert.equal((await restarted.getBookDossier(book.id)).book.id, book.id)

  const chapter = await service.createChapter({ bookId: book.id, title: '保留章节' })
  await service.updateChapter(chapter.id, { archived: true })
  await assert.rejects(service.deleteBook(book.id), error => error.code === 'conflict' && /1 章/u.test(error.message))
  assert.equal((await service.listState()).books.some(item => item.id === book.id), true)
  assert.equal((await service.listState()).chapters.some(item => item.bookId === book.id), true)
})

test('books without chapters can be deleted with their related data', async () => {
  const { service } = makeService()
  const book = await service.createBook({ title: '待删空书' })
  const other = await service.createBook({ title: '保留之书' })
  const first = await service.saveCharacter({ bookId: book.id, name: '甲' })
  const second = await service.saveCharacter({ bookId: book.id, name: '乙' })
  await service.saveRelationship({ bookId: book.id, fromCharacterId: first.id, toCharacterId: second.id, kind: 'friend' })
  await service.saveStoryline({ bookId: book.id, title: '空书故事线' })
  await service.saveWorldEntry({ bookId: book.id, category: 'rule', title: '空书设定' })

  assert.deepEqual(await service.deleteBook(book.id), { deletedId: book.id, title: '待删空书' })
  const state = await service.listState()
  assert.deepEqual(state.books.map(item => item.id), [other.id])
  for (const name of ['characters', 'relationships', 'storylines', 'worldEntries', 'volumes', 'chapters', 'outlineVersions', 'chapterVersions']) {
    assert.equal(state[name].some(item => item.bookId === book.id), false, name + ' should be removed with the book')
  }
  assert.ok(state.volumes.some(item => item.bookId === other.id), 'other books and their volumes should remain')
  await assert.rejects(service.deleteBook(book.id), error => error.code === 'not_found')
})

test('characters, relationships, storylines and world entries validate links and archive without deleting', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const state = await service.listState()
  assert.equal(state.books.length, 1)
  assert.equal(state.characters.length, 2)
  assert.equal(state.relationships.length, 1)
  assert.equal(state.storylines.length, 1)
  assert.equal(state.worldEntries.length, 3)

  await assert.rejects(
    service.saveRelationship({ bookId: seeded.book.id, fromCharacterId: seeded.a.id, toCharacterId: seeded.a.id }),
    error => error.code === 'validation',
  )
  const archived = await service.saveCharacter({ id: seeded.a.id, archived: true })
  assert.equal(archived.archived, true)
  assert.equal((await service.listState()).characters.length, 2)
  assert.equal((await service.listState()).characters.find(item => item.id === seeded.a.id).archived, true)

  const restored = await service.saveCharacter({ id: seeded.a.id, archived: false })
  assert.equal(restored.archived, false)
  const line = await service.saveStoryline({ id: seeded.line.id, characterIds: [seeded.b.id, seeded.b.id], status: 'active' })
  assert.deepEqual(line.characterIds, [seeded.b.id])
})

test('prose prompts carry the full active context, current prose, AI prompt, and prior current prose', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  await service.autosaveProse(seeded.chapter1.id, { content: '林雾站在雾墙前，海图在手里发潮。' })
  const state = await service.listState()
  assert.equal(state.characters.find(item => item.id === seeded.a.id).arc, '从独行者走向承担者。')

  const prompt = buildContentPrompt(state, seeded.chapter1.id, '让雾更压迫；保留林雾的克制。', 3000)
  assert.match(prompt.user, /潮汐契约/)
  assert.match(prompt.user, /任何人不得在没有立誓的情况下穿越雾墙/)
  assert.match(prompt.user, /移动群岛/)
  assert.match(prompt.user, /岛的位置不可被凡人永久固定/)
  assert.match(prompt.user, /林雾 → 沈砚/)
  assert.match(prompt.user, /亦敌亦友/)
  assert.match(prompt.user, /寻找姐姐/)
  assert.match(prompt.user, /书名：雾海纪事/)
  assert.match(prompt.user, /类型：幻想/)
  assert.match(prompt.user, /整体基调：冷峻而克制/)
  assert.match(prompt.user, /第三人称有限视角/)
  assert.match(prompt.user, /【当前正文】\n林雾站在雾墙前/)
  assert.match(prompt.user, /【AI 提示词】\n让雾更压迫；保留林雾的克制。/)
  assert.match(prompt.user, /目标正文约 3000 字/)
  assert.match(prompt.user, /【全书结构与章节大纲（卷名、章节索引）】/)
  assert.match(prompt.user, /第 1 卷\n  第 1 章《雾起》（当前章）/)
  assert.match(prompt.user, /第 2 章《潮声》\n    章节大纲：（未填写）/)
  assert.match(prompt.user, /【当前章节大纲】\n（未填写）/)
  assert.match(prompt.user, /【任务模式】\n生成新正文/)
  assert.match(prompt.system, /由 <novel_body> 开头、以 <\/novel_body> 结尾/)
  assert.match(prompt.user, /<novel_body> 与 <\/novel_body> 之间/)
  assert.doesNotMatch(prompt.user, /【参考版本：/)
  assert.equal(prompt.referenceVersion, null)
  assert.equal(prompt.taskMode, 'generate')
  assert.doesNotMatch(prompt.system, /大纲/u)
  assert.equal(prompt.currentProse, '林雾站在雾墙前，海图在手里发潮。')
  // Removed book fields stay out of model prompts even when an older stored
  // record still carries them.
  assert.doesNotMatch(prompt.user, /测试作者/)
  assert.doesNotMatch(prompt.user, /作者：/)
  assert.doesNotMatch(prompt.user, /一名制图师寻找会移动的岛。/)
  assert.doesNotMatch(prompt.user, /旧档/)
  assert.doesNotMatch(prompt.user, /岛屿会回应血誓。/)
  assert.doesNotMatch(prompt.user, /摘要：/)
  // Character arcs are kept for existing records but no longer sent.
  assert.doesNotMatch(prompt.user, /人物弧光：/)
  assert.equal(prompt.sourceIds.sourceWorldIds.length, 2)
  assert.equal(prompt.sourceIds.sourceRelationshipIds.length, 1)
  assert.equal(prompt.sourceIds.sourceStorylineIds.length, 1)
  assert.equal('outlineVersionId' in prompt.sourceIds, false)

  const second = buildContentPrompt(state, seeded.chapter2.id, '', 3000)
  assert.match(second.user, /【已写章节进度/)
  assert.match(second.user, /第 1 章《雾起》/)
  assert.match(second.user, /当前正文结尾片段/)
  assert.match(second.user, /林雾站在雾墙前/)
  assert.doesNotMatch(second.user, /【已选大纲】|已选大纲：/)

  await service.saveOutlineVersion(seeded.chapter1.id, { content: '不应进入正文提示词的旧大纲。' })
  const afterLegacyOutline = buildContentPrompt(await service.listState(), seeded.chapter2.id, '', 3000)
  assert.doesNotMatch(afterLegacyOutline.user, /不应进入正文提示词的旧大纲/)
  assert.doesNotMatch(afterLegacyOutline.user, /【已选大纲】|已选大纲：/)
})

test('prose generation can select a reference version, include full book outlines, and polish current prose', async () => {
  const llm = new FakeLlm({ respond: () => ({ text: novelBody('优化节奏后的完整正文。'), finish: 'stop' }) })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const secondVolume = await service.createVolume({ bookId: seeded.book.id, title: '第二卷 风起卷' })
  await service.updateChapter(seeded.chapter2.id, { volumeId: secondVolume.id })
  const archivedChapter = await service.createChapter({ bookId: seeded.book.id, title: '旧章', volumeId: seeded.chapter1.volumeId })
  await service.autosaveChapterOutline(archivedChapter.id, { content: '归档章节大纲不应发送。' })
  await service.updateChapter(archivedChapter.id, { archived: true })
  await service.autosaveChapterOutline(cid, { content: '第一章大纲：林雾在雾墙前发现海图。' })
  await service.autosaveChapterOutline(seeded.chapter2.id, { content: '第二章大纲：潮声揭露姐姐的去向。' })
  await service.autosaveProse(cid, { content: '当前正文原句。' })
  const saved = await service.saveChapterVersion(cid, { content: '参考版本全文：定稿里写了雾中的对峙。' })
  await service.renameChapterVersion(cid, saved.version.id, { name: '定稿' })
  await service.autosaveProse(cid, { content: '当前正文原句。' })

  let state = await service.listState()
  const reference = state.chapterVersions.find(item => item.id === saved.version.id)
  const prompt = buildContentPrompt(state, cid, '按参考版本优化节奏，故事内容不要变化。', 3000, {
    referenceVersion: reference,
    taskMode: 'polish',
  })
  assert.match(prompt.user, /【全书结构与章节大纲（卷名、章节索引）】/)
  assert.match(prompt.user, /第 1 卷\n  第 1 章《雾起》（当前章）/)
  assert.match(prompt.user, /第 2 卷 风起卷\n  第 3 章《潮声》/)
  assert.match(prompt.user, /章节大纲：\n\s+第二章大纲：潮声揭露姐姐的去向。/)
  assert.match(prompt.user, /【当前章节】\n第 1 章《雾起》\n所属卷：第 1 卷/)
  assert.match(prompt.user, /【当前章节大纲】\n第一章大纲：林雾在雾墙前发现海图。/)
  assert.match(prompt.user, /【当前正文】\n当前正文原句。/)
  assert.match(prompt.user, /【参考版本：定稿】/)
  assert.match(prompt.user, /参考版本全文：定稿里写了雾中的对峙。/)
  assert.match(prompt.user, /【AI 提示词】\n按参考版本优化节奏，故事内容不要变化。/)
  assert.match(prompt.user, /【任务模式】\n润色\/优化节奏/)
  assert.match(prompt.system, /由 <novel_body> 开头、以 <\/novel_body> 结尾/)
  assert.match(prompt.user, /<novel_body> 与 <\/novel_body> 之间/)
  assert.match(prompt.system, /尽量保持既有事实、人物行为与关系、事件顺序、情节结果和结尾含义不变/)
  assert.doesNotMatch(prompt.user, /归档章节大纲不应发送/)
  assert.equal(prompt.taskMode, 'polish')
  assert.deepEqual(prompt.referenceVersion, { id: reference.id, name: '定稿', versionNo: reference.versionNo })

  const polished = await service.generateContent(cid, {
    focus: '按参考版本优化节奏，故事内容不要变化。',
    taskMode: 'polish',
    referenceVersionId: reference.id,
    targetWords: 3000,
  })
  assert.equal(polished.version.content, '优化节奏后的完整正文。')
  assert.equal(polished.chapter.proseContent, '当前正文原句。', 'polish generation must not replace current prose')
  const lastPrompt = llm.prompts.at(-1).user
  assert.match(lastPrompt, /【参考版本：定稿】/)
  assert.match(lastPrompt, /参考版本全文：定稿里写了雾中的对峙。/)
  assert.match(lastPrompt, /【当前章节大纲】\n第一章大纲：林雾在雾墙前发现海图。/)
  assert.match(lastPrompt, /第 2 卷 风起卷/)
  assert.match(lastPrompt, /【任务模式】\n润色\/优化节奏/)

  const normal = await service.generateContent(cid, { focus: '参考定稿重写。', referenceVersionId: reference.id })
  assert.equal(normal.chapter.proseContent, '当前正文原句。')
  const normalPrompt = llm.prompts.at(-1).user
  assert.match(normalPrompt, /【参考版本：定稿】/)
  assert.match(normalPrompt, /【任务模式】\n生成新正文/)

  const otherVersion = await service.saveChapterVersion(seeded.chapter2.id, { content: '另一章参考版本。' })
  const promptsBeforeInvalid = llm.prompts.length
  await assert.rejects(service.generateContent(cid, { referenceVersionId: otherVersion.version.id }), /不属于当前章节/)
  await assert.rejects(service.generateContent(cid, { referenceVersionId: 'chv_missing' }), error => error.code === 'not_found')
  await assert.rejects(service.generateContent(cid, { taskMode: 'rewrite' }), /任务模式仅支持/)
  const emptyChapter = await service.createChapter({ bookId: seeded.book.id, title: '空白章' })
  await assert.rejects(service.generateContent(emptyChapter.id, { taskMode: 'polish' }), /正文为空，无法润色/)
  assert.equal(llm.prompts.length, promptsBeforeInvalid, 'invalid reference or task requests must not call the model')
})

test('content generation extracts only the tagged body and leaves malformed output unsaved for review', async () => {
  let mode = 'valid'
  const missingRaw = '以下是正文：\n没有正文标签的正文。\n写作说明：请审阅。'
  const multipleRaw = '<novel_body>第一段</novel_body>\n<novel_body>第二段</novel_body>'
  const unclosedRaw = '前言<novel_body>未闭合正文'
  const llm = new FakeLlm({
    respond: () => {
      if (mode === 'missing') return { text: missingRaw, finish: 'stop' }
      if (mode === 'multiple') return { text: multipleRaw, finish: 'stop' }
      if (mode === 'unclosed') return { text: unclosedRaw, finish: 'stop' }
      return {
        text: '以下是额外说明。\n<novel_body>\n正文第一段。\n\n正文第二段。\n</novel_body>\n以上为生成结果。',
        finish: 'stop',
      }
    },
  })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  await service.autosaveProse(cid, { content: '当前正文。' })

  const valid = await service.generateContent(cid, { focus: '测试正文提取。' })
  assert.equal(valid.content, '正文第一段。\n\n正文第二段。')
  assert.equal(valid.version.content, '正文第一段。\n\n正文第二段。')
  assert.equal(valid.version.origin, 'ai')
  assert.equal(valid.chapter.proseContent, '当前正文。')
  let state = await service.listState()
  assert.equal(state.chapterVersions.length, 1)
  assert.equal(state.chapterVersions.some(item => /额外说明|以上为生成结果/.test(item.content)), false, 'text outside the body tags must not enter a version')

  for (const issueMode of ['missing', 'multiple', 'unclosed']) {
    mode = issueMode
    const bad = await service.generateContent(cid, { focus: '测试正文提取。' })
    assert.equal(bad.content, null)
    assert.equal(bad.version, null)
    assert.equal(bad.formatError.code, 'content_format')
    assert.match(bad.formatError.message, /^生成结果格式异常：/)
    assert.equal(bad.rawContent, { missing: missingRaw, multiple: multipleRaw, unclosed: unclosedRaw }[issueMode])
    state = await service.listState()
    assert.equal(state.chapterVersions.length, 1, 'malformed output must not create a version')
    assert.equal(state.chapters.find(item => item.id === cid).proseContent, '当前正文。')
  }
  assert.equal(state.chapterVersions.some(item => item.content.includes('没有正文标签') || item.content.includes('第一段</novel_body>')), false)
  assert.equal(JSON.stringify(await service.backup()).includes('没有正文标签的正文'), false, 'unsaved raw output must stay out of stored data and backups')

  const rawSaved = await service.saveRawAiVersion(cid, {
    content: missingRaw,
    focus: '测试正文提取。',
    provider: 'fake-provider',
    model: 'fake-chat',
  })
  assert.equal(rawSaved.version.content, missingRaw, 'explicit use-full should preserve the complete raw response')
  assert.equal(rawSaved.version.origin, 'ai')
  assert.equal(rawSaved.version.instruction, '测试正文提取。')
  assert.equal(rawSaved.version.provider, 'fake-provider')
  assert.equal(rawSaved.chapter.proseContent, '当前正文。')
  state = await service.listState()
  assert.equal(state.chapterVersions.length, 2)
  assert.equal(state.chapterVersions.find(item => item.id === rawSaved.version.id).content, missingRaw)
  await assert.rejects(service.saveRawAiVersion(cid, { content: '   ' }), /不能为空/)

  await service.updateChapter(cid, { archived: true })
  await assert.rejects(service.saveRawAiVersion(cid, { content: missingRaw }), /已归档/)
})

test('prose auto-save updates current prose without creating any version', async () => {
  const { service, domain } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const initial = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(initial.proseContent, '')

  await assert.rejects(service.autosaveProse(cid, {}), /正文内容不能为空/)
  const blank = await service.autosaveProse(cid, { content: '' })
  assert.equal(blank.version, null)
  assert.equal((await service.listState()).chapterVersions.length, 0)

  const whitespace = await service.autosaveProse(cid, { content: '  \n\n' })
  assert.equal(whitespace.version, null)
  assert.equal(whitespace.chapter.proseContent, '  \n\n')
  assert.equal((await service.listState()).chapterVersions.length, 0)

  const exactText = '  第一稿。\n\n'
  const first = await service.autosaveProse(cid, { content: exactText })
  assert.equal(first.version, null)
  assert.equal(first.chapter.proseContent, exactText)
  assert.equal(first.chapter.selectedContentVersionId, null)
  assert.equal((await service.listState()).chapterVersions.length, 0, 'the first non-empty autosave must not create version 1')

  const second = await service.autosaveProse(cid, { content: '第二稿，只是当前正文。' })
  assert.equal(second.version, null)
  assert.equal(second.chapter.proseContent, '第二稿，只是当前正文。')
  assert.equal(second.chapter.selectedContentVersionId, null)
  let state = await service.listState()
  assert.equal(state.chapterVersions.length, 0)
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '第二稿，只是当前正文。')
  assert.equal(domain.overwrites.some(key => key.startsWith('chapter_versions:')), false)

  // Current prose is durable across restarts without creating another version.
  const restarted = new NovelStudioService({ domain, config: {}, getLlm: () => undefined, getOfficeKit: () => undefined })
  state = await restarted.listState()
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '第二稿，只是当前正文。')
  assert.equal(state.chapterVersions.length, 0)
})

test('manual prose versions can be saved, renamed, used, deleted, and keep current prose intact', async () => {
  const { service, domain } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const first = await service.saveChapterVersion(cid, { content: '第一稿正文。' })
  const manual = await service.saveChapterVersion(cid, { content: '第二稿正文。' })
  assert.equal(manual.version.versionNo, 2)
  assert.equal(manual.version.name, '')
  assert.equal(manual.version.origin, 'manual')
  assert.equal(manual.chapter.proseContent, '第二稿正文。')
  assert.equal(manual.chapter.selectedContentVersionId, manual.version.id)
  await assert.rejects(service.saveChapterVersion(cid, { content: '  \n' }), /正文内容不能为空/)

  const [a, b] = await Promise.all([
    service.saveChapterVersion(cid, { content: '并发版本 A' }),
    service.saveChapterVersion(cid, { content: '并发版本 B' }),
  ])
  assert.deepEqual([a.version.versionNo, b.version.versionNo].sort((x, y) => x - y), [3, 4])

  const renamed = await service.renameChapterVersion(cid, first.version.id, { name: '  起点  ' })
  assert.equal(renamed.name, '起点')
  assert.equal((await service.listState()).chapterVersions.find(item => item.id === first.version.id).name, '起点')
  await assert.rejects(service.renameChapterVersion(cid, first.version.id, { name: '   ' }), /版本名称不能为空/)
  await assert.rejects(service.renameChapterVersion(cid, first.version.id, { name: '长'.repeat(121) }), /120/)

  const other = await service.createChapter({ bookId: seeded.book.id, title: '别章', order: 9 })
  const otherVersion = await service.saveChapterVersion(other.id, { content: '另一章正文。' })
  await assert.rejects(service.renameChapterVersion(cid, otherVersion.version.id, { name: '越界' }), error => error.code === 'validation')
  await assert.rejects(service.deleteChapterVersion(cid, otherVersion.version.id), error => error.code === 'validation')
  await assert.rejects(service.selectVersion(cid, 'content', otherVersion.version.id), error => error.code === 'validation')

  const used = await service.selectVersion(cid, 'content', first.version.id)
  assert.equal(used.proseContent, '第一稿正文。')
  assert.equal(used.selectedContentVersionId, first.version.id)
  let state = await service.listState()
  let contents = state.chapterVersions.filter(item => item.chapterId === cid)
  assert.equal(contents.length, 4)
  assert.equal(contents.find(item => item.id === first.version.id).content, '第一稿正文。')

  const deletedSelected = await service.deleteChapterVersion(cid, first.version.id)
  assert.equal(deletedSelected.deletedId, first.version.id)
  assert.equal(deletedSelected.chapter.proseContent, '第一稿正文。')
  assert.equal(deletedSelected.chapter.selectedContentVersionId, null)
  state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '第一稿正文。')
  assert.equal(state.chapterVersions.filter(item => item.chapterId === cid).length, 3)

  for (const version of contents.filter(item => item.id !== first.version.id)) {
    await service.deleteChapterVersion(cid, version.id)
  }
  state = await service.listState()
  assert.equal(state.chapterVersions.filter(item => item.chapterId === cid).length, 0)
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '第一稿正文。')

  const restarted = new NovelStudioService({ domain, config: {}, getLlm: () => undefined, getOfficeKit: () => undefined })
  assert.equal((await restarted.listState()).chapters.find(item => item.id === cid).proseContent, '第一稿正文。')

  // With no versions left, autosave updates current prose but does not recreate a version.
  const afterDelete = await service.autosaveProse(cid, { content: '删空版本后继续写。' })
  assert.equal(afterDelete.version, null)
  assert.equal(afterDelete.chapter.proseContent, '删空版本后继续写。')
  assert.equal((await service.listState()).chapterVersions.filter(item => item.chapterId === cid).length, 0)
})

test('editing a saved version autosaves that version without changing current prose', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const first = await service.saveChapterVersion(cid, { content: '第一版。' })
  const second = await service.saveChapterVersion(cid, { content: '第二版。' })

  const editedText = '修订后的第一版。'
  const edited = await service.autosaveChapterVersion(cid, first.version.id, { content: editedText })
  assert.equal(edited.version.content, editedText)
  assert.equal(edited.version.wordCount, editedText.replace(/\s+/gu, '').length)
  assert.equal(edited.version.versionNo, 1, 'editing should not create or renumber a version')
  assert.equal(edited.version.name, first.version.name)
  assert.equal(edited.version.origin, 'manual')
  assert.equal(edited.chapter.proseContent, '第二版。', 'editing a version must leave current prose unchanged')
  assert.equal(edited.chapter.selectedContentVersionId, second.version.id)

  let state = await service.listState()
  assert.equal(state.chapterVersions.find(item => item.id === first.version.id).content, editedText)
  assert.equal(state.chapterVersions.find(item => item.id === second.version.id).content, '第二版。')
  assert.equal(state.chapterVersions.length, 2)

  const cleared = await service.autosaveChapterVersion(cid, second.version.id, { content: '' })
  assert.equal(cleared.version.content, '')
  assert.equal(cleared.version.wordCount, 0)
  assert.equal(cleared.chapter.proseContent, '第二版。')

  const other = await service.createChapter({ bookId: seeded.book.id, title: '别章' })
  const otherVersion = await service.saveChapterVersion(other.id, { content: '另一章版本。' })
  await assert.rejects(service.autosaveChapterVersion(cid, otherVersion.version.id, { content: '越界。' }), /不属于当前章节/)
  await assert.rejects(service.autosaveChapterVersion(cid, 'chv_missing', { content: '缺失。' }), error => error.code === 'not_found')
  await assert.rejects(service.autosaveChapterVersion(cid, first.version.id, { content: 1 }), /版本内容不能为空/)

  await service.updateChapter(cid, { archived: true })
  await assert.rejects(service.autosaveChapterVersion(cid, first.version.id, { content: '归档后。' }), /已归档/)
})

test('chapter outline autosaves independently and modification times follow prose and version edits', async () => {
  const { service, domain } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  let state = await service.listState()
  let chapter = state.chapters.find(item => item.id === cid)
  assert.equal(chapter.outline, '', 'new chapters should start with an empty chapter outline')
  const initialProseUpdatedAt = chapter.proseUpdatedAt
  assert.ok(initialProseUpdatedAt, 'new chapters should record when their prose was created')

  const renamed = await service.updateChapter(cid, { title: '改标题' })
  assert.equal(renamed.proseUpdatedAt, initialProseUpdatedAt, 'renaming a chapter must not change the prose modification time')

  const outline = '雾墙边缘的第一次对峙，林雾发现潮汐契约的反噬。'
  const outlineSaved = await service.autosaveChapterOutline(cid, { content: outline })
  assert.equal(outlineSaved.chapter.outline, outline)
  assert.ok([null, ''].includes(outlineSaved.chapter.proseContent), 'saving a chapter outline must not create prose')
  assert.equal(outlineSaved.chapter.proseUpdatedAt, initialProseUpdatedAt, 'saving a chapter outline must not change the prose modification time')
  chapter = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(chapter.outline, outline)
  await assert.rejects(service.autosaveChapterOutline(cid, { content: 1 }), /章节大纲内容不能为空/)

  // Older records derive the two new fields without a destructive migration.
  const raw = domain.data.get('chapters').get(cid)
  delete raw.outline
  delete raw.proseUpdatedAt
  chapter = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(chapter.outline, '')
  assert.equal(chapter.proseUpdatedAt, raw.updatedAt)

  const cleared = await service.autosaveChapterOutline(cid, { content: '' })
  assert.equal(cleared.chapter.outline, '', 'an existing chapter outline can be cleared')

  const prose = await service.autosaveProse(cid, { content: '手写正文。' })
  assert.notEqual(prose.chapter.proseUpdatedAt, initialProseUpdatedAt, 'saving prose should advance its modification time')
  assert.equal(prose.chapter.outline, '')

  const saved = await service.saveChapterVersion(cid, { content: '第一版正文。' })
  const versionUpdatedAt = saved.version.updatedAt
  const chapterProseUpdatedAt = saved.chapter.proseUpdatedAt
  const edited = await service.autosaveChapterVersion(cid, saved.version.id, { content: '修订后的第一版正文。' })
  assert.ok(edited.version.updatedAt > versionUpdatedAt, 'editing a version should advance its modification time')
  assert.equal(edited.chapter.proseContent, '第一版正文。', 'editing a version must leave prose content unchanged')
  assert.equal(edited.chapter.proseUpdatedAt, chapterProseUpdatedAt, 'editing a version must leave the prose modification time unchanged')

  const used = await service.selectVersion(cid, 'content', saved.version.id)
  assert.equal(used.proseContent, '修订后的第一版正文。')
  assert.ok(used.proseUpdatedAt > chapterProseUpdatedAt, 'using a version as prose should advance the prose modification time')

  await service.updateChapter(cid, { archived: true })
  await assert.rejects(service.autosaveChapterOutline(cid, { content: '归档后的大纲。' }), /已归档/)
})

test('single prose line replacement is atomic, refreshes timestamps, and supports undo', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const original = '第一行\n第二行\n\n第四行\n'
  const versionText = '版本一行\n版本二行\n版本空行\n版本四行\n版本多出行\n'
  await service.autosaveProse(cid, { content: original })
  const saved = await service.saveChapterVersion(cid, { content: versionText })
  await service.autosaveProse(cid, { content: original })

  let state = await service.listState()
  let chapter = state.chapters.find(item => item.id === cid)
  let version = state.chapterVersions.find(item => item.id === saved.version.id)
  const versionBefore = { content: version.content, updatedAt: version.updatedAt }
  const proseTimeBefore = chapter.proseUpdatedAt
  const selectedPointer = chapter.selectedContentVersionId

  const replaced = await service.replaceProseLine(cid, {
    lineNumber: 2,
    expectedLine: '第二行',
    replacementLine: '版本二行',
    expectedProseUpdatedAt: proseTimeBefore,
    sourceVersionId: version.id,
    expectedVersionUpdatedAt: version.updatedAt,
  })
  assert.equal(replaced.chapter.proseContent, '第一行\n版本二行\n\n第四行\n')
  assert.deepEqual(replaced.chapter.proseContent.split('\n'), ['第一行', '版本二行', '', '第四行', ''])
  assert.ok(replaced.chapter.proseUpdatedAt > proseTimeBefore)
  assert.equal(replaced.chapter.selectedContentVersionId, selectedPointer)
  state = await service.listState()
  version = state.chapterVersions.find(item => item.id === saved.version.id)
  assert.equal(version.content, versionBefore.content, 'replacing prose must not modify the source version')
  assert.equal(version.updatedAt, versionBefore.updatedAt, 'replacing prose must not rewrite the source version timestamp')
  assert.equal(state.chapterVersions.length, 1, 'line replacement must not create a version')
  assert.equal(state.outlineVersions.length, 0)
  chapter = state.chapters.find(item => item.id === cid)

  const blankReplaced = await service.replaceProseLine(cid, {
    lineNumber: 3,
    expectedLine: '',
    replacementLine: '版本空行',
    expectedProseUpdatedAt: chapter.proseUpdatedAt,
  })
  assert.equal(blankReplaced.chapter.proseContent, '第一行\n版本二行\n版本空行\n第四行\n')

  chapter = (await service.listState()).chapters.find(item => item.id === cid)
  const undone = await service.replaceProseLine(cid, {
    lineNumber: 3,
    expectedLine: '版本空行',
    replacementLine: '',
    expectedProseUpdatedAt: chapter.proseUpdatedAt,
  })
  assert.equal(undone.chapter.proseContent, '第一行\n版本二行\n\n第四行\n')

  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 2,
    expectedLine: '第二行',
    replacementLine: '版本二行',
    expectedProseUpdatedAt: proseTimeBefore,
  }), /正文内容已发生变化/)
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 2,
    expectedLine: '错误旧行',
    replacementLine: '版本二行',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
  }), /正文对应行已发生变化/)
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 2,
    expectedLine: '版本二行',
    replacementLine: '版本二行',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
    sourceVersionId: version.id,
    expectedVersionUpdatedAt: '2000-01-01T00:00:00.000Z',
  }), /版本内容已发生变化/)
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 2,
    expectedLine: '版本二行',
    replacementLine: '多行\n替换',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
  }), /不能包含换行符/)
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 6,
    expectedLine: '',
    replacementLine: '越界',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
  }), /没有第 6 行/)
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 0,
    expectedLine: '',
    replacementLine: '越界',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
  }), /正整数/)

  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 1,
    expectedLine: '第一行',
    replacementLine: '版本一行',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
    sourceVersionId: saved.version.id + '_missing',
    expectedVersionUpdatedAt: version.updatedAt,
  }), error => error.code === 'not_found')
  await service.updateChapter(cid, { archived: true })
  await assert.rejects(service.replaceProseLine(cid, {
    lineNumber: 1,
    expectedLine: '第一行',
    replacementLine: '版本一行',
    expectedProseUpdatedAt: undone.chapter.proseUpdatedAt,
  }), /已归档/)
})

test('older chapter records without proseContent fall back to selected or latest content versions', async () => {
  const { service, domain } = makeService()
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const first = await service.saveChapterVersion(cid, { content: '旧版一。' })
  await service.saveChapterVersion(cid, { content: '旧版二。' })
  const raw = domain.data.get('chapters').get(cid)

  // Simulate a record written before current prose existed.
  raw.proseContent = null
  raw.selectedContentVersionId = first.version.id
  let chapter = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(chapter.proseContent, '旧版一。')

  raw.selectedContentVersionId = null
  chapter = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(chapter.proseContent, '旧版二。')

  const prompt = buildContentPrompt(await service.listState(), cid, '', 3000)
  assert.match(prompt.user, /【当前正文】\n旧版二。/)

  const generated = await service.generateContent(cid, {})
  assert.equal(generated.chapter.proseContent, '旧版二。')
  assert.equal((await service.listState()).chapters.find(item => item.id === cid).proseContent, '旧版二。')
  assert.equal((await service.listState()).chapterVersions.filter(item => item.chapterId === cid).length, 3)
})

test('every book gets a default first volume and older chapters migrate into it', async () => {
  const { service, domain } = makeService()
  const book = await service.createBook({ title: '分卷测试' })
  let state = await service.listState()
  let volumes = state.volumes.filter(item => item.bookId === book.id)
  assert.equal(volumes.length, 1)
  assert.equal(volumes[0].title, '第一卷')
  assert.equal(volumes[0].order, 1)

  const chapter = await service.createChapter({ bookId: book.id, title: '第一章' })
  assert.equal(chapter.volumeId, volumes[0].id)
  state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === chapter.id).volumeId, volumes[0].id)

  // Simulate records written before volumes existed.
  const oldVolumeId = volumes[0].id
  domain.data.get('chapters').get(chapter.id).volumeId = null
  domain.data.get('volumes').delete(oldVolumeId)
  state = await service.listState()
  volumes = state.volumes.filter(item => item.bookId === book.id)
  assert.equal(volumes.length, 1)
  assert.notEqual(volumes[0].id, oldVolumeId)
  assert.equal(volumes[0].title, '第一卷')
  assert.equal(state.chapters.find(item => item.id === chapter.id).volumeId, volumes[0].id)
})

test('volumes can be created and renamed, and chapters can belong to or move between them', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  assert.equal(first.title, '第一卷')
  assert.equal((await service.listState()).chapters.find(item => item.id === seeded.chapter1.id).volumeId, first.id)

  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  assert.equal(second.order, 2)
  const renamed = await service.updateVolume(second.id, { title: '风起卷' })
  assert.equal(renamed.title, '风起卷')
  assert.equal(renamed.id, second.id)
  await assert.rejects(service.createVolume({ bookId: seeded.book.id, title: '   ' }), /卷名不能为空/)
  await assert.rejects(service.updateVolume(second.id, { title: '   ' }), /卷名不能为空/)

  const createdInSecond = await service.createChapter({ bookId: seeded.book.id, title: '第二章', volumeId: second.id })
  assert.equal(createdInSecond.volumeId, second.id)
  const moved = await service.updateChapter(seeded.chapter1.id, { volumeId: second.id })
  assert.equal(moved.volumeId, second.id)

  const otherBook = await service.createBook({ title: '另一本' })
  const otherVolume = await service.createVolume({ bookId: otherBook.id, title: '别卷' })
  await assert.rejects(service.createChapter({ bookId: seeded.book.id, title: '错卷', volumeId: otherVolume.id }), /所属卷/)
  await assert.rejects(service.updateChapter(seeded.chapter1.id, { volumeId: otherVolume.id }), /所属卷/)
  await assert.rejects(service.createChapter({ bookId: seeded.book.id, title: '错卷', volumeId: 'vol_missing' }), /所属卷/)

  const backup = await service.backup()
  assert.equal(backup.data.volumes.some(item => item.id === first.id && item.title === '第一卷'), true)
  assert.equal(backup.data.volumes.some(item => item.id === second.id && item.title === '风起卷'), true)
  assert.equal(backup.data.chapters.find(item => item.id === seeded.chapter1.id).volumeId, second.id)
})

test('creating a chapter inserts after its target and renumbers the whole book', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  const third = await service.createVolume({ bookId: seeded.book.id, title: '第三卷' })
  const secondA = await service.createChapter({ bookId: seeded.book.id, title: '二卷首', volumeId: second.id })
  const secondB = await service.createChapter({ bookId: seeded.book.id, title: '二卷尾', volumeId: second.id })
  const thirdA = await service.createChapter({ bookId: seeded.book.id, title: '三卷首', volumeId: third.id })
  assert.deepEqual([secondA.order, secondB.order, thirdA.order], [3, 4, 5])

  const inserted = await service.createChapter({
    bookId: seeded.book.id, title: '插章', volumeId: first.id,
    insertAfterChapterId: seeded.chapter1.id, order: 99,
  })
  assert.equal(inserted.order, 2, 'the closing number is derived from the insertion position, not a manual order')
  let ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['雾起', '插章', '潮声', '二卷首', '二卷尾', '三卷首'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4, 5, 6])
  assert.equal(ordered.find(item => item.id === secondA.id).order, 4, 'chapters in later volumes should shift too')

  await service.updateChapter(secondA.id, { archived: true })
  const afterArchived = await service.createChapter({
    bookId: seeded.book.id, title: '归档后插章', volumeId: second.id,
    insertAfterChapterId: secondA.id,
  })
  assert.equal(afterArchived.order, 5, 'archived chapters stay in the sequence and can be insertion targets')
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['雾起', '插章', '潮声', '二卷首', '归档后插章', '二卷尾', '三卷首'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4, 5, 6, 7])

  const keptOrder = await service.updateChapter(secondB.id, { title: '二卷尾改', order: 1 })
  assert.equal(keptOrder.order, 6, 'ordinary edits cannot set a chapter number')
  assert.equal(keptOrder.title, '二卷尾改')
})

test('chapter insertion in an empty or earlier volume uses the full-book sequence', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  const third = await service.createVolume({ bookId: seeded.book.id, title: '第三卷' })
  const thirdA = await service.createChapter({ bookId: seeded.book.id, title: '三卷首', volumeId: third.id })
  assert.equal(thirdA.order, 3)

  const emptyVolumeFirst = await service.createChapter({
    bookId: seeded.book.id, title: '空卷第一章', volumeId: second.id,
  })
  assert.equal(emptyVolumeFirst.order, 3, 'an empty middle volume inserts before chapters in later volumes')
  let ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['雾起', '潮声', '空卷第一章', '三卷首'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4])

  const appended = await service.createChapter({ bookId: seeded.book.id, title: '一卷新尾', volumeId: first.id })
  assert.equal(appended.order, 3, 'omitting a target appends to the selected volume')
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['雾起', '潮声', '一卷新尾', '空卷第一章', '三卷首'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4, 5])
})

test('moving a chapter between volumes appends it and renumbers the book', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  const secondA = await service.createChapter({ bookId: seeded.book.id, title: '二卷首', volumeId: second.id })

  const moved = await service.updateChapter(seeded.chapter1.id, { volumeId: second.id, order: 99 })
  assert.equal(moved.volumeId, second.id)
  assert.equal(moved.order, 3, 'a moved chapter is appended to its destination volume')
  let ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['潮声', '二卷首', '雾起'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3])

  const unchanged = await service.updateChapter(seeded.chapter2.id, { order: 99 })
  assert.equal(unchanged.order, 1)
  const movedAgain = await service.updateChapter(seeded.chapter2.id, { volumeId: second.id })
  assert.equal(movedAgain.order, 3)
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['二卷首', '雾起', '潮声'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3])
})

test('editing a chapter can reposition it after a chosen chapter or at the start of a volume', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  const secondA = await service.createChapter({ bookId: seeded.book.id, title: '二卷首', volumeId: second.id })
  const secondB = await service.createChapter({ bookId: seeded.book.id, title: '二卷尾', volumeId: second.id })

  await assert.rejects(service.updateChapter(seeded.chapter1.id, {
    volumeId: first.id, insertAfterChapterId: seeded.chapter1.id,
  }), /插入到自身/)
  await assert.rejects(service.updateChapter(seeded.chapter1.id, {
    volumeId: second.id, insertAfterChapterId: seeded.chapter2.id,
  }), /插入目标章节必须属于所选卷/)
  await assert.rejects(service.updateChapter(seeded.chapter1.id, {
    insertAfterChapterId: 'chp_missing',
  }), /插入目标章节不存在或不属于当前书籍/)

  const repositioned = await service.updateChapter(seeded.chapter1.id, { insertAfterChapterId: seeded.chapter2.id })
  assert.equal(repositioned.order, 2)
  let ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['潮声', '雾起', '二卷首', '二卷尾'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4])

  const movedAfter = await service.updateChapter(seeded.chapter1.id, {
    volumeId: second.id, insertAfterChapterId: secondA.id,
  })
  assert.equal(movedAfter.order, 3, 'an explicit target should override append-on-move')
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['潮声', '二卷首', '雾起', '二卷尾'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4])

  const movedToStart = await service.updateChapter(seeded.chapter2.id, {
    volumeId: second.id, insertAfterChapterId: null,
  })
  assert.equal(movedToStart.order, 1)
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['潮声', '二卷首', '雾起', '二卷尾'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4])

  const startSameVolume = await service.updateChapter(seeded.chapter1.id, { insertAfterChapterId: null })
  assert.equal(startSameVolume.order, 1)
  ordered = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.deepEqual(ordered.map(item => item.title), ['雾起', '潮声', '二卷首', '二卷尾'])
  assert.deepEqual(ordered.map(item => item.order), [1, 2, 3, 4])

  const titleOnly = await service.updateChapter(seeded.chapter2.id, { title: '潮声改' })
  assert.equal(titleOnly.order, 2)
  assert.equal(titleOnly.title, '潮声改')
})

test('chapter insertion and renumbering refuses cross-volume targets and roll back on write failure', async () => {
  const { service, domain } = makeService()
  const seeded = await seedBook(service)
  const first = (await service.listState()).volumes.find(item => item.bookId === seeded.book.id)
  const second = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  const secondA = await service.createChapter({ bookId: seeded.book.id, title: '二卷首', volumeId: second.id })
  const otherBook = await service.createBook({ title: '另一本' })
  const otherVolume = await service.createVolume({ bookId: otherBook.id, title: '别卷' })
  const otherChapter = await service.createChapter({ bookId: otherBook.id, title: '别章', volumeId: otherVolume.id })

  await assert.rejects(service.createChapter({
    bookId: seeded.book.id, title: '错位', volumeId: first.id, insertAfterChapterId: secondA.id,
  }), /插入目标章节必须属于所选卷/)
  await assert.rejects(service.createChapter({
    bookId: seeded.book.id, title: '错位', volumeId: first.id, insertAfterChapterId: otherChapter.id,
  }), /插入目标章节不存在或不属于当前书籍/)
  await assert.rejects(service.createChapter({
    bookId: seeded.book.id, title: '错位', volumeId: first.id, insertAfterChapterId: 'chp_missing',
  }), /插入目标章节不存在或不属于当前书籍/)
  assert.equal(secondA.order, 3)

  await service.createChapter({ bookId: seeded.book.id, title: '潮声之后', volumeId: first.id, insertAfterChapterId: seeded.chapter2.id })
  const before = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  let writes = 0
  let failed = false
  const originalTable = domain.table.bind(domain)
  domain.table = name => {
    const table = originalTable(name)
    if (name !== 'chapters') return table
    return {
      ...table,
      put: async (key, value) => {
        writes += 1
        if (!failed && writes === 3) {
          failed = true
          throw new Error('simulated chapter write failure')
        }
        return table.put(key, value)
      },
    }
  }
  await assert.rejects(service.createChapter({
    bookId: seeded.book.id, title: '会失败', volumeId: first.id, insertAfterChapterId: seeded.chapter1.id,
  }), /simulated chapter write failure/)
  domain.table = originalTable
  const after = (await service.listState()).chapters.filter(item => item.bookId === seeded.book.id)
  assert.equal(after.some(item => item.title === '会失败'), false, 'the failed new chapter should be removed')
  assert.deepEqual(after.map(item => [item.id, item.order]), before.map(item => [item.id, item.order]), 'earlier renumbering writes should be restored')
})

test('AI generation appends an incrementing version and leaves current prose untouched', async () => {
  const texts = ['第一次 AI 正文。', '第二次 AI 正文。', '第二章第一次 AI 正文。']
  let call = 0
  const llm = new FakeLlm({ respond: () => ({ text: novelBody(texts[Math.min(call++, texts.length - 1)]), finish: 'stop' }) })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id

  const first = await service.generateContent(cid, { focus: '从雾墙前开始。', targetWords: 3000 })
  assert.equal(first.version.versionNo, 1)
  assert.equal(first.version.origin, 'ai')
  assert.equal(first.version.name, '')
  assert.equal(first.version.content, '第一次 AI 正文。')
  assert.equal(first.version.instruction, '从雾墙前开始。')
  assert.equal(first.version.provider, 'fake-provider')
  assert.equal(first.version.model, 'fake-chat')
  assert.equal(first.version.outlineVersionId, null)
  assert.equal(first.version.sourceWorldIds.length, 2)
  assert.equal(first.chapter.proseContent, '')
  assert.equal(first.chapter.selectedContentVersionId, null)
  assert.match(llm.prompts.at(-1).user, /【AI 提示词】\n从雾墙前开始。/)
  assert.match(llm.prompts.at(-1).user, /【当前正文】\n（当前正文为空）/)

  await service.autosaveProse(cid, { content: '作者手写修改后的当前正文。' })
  const second = await service.generateContent(cid, { focus: '换一个更克制的结尾。' })
  assert.equal(second.version.versionNo, 2)
  assert.equal(second.version.origin, 'ai')
  assert.equal(second.content, '第二次 AI 正文。')
  assert.equal(second.chapter.proseContent, '作者手写修改后的当前正文。')
  assert.match(llm.prompts.at(-1).user, /【当前正文】\n作者手写修改后的当前正文。/)
  assert.match(llm.prompts.at(-1).user, /换一个更克制的结尾。/)
  let state = await service.listState()
  let contents = state.chapterVersions.filter(item => item.chapterId === cid)
  assert.deepEqual(contents.map(item => item.versionNo), [1, 2])
  assert.equal(contents[0].content, '第一次 AI 正文。')
  assert.equal(contents[1].content, '第二次 AI 正文。')
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '作者手写修改后的当前正文。')

  const other = await service.generateContent(seeded.chapter2.id, {})
  assert.equal(other.version.versionNo, 1)
  assert.equal(other.version.origin, 'ai')
  assert.equal(other.version.content, '第二章第一次 AI 正文。')
  assert.equal(other.chapter.proseContent, '')
  state = await service.listState()
  contents = state.chapterVersions.filter(item => item.chapterId === seeded.chapter2.id)
  assert.equal(contents.length, 1)
})

test('a model that emits completed text blocks yields one complete version', async () => {
  const llm = new FakeLlm({
    respond: () => ({
      chunks: [
        { type: 'block-start', index: 0, blockType: 'text' },
        { type: 'block-end', index: 0, block: { type: 'text', text: novelBody('仅通过 block-end 返回的完整正文。') } },
        { type: 'finish', reason: { kind: 'stop' } },
      ],
    }),
  })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const result = await service.generateContent(seeded.chapter1.id, {})
  assert.equal(result.version.content, '仅通过 block-end 返回的完整正文。')
  assert.equal(result.version.versionNo, 1)
  assert.equal((await service.listState()).chapterVersions.length, 1)
})

test('AI generation creates version 1 after all snapshots are deleted without replacing current prose', async () => {
  const texts = ['第一版 AI 正文。', '删空版本后的 AI 正文。']
  let call = 0
  const llm = new FakeLlm({ respond: () => ({ text: novelBody(texts[Math.min(call++, texts.length - 1)]), finish: 'stop' }) })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const first = await service.saveChapterVersion(cid, { content: '保留的当前正文。' })
  await service.deleteChapterVersion(cid, first.version.id)
  const chapter = (await service.listState()).chapters.find(item => item.id === cid)
  assert.equal(chapter.proseContent, '保留的当前正文。')
  assert.equal((await service.listState()).chapterVersions.length, 0)

  const second = await service.generateContent(cid, { focus: '重新生成。' })
  assert.equal(second.version.versionNo, 1)
  assert.equal(second.version.origin, 'ai')
  assert.equal(second.version.content, '第一版 AI 正文。')
  assert.equal(second.chapter.proseContent, '保留的当前正文。')
})

test('failed or truncated generation leaves current prose and every existing version untouched', async () => {
  let mode = 'truncated'
  const llm = new FakeLlm({
    respond: () => {
      if (mode === 'truncated') return { text: '不完整正文', finish: 'max-tokens' }
      if (mode === 'throw') return { throw: 'network down' }
      return { text: novelBody('完整的新正文。'), finish: 'stop' }
    },
  })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id
  const saved = await service.saveChapterVersion(cid, { content: '保留的当前正文。' })

  await assert.rejects(service.generateContent(cid, {}), error => error.code === 'truncated')
  let state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '保留的当前正文。')
  assert.equal(state.chapterVersions.length, 1)
  assert.equal(state.chapterVersions[0].content, saved.version.content)

  mode = 'throw'
  await assert.rejects(service.generateContent(cid, {}), error => error.code === 'llm_failed')
  state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '保留的当前正文。')
  assert.equal(state.chapterVersions.length, 1)

  mode = 'ok'
  const generated = await service.generateContent(cid, {})
  assert.equal(generated.version.versionNo, 2)
  assert.equal(generated.version.content, '完整的新正文。')
  assert.equal(generated.chapter.proseContent, '保留的当前正文。')
  state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === cid).proseContent, '保留的当前正文。')
  assert.equal(state.chapterVersions.length, 2)
  assert.equal(state.chapterVersions[0].content, '保留的当前正文。')
  assert.equal(state.chapterVersions[1].content, '完整的新正文。')

  const blankChapter = seeded.chapter2.id
  mode = 'truncated'
  await assert.rejects(service.generateContent(blankChapter, {}), error => error.code === 'truncated')
  state = await service.listState()
  assert.equal(state.chapters.find(item => item.id === blankChapter).proseContent, '')
  assert.equal(state.chapterVersions.filter(item => item.chapterId === blankChapter).length, 0)
})

test('backup retains every table, legacy outlines stay stored but hidden, and foreign versions are refused', async () => {
  const llm = new FakeLlm({ respond: ({ messages }) => ({ text: messages[0].content[0].text.includes('【当前正文】') ? novelBody('备份测试正文。') : '旧大纲。', finish: 'stop' }) })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const legacyOutline = await service.saveOutlineVersion(seeded.chapter1.id, { content: '仍然保留在备份中的旧大纲。' })
  const generated = await service.generateContent(seeded.chapter1.id, {})
  const backup = await service.backup()
  assert.equal(backup.format, 'novel-studio-backup')
  assert.equal(backup.formatVersion, 1)
  assert.equal(backup.data.books.length, 1)
  assert.equal(backup.data.characters.length, 2)
  assert.equal(backup.data.worldEntries.length, 3)
  assert.deepEqual(backup.data.outlineVersions.map(item => item.id), [legacyOutline.version.id])
  assert.deepEqual(backup.data.chapterVersions.map(item => item.id), [generated.version.id])
  assert.equal(backup.data.chapters.find(item => item.id === seeded.chapter1.id).proseContent, '')

  const other = await service.createChapter({ bookId: seeded.book.id, title: '别章', order: 9 })
  const otherVersion = await service.saveChapterVersion(other.id, { content: '另一章正文。' })
  await assert.rejects(service.selectVersion(seeded.chapter1.id, 'content', otherVersion.version.id), error => error.code === 'validation')
  assert.equal((await service.listState()).chapters.find(item => item.id === seeded.chapter1.id).proseContent, '')
  await assert.rejects(service.updateBook(seeded.book.id, { title: '   ' }), error => error.code === 'validation')
})

test('PDF, Word, and Markdown exports use each chapter current prose rather than the newest saved version', async () => {
  const { service, office } = makeService()
  const seeded = await seedBook(service)
  await service.autosaveProse(seeded.chapter1.id, { content: '第一稿正文。' })
  await service.saveChapterVersion(seeded.chapter1.id, { content: '已经保存的旧快照。' })
  await service.autosaveProse(seeded.chapter1.id, { content: '导出时使用的最新当前正文。' })
  await service.autosaveProse(seeded.chapter2.id, { content: '第二章当前正文，包含 <特殊> & 字符。' })

  const docx = await service.exportChapters({ bookId: seeded.book.id, chapterIds: [seeded.chapter1.id, seeded.chapter2.id], format: 'docx' })
  assert.equal(docx.mime, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
  assert.equal(docx.filename, '雾海纪事.docx')
  assert.equal(docx.count, 2)
  assert.equal(docx.skipped.length, 0)
  assert.equal(docx.bytes.subarray(0, 2).toString('ascii'), 'PK')
  const entries = readZipEntries(docx.bytes)
  assert.ok(entries.has('word/document.xml'))
  assert.ok(entries.has('word/styles.xml'))
  assert.ok(entries.has('[Content_Types].xml'))
  const xml = entries.get('word/document.xml').toString('utf8')
  assert.match(xml, /雾海纪事/)
  assert.doesNotMatch(xml, /测试作者/)
  assert.match(xml, /第 1 章　雾起/)
  assert.match(xml, /第 2 章　潮声/)
  assert.match(xml, /导出时使用的最新当前正文/u)
  assert.doesNotMatch(xml, /已经保存的旧快照/u)
  assert.match(xml, /特殊/gu)
  assert.match(xml, /&lt;特殊&gt; &amp; 字符/u)
  assert.doesNotMatch(xml, /<特殊>/u)

  const markdown = await service.exportChapters({ bookId: seeded.book.id, chapterIds: [seeded.chapter1.id, seeded.chapter2.id], format: 'markdown' })
  assert.equal(markdown.filename, '雾海纪事.md')
  assert.equal(markdown.mime, 'text/markdown; charset=utf-8')
  assert.equal(markdown.count, 2)
  assert.equal(markdown.skipped.length, 0)
  const markdownText = markdown.bytes.toString('utf8')
  assert.match(markdownText, /^# 雾海纪事/u)
  assert.match(markdownText, /## 第 1 章　雾起/u)
  assert.match(markdownText, /## 第 2 章　潮声/u)
  assert.match(markdownText, /导出时使用的最新当前正文/u)
  assert.doesNotMatch(markdownText, /已经保存的旧快照/u)
  assert.match(markdownText, /<特殊> & 字符/u)

  const pdf = await service.exportChapters({ bookId: seeded.book.id, chapterIds: [seeded.chapter1.id, seeded.chapter2.id], format: 'pdf' })
  assert.equal(pdf.filename, '雾海纪事.pdf')
  assert.equal(pdf.mime, 'application/pdf')
  assert.equal(pdf.bytes.subarray(0, 5).toString('ascii'), '%PDF-')
  assert.equal(office.requests.length, 1)
  assert.equal(office.requests[0].extension, 'docx')
  assert.equal(office.lastDocx.subarray(0, 2).toString('ascii'), 'PK')

  const seededThird = await service.createChapter({ bookId: seeded.book.id, title: '空白章', order: 3 })
  const partial = await service.exportChapters({ bookId: seeded.book.id, chapterIds: [seeded.chapter1.id, seededThird.id], format: 'docx' })
  assert.equal(partial.count, 1)
  assert.deepEqual(partial.skipped.map(item => item.chapterId), [seededThird.id])
  await assert.rejects(service.exportChapters({ bookId: seeded.book.id, chapterIds: [seededThird.id], format: 'docx' }), error => error.code === 'validation')

  const noOffice = makeService({ office: null })
  await seedBook(noOffice.service)
  const created = await noOffice.service.createBook({ title: '无转换器', author: '' })
  const chapter = await noOffice.service.createChapter({ bookId: created.id, title: '一章' })
  await noOffice.service.autosaveProse(chapter.id, { content: '正文' })
  await assert.rejects(noOffice.service.exportChapters({ bookId: created.id, chapterIds: [chapter.id], format: 'pdf' }), error => error.code === 'pdf_unavailable')
})

test('archive file names use actual volume and chapter order without duplicating existing ordinals', () => {
  const book = { id: 'book1', title: '档案之书' }
  const archive = buildBookArchiveDocuments({
    book,
    volumes: [
      { id: 'v1', bookId: book.id, title: '第一卷', order: 1 },
      { id: 'v2', bookId: book.id, title: '风起卷', order: 2 },
      { id: 'v3', bookId: book.id, title: '第二卷', order: 3 },
    ],
    chapters: [
      { id: 'c1', bookId: book.id, volumeId: 'v1', title: '第一章', order: 1, proseContent: '' },
      { id: 'c2', bookId: book.id, volumeId: 'v2', title: '雾起', order: 2, proseContent: '' },
      { id: 'c3', bookId: book.id, volumeId: 'v3', title: '第二章 回声', order: 4, proseContent: '' },
    ],
    versions: [],
    characters: [],
    relationships: [],
    storylines: [],
    worldEntries: [],
  })
  assert.deepEqual(archive.directories, [
    ['档案之书'],
    ['档案之书', '第1卷'],
    ['档案之书', '第2卷 风起卷'],
    ['档案之书', '第3卷'],
  ])
  const chapterPaths = archive.documents
    .filter(document => document.path.length === 3)
    .map(document => document.path.join('/'))
  assert.deepEqual(chapterPaths, [
    '档案之书/第1卷/第1章-当前正文',
    '档案之书/第2卷 风起卷/第2章 雾起-当前正文',
    '档案之书/第3卷/第4章 回声-当前正文',
  ])
})

test('whole-book archives follow book, volume, and version structure and include dossier documents', async () => {
  const { service, office } = makeService()
  const seeded = await seedBook(service)
  const secondVolume = await service.createVolume({ bookId: seeded.book.id, title: '第二卷' })
  await service.updateChapter(seeded.chapter2.id, { volumeId: secondVolume.id })
  await service.createChapter({ bookId: seeded.book.id, title: '空白章', order: 3, volumeId: secondVolume.id })
  await service.createVolume({ bookId: seeded.book.id, title: '第三卷 空白' })
  await service.autosaveProse(seeded.chapter1.id, { content: '当前正文一。' })
  await service.saveChapterVersion(seeded.chapter1.id, { content: '手工第一版。' })
  await service.autosaveProse(seeded.chapter1.id, { content: '当前正文二。' })
  await service.autosaveProse(seeded.chapter2.id, { content: '第二章当前正文。' })

  const markdown = await service.exportBook({ bookId: seeded.book.id, format: 'markdown' })
  assert.equal(markdown.filename, '雾海纪事.zip')
  assert.equal(markdown.mime, 'application/zip')
  assert.equal(markdown.count, 4)
  assert.equal(markdown.documentCount, 7)
  assert.deepEqual(markdown.skipped, [])
  const markdownEntries = readZipEntries(markdown.bytes)
  for (const directory of ['雾海纪事/', '雾海纪事/第1卷/', '雾海纪事/第2卷/', '雾海纪事/第3卷 空白/']) {
    assert.ok(markdownEntries.has(directory), 'missing volume directory ' + directory)
  }
  for (const name of ['世界观', '人物', '故事线']) {
    assert.ok(markdownEntries.has('雾海纪事/' + name + '.md'), 'missing dossier document ' + name)
  }
  const world = markdownEntries.get('雾海纪事/世界观.md').toString('utf8')
  assert.match(world, /^# 世界观/u)
  assert.match(world, /潮汐契约/u)
  assert.match(world, /移动群岛/u)
  assert.doesNotMatch(world, /旧档/u)
  const people = markdownEntries.get('雾海纪事/人物.md').toString('utf8')
  assert.match(people, /^# 人物/u)
  assert.match(people, /林雾/u)
  assert.match(people, /沈砚/u)
  assert.match(people, /## 人物关系/u)
  assert.match(people, /林雾 → 沈砚/u)
  assert.match(people, /亦敌亦友/u)
  const storylines = markdownEntries.get('雾海纪事/故事线.md').toString('utf8')
  assert.match(storylines, /^# 故事线/u)
  assert.match(storylines, /寻找姐姐/u)
  assert.match(storylines, /关键节拍/u)

  const firstVolume = '雾海纪事/第1卷/'
  const secondVolumeDir = '雾海纪事/第2卷/'
  assert.match(markdownEntries.get(firstVolume + '第1章 雾起-当前正文.md').toString('utf8'), /^# 第1章 雾起-当前正文/u)
  assert.match(markdownEntries.get(firstVolume + '第1章 雾起-当前正文.md').toString('utf8'), /当前正文二/u)
  assert.match(markdownEntries.get(firstVolume + '第1章 雾起-版本 1.md').toString('utf8'), /手工第一版/u)
  assert.equal(markdownEntries.has(firstVolume + '第1章 雾起-版本 2.md'), false, 'autosave should not have created a snapshot')
  assert.match(markdownEntries.get(secondVolumeDir + '第2章 潮声-当前正文.md').toString('utf8'), /第二章当前正文/u)
  assert.equal(markdownEntries.has(secondVolumeDir + '第2章 潮声-版本 1.md'), false, 'autosaved prose without a snapshot should only export the current-prose document')
  assert.match(markdownEntries.get(secondVolumeDir + '第3章 空白章-当前正文.md').toString('utf8'), /^# 第3章 空白章-当前正文/u)
  for (const name of markdownEntries.keys()) assert.equal(name.endsWith('.docx') || name.endsWith('.pdf'), false)

  const docx = await service.exportBook({ bookId: seeded.book.id, format: 'docx' })
  assert.equal(docx.filename, '雾海纪事.zip')
  assert.equal(docx.count, 4)
  assert.equal(docx.documentCount, 7)
  const docxEntries = readZipEntries(docx.bytes)
  assert.ok(docxEntries.has('雾海纪事/第1卷/第1章 雾起-当前正文.docx'))
  const worldDocx = readZipEntries(docxEntries.get('雾海纪事/世界观.docx')).get('word/document.xml').toString('utf8')
  assert.match(worldDocx, /世界观/u)
  assert.match(worldDocx, /潮汐契约/u)
  assert.doesNotMatch(worldDocx, /旧档/u)
  const chapterDocx = readZipEntries(docxEntries.get('雾海纪事/第1卷/第1章 雾起-当前正文.docx')).get('word/document.xml').toString('utf8')
  assert.match(chapterDocx, /第1章 雾起-当前正文/u)
  assert.match(chapterDocx, /当前正文二/u)
  assert.doesNotMatch(chapterDocx, /当前正文一/u)

  const beforePdf = office.requests.length
  const pdf = await service.exportBook({ bookId: seeded.book.id, format: 'pdf' })
  assert.equal(pdf.filename, '雾海纪事.zip')
  assert.equal(pdf.documentCount, 7)
  assert.equal(office.requests.length - beforePdf, 7, 'every archive document should be converted to PDF')
  const pdfEntries = readZipEntries(pdf.bytes)
  assert.ok(pdfEntries.has('雾海纪事/人物.pdf'))
  assert.ok(pdfEntries.has('雾海纪事/第2卷/第2章 潮声-当前正文.pdf'))
  for (const name of pdfEntries.keys()) {
    if (name.endsWith('/')) continue
    assert.ok(name.endsWith('.pdf'), 'PDF archive should contain only PDF documents')
  }

  const noOffice = makeService({ office: null })
  const noOfficeSeed = await seedBook(noOffice.service)
  await assert.rejects(noOffice.service.exportBook({ bookId: noOfficeSeed.book.id, format: 'pdf' }), error => error.code === 'pdf_unavailable')
})

test('Agent tool manages current prose versions and no longer exposes outline actions', async () => {
  const { service } = makeService()
  const seeded = await seedBook(service)
  let tool = null
  registerNovelStudioTool({ tools: { register(value) { tool = value; return () => {} } } }, service)
  assert.ok(tool)
  await assert.rejects(tool.execute({ action: 'save_outline', chapterId: seeded.chapter1.id, content: '旧大纲' }), /不支持的操作/)
  for (const action of ['generate_outline', 'select_version', 'save_outline']) {
    assert.equal(tool.description.includes(action), false)
  }
  for (const action of ['use_version', 'rename_version', 'delete_version']) {
    assert.match(tool.description, new RegExp(action))
  }
  for (const action of ['create_volume', 'update_volume']) {
    assert.match(tool.description, new RegExp(action))
  }
  assert.match(tool.description, /insertAfterChapterId/)
  assert.match(tool.description, /renumbers all chapters/)
  assert.match(tool.description, /Manual order values are ignored/)
  assert.match(tool.description, /start of the selected volume/)

  const firstVolume = (await tool.execute({ action: 'get_book', bookId: seeded.book.id })).volumes[0]
  assert.equal(firstVolume.title, '第一卷')
  const newVolume = await tool.execute({ action: 'create_volume', bookId: seeded.book.id, title: '工具卷二' })
  assert.equal(newVolume.volume.title, '工具卷二')
  const renamedVolume = await tool.execute({ action: 'update_volume', volumeId: newVolume.volume.id, title: '工具卷名' })
  assert.equal(renamedVolume.volume.title, '工具卷名')
  const chapterInVolume = await tool.execute({ action: 'create_chapter', bookId: seeded.book.id, title: '卷内新章', volumeId: newVolume.volume.id })
  assert.equal(chapterInVolume.chapter.volumeId, newVolume.volume.id)
  const insertedInVolume = await tool.execute({
    action: 'create_chapter', bookId: seeded.book.id, title: '卷内插章', volumeId: newVolume.volume.id,
    insertAfterChapterId: chapterInVolume.chapter.id,
  })
  assert.equal(insertedInVolume.chapter.order, 4)

  const saved = await tool.execute({ action: 'save_content', chapterId: seeded.chapter1.id, content: '手动版本一。' })
  assert.equal(saved.version.versionNo, 1)
  assert.equal(saved.chapter.proseContent, '手动版本一。')
  assert.equal('outlineVersionId' in saved.version, false)
  assert.equal('selectedOutlineVersionId' in saved.chapter, false)
  await tool.execute({ action: 'save_content', chapterId: seeded.chapter1.id, content: '手动版本二。' })
  const listed = await tool.execute({ action: 'get_versions', chapterId: seeded.chapter1.id })
  assert.equal(listed.chapter.proseContent, '手动版本二。')
  assert.equal(listed.versions.length, 2)
  assert.equal('outlineVersions' in listed, false)
  assert.equal('selectedOutlineVersionId' in listed.chapter, false)
  assert.equal(listed.versions.every(item => !('outlineVersionId' in item)), true)

  const renamed = await tool.execute({ action: 'rename_version', chapterId: seeded.chapter1.id, versionId: saved.version.id, name: '初稿' })
  assert.equal(renamed.version.name, '初稿')
  const used = await tool.execute({ action: 'use_version', chapterId: seeded.chapter1.id, versionId: saved.version.id })
  assert.equal(used.chapter.proseContent, '手动版本一。')
  const deleted = await tool.execute({ action: 'delete_version', chapterId: seeded.chapter1.id, versionId: saved.version.id })
  assert.equal(deleted.deletedId, saved.version.id)
  assert.equal(deleted.chapter.proseContent, '手动版本一。')
  assert.equal('selectedOutlineVersionId' in deleted.chapter, false)

  const created = await tool.execute({ action: 'create_chapter', bookId: seeded.book.id, title: '工具新章' })
  assert.equal('selectedOutlineVersionId' in created.chapter, false)
  assert.equal(created.chapter.proseContent, null)
  assert.equal(created.chapter.volumeId, firstVolume.id)
  const moved = await tool.execute({ action: 'update_chapter', chapterId: created.chapter.id, volumeId: newVolume.volume.id })
  assert.equal(moved.chapter.volumeId, newVolume.volume.id)
  const repositioned = await tool.execute({
    action: 'update_chapter', chapterId: created.chapter.id, insertAfterChapterId: chapterInVolume.chapter.id,
  })
  assert.equal(repositioned.chapter.order, 4)
  const movedToStart = await tool.execute({
    action: 'update_chapter', chapterId: created.chapter.id, insertAfterChapterId: null,
  })
  assert.equal(movedToStart.chapter.order, 3)
  const generated = await tool.execute({ action: 'generate_content', chapterId: created.chapter.id, focus: '工具生成' })
  assert.equal(generated.version.versionNo, 1)
  assert.equal(generated.chapter.proseContent, '')
  assert.equal('outlineVersionId' in generated.version, false)
  assert.equal('selectedOutlineVersionId' in generated.chapter, false)

  const book = await tool.execute({ action: 'get_book', bookId: seeded.book.id })
  assert.equal('outlineVersions' in book, false)
  assert.equal('selectedOutlineVersionId' in book.chapters[0], false)
  assert.equal(book.chapterVersions.every(item => !('outlineVersionId' in item)), true)
  assert.equal('outlineVersions' in (await tool.execute({ action: 'list_books' })).books[0], false)
  assert.equal('outlineVersions' in (await tool.execute({ action: 'list_books' })).books[0].counts, false)
  assert.equal((await tool.execute({ action: 'list_books' })).books[0].counts.volumes, 2)
})

test('docx generation handles blank lines, XML-sensitive text and long unicode content', () => {
  const bytes = createDocx({
    title: 'A & <B> "作品"',
    author: '作者<&>',
    chapters: [{ title: '标题<&>', order: 1, content: '第一行\n\n第三行\u0001控制字符', wordCount: 3 }],
    when: new Date('2026-01-02T03:04:05.000Z'),
  })
  const entries = readZipEntries(bytes)
  const xml = entries.get('word/document.xml').toString('utf8')
  assert.match(xml, /A &amp; &lt;B&gt; &quot;作品&quot;/)
  assert.match(xml, /第一行/)
  assert.match(xml, /第三行控制字符/)
  assert.equal((xml.match(/<w:p>/g) ?? []).length >= 6, true)
  assert.ok(entries.get('word/styles.xml').toString('utf8').includes('BodyText'))
  assert.ok(entries.get('[Content_Types].xml').toString('utf8').includes('word/settings.xml'))
})

test('HTTP API is owner-only and exposes current prose, book, and version deletion routes', async () => {
  const { service } = makeService()
  const handler = createNovelStudioHandler(service)
  const denied = await request(handler, { url: '/api/novel-studio/state', peer: { principal: { kind: 'guest' } } })
  assert.equal(denied.statusCode, 403)

  const health = await request(handler, { url: '/api/novel-studio/health' })
  assert.equal(health.statusCode, 200)
  assert.deepEqual(health.json, { ok: true, plugin: 'novel-studio', service: 'ready' })

  const created = await request(handler, { method: 'POST', url: '/api/novel-studio/books', body: { title: '接口之书', author: '甲' } })
  assert.equal(created.statusCode, 200)
  const book = created.json
  assert.equal(book.title, '接口之书')

  const state = await request(handler, { url: '/api/novel-studio/state' })
  assert.equal(state.statusCode, 200)
  assert.equal(state.json.books.length, 1)

  const emptyBookResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/books', body: { title: '待删空书' } })
  assert.equal(emptyBookResponse.statusCode, 200)
  const emptyBookDeleted = await request(handler, { method: 'POST', url: '/api/novel-studio/books/' + emptyBookResponse.json.id + '/delete', body: {} })
  assert.equal(emptyBookDeleted.statusCode, 200)
  assert.equal(emptyBookDeleted.json.deletedId, emptyBookResponse.json.id)
  assert.equal((await service.listState()).books.length, 1)

  // Sending a `delete`-looking change through the book update route still
  // updates the book; deletion only goes through the guarded delete route.
  const attempted = await request(handler, { method: 'POST', url: '/api/novel-studio/books', body: { id: book.id, action: 'delete' } })
  assert.equal(attempted.statusCode, 200)
  assert.equal(attempted.json.id, book.id)
  assert.equal((await service.listState()).books.length, 1)

  const deleteMethod = await request(handler, { method: 'DELETE', url: '/api/novel-studio/books' })
  assert.equal(deleteMethod.statusCode, 405)
  const unknown = await request(handler, { method: 'POST', url: '/api/novel-studio/books/delete', body: {} })
  assert.equal(unknown.statusCode, 404)
  assert.equal(unknown.json.error.code, 'not_found')

  const models = await request(handler, { url: '/api/novel-studio/models' })
  assert.equal(models.statusCode, 200)
  assert.equal(models.json.available, true)
  assert.deepEqual(models.json.default, { provider: 'fake-provider', model: 'fake-chat' })

  const chapterResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters', body: { bookId: book.id, title: '接口第一章' } })
  assert.equal(chapterResponse.statusCode, 200)
  const chapter = chapterResponse.json
  const blockedBookDelete = await request(handler, { method: 'POST', url: '/api/novel-studio/books/' + book.id + '/delete', body: {} })
  assert.equal(blockedBookDelete.statusCode, 409)
  assert.equal(blockedBookDelete.json.error.code, 'conflict')
  assert.match(blockedBookDelete.json.error.message, /1 章/u)
  assert.equal((await service.listState()).books.some(item => item.id === book.id), true)
  const volumeState = await request(handler, { url: '/api/novel-studio/state' })
  const firstVolume = volumeState.json.volumes.find(item => item.bookId === book.id)
  assert.equal(firstVolume.title, '第一卷')
  assert.equal(chapter.volumeId, firstVolume.id)
  const newVolumeResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/volumes', body: { bookId: book.id, title: '接口卷二' } })
  assert.equal(newVolumeResponse.statusCode, 200)
  assert.equal(newVolumeResponse.json.title, '接口卷二')
  const renameVolumeResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/volumes/' + newVolumeResponse.json.id, body: { title: '接口风起卷' } })
  assert.equal(renameVolumeResponse.statusCode, 200)
  assert.equal(renameVolumeResponse.json.title, '接口风起卷')
  const secondChapter = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters', body: { bookId: book.id, title: '接口第二章', volumeId: newVolumeResponse.json.id } })
  assert.equal(secondChapter.statusCode, 200)
  assert.equal(secondChapter.json.volumeId, newVolumeResponse.json.id)
  const proseUrl = '/api/novel-studio/chapters/' + chapter.id + '/prose'
  const firstAuto = await request(handler, { method: 'POST', url: proseUrl, body: { content: '自动保存的当前正文。' } })
  assert.equal(firstAuto.statusCode, 200)
  assert.equal(firstAuto.json.version, null)
  assert.equal(firstAuto.json.chapter.proseContent, '自动保存的当前正文。')
  const secondAuto = await request(handler, { method: 'POST', url: proseUrl, body: { content: '更新后的当前正文。' } })
  assert.equal(secondAuto.statusCode, 200)
  assert.equal(secondAuto.json.version, null)
  assert.equal(secondAuto.json.chapter.proseContent, '更新后的当前正文。')

  const saveResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters/' + chapter.id + '/content', body: { content: '接口保存的手动版本。' } })
  assert.equal(saveResponse.statusCode, 200)
  assert.equal(saveResponse.json.version.versionNo, 1)
  assert.equal(saveResponse.json.version.origin, 'manual')
  const secondSave = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters/' + chapter.id + '/content', body: { content: '接口保存的第二个版本。' } })
  assert.equal(secondSave.statusCode, 200)
  assert.equal(secondSave.json.version.versionNo, 2)

  const outlineResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters/' + chapter.id + '/chapter-outline', body: { content: '接口保存的章节大纲。' } })
  assert.equal(outlineResponse.statusCode, 200)
  assert.equal(outlineResponse.json.chapter.outline, '接口保存的章节大纲。')

  const versionUrl = '/api/novel-studio/chapters/' + chapter.id + '/versions/' + saveResponse.json.version.id
  const editedVersion = await request(handler, { method: 'POST', url: versionUrl + '/autosave', body: { content: '接口修订的手动版本。' } })
  assert.equal(editedVersion.statusCode, 200)
  assert.equal(editedVersion.json.version.content, '接口修订的手动版本。')
  assert.equal(editedVersion.json.chapter.proseContent, '接口保存的第二个版本。')
  const lineReplace = await request(handler, {
    method: 'POST',
    url: '/api/novel-studio/chapters/' + chapter.id + '/replace-prose-line',
    body: {
      lineNumber: 1,
      expectedLine: '接口保存的第二个版本。',
      replacementLine: '接口修订的手动版本。',
      expectedProseUpdatedAt: editedVersion.json.chapter.proseUpdatedAt,
      sourceVersionId: saveResponse.json.version.id,
      expectedVersionUpdatedAt: editedVersion.json.version.updatedAt,
    },
  })
  assert.equal(lineReplace.statusCode, 200)
  assert.equal(lineReplace.json.chapter.proseContent, '接口修订的手动版本。')
  assert.equal(lineReplace.json.replacedLine, '接口修订的手动版本。')
  const renamed = await request(handler, { method: 'POST', url: versionUrl + '/rename', body: { name: '接口保存的起点' } })
  assert.equal(renamed.statusCode, 200)
  assert.equal(renamed.json.name, '接口保存的起点')
  const use = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters/' + chapter.id + '/select-content', body: { versionId: saveResponse.json.version.id } })
  assert.equal(use.statusCode, 200)
  assert.equal(use.json.proseContent, '接口修订的手动版本。')
  const deleted = await request(handler, { method: 'POST', url: versionUrl + '/delete', body: {} })
  assert.equal(deleted.statusCode, 200)
  assert.equal(deleted.json.deletedId, saveResponse.json.version.id)
  assert.equal(deleted.json.chapter.selectedContentVersionId, null)
  assert.equal(deleted.json.chapter.proseContent, '接口修订的手动版本。')

  const exportResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/export', body: { bookId: book.id, chapterIds: [chapter.id], format: 'docx' } })
  assert.equal(exportResponse.statusCode, 200)
  assert.match(String(exportResponse.getHeader('content-type')), /wordprocessingml/u)
  assert.match(String(exportResponse.getHeader('content-disposition')), /attachment/u)
  assert.equal(exportResponse.body.subarray(0, 2).toString('ascii'), 'PK')
  const markdownResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/export', body: { bookId: book.id, chapterIds: [chapter.id], format: 'md' } })
  assert.equal(markdownResponse.statusCode, 200)
  assert.match(String(markdownResponse.getHeader('content-type')), /text\/markdown/u)
  assert.match(String(markdownResponse.getHeader('content-disposition')), /\.md/u)
  assert.match(markdownResponse.body.toString('utf8'), /^# 接口之书/u)
  const archiveResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/export-book', body: { bookId: book.id, format: 'md' } })
  assert.equal(archiveResponse.statusCode, 200)
  assert.match(String(archiveResponse.getHeader('content-type')), /application\/zip/u)
  assert.match(String(archiveResponse.getHeader('content-disposition')), /\.zip/u)
  assert.equal(archiveResponse.body.subarray(0, 2).toString('ascii'), 'PK')
  const archiveEntries = readZipEntries(archiveResponse.body)
  assert.ok(archiveEntries.has('接口之书/'))
  assert.ok(archiveEntries.has('接口之书/世界观.md'))
  assert.ok(archiveEntries.has('接口之书/人物.md'))
  assert.ok(archiveEntries.has('接口之书/故事线.md'))
  assert.ok(archiveEntries.has('接口之书/第1卷/'))
  assert.ok(archiveEntries.has('接口之书/第2卷 接口风起卷/'))
  assert.ok([...archiveEntries.keys()].some(name => name.endsWith('/第1章 接口第一章-当前正文.md')))
  const backupResponse = await request(handler, { url: '/api/novel-studio/backup' })
  assert.equal(backupResponse.statusCode, 200)
  assert.equal(backupResponse.json.format, 'novel-studio-backup')
  assert.equal(backupResponse.json.data.chapterVersions.length, 1)
  assert.equal(backupResponse.json.data.volumes.filter(item => item.bookId === book.id).length, 2)
  const tooLarge = await request(handler, { method: 'POST', url: '/api/novel-studio/books', body: { title: 'x'.repeat(200), styleGuide: 'y'.repeat(30_000) } })
  assert.equal(tooLarge.statusCode, 400)
  assert.equal(tooLarge.json.error.code, 'validation')
})
