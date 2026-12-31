/** Schema-validated, per-record durable domain for Novel Studio. */
import { z } from 'zod'

const iso = z.string().min(1)
const id = z.string().min(1)
const text = z.string().default('')
const nullableText = z.string().nullable().default(null)
const stringList = z.array(z.string()).default([])
const nullableId = z.string().nullable().default(null)

const base = {
  id,
  createdAt: iso,
  updatedAt: iso,
}

export const bookSchema = z.object({
  ...base,
  title: z.string().min(1),
  author: text,
  genre: text,
  status: z.string().default('planning'),
  logline: text,
  synopsis: text,
  tone: text,
  styleGuide: text,
}).passthrough()

export const characterSchema = z.object({
  ...base,
  bookId: id,
  name: z.string().min(1),
  role: text,
  aliases: stringList,
  identity: text,
  gender: text,
  age: text,
  appearance: text,
  personality: text,
  motivation: text,
  abilities: text,
  background: text,
  arc: text,
  secrets: text,
  speechStyle: text,
  archived: z.boolean().default(false),
}).passthrough()

export const relationshipSchema = z.object({
  ...base,
  bookId: id,
  fromCharacterId: id,
  toCharacterId: id,
  kind: text,
  label: text,
  description: text,
  tension: text,
  development: text,
  archived: z.boolean().default(false),
}).passthrough()

export const storylineSchema = z.object({
  ...base,
  bookId: id,
  title: z.string().min(1),
  type: text,
  status: z.string().default('planned'),
  summary: text,
  beats: text,
  characterIds: stringList,
  worldEntryIds: stringList,
  archived: z.boolean().default(false),
  order: z.number().int().default(0),
}).passthrough()

export const worldEntrySchema = z.object({
  ...base,
  bookId: id,
  category: z.string().min(1),
  title: z.string().min(1),
  summary: text,
  details: text,
  constraints: text,
  keywords: stringList,
  archived: z.boolean().default(false),
}).passthrough()

export const volumeSchema = z.object({
  ...base,
  bookId: id,
  title: z.string().min(1),
  order: z.number().int().default(0),
}).passthrough()

export const chapterSchema = z.object({
  ...base,
  bookId: id,
  title: z.string().min(1),
  order: z.number().int().default(0),
  archived: z.boolean().default(false),
  volumeId: nullableId,
  // Current auto-saved prose. Null means "not migrated yet"; readers fall back
  // to the selected content version for older records.
  proseContent: nullableText,
  proseUpdatedAt: nullableText,
  outline: text,
  selectedOutlineVersionId: nullableId,
  selectedContentVersionId: nullableId,
}).passthrough()

export const outlineVersionSchema = z.object({
  ...base,
  bookId: id,
  chapterId: id,
  versionNo: z.number().int().positive(),
  content: z.string().min(1),
  wordCount: z.number().int().nonnegative().default(0),
  origin: z.string().default('manual'),
  instruction: text,
  sourceWorldIds: stringList,
  sourceCharacterIds: stringList,
  sourceRelationshipIds: stringList,
  sourceStorylineIds: stringList,
  provider: text,
  model: text,
}).passthrough()

export const chapterVersionSchema = z.object({
  ...base,
  bookId: id,
  chapterId: id,
  versionNo: z.number().int().positive(),
  name: text,
  content: z.string(),
  wordCount: z.number().int().nonnegative().default(0),
  origin: z.string().default('manual'),
  instruction: text,
  outlineVersionId: nullableId,
  sourceWorldIds: stringList,
  sourceCharacterIds: stringList,
  sourceRelationshipIds: stringList,
  sourceStorylineIds: stringList,
  provider: text,
  model: text,
}).passthrough()

/**
 * Domain declaration. `invalidRecords: 'backup-and-skip'` asks the storage
 * backend to move an unreadable record aside instead of blocking every other
 * book; the file remains on disk for manual recovery.
 */
export const studioSpec = {
  name: 'novel_studio',
  version: 1,
  layout: 'per-record',
  invalidRecords: 'backup-and-skip',
  tables: {
    books: { valueSchema: bookSchema },
    characters: { valueSchema: characterSchema },
    relationships: { valueSchema: relationshipSchema },
    storylines: { valueSchema: storylineSchema },
    world_entries: { valueSchema: worldEntrySchema },
    volumes: { valueSchema: volumeSchema },
    chapters: { valueSchema: chapterSchema },
    outline_versions: { valueSchema: outlineVersionSchema },
    chapter_versions: { valueSchema: chapterVersionSchema },
  },
}

export const TABLE_NAMES = Object.freeze(Object.keys(studioSpec.tables))
