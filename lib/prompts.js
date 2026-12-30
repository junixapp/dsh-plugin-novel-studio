/**
 * Prompt assembly for Novel Studio.
 *
 * The world bible is deliberately not selectable or truncated here: every
 * outline and every chapter prompt receives every active world entry and its
 * hard constraints. Characters, relationships, storylines, and prior-chapter
 * progress are likewise supplied in full (prior prose is bounded to its ending
 * so a long novel does not crowd out the bible).
 */
import { countWords } from './utils.js'

const STATUS_LABELS = {
  planned: '规划中',
  active: '进行中',
  resolved: '已回收',
  paused: '暂停',
  planning: '筹备中',
  writing: '创作中',
  revising: '修订中',
  done: '已完成',
}

export function labelStatus(status) {
  return STATUS_LABELS[status] ?? status ?? ''
}

function clip(text, max) {
  const value = String(text ?? '')
  if (value.length <= max) return value
  return `${value.slice(0, max)}…`
}

function tail(text, max) {
  const value = String(text ?? '')
  if (value.length <= max) return value
  return `…${value.slice(-max)}`
}

function nameOf(map, id) {
  return map.get(id) ?? '（未知人物）'
}

export function activeContext(state, chapterId) {
  const chapter = state.chapters.find(item => item.id === chapterId)
  if (!chapter) return null
  const bookId = chapter.bookId
  const book = state.books.find(item => item.id === bookId)
  const characters = state.characters.filter(item => item.bookId === bookId && !item.archived)
  const characterMap = new Map(characters.map(item => [item.id, item.name]))
  const allCharacters = new Map(state.characters.filter(item => item.bookId === bookId).map(item => [item.id, item.name]))
  const relationships = state.relationships.filter(item =>
    item.bookId === bookId && !item.archived
    && characterMap.has(item.fromCharacterId) && characterMap.has(item.toCharacterId))
  const storylines = state.storylines.filter(item => item.bookId === bookId && !item.archived)
  const worldEntries = state.worldEntries.filter(item => item.bookId === bookId && !item.archived)
  return {
    book: book ?? state.books.find(item => item.id === bookId),
    chapter,
    characters,
    characterMap,
    allCharacters,
    relationships,
    storylines,
    worldEntries,
  }
}

export function priorProgress(state, chapter) {
  // Archived chapters are inactive, like every other archived entity: they
  // neither guide new prose nor take one of the eight recent-chapter slots.
  const siblings = state.chapters
    .filter(item => item.bookId === chapter.bookId && !item.archived)
    .slice()
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  const index = siblings.findIndex(item => item.id === chapter.id)
  const prior = index < 0 ? [] : siblings.slice(0, index)
  const outlines = new Map(state.outlineVersions.map(item => [item.id, item]))
  const contents = new Map(state.chapterVersions.map(item => [item.id, item]))
  return prior.slice(-8).map((item) => {
    const outline = item.selectedOutlineVersionId ? outlines.get(item.selectedOutlineVersionId) : undefined
    const prose = item.selectedContentVersionId ? contents.get(item.selectedContentVersionId) : undefined
    return {
      chapter: item,
      outline: outline?.content ?? '',
      proseEnding: prose ? tail(prose.content, 700) : '',
      proseWordCount: prose ? countWords(prose.content) : 0,
    }
  })
}

export function sourceIdsOf(context) {
  return {
    sourceWorldIds: context.worldEntries.map(item => item.id),
    sourceCharacterIds: context.characters.map(item => item.id),
    sourceRelationshipIds: context.relationships.map(item => item.id),
    sourceStorylineIds: context.storylines.map(item => item.id),
  }
}

function renderBook(book) {
  return [
    `书名：${book.title}`,
    book.genre ? `类型：${book.genre}` : '',
    book.status ? `阶段：${labelStatus(book.status)}` : '',
    book.synopsis ? `故事简介：\n${book.synopsis}` : '',
    book.tone ? `整体基调：${book.tone}` : '',
    book.styleGuide ? `文风与写作要求：\n${book.styleGuide}` : '',
  ].filter(Boolean).join('\n')
}

function renderWorld(worldEntries) {
  if (worldEntries.length === 0) {
    return '【世界观圣经】\n（作者尚未填写世界观条目。请保持设定自洽，不要擅自引入会限制后续创作的重大硬设定。）'
  }
  const rows = worldEntries.map((entry, index) => {
    const lines = [
      `${index + 1}. [${entry.category}] ${entry.title}`,
      entry.summary ? `   摘要：${entry.summary}` : '',
      entry.details ? `   详细设定：\n${entry.details.split('\n').map(line => `     ${line}`).join('\n')}` : '',
      entry.constraints ? `   硬性约束（不可违背）：\n${entry.constraints.split('\n').map(line => `     ${line}`).join('\n')}` : '',
      entry.keywords?.length ? `   关键词：${entry.keywords.join('、')}` : '',
    ]
    return lines.filter(Boolean).join('\n')
  })
  return `【世界观圣经（全书强制贯穿，共 ${worldEntries.length} 条，全部生效）】\n${rows.join('\n\n')}`
}

function renderCharacters(characters) {
  if (characters.length === 0) return '【人物档案】\n（尚未填写人物。）'
  const rows = characters.map((person, index) => {
    const lines = [
      `${index + 1}. ${person.name}${person.role ? `（${person.role}）` : ''}`,
      person.aliases?.length ? `   别名：${person.aliases.join('、')}` : '',
      person.identity ? `   身份：${person.identity}` : '',
      person.gender ? `   性别：${person.gender}` : '',
      person.age ? `   年龄：${person.age}` : '',
      person.appearance ? `   外貌：${person.appearance}` : '',
      person.personality ? `   性格：${person.personality}` : '',
      person.motivation ? `   核心动机：${person.motivation}` : '',
      person.abilities ? `   能力：${person.abilities}` : '',
      person.background ? `   背景：${person.background}` : '',
      person.arc ? `   人物弧光：${person.arc}` : '',
      person.secrets ? `   秘密：${person.secrets}` : '',
      person.speechStyle ? `   说话方式：${person.speechStyle}` : '',
    ]
    return lines.filter(Boolean).join('\n')
  })
  return `【人物档案（共 ${characters.length} 人）】\n${rows.join('\n\n')}`
}

function renderRelationships(relationships, names) {
  if (relationships.length === 0) return '【人物关系网络】\n（尚未填写人物关系。）'
  const rows = relationships.map((relation, index) => {
    const kind = relation.kind || relation.label || '关系'
    const lines = [
      `${index + 1}. ${nameOf(names, relation.fromCharacterId)} → ${nameOf(names, relation.toCharacterId)}：${kind}${relation.label && relation.kind ? `（${relation.label}）` : ''}`,
      relation.description ? `   表现：${relation.description}` : '',
      relation.tension ? `   矛盾与张力：${relation.tension}` : '',
      relation.development ? `   变化轨迹：${relation.development}` : '',
    ]
    return lines.filter(Boolean).join('\n')
  })
  return `【人物关系网络（共 ${relationships.length} 条）】\n${rows.join('\n\n')}`
}

function renderStorylines(storylines, names) {
  if (storylines.length === 0) return '【故事线】\n（尚未填写故事线。）'
  const rows = storylines.map((line, index) => {
    const linked = (line.characterIds ?? []).map(id => nameOf(names, id)).filter(Boolean)
    const lines = [
      `${index + 1}. ${line.title}｜类型：${line.type || '未分类'}｜状态：${labelStatus(line.status)}`,
      linked.length ? `   关联人物：${linked.join('、')}` : '',
      line.summary ? `   概要：${line.summary}` : '',
      line.beats ? `   关键节拍：\n${line.beats.split('\n').map(item => `     ${item}`).join('\n')}` : '',
    ]
    return lines.filter(Boolean).join('\n')
  })
  return `【故事线（共 ${storylines.length} 条）】\n${rows.join('\n\n')}`
}

function renderProgress(prior) {
  if (prior.length === 0) return '【已写章节进度】\n这是全书的第一章，尚无前文章节。'
  const rows = prior.map((item, index) => {
    const lines = [
      `${index + 1}. 第 ${item.chapter.order} 章《${item.chapter.title}》`,
      item.outline ? `   已选大纲：\n${clip(item.outline, 1800).split('\n').map(line => `     ${line}`).join('\n')}` : '   已选大纲：（无）',
      item.proseEnding ? `   已选正文结尾片段（约 ${item.proseWordCount} 字）：\n${item.proseEnding}` : '   已选正文：（无）',
    ]
    return lines.join('\n')
  })
  return `【已写章节进度（最近 ${prior.length} 章，按顺序）】\n${rows.join('\n\n')}`
}

export const WORLD_LOCK_RULE = '世界观圣经是本书最高设定，必须贯穿全书：任何情节、人物行为、能力边界、社会规则和场景细节都不得违背其中的硬性约束；如果剧情需要与设定冲突，应调整剧情，不得擅自修改或忽略设定。'

export function buildOutlinePrompt(state, chapterId, focus = '') {
  const context = activeContext(state, chapterId)
  if (!context) throw new Error('章节不存在。')
  const { book, chapter, characters, characterMap, relationships, storylines, worldEntries } = context
  const prior = priorProgress(state, chapter)
  const system = [
    '你是一位严谨、富有结构能力的中文小说策划编辑。',
    WORLD_LOCK_RULE,
    '大纲必须同时参考已给出的人物档案、人物关系网络、全部故事线和已写章节进度。',
    '只能输出大纲正文，不要输出寒暄、解释、Markdown 代码块标记或对指令的复述。',
    '使用与书名、设定和补充要求一致的语言；没有特别说明时使用简体中文。',
  ].join('\n')
  const user = [
    '请为以下小说的当前章节创作一份可直接指导正文写作的章节大纲。',
    '',
    '【作品档案】',
    renderBook(book),
    '',
    renderWorld(worldEntries),
    '',
    renderCharacters(characters),
    '',
    renderRelationships(relationships, characterMap),
    '',
    renderStorylines(storylines, characterMap),
    '',
    renderProgress(prior),
    '',
    '【当前章节】',
    `第 ${chapter.order} 章《${chapter.title}》`,
    '',
    '【补充创作要求】',
    focus?.trim() ? focus.trim() : '无。请在已给设定内推进故事。',
    '',
    '【输出要求】',
    '请按以下结构写出一份完整、具体、可直接落地的大纲：',
    '一、本章定位与叙事目标',
    '二、核心冲突与场景转折',
    '三、分场事件节拍（按时间顺序，标明每场的目的、冲突与结果）',
    '四、人物关系与人物弧光（必须与关系网络一致，写出关系变化）',
    '五、世界观落地与硬约束核对（点明本章实际使用的世界观条目，并说明如何不违背全部硬约束）',
    '六、故事线推进（点名涉及的主线、支线、人物弧或伏笔线，说明本章推进到哪一步）',
    '七、连续性检查、伏笔与结尾钩子',
    '',
    '写作时先完整吸收全部世界观条目，即使某条与本章没有直接情节关联，也不得违背它；不要为了凑设定而堆砌说明。',
  ].join('\n')
  return {
    system,
    user,
    context,
    prior,
    sourceIds: sourceIdsOf(context),
  }
}

export function buildContentPrompt(state, chapterId, focus = '', targetWords = 2500) {
  const context = activeContext(state, chapterId)
  if (!context) throw new Error('章节不存在。')
  const { book, chapter, characters, characterMap, relationships, storylines, worldEntries } = context
  const outline = state.outlineVersions.find(item => item.id === chapter.selectedOutlineVersionId)
  if (!outline) throw new Error('请先生成或选择本章大纲，再生成正文。')
  const prior = priorProgress(state, chapter)
  const target = Number.isFinite(targetWords) ? Math.round(targetWords) : 2500
  const system = [
    '你是一位成熟的中文小说作者，擅长在严格设定内写出有场景感、人物张力和节奏感的类型小说正文。',
    WORLD_LOCK_RULE,
    '写作必须同时服从人物档案、人物关系网络、故事线、当前章节大纲和已写章节进度。',
    '只输出小说正文，不要输出章节标题、大纲、写作说明、注释、Markdown 标记或“以下是正文”之类的话。',
    '使用与书名、设定和补充要求一致的语言；没有特别说明时使用简体中文。',
  ].join('\n')
  const user = [
    '请根据以下全部设定，写出当前章节的完整正文。',
    '',
    '【作品档案】',
    renderBook(book),
    '',
    renderWorld(worldEntries),
    '',
    renderCharacters(characters),
    '',
    renderRelationships(relationships, characterMap),
    '',
    renderStorylines(storylines, characterMap),
    '',
    renderProgress(prior),
    '',
    '【当前章节】',
    `第 ${chapter.order} 章《${chapter.title}》`,
    '',
    '【本章已选大纲（必须遵循）】',
    outline.content,
    '',
    '【补充创作要求】',
    focus?.trim() ? focus.trim() : '无。请严格按大纲写作。',
    '',
    '【篇幅与写法】',
    `目标正文约 ${target} 字（允许上下浮动约 15%）。使用自然分段，重视对话、动作、感官细节和留白。`,
    '将世界观融进场景、规则后果和人物选择中，不要以说明文方式倾倒设定；不要违背任何硬性约束。',
    `正文结尾必须落在完整的段落上，不要写“未完待续”之类的元话语。`,
  ].join('\n')
  return {
    system,
    user,
    context,
    prior,
    outline,
    sourceIds: {
      ...sourceIdsOf(context),
      outlineVersionId: outline.id,
    },
  }
}

export { countWords }
