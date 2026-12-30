import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

function stringsFrom(sourceText) {
  const begin = sourceText.indexOf('// BEGIN NOVEL STUDIO STRINGS')
  const end = sourceText.indexOf('// END NOVEL STUDIO STRINGS')
  assert.ok(begin >= 0 && end > begin)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext(sourceText.slice(begin, end) + '\nglobalThis.__strings = STRINGS;', sandbox)
  return sandbox.__strings
}

test('client bundle uses only the React browser module and exposes a valid plugin module', () => {
  assert.doesNotMatch(source, /require\(["'](?!react["'])/u, 'client bundle must not import any other module')
  let definition = null
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } }, localStorage: {}, setTimeout, clearTimeout },
    console,
  }
  vm.createContext(sandbox)
  vm.runInNewContext(source, sandbox)
  assert.ok(definition)
  assert.equal(definition.id, 'dsh-plugin-novel-studio')
  const ReactStub = {
    Component: class Component { constructor(props) { this.props = props } },
    createElement: () => null, useReducer: () => [0, () => {}], useState: value => [value, () => {}],
    useEffect: () => {}, useRef: () => ({ current: null }), useMemo: fn => fn(), useCallback: fn => fn,
  }
  const plugin = definition.factory(name => {
    assert.equal(name, 'react')
    return ReactStub
  })
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])

  const registrations = []
  let registeredLocale = null
  const ctx = {
    effect: callback => { callback(); return () => {} },
    locale: {
      register: (_namespace, dictionaries) => { registeredLocale = dictionaries; return () => {} },
      bind: () => key => key,
    },
    slots: {
      inject: (_slot, callback) => { callback(); return () => {} },
      register: (options, component) => { registrations.push({ options, component }); return () => {} },
    },
  }
  plugin.apply(ctx)
  assert.deepEqual(Object.keys(registeredLocale).sort(), ['en', 'zh'])
  const keys = Object.keys(registeredLocale.zh).sort()
  assert.deepEqual(keys, Object.keys(registeredLocale.en).sort())
  assert.ok(keys.includes('theme.paper') && keys.includes('theme.night'))
  assert.equal(registrations.length, 2)
  assert.ok(registrations.some(item => item.options.name === 'sidebar.panellist' && item.options.id === 'novel-studio'))
  assert.ok(registrations.some(item => item.options.name === 'main' && item.options.key === 'novel-studio'))
})

test('client dictionaries have matching zh/en pairs and cover every literal t() key', () => {
  const strings = stringsFrom(source)
  const entries = Object.entries(strings)
  assert.ok(entries.length > 300)
  for (const [key, pair] of entries) {
    assert.ok(Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' && typeof pair[1] === 'string', `bad pair for ${key}`)
    assert.ok(pair[0].length > 0 && pair[1].length > 0, `empty translation for ${key}`)
    const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort().join(',')
    assert.equal(placeholders(pair[0]), placeholders(pair[1]), `placeholder mismatch for ${key}`)
  }
  const used = new Set([...source.matchAll(/\bt\("([a-zA-Z0-9_.]+)"/g)].map(match => match[1]))
  for (const key of used) {
    if (key === 'modal.' || key === 'tabs.') continue
    assert.ok(key in strings, `missing dictionary key: ${key}`)
  }
  const dynamic = []
  for (const key of ['overview', 'books', 'characters', 'relationships', 'storylines', 'world', 'chapters', 'export']) dynamic.push('tabs.' + key)
  for (const key of ['planning', 'writing', 'revising', 'done', 'paused', 'planned', 'active', 'resolved']) dynamic.push('status.' + key)
  for (const key of ['main', 'subplot', 'character', 'romance', 'foreshadow', 'other']) dynamic.push('story.type.' + key)
  for (const key of ['family', 'mentor', 'friend', 'rival', 'enemy', 'lover', 'ally', 'subordinate', 'other']) dynamic.push('relation.kind.' + key)
  for (const key of ['geography', 'history', 'system', 'faction', 'rule', 'culture', 'item', 'other']) dynamic.push('world.category.' + key)
  for (const kind of ['book', 'character', 'relationship', 'storyline', 'world', 'chapter']) dynamic.push('modal.' + kind + '.new', 'modal.' + kind + '.edit')
  for (const key of dynamic) assert.ok(key in strings, `missing dynamic dictionary key: ${key}`)
})

test('client uses the system font stack and world entry form omits the legacy summary', () => {
  assert.match(source, /--ns-font-ui: system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC"/)
  assert.doesNotMatch(source, /font-family: (?:Georgia|"Songti SC")/)
  const worldStart = source.indexOf('if (kind === "world") {')
  const chapterStart = source.indexOf('        { key: "title", labelKey: "field.chapterTitle"', worldStart)
  assert.ok(worldStart > 0 && chapterStart > worldStart)
  const worldForm = source.slice(worldStart, chapterStart)
  assert.doesNotMatch(worldForm, /\{ key: "summary", labelKey: "field\.summary"/)
  assert.match(worldForm, /\{ key: "details", labelKey: "field\.details"/)
})

test('navigation and dashboard workflow follow world, characters, storylines, relationships, chapters', () => {
  assert.match(source, /const TAB_KEYS = \["overview", "books", "world", "characters", "storylines", "relationships", "chapters", "export"\];/)
  const stepsStart = source.indexOf('const steps = [')
  const stepsEnd = source.indexOf('];', stepsStart)
  assert.ok(stepsStart > 0 && stepsEnd > stepsStart)
  const steps = source.slice(stepsStart, stepsEnd)
  const order = [...steps.matchAll(/\{ key: "(world|characters|storylines|relationships|chapters)"/g)].map(match => match[1])
  assert.deepEqual(order, ['world', 'characters', 'storylines', 'relationships', 'chapters'])
})

test('character form omits the legacy arc field and character cards use an equal-height grid', () => {
  const characterStart = source.indexOf('if (kind === "character") {')
  const characterEnd = source.indexOf('const bookId = record ? record.bookId', characterStart)
  assert.ok(characterStart > 0 && characterEnd > characterStart)
  const characterForm = source.slice(characterStart, characterEnd)
  assert.doesNotMatch(characterForm, /\{ key: "arc", labelKey: "field\.arc"/)
  assert.match(source, /\.ns-person-grid \{ align-items: stretch; grid-auto-rows: 1fr; \}/)
  assert.match(source, /className: "ns-grid-cards ns-person-grid"/)
})

test('create buttons are data-gated: page header with data and empty state without data', () => {
  const gated = [...source.matchAll(/actions: (?:books|all|chaptersAll)\.length > 0 \? h\(Button, \{ tone: "primary", icon: "plus"/g)]
  assert.equal(gated.length, 6)
  assert.doesNotMatch(source, /actions: h\(Button, \{ tone: "primary", icon: "plus"/)
})
