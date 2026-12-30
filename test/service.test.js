import test from 'node:test'
import assert from 'node:assert/strict'
import { FakeLlm, makeService, seedBook, readZipEntries, request } from './helpers.js'
import { NovelStudioService } from '../lib/service.js'
import { createNovelStudioHandler } from '../lib/http.js'
import { buildOutlinePrompt, buildContentPrompt } from '../lib/prompts.js'
import { createDocx } from '../lib/docx.js'

const outlineResponder = options => ({
  text: options.messages[0].content[0].text.includes('【输出要求】')
    ? '一、本章定位\n林雾在雾墙前立下潮汐契约。\n二、人物关系\n与沈砚从敌对转向试探性合作。'
    : '雾从海面升起，林雾握紧海图。\n“你确定要进去？”沈砚问。',
})

test('books are persistent and intentionally have no delete operation', async () => {
  const { service, domain } = makeService()
  assert.equal(service.deleteBook, undefined)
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

test('every outline and prose prompt contains all active world entries, relationships and storylines', async () => {
  const { service, llm } = makeService({ llm: new FakeLlm({ respond: outlineResponder }) })
  const seeded = await seedBook(service)
  const state = await service.listState()
  assert.equal(state.characters.find(item => item.id === seeded.a.id).arc, '从独行者走向承担者。')
  for (const chapter of [seeded.chapter1, seeded.chapter2]) {
    const prompt = buildOutlinePrompt(state, chapter.id, '')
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
    // Removed book fields stay out of model prompts even when an older stored
    // record still carries them.
    assert.doesNotMatch(prompt.user, /测试作者/)
    assert.doesNotMatch(prompt.user, /作者：/)
    assert.doesNotMatch(prompt.user, /一句话故事：/)
    assert.doesNotMatch(prompt.user, /一名制图师寻找会移动的岛。/)
    assert.doesNotMatch(prompt.user, /旧档/)
    // World-entry summaries stay as legacy stored fields but are no longer
    // displayed or sent to the model; details remain the setting text.
    assert.doesNotMatch(prompt.user, /岛屿会回应血誓。/)
    assert.doesNotMatch(prompt.user, /岛屿每七日移位。/)
    assert.doesNotMatch(prompt.user, /摘要：/)
    assert.match(prompt.user, /详细设定：/)
    assert.match(prompt.user, /概要：林雾追查姐姐留下的海图。/)
    // Character arcs are kept for existing records but no longer sent.
    assert.doesNotMatch(prompt.user, /人物弧光：/)
    assert.doesNotMatch(prompt.user, /从独行者走向承担者。/)
    assert.equal(prompt.sourceIds.sourceWorldIds.length, 2)
    assert.equal(prompt.sourceIds.sourceRelationshipIds.length, 1)
    assert.equal(prompt.sourceIds.sourceStorylineIds.length, 1)
  }
  assert.throws(() => buildContentPrompt(state, seeded.chapter1.id), /大纲/)

  await service.generateOutline(seeded.chapter1.id, { focus: '让雾更压迫' })
  const outlinePrompt = llm.prompts.at(-1)
  assert.match(outlinePrompt.user, /潮汐契约/)
  assert.match(outlinePrompt.user, /移动群岛/)
  assert.match(outlinePrompt.user, /让雾更压迫/)

  await service.generateOutline(seeded.chapter2.id, {})
  const secondOutlinePrompt = llm.prompts.at(-1)
  assert.match(secondOutlinePrompt.user, /潮汐契约/)
  assert.match(secondOutlinePrompt.user, /林雾 → 沈砚/)
  assert.match(secondOutlinePrompt.user, /寻找姐姐/)
  assert.match(secondOutlinePrompt.user, /第 1 章《雾起》/)

  const chapterOne = (await service.listState()).chapters.find(item => item.id === seeded.chapter1.id)
  await service.saveChapterVersion(chapterOne.id, { content: '雾从海面升起。' })
  await service.generateOutline(seeded.chapter2.id, {})
  await service.saveChapterVersion(seeded.chapter2.id, { content: '潮声逼近。' })
  const contentPrompt = buildContentPrompt(await service.listState(), seeded.chapter2.id, '', 3000)
  assert.match(contentPrompt.user, /潮汐契约/)
  assert.match(contentPrompt.user, /任何人不得在没有立誓的情况下穿越雾墙/)
  assert.match(contentPrompt.user, /人物关系网络/)
  assert.match(contentPrompt.user, /故事线/)
  assert.match(contentPrompt.user, /本章已选大纲/)
  assert.match(contentPrompt.user, /目标正文约 3000 字/)

  await service.updateChapter(seeded.chapter1.id, { archived: true })
  const afterArchive = buildContentPrompt(await service.listState(), seeded.chapter2.id, '', 3000)
  assert.doesNotMatch(afterArchive.user, /第 1 章《雾起》/)
  assert.match(afterArchive.user, /这是全书的第一章|尚无前文章节/)
})

test('versions are append-only, selectable, and edits never overwrite history', async () => {
  const { service, llm, domain } = makeService({ llm: new FakeLlm({ respond: outlineResponder }) })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id

  const generatedOutline = await service.generateOutline(cid, { focus: '初次生成' })
  assert.equal(generatedOutline.version.versionNo, 1)
  assert.equal(generatedOutline.version.origin, 'ai')
  assert.equal(generatedOutline.chapter.selectedOutlineVersionId, generatedOutline.version.id)
  assert.deepEqual(generatedOutline.version.sourceWorldIds.sort(), [seeded.world.id, seeded.world2.id].sort())

  const manualOutline = await service.saveOutlineVersion(cid, { content: '手工修订后的大纲。' })
  assert.equal(manualOutline.version.versionNo, 2)
  assert.equal(manualOutline.version.origin, 'manual')
  assert.equal(manualOutline.chapter.selectedOutlineVersionId, manualOutline.version.id)

  const selectedOld = await service.selectVersion(cid, 'outline', generatedOutline.version.id)
  assert.equal(selectedOld.selectedOutlineVersionId, generatedOutline.version.id)

  const generatedContent = await service.generateContent(cid, { targetWords: 3000 })
  assert.equal(generatedContent.version.versionNo, 1)
  assert.equal(generatedContent.version.outlineVersionId, generatedOutline.version.id)
  assert.equal(generatedContent.version.sourceWorldIds.length, 2)
  assert.ok(generatedContent.version.wordCount > 0)
  assert.match(llm.prompts.at(-1).user, /初次生成|一、本章定位/)
  assert.match(llm.prompts.at(-1).user, /潮汐契约/)
  assert.match(llm.prompts.at(-1).user, /林雾 → 沈砚/)
  assert.match(llm.prompts.at(-1).user, /寻找姐姐/)

  const manualContent = await service.saveChapterVersion(cid, { content: '她握紧海图，\n向雾墙走去。' })
  assert.equal(manualContent.version.versionNo, 2)
  assert.equal(manualContent.chapter.selectedContentVersionId, manualContent.version.id)
  const selectedFirst = await service.selectVersion(cid, 'content', generatedContent.version.id)
  assert.equal(selectedFirst.selectedContentVersionId, generatedContent.version.id)

  const state = await service.listState()
  const outlines = state.outlineVersions.filter(item => item.chapterId === cid)
  const contents = state.chapterVersions.filter(item => item.chapterId === cid)
  assert.deepEqual(outlines.map(item => item.versionNo), [1, 2])
  assert.deepEqual(contents.map(item => item.versionNo), [1, 2])
  assert.match(outlines[0].content, /雾墙前立下潮汐契约/)
  assert.equal(outlines[1].content, '手工修订后的大纲。')
  assert.match(contents[0].content, /林雾握紧海图/)
  assert.equal(contents[1].content, '她握紧海图，\n向雾墙走去。')
  assert.equal(state.chapters.find(item => item.id === cid).selectedOutlineVersionId, generatedOutline.version.id)
  assert.equal(state.chapters.find(item => item.id === cid).selectedContentVersionId, generatedContent.version.id)
  assert.equal(domain.overwrites.some(key => key.startsWith('outline_versions:') || key.startsWith('chapter_versions:')), false)

  const [a, b] = await Promise.all([
    service.saveOutlineVersion(cid, { content: '并发新版本 A' }),
    service.saveOutlineVersion(cid, { content: '并发新版本 B' }),
  ])
  assert.deepEqual([a.version.versionNo, b.version.versionNo].sort(), [3, 4])
  assert.notEqual(a.version.id, b.version.id)
  assert.equal((await service.listState()).outlineVersions.filter(item => item.chapterId === cid).length, 4)
})

test('a model that emits completed text blocks still yields one complete version', async () => {
  const llm = new FakeLlm({
    respond: () => ({
      chunks: [
        { type: 'block-start', index: 0, blockType: 'text' },
        { type: 'block-end', index: 0, block: { type: 'text', text: '仅通过 block-end 返回的大纲' } },
        { type: 'finish', reason: { kind: 'stop' } },
      ],
    }),
  })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const result = await service.generateOutline(seeded.chapter1.id, {})
  assert.equal(result.version.content, '仅通过 block-end 返回的大纲')
  assert.equal((await service.listState()).outlineVersions.length, 1)
})

test('backup contains every table, and selecting a foreign version is refused', async () => {
  const { service, llm } = makeService({ llm: new FakeLlm({ respond: outlineResponder }) })
  const seeded = await seedBook(service)
  const generated = await service.generateOutline(seeded.chapter1.id, {})
  const backup = await service.backup()
  assert.equal(backup.format, 'novel-studio-backup')
  assert.equal(backup.formatVersion, 1)
  assert.equal(backup.data.books.length, 1)
  assert.equal(backup.data.characters.length, 2)
  assert.equal(backup.data.worldEntries.length, 3)
  assert.deepEqual(backup.data.outlineVersions.map(item => item.id), [generated.version.id])

  const other = await service.createChapter({ bookId: seeded.book.id, title: '别章', order: 9 })
  const otherVersion = await service.saveOutlineVersion(other.id, { content: '另一章大纲' })
  await assert.rejects(service.selectVersion(seeded.chapter1.id, 'outline', otherVersion.version.id), error => error.code === 'validation')
  assert.equal((await service.listState()).chapters.find(item => item.id === seeded.chapter1.id).selectedOutlineVersionId, generated.version.id)
  await assert.rejects(service.updateBook(seeded.book.id, { title: '   ' }), error => error.code === 'validation')
})

test('failed or truncated generation leaves every existing version untouched', async () => {
  let mode = 'truncated'
  const llm = new FakeLlm({
    respond: () => {
      if (mode === 'truncated') return { text: '不完整大纲', finish: 'max-tokens' }
      if (mode === 'throw') return { throw: 'network down' }
      return { text: '完整的大纲', finish: 'stop' }
    },
  })
  const { service } = makeService({ llm })
  const seeded = await seedBook(service)
  const cid = seeded.chapter1.id

  await assert.rejects(service.generateOutline(cid, {}), error => error.code === 'truncated')
  assert.equal((await service.listState()).outlineVersions.length, 0)
  mode = 'throw'
  await assert.rejects(service.generateOutline(cid, {}), error => error.code === 'llm_failed')
  assert.equal((await service.listState()).outlineVersions.length, 0)
  mode = 'ok'
  const generated = await service.generateOutline(cid, {})
  assert.equal(generated.version.versionNo, 1)
  assert.equal((await service.listState()).outlineVersions.length, 1)

  await assert.rejects(service.generateContent(seeded.chapter2.id, {}), error => error.code === 'conflict')
  assert.equal((await service.listState()).chapterVersions.length, 0)
})

test('World-to-Word and PDF exports include only chapters with a selected prose version', async () => {
  const { service, office } = makeService({ llm: new FakeLlm({ respond: outlineResponder }) })
  const seeded = await seedBook(service)
  await service.generateOutline(seeded.chapter1.id, {})
  await service.generateContent(seeded.chapter1.id, {})
  await service.saveChapterVersion(seeded.chapter2.id, { content: '第二章手工正文，包含 <特殊> & 字符。' })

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
  assert.match(xml, /特殊/gu)
  assert.match(xml, /&lt;特殊&gt; &amp; 字符/u)
  assert.doesNotMatch(xml, /<特殊>/u)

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

  const noOffice = makeService({ llm: new FakeLlm({ respond: outlineResponder }), office: null })
  await seedBook(noOffice.service)
  const created = await noOffice.service.createBook({ title: '无转换器', author: '' })
  const chapter = await noOffice.service.createChapter({ bookId: created.id, title: '一章' })
  await noOffice.service.saveChapterVersion(chapter.id, { content: '正文' })
  await assert.rejects(noOffice.service.exportChapters({ bookId: created.id, chapterIds: [chapter.id], format: 'pdf' }), error => error.code === 'pdf_unavailable')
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

test('HTTP API is owner-only and has no delete route', async () => {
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

  // Sending a `delete`-looking change through the only book write route still
  // updates the book; it cannot remove it.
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
  const saveResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/chapters/' + chapter.id + '/content', body: { content: '接口保存的正文。' } })
  assert.equal(saveResponse.statusCode, 200)
  assert.equal(saveResponse.json.version.versionNo, 1)
  const exportResponse = await request(handler, { method: 'POST', url: '/api/novel-studio/export', body: { bookId: book.id, chapterIds: [chapter.id], format: 'docx' } })
  assert.equal(exportResponse.statusCode, 200)
  assert.match(String(exportResponse.getHeader('content-type')), /wordprocessingml/u)
  assert.match(String(exportResponse.getHeader('content-disposition')), /attachment/u)
  assert.equal(exportResponse.body.subarray(0, 2).toString('ascii'), 'PK')
  const backupResponse = await request(handler, { url: '/api/novel-studio/backup' })
  assert.equal(backupResponse.statusCode, 200)
  assert.equal(backupResponse.json.format, 'novel-studio-backup')
  assert.equal(backupResponse.json.data.chapterVersions.length, 1)
  const tooLarge = await request(handler, { method: 'POST', url: '/api/novel-studio/books', body: { title: 'x'.repeat(200), styleGuide: 'y'.repeat(30_000) } })
  assert.equal(tooLarge.statusCode, 400)
  assert.equal(tooLarge.json.error.code, 'validation')
})
