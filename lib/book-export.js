/** Build and render the per-book archive used by "export whole book". */
import { safeFileStem } from './utils.js'

const WORLD_CATEGORY_LABELS = {
  geography: '地理',
  history: '历史',
  system: '力量体系',
  faction: '势力',
  rule: '规则',
  culture: '文化',
  item: '物品',
  other: '其他',
}

const STORY_TYPE_LABELS = {
  main: '主线',
  subplot: '支线',
  character: '人物弧',
  romance: '感情线',
  foreshadow: '伏笔线',
  other: '其他',
}

const STORY_STATUS_LABELS = {
  planned: '规划中',
  active: '进行中',
  resolved: '已回收',
  paused: '已暂停',
}

const RELATION_KIND_LABELS = {
  family: '亲属',
  mentor: '师徒',
  friend: '朋友',
  rival: '对手',
  enemy: '敌人',
  lover: '恋人',
  ally: '盟友',
  subordinate: '上下级',
  other: '其他',
}

function label(map, value) {
  return map[value] || value || '其他'
}

function list(values) {
  return Array.isArray(values) ? values.map(item => String(item ?? '').trim()).filter(Boolean).join('、') : ''
}

const ORDINAL_PREFIX = {
  卷: /^第\s*[0-9零〇一二三四五六七八九十百千万两]+\s*卷(?=$|[\s:：·\-—–、])/u,
  章: /^第\s*[0-9零〇一二三四五六七八九十百千万两]+\s*章(?=$|[\s:：·\-—–、])/u,
}

function numberedName(raw, order, unit) {
  const title = String(raw ?? '').trim()
  const value = Number(order)
  if (!Number.isFinite(value) || value <= 0) return title
  const rest = title
    .replace(ORDINAL_PREFIX[unit], '')
    .replace(/^[\s:：·\-—–、]+/u, '')
    .trim()
  return rest ? `第${value}${unit} ${rest}` : `第${value}${unit}`
}

function addField(lines, name, value) {
  const text = String(value ?? '').trim()
  if (!text) return
  const [first, ...rest] = text.replace(/\r\n?/gu, '\n').split('\n')
  lines.push(`${name}：${first}`)
  lines.push(...rest)
}

function uniqueName(used, raw, fallback) {
  const base = safeFileStem(raw, fallback)
  let candidate = base
  let index = 2
  while (used.has(candidate.toLowerCase())) {
    candidate = `${base} (${index})`
    index += 1
  }
  used.add(candidate.toLowerCase())
  return candidate
}

function worldDocument(entries) {
  const sections = entries
    .filter(item => !item.archived)
    .slice()
    .sort((a, b) => String(a.category).localeCompare(String(b.category)) || String(a.title).localeCompare(String(b.title)))
    .map(entry => {
      const lines = []
      addField(lines, '关键词', list(entry.keywords))
      addField(lines, '详细设定', entry.details)
      addField(lines, '硬性约束', entry.constraints)
      return { heading: `${label(WORLD_CATEGORY_LABELS, entry.category)} · ${entry.title}`, level: 2, content: lines.join('\n') }
    })
  if (sections.length === 0) sections.push({ content: '暂无世界观条目。' })
  return { title: '世界观', sections }
}

function charactersDocument(characters, relationships) {
  const byId = new Map(characters.map(item => [item.id, item]))
  const active = characters.filter(item => !item.archived)
  const sections = active.slice().sort((a, b) => String(a.name).localeCompare(String(b.name))).map(character => {
    const lines = []
    addField(lines, '角色定位', character.role)
    addField(lines, '别名', list(character.aliases))
    addField(lines, '身份', character.identity)
    addField(lines, '性别', character.gender)
    addField(lines, '年龄', character.age)
    addField(lines, '外貌', character.appearance)
    addField(lines, '性格', character.personality)
    addField(lines, '核心动机', character.motivation)
    addField(lines, '能力', character.abilities)
    addField(lines, '背景', character.background)
    addField(lines, '人物弧光', character.arc)
    addField(lines, '秘密', character.secrets)
    addField(lines, '说话方式', character.speechStyle)
    return { heading: character.name, level: 2, content: lines.join('\n') }
  })
  const activeRelationships = relationships.filter(item => !item.archived)
  if (activeRelationships.length > 0) {
    sections.push({ heading: '人物关系', level: 2, content: '' })
    for (const relation of activeRelationships) {
      const from = byId.get(relation.fromCharacterId)?.name || '未知人物'
      const to = byId.get(relation.toCharacterId)?.name || '未知人物'
      const lines = []
      const kindText = relation.label ? `${label(RELATION_KIND_LABELS, relation.kind)} · ${relation.label}` : label(RELATION_KIND_LABELS, relation.kind)
      addField(lines, '关系类型', kindText)
      addField(lines, '具体表现', relation.description)
      addField(lines, '矛盾与张力', relation.tension)
      addField(lines, '变化轨迹', relation.development)
      sections.push({ heading: `${from} → ${to}`, level: 3, content: lines.join('\n') })
    }
  }
  if (sections.length === 0) sections.push({ content: '暂无人物。' })
  return { title: '人物', sections }
}

function storylinesDocument(storylines, characters, worldEntries) {
  const characterNames = new Map(characters.map(item => [item.id, item.name]))
  const worldNames = new Map(worldEntries.map(item => [item.id, item.title]))
  const sections = storylines
    .filter(item => !item.archived)
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.createdAt).localeCompare(String(b.createdAt)))
    .map(line => {
      const lines = []
      addField(lines, '故事线类型', label(STORY_TYPE_LABELS, line.type))
      addField(lines, '状态', label(STORY_STATUS_LABELS, line.status))
      addField(lines, '概要', line.summary)
      addField(lines, '关键节拍', line.beats)
      addField(lines, '关联人物', list((line.characterIds || []).map(id => characterNames.get(id) || id)))
      addField(lines, '关联世界观', list((line.worldEntryIds || []).map(id => worldNames.get(id) || id)))
      return { heading: line.title, level: 2, content: lines.join('\n') }
    })
  if (sections.length === 0) sections.push({ content: '暂无故事线。' })
  return { title: '故事线', sections }
}

function chapterDocuments(chapter, versions) {
  const chapterName = numberedName(chapter.title, chapter.order, '章')
  const current = String(chapter.proseContent ?? '')
  const sorted = versions.slice().sort((a, b) => a.versionNo - b.versionNo)
  const matchingVersion = sorted.find(item => item.content === current)
  const documents = []
  if (current.trim() && !matchingVersion) {
    documents.push({
      title: `${chapterName}-当前正文`,
      sections: [{ content: current }],
    })
  }
  for (const version of sorted) {
    documents.push({
      title: `${chapterName}-${version.name || `版本 ${version.versionNo}`}`,
      sections: [{ content: version.content }],
    })
  }
  if (documents.length === 0) {
    documents.push({ title: `${chapterName}-当前正文`, sections: [{ content: current }] })
  }
  return documents
}

/**
 * Build the complete document model for one book archive.
 * @param {object} input
 * @returns {{bookDirectory: string, directories: string[][], documents: {path: string[], title: string, sections: {heading?: string, level?: number, content?: string}[]}[], chapterDocumentCount: number}}
 */
export function buildBookArchiveDocuments(input) {
  const book = input.book
  const volumes = (input.volumes || []).filter(item => item.bookId === book.id)
    .slice().sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.createdAt).localeCompare(String(b.createdAt)))
  const chapters = (input.chapters || []).filter(item => item.bookId === book.id && !item.archived)
  const versions = (input.versions || []).filter(item => item.bookId === book.id)
  const characters = (input.characters || []).filter(item => item.bookId === book.id)
  const relationships = (input.relationships || []).filter(item => item.bookId === book.id)
  const storylines = (input.storylines || []).filter(item => item.bookId === book.id)
  const worldEntries = (input.worldEntries || []).filter(item => item.bookId === book.id)
  const bookDirectory = safeFileStem(book.title, '书籍')
  const directories = [[bookDirectory]]
  const documents = [
    { ...worldDocument(worldEntries), path: [bookDirectory, '世界观'] },
    { ...charactersDocument(characters, relationships), path: [bookDirectory, '人物'] },
    { ...storylinesDocument(storylines, characters, worldEntries), path: [bookDirectory, '故事线'] },
  ]
  const volumeIds = new Set(volumes.map(item => item.id))
  const fallbackVolumeId = volumes[0]?.id || null
  const versionsByChapter = new Map()
  for (const version of versions) {
    if (!versionsByChapter.has(version.chapterId)) versionsByChapter.set(version.chapterId, [])
    versionsByChapter.get(version.chapterId).push(version)
  }
  const usedVolumes = new Set()
  for (const volume of volumes) {
    const volumeDirectory = uniqueName(usedVolumes, numberedName(volume.title, volume.order, '卷'), '卷')
    directories.push([bookDirectory, volumeDirectory])
    const usedDocuments = new Set()
    const volumeChapters = chapters
      .filter(chapter => (volumeIds.has(chapter.volumeId) ? chapter.volumeId : fallbackVolumeId) === volume.id)
      .slice()
      .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.createdAt).localeCompare(String(b.createdAt)))
    for (const chapter of volumeChapters) {
      const docs = chapterDocuments(chapter, versionsByChapter.get(chapter.id) || [])
      for (const document of docs) {
        const name = uniqueName(usedDocuments, document.title, '章节')
        documents.push({ ...document, path: [bookDirectory, volumeDirectory, name] })
      }
    }
  }
  const chapterDocumentCount = documents.length - 3
  return { bookDirectory, directories, documents, chapterDocumentCount }
}

/** Render one archive document as Markdown. */
export function renderMarkdownDocument(document) {
  const lines = [`# ${document.title}`]
  for (const section of document.sections || []) {
    if (section.heading) {
      const level = Math.min(6, Math.max(2, Number(section.level) || 2))
      lines.push('', `${'#'.repeat(level)} ${section.heading}`)
    }
    const content = String(section.content ?? '').replace(/\r\n?/gu, '\n').trim()
    if (content) lines.push('', content)
  }
  return lines.join('\n') + '\n'
}

/** Render a merged Markdown export for selected chapters. */
export function renderMarkdownBook({ title, chapters, when }) {
  const lines = [`# ${title}`, '']
  const totalWords = chapters.reduce((sum, item) => sum + item.wordCount, 0)
  lines.push(`共 ${chapters.length} 章 · ${totalWords.toLocaleString('zh-CN')} 字`)
  if (when instanceof Date) lines.push(`由小说工坊导出 · ${when.toISOString().slice(0, 10)}`)
  for (const chapter of chapters) {
    const heading = chapter.order > 0 ? `第 ${chapter.order} 章　${chapter.title}` : chapter.title
    lines.push('', `## ${heading}`, '', String(chapter.content).replace(/\r\n?/gu, '\n').trim())
  }
  return lines.join('\n') + '\n'
}
