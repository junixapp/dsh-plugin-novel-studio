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
  for (const key of ['overview', 'books', 'characters', 'storylines', 'world', 'chapters', 'export']) dynamic.push('tabs.' + key)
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

test('navigation is shelf-first, then overview with four core portals and no top tabs', () => {
  const appStart = source.indexOf('function NovelStudioPage(')
  const appEnd = source.indexOf('class StudioErrorBoundary', appStart)
  assert.ok(appStart > 0 && appEnd > appStart)
  const app = source.slice(appStart, appEnd)
  assert.match(source, /const BOOK_ROUTES = new Set\(\["overview", "characters", "storylines", "world", "chapters", "export"\]\);/)
  assert.match(app, /const \[bookId, setBookId\] = useState\(""\);/)
  assert.match(app, /const \[page, setPage\] = useState\("books"\);/)
  assert.match(app, /function selectBook\(id\) \{[\s\S]*?setPage\("overview"\);/)
  assert.doesNotMatch(app, /className: "ns-tabs"/)
  assert.doesNotMatch(source, /visibleTabKeys|TAB_NEEDS_BOOK|TAB_ICONS/)
  assert.match(app, /h\(BookBreadcrumb, \{/)
  assert.match(app, /onShelf: \(\) => goTo\("books"\), onOverview: \(\) => goTo\("overview"\)/)
  assert.doesNotMatch(source, /\.ns-tabs\s*\{/)
  const strings = stringsFrom(source)
  assert.equal('dash.writtenChapters' in strings, false)
  assert.equal('dash.proseVersions' in strings, false)

  const dashboardStart = source.indexOf('function Dashboard(')
  const dashboardEnd = source.indexOf('function Characters(', dashboardStart)
  assert.ok(dashboardStart > 0 && dashboardEnd > dashboardStart)
  const dashboard = source.slice(dashboardStart, dashboardEnd)
  const portalsStart = dashboard.indexOf('const portals = [')
  const portalsEnd = dashboard.indexOf('];', portalsStart)
  assert.ok(portalsStart > 0 && portalsEnd > portalsStart)
  const portals = dashboard.slice(portalsStart, portalsEnd)
  const order = [...portals.matchAll(/\{\s*key: "(world|storylines|characters|chapters)"/g)].map(match => match[1])
  assert.deepEqual(order, ['world', 'storylines', 'characters', 'chapters'])
  assert.match(portals, /\{ key: "characters", label: t\("dash\.portalCharactersTitle"\), desc: t\("dash\.portalCharacters"\), count: metrics\.characters, detail: t\("dash\.portalCharactersCount"/)
  assert.match(portals, /action: \(\) => onNavigate\("characters"\)/)
  assert.match(dashboard, /className: "ns-portal-grid"/)
  assert.match(source, /\.ns-portal-grid \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/)
  assert.match(dashboard, /t\("dash\.latestChapter"\)/)
  assert.match(dashboard, /onOpenChapter\(latestChapter\.id\)/)
  assert.match(dashboard, /onClick: \(\) => latestChapter \? onOpenChapter\(latestChapter\.id\) : onNavigate\("chapters"\),/)
  assert.match(dashboard, /t\("dash\.exportBook"\)/)
  assert.match(dashboard, /const latestChapterVersionCount = latestChapter\s*\? data\.chapterVersions\.filter\(version => version\.chapterId === latestChapter\.id\)\.length\s*: 0;/)
  assert.match(portals, /count: null, detail: latestChapter \? t\("chapters\.versionCount", \{ count: latestChapterVersionCount \}\) : null,/)
  assert.doesNotMatch(portals, /books\.statsChapters/)
  assert.match(dashboard, /portal\.detail \|\| portal\.count !== null \? h\("span", \{ className: "ns-portal-count"/)
  assert.doesNotMatch(dashboard, /t\("tabs\.relationships"\)/)
  assert.doesNotMatch(dashboard, /dash\.writtenChapters|dash\.proseVersions/)
  assert.doesNotMatch(dashboard, /ns-dash-grid|ns-recent-list|dash\.moreTitle|dash\.moreDesc/)
  assert.match(source, /function People\(\{ t, data, book, onAddCharacter, onEditCharacter, onAddRelationship, onEditRelationship \}\)/)
  assert.match(app, /content = h\(People, \{/)
  assert.match(app, /onAddCharacter: \(\) => openModal\("character"\), onEditCharacter: person => openModal\("character", person\),/)
  assert.match(app, /onAddRelationship: \(\) => openModal\("relationship"\), onEditRelationship: relation => openModal\("relationship", relation\),/)
  assert.doesNotMatch(app, /activePage === "relationships"/)
})

test('shelf header is compact, backup is removed, and in-book pages show the path in the header', () => {
  const strings = stringsFrom(source)
  const appStart = source.indexOf('function NovelStudioPage(')
  const appEnd = source.indexOf('class StudioErrorBoundary', appStart)
  const app = source.slice(appStart, appEnd)
  assert.match(app, /const shelfChrome = activePage === "books" \|\| !currentBook;/)
  assert.match(app, /!shelfChrome \? h\(BookBreadcrumb, \{[\s\S]*?\) : h\("div", \{ className: "ns-brand" \},/)
  assert.match(app, /h\("div", \{ className: "ns-top-controls ns-top-controls-compact" \},/)
  assert.match(app, /h\("div", \{ className: "ns-theme-switch", role: "group", "aria-label": t\("theme\.aria"\) \},/)
  assert.match(app, /className: "ns-refresh-compact",\s*onClick: \(\) => refresh\(\), title: t\("common\.refreshHint"\),/)
  assert.doesNotMatch(app, /modelSelect|modelOptions|ns-model-select|ns-control-group|ns-control-label|t\("model\.label"\)|t\("common\.data"\)/)
  assert.doesNotMatch(source, /ns-control-label|ns-control-group|ns-model-select|\.ns-select-compact/u)
  assert.equal((app.match(/h\(BookBreadcrumb, \{/g) ?? []).length, 1, 'the page path should only exist in the header')
  assert.equal((app.match(/h\("div", \{ className: "ns-theme-switch"/g) ?? []).length, 1, 'theme buttons should appear on every page')
  assert.equal((app.match(/className: "ns-refresh-compact"/g) ?? []).length, 1, 'the refresh button should stay compact on every page')
  assert.equal('model.label' in strings, false)
  assert.equal('model.aria' in strings, false)
  assert.equal('model.none' in strings, false)
  assert.equal('model.noneHint' in strings, false)
  assert.equal('common.data' in strings, false)
  assert.equal('model.loading' in strings, true, 'chapter generation should still show model loading state')
  assert.doesNotMatch(source, /ns-backup|books\.backup|downloadBackup|\/backup/u)

  assert.equal(strings['theme.host'][0], '跟随系统')
  assert.equal(strings['theme.host'][1], 'Follow system')
  assert.equal('books.backup' in strings, false)
  assert.equal('books.backupDesc' in strings, false)
  assert.equal('toast.backupStarted' in strings, false)
  assert.equal('books.subtitle' in strings, false)
  assert.equal('books.keep' in strings, false)
  assert.doesNotMatch(app, /books\.subtitle|books\.keep|永久的宇宙|每本书都是独立的宇宙|永久保留/u)
  assert.doesNotMatch(source, /dsh-frame-top-clearance/)
  assert.match(source, /\.ns-chrome \{[^}]*padding: 10px var\(--ns-page-gutter\) 8px;/)
  assert.match(source, /\.ns-page-transition \{[^}]*padding: 16px var\(--ns-page-gutter\) 48px;/)
  assert.match(source, /\.ns-breadcrumb \{[^}]*font-size: 24px;/)
  assert.match(source, /\.ns-crumb-link \{[^}]*font-size: 24px;/)
  assert.match(source, /\.ns-crumb-current \{[^}]*font-size: 24px;/)
  assert.match(source, /const compact = page === "overview";/)
  assert.match(source, /const iconSize = compact \? 22 : 26;/)
  assert.equal((source.match(/h\(Icon, \{ name: (?:page|"overview"|"arrowLeft"), size: iconSize \}\)/g) ?? []).length, 3, 'breadcrumb icons should use the page-specific size')
  assert.match(source, /className: "ns-breadcrumb" \+ \(compact \? " ns-breadcrumb-compact" : ""\)/)
  assert.match(source, /\.ns-breadcrumb-compact \.ns-crumb-link, \.ns-breadcrumb-compact \.ns-crumb-current \{[^}]*font-size: 20px;/)
  assert.match(source, /--ns-segment-track:/)
  assert.match(source, /--ns-segment-thumb:/)
  assert.match(source, /\.ns-theme-switch \{[^}]*height: 24px; gap: 0; padding: 2px; border: 0; border-radius: 8px; background: var\(--ns-segment-track\);/)
  assert.match(source, /\.ns-theme-option \{[^}]*border: 0; border-radius: 6px; background: transparent;[^}]*\}/)
  assert.match(source, /\.ns-theme-option\[aria-pressed="true"\] \{[^}]*color: var\(--ns-text\); background: var\(--ns-segment-thumb\);/)
  assert.doesNotMatch(source, /\.ns-theme-option:(?:first|last)-child/)
  assert.doesNotMatch(source, /\.ns-theme-option \{[^}]*min-height:/)
  assert.match(source, /--ns-top-control-font-size: 11px;/)
  assert.match(source, /\.ns-top-controls \.ns-theme-option \{ font-size: var\(--ns-top-control-font-size\); font-weight: 500; \}/)
  assert.match(source, /\.ns-btn\.ns-btn-sm\.ns-refresh-compact \{ min-height: 24px; padding: 0 7px; font-size: var\(--ns-top-control-font-size\); gap: 4px; border-radius: 999px; \}/)
  assert.match(app, /currentBook && activePage === "chapters" \? " ns-scroll-chapter" : ""/)
  assert.match(source, /\.ns-scroll-chapter \{ overflow-y: hidden; \}/)
})

test('Bamboo keeps a green paper tone with a deeper, lower-glare palette', () => {
  const paper = /\.ns-root\[data-theme="paper"\] \{([^}]*)\}/u.exec(source)
  assert.ok(paper)
  for (const token of [
    '--ns-bg: #d7e0cb;',
    '--ns-surface: #e5ecdb;',
    '--ns-surface-2: #cbd7c0;',
    '--ns-text: #19251c;',
    '--ns-muted: #445646;',
    '--ns-accent: #286044;',
    '--ns-accent-soft: #c7d9bf;',
    '--ns-segment-track: #c8d5bd;',
    '--ns-segment-thumb: #f0f4e9;',
  ]) {
    assert.ok(paper[1].includes(token), 'Bamboo palette should include ' + token)
  }
})

test('modal surfaces use no dividers and lighter field borders', () => {
  assert.doesNotMatch(source, /\.ns-modal-head \{[^}]*border-bottom:/)
  assert.doesNotMatch(source, /\.ns-modal-head::after/)
  assert.doesNotMatch(source, /\.ns-modal-actions \{[^}]*border-top:/)
  assert.doesNotMatch(source, /<hr\b|h\("hr"/)
  assert.match(source, /\.ns-modal \.ns-input, \.ns-modal \.ns-textarea, \.ns-modal \.ns-select \{ border-color: color-mix\(in srgb, var\(--ns-border\) 68%, transparent\); \}/)
  assert.match(source, /\.ns-modal \.ns-input:hover, \.ns-modal \.ns-textarea:hover, \.ns-modal \.ns-select:hover \{ border-color: var\(--ns-border\); \}/)
  assert.match(source, /\.ns-modal \.ns-input:focus, \.ns-modal \.ns-textarea:focus, \.ns-modal \.ns-select:focus \{ border-color: var\(--ns-accent\); \}/)
})

test('buttons use solid backgrounds without borders while selected states keep outlines', () => {
  assert.match(source, /\.ns-btn \{[^}]*border: 0;[^}]*background: color-mix\(in srgb, var\(--ns-surface\) 66%, var\(--ns-border\) 34%\);/)
  assert.match(source, /\.ns-btn:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--ns-surface\) 52%, var\(--ns-border\) 48%\); \}/)
  assert.doesNotMatch(source, /\.ns-btn(?:-primary|-danger|-ghost)?(?::hover:not\(:disabled\))? \{[^}]*border-color:/)
  assert.match(source, /\.ns-portal \{[^}]*border: 0;[^}]*background: var\(--ns-surface\);/)
  assert.match(source, /\.ns-filter-pill \{[^}]*border: 1px solid transparent;[^}]*background: var\(--ns-surface-2\);/)
  assert.match(source, /\.ns-chip \{[^}]*border: 1px solid transparent;[^}]*background: var\(--ns-surface-2\);/)
  assert.match(source, /\.ns-format-card \{[^}]*border: 1px solid transparent;[^}]*background: var\(--ns-surface-2\);/)
  assert.match(source, /\.ns-version-card \{[^}]*border: 1px solid transparent;[^}]*background: var\(--ns-surface-2\);/)
  assert.match(source, /\.ns-chapter-item-selected \{ background: var\(--ns-accent-soft\); border-color: var\(--ns-accent-line\); \}/)
  assert.match(source, /\.ns-version-card-current \{ border-color: var\(--ns-accent-line\);/)
  assert.match(source, /\.ns-filter-pill\[aria-pressed="true"\] \{[^}]*border-color: var\(--ns-accent-line\);/)
  assert.match(source, /\.ns-chip\[aria-pressed="true"\] \{[^}]*border-color: var\(--ns-accent-line\);/)
  assert.match(source, /\.ns-format-card\[aria-pressed="true"\] \{ border-color: var\(--ns-accent-line\);/)
  assert.doesNotMatch(source, /0 0 0 0\.5px/)
})

test('overview uses shorter metric labels, borderless cards, and taller stat cards', () => {
  const strings = stringsFrom(source)
  assert.equal(strings['dash.words'][0], '字数')
  assert.equal(strings['dash.words'][1], 'Words')
  assert.equal(strings['dash.worldEntries'][0], '世界观')
  assert.equal(strings['dash.worldEntries'][1], 'World')
  assert.match(source, /\.ns-stat \{[^}]*display: flex; flex-direction: column; align-items: center; justify-content: center;[^}]*min-height: 130px;[^}]*text-align: center;/)
  for (const selector of ['ns-hero', 'ns-stat', 'ns-portal']) {
    assert.match(source, new RegExp('\\.' + selector + ' \\{[^}]*border: 0;'), selector + ' should be borderless on the Overview')
  }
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
  assert.equal(gated.length, 5)
  assert.doesNotMatch(source, /actions: h\(Button, \{ tone: "primary", icon: "plus"/)
})

test('chapter UI is current prose plus versions, auto-saves current text, and creates versions only on demand', () => {
  assert.match(source, /const PROSE_AUTOSAVE_DELAY = 1500;/)
  const start = source.indexOf('function Chapters(')
  const end = source.indexOf('function ExportPage(', start)
  assert.ok(start > 0 && end > start)
  const chapters = source.slice(start, end)

  assert.doesNotMatch(chapters, /ns-chapter-tab|ns-subtabs|ns-subtab|setView|view ===/)
  assert.doesNotMatch(chapters, /ns-work-title|ns-work-heading|ns-work-meta/)
  assert.match(chapters, /const activeVersionId = selected && versions\.some\(item => item\.id === selected\.selectedContentVersionId\)/)
  assert.match(chapters, /className: "ns-version-card" \+ \(isActive \? " ns-version-card-current" : ""\)/)
  assert.match(chapters, /"aria-current": isActive \? "true" : undefined/)
  assert.doesNotMatch(chapters, /ns-chapter-side-title-row|className: "ns-chapter-menu"/)
  assert.match(chapters, /isSelected \? h\("span", \{ className: "ns-chapter-item-menu", ref: chapterMenuTriggerRef \}/)
  assert.match(chapters, /function chapterActionsMenu\(\)/)
  assert.match(chapters, /id: "ns-chapter-actions-menu", className: "ns-chapter-menu-panel", role: "menu"/)
  assert.match(chapters, /style: \{ top: chapterMenuPosition\.top, left: chapterMenuPosition\.left, right: "auto" \}/)
  assert.match(chapters, /label: t\("chapters\.moreActions"\), icon: "more", size: "sm"/)
  assert.match(source, /"chapters\.edit": \["编辑章节标题", "Edit chapter title"\]/)
  assert.match(source, /\.ns-chapter-item-menu \.ns-btn \{ background: color-mix\(in srgb, var\(--ns-surface\) 55%, transparent\); \}/)
  assert.match(chapters, /"aria-haspopup": "menu", "aria-expanded": chapterMenuOpen/)
  assert.match(chapters, /chapterActionsMenu\(\)\),\s*selected \? h\("section", \{ className: "ns-chapter-work" \}/)
  assert.match(chapters, /role: "menuitem", className: "ns-menu-item"/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); onEditChapter\(selected\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("docx"\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("pdf"\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("md"\); \}/)
  assert.match(chapters, /t\("chapters\.exportMarkdown"\)/)
  assert.doesNotMatch(chapters, /ns-work-toolbar|ns-work-actions/)
  assert.match(chapters, /className: "ns-version-card-top"/)
  assert.match(chapters, /className: "ns-version-excerpt"/)
  assert.doesNotMatch(chapters, /ns-version-(?:head|heading|title|meta|details|preview)\b/)
  const versionCardStart = chapters.indexOf('function versionCard(')
  const versionCard = chapters.slice(versionCardStart, chapters.indexOf('function toggleVolume(', versionCardStart))
  assert.match(versionCard, /className: "ns-version-card-select"/)
  assert.match(versionCard, /onClick: \(\) => requestUseVersion\(version\)/)
  assert.match(versionCard, /"aria-label": t\("chapters\.useVersion"\) \+ " · " \+ displayName/)
  assert.doesNotMatch(versionCard, /icon: "check"/)
  assert.match(versionCard, /label: t\("chapters\.renameVersion"\), icon: "edit", size: "sm",/)
  assert.match(versionCard, /label: t\("chapters\.deleteVersion"\), icon: "trash", size: "sm",/)
  assert.doesNotMatch(versionCard, /tone: "ghost"/)
  assert.match(source, /\.ns-version-card:hover \{ border-color: transparent; background: color-mix\(in srgb, var\(--ns-surface-2\) 82%, var\(--ns-text\) 8%\); \}/)
  assert.match(source, /\.ns-version-card-select \{[^}]*border: 0;[^}]*cursor: pointer;/)
  assert.match(source, /\.ns-version-actions \{ position: absolute; top: 8px; right: 9px; z-index: 2;/)
  assert.doesNotMatch(chapters, /大纲|草稿|outlineVersion|selectedOutline/u)
  assert.doesNotMatch(chapters, /autosave: true/)
  assert.match(chapters, /body: \{ content: text \}/)
  assert.match(chapters, /"\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ "\/prose"/)
  assert.match(chapters, /"\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ "\/content"/)
  assert.match(chapters, /t\("chapters\.saveVersion"\)/)
  assert.match(chapters, /"\/versions\/" \+ encodeURIComponent\(version\.id\) \+ "\/rename"/)
  assert.match(chapters, /"\/versions\/" \+ encodeURIComponent\(version\.id\) \+ "\/delete"/)
  assert.match(chapters, /t\("chapters\.renameVersion"\)/)
  assert.match(chapters, /t\("chapters\.deleteVersion"\)/)
  assert.match(chapters, /t\("chapters\.useVersion"\)/)
  assert.match(chapters, /onGenerate\(selected\.id, \{/)

  const editorAt = chapters.indexOf('className: "ns-editor ns-editor-prose"')
  const aiPanelAt = chapters.indexOf('className: "ns-ai-panel"')
  assert.ok(editorAt > 0 && aiPanelAt > 0)
  assert.match(chapters, /function aiPanel\(\) \{[\s\S]*?return h\("section", \{ className: "ns-ai-panel"/)
  const aiPanelStart = chapters.indexOf('function aiPanel() {')
  const aiPanelSource = chapters.slice(aiPanelStart, chapters.indexOf('\n      }', aiPanelStart))
  assert.ok(aiPanelSource.indexOf('className: "ns-ai-actions"') > aiPanelSource.indexOf('jobError ?'), 'the generation actions should be the final block in the prompt card')
  const railAt = chapters.indexOf('className: "ns-chapter-versions"')
  const rail = chapters.slice(railAt, chapters.indexOf('versionDialog ?', railAt))
  assert.ok(railAt > 0 && rail.includes('className: "ns-version-pane"'), 'versions should sit in the right rail')
  assert.ok(rail.indexOf('versions.map(versionCard)') > rail.indexOf('className: "ns-version-pane-body"'), 'versions should render inside the right pane')
  assert.ok(rail.indexOf('aiPanel()') > rail.indexOf('versions.map(versionCard)'), 'the prompt panel should follow the version list in the right rail')
  assert.match(rail, /versions\.map\(versionCard\)\)\)\),\s*aiPanel\(\)\) : null\)/, 'the version and prompt cards should be independent rail panels')
  assert.doesNotMatch(chapters, /ns-work-title|ns-work-heading|ns-work-meta|ns-subtabs|ns-subtab/)
  assert.doesNotMatch(chapters, /h\("span", null, t\("chapters\.versionCount", \{ count: versions\.length \}\)\)/)
  assert.doesNotMatch(chapters, /ns-editor-head|ns-editor-badges|ns-editor-note|ns-prose-actions|autoBadge/)
  assert.doesNotMatch(chapters, /chapters\.autoSaveNote/)
  assert.match(chapters, /className: "ns-save-state ns-save-state-" \+ saveState/)
  assert.match(chapters, /className: "ns-editor-count"/)
  assert.match(chapters, /className: "ns-editor-save"/)
  assert.match(chapters, /className: "ns-editor-save-btn"/)
  assert.match(chapters, /className: "ns-prose-paper"[\s\S]*?saveStateIcon,[\s\S]*?className: "ns-editor-count"[\s\S]*?className: "ns-editor-save"/)
  assert.doesNotMatch(chapters, /h\("label"[^\n]*"ns-focus"/, 'the AI prompt should not have a visible label')
  assert.match(chapters, /"aria-label": t\("chapters\.focus"\)/)
  assert.doesNotMatch(chapters, /"ns-prose-shell"/)
  assert.match(chapters, /"ns-prose-paper"/)
  assert.doesNotMatch(source, /\.ns-prose-shell\b/)
  assert.match(source, /\.ns-editor\.ns-editor-prose \{/)
  assert.match(source, /\.ns-editor\.ns-editor-prose \{[^}]*line-height: 1\.75;/)
  assert.doesNotMatch(source, /\.ns-editor\.ns-editor-prose:focus-visible/)
  assert.match(source, /\.ns-prose-paper \{[^}]*max-width: 900px;[^}]*margin: 0 auto;/)
  assert.match(source, /\.ns-prose-paper \{[^}]*border: 0;[^}]*border-radius: 15px;[^}]*background: var\(--ns-surface\);[^}]*box-shadow: none;/)
  assert.doesNotMatch(source, /\.ns-prose-paper::before/)
  assert.match(source, /\.ns-ai-panel \{[^}]*max-width: 900px;[^}]*margin: 0 auto;/)
  assert.match(source, /\.ns-ai-panel \{[^}]*border: 0;/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-panel \{[^}]*flex: 1 1 0;[^}]*min-height: 0;[^}]*display: flex;[^}]*flex-direction: column;[^}]*overflow-y: auto;[^}]*max-width: none;[^}]*margin: 0;/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-prompt \{ flex: 1 1 0; min-height: 226px; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-actions \{ flex: none; align-items: center; flex-wrap: nowrap; gap: 12px; margin-top: 12px; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-target \{ width: auto; min-width: 0; flex: 0 0 auto; flex-wrap: nowrap;/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-controls \{ width: auto; flex: 1 1 0; min-width: 0; margin-left: 0; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-controls \.ns-btn\.ns-ai-generate \{ width: 100%; background: var\(--ns-accent\); color: var\(--ns-surface\); \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-controls \.ns-btn\.ns-ai-generate:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--ns-accent\) 86%, var\(--ns-text\)\); color: var\(--ns-surface\); \}/)
  assert.match(chapters, /tone: "primary", icon: "sparkles", className: "ns-ai-generate",/)
  assert.ok(chapters.indexOf('className: "ns-ai-target"') < chapters.indexOf('className: "ns-ai-controls"'), 'word-count selector should sit left of the generate button')
  assert.match(source, /"chapters\.generateContent": \["生成", "Generate"\]/)
  assert.match(chapters, /const contextText = t\("chapters\.context", \{ world: metrics\.worldEntries, characters: metrics\.characters, relations: metrics\.relationships, storylines: metrics\.storylines \}\);/)
  assert.match(chapters, /placeholder: t\("chapters\.focusPlaceholder"\) \+ "\\n" \+ contextText/)
  assert.doesNotMatch(chapters, /ns-ai-context|ns-ai-sub/)
  assert.doesNotMatch(chapters, /h\("label", \{ className: "ns-gen-label", htmlFor: "ns-target" \}, t\("chapters\.targetWords"\)\)/)
  assert.match(chapters, /"aria-label": t\("chapters\.targetWords"\)/)
  assert.match(source, /\.ns-chapter-side-actions \{ display: flex; flex-wrap: nowrap; gap: 6px; \}/)
  assert.match(source, /\.ns-chapter-side-actions > \.ns-btn \{ flex: 1 1 0; min-width: 0; \}/)
  assert.match(chapters, /h\(Button, \{ size: "sm", icon: "volume", onClick: \(\) => openVolumeDialog\("create"\), disabled: actionsBusy \}, t\("chapters\.addVolume"\)\)/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*grid-template-areas: "side work rail";/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*grid-template-columns: 280px minmax\(0, 1fr\) minmax\(320px, 360px\);/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*--ns-chapter-pane-height: calc\(100vh - 90px\);[^}]*align-items: stretch;/)
  assert.match(source, /@media \(max-width: 1260px\) \{\s*\.ns-chapter-layout \{ grid-template-columns: 260px minmax\(0, 1fr\) minmax\(300px, 340px\); \}/)
  assert.match(source, /@media \(max-width: 1020px\) \{[\s\S]*?\.ns-scroll-chapter \{ overflow-y: auto; \}[\s\S]*?\.ns-chapter-layout \{ grid-template-columns: 280px minmax\(0, 1fr\); grid-template-areas: "side work" "rail rail"; \}/)
  assert.match(source, /\.ns-chapter-side \{[^}]*height: var\(--ns-chapter-pane-height\);/)
  assert.match(source, /\.ns-chapter-side \{[^}]*border: 0;/)
  assert.match(source, /\.ns-chapter-work \{[^}]*height: var\(--ns-chapter-pane-height\);/)
  assert.match(source, /\.ns-chapter-versions \{[^}]*position: sticky;[^}]*height: var\(--ns-chapter-pane-height\);[^}]*gap: 12px;/)
  assert.match(source, /\.ns-version-pane \{[^}]*flex: 1 1 0;[^}]*min-height: 0;/)
  assert.match(source, /\.ns-version-pane \{[^}]*border: 0;/)
  assert.match(source, /\.ns-chapter-versions \.ns-version-pane \{ flex: none; max-height: 360px; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-panel \{ flex: none; \}/)
  assert.match(source, /\.ns-editor-wrap \{[^}]*flex: 1 1 auto;[^}]*min-height: 0;/)
  assert.match(source, /\.ns-prose-paper \{[^}]*flex: 1 1 auto;[^}]*min-height: 0;/)
  assert.match(source, /\.ns-save-state \{[^}]*position: absolute; top: 10px; left: 12px;[^}]*color: var\(--ns-success\);/)
  assert.match(source, /\.ns-editor-count \{[^}]*position: absolute; top: 10px; right: 12px;/)
  assert.match(source, /\.ns-editor-save \{[^}]*position: absolute; right: 0; bottom: 0;[^}]*opacity: 0\.45;/)
  assert.match(source, /\.ns-editor-save:hover, \.ns-editor-save:focus-within \{ opacity: 1; \}/)
  assert.match(source, /\.ns-editor-save \.ns-btn\.ns-editor-save-btn \{ min-height: 24px; padding: 0 8px; font-size: 11px; gap: 4px; \}/)
  assert.match(source, /\.ns-version-card-top \{[^}]*display: flex;[^}]*align-items: center;/)
  assert.match(source, /\.ns-version-excerpt \{[^}]*white-space: nowrap; overflow: hidden; text-overflow: ellipsis;/)
  assert.match(source, /\.ns-version-actions \{ position: absolute; top: 8px; right: 9px; z-index: 2; display: flex; flex: none; align-items: center; gap: 7px; \}/)
  assert.match(source, /\.ns-chapter-item-wrap \{ position: relative; \}/)
  assert.match(source, /\.ns-chapter-item-wrap-selected \.ns-chapter-item \{ padding-right: 38px; \}/)
  assert.match(source, /\.ns-chapter-item-menu \{ position: absolute; top: 5px; right: 5px; z-index: 2; display: inline-flex; \}/)
  assert.match(source, /\.ns-content \{[^}]*max-width: none;[^}]*padding: 0;/)
  assert.match(source, /\.ns-page-transition \{[^}]*padding: 16px var\(--ns-page-gutter\) 48px;/)

  assert.doesNotMatch(source, /大纲|草稿|outlineVersions|selectedOutlineVersionId|generate-outline/u)
  assert.doesNotMatch(source, /chapters\.saveContent|chapters\.unsavedDraft/)
})

test('chapter list is grouped into collapsible volumes with sidebar creation and rename actions', () => {
  const start = source.indexOf('function Chapters(')
  const chapters = source.slice(start, source.indexOf('function ExportPage(', start))
  assert.match(chapters, /const volumesForBook = \(data\.volumes \|\| \[\]\)\.filter\(item => item\.bookId === book\.id\)/)
  assert.match(chapters, /const volumeGroups = volumesForBook\.map\(volume => \(\{/)
  assert.match(chapters, /const \[collapsedVolumes, setCollapsedVolumes\] = useState\(\(\) => new Set\(\)\);/)
  assert.match(chapters, /"aria-expanded": !isCollapsed/)
  assert.match(chapters, /className: "ns-volume-chapters"/)
  assert.match(chapters, /t\("chapters\.volumeChapterCount"/)
  assert.match(chapters, /t\("chapters\.addVolume"\)/)
  assert.match(chapters, /t\("chapters\.renameVolume"\)/)
  assert.match(chapters, /openVolumeDialog\("create"\)/)
  assert.match(chapters, /openVolumeDialog\("rename", volume\)/)
  assert.match(chapters, /apiRequest\("\/volumes", \{ method: "POST", body: \{ bookId: book\.id, title \} \}\)/)
  assert.match(chapters, /apiRequest\("\/volumes\/" \+ encodeURIComponent\(volumeDialog\.volume\.id\), \{ method: "POST", body: \{ title \} \}\)/)

  const asideStart = chapters.indexOf('className: "ns-chapter-side"')
  const addChapter = chapters.indexOf('onClick: () => onAddChapter(selectedVolumeId || defaultVolumeId)')
  const volumeList = chapters.indexOf('className: "ns-volume-list"')
  assert.ok(asideStart > 0 && addChapter > asideStart && volumeList > addChapter, 'new chapter and volume actions should live in the left sidebar above the grouped list')
  assert.doesNotMatch(chapters, /h\(PageHead, \{\s*title: t\("chapters\.title"\)/)
  assert.match(source, /\{ key: "volumeId", labelKey: "field\.volume", type: "select", required: true/)
})

test('export page supports PDF, Word, Markdown, and the structured whole-book archive', () => {
  const pageStart = source.indexOf('function ExportPage(')
  const pageEnd = source.indexOf('function NovelStudioPage(', pageStart)
  assert.ok(pageStart > 0 && pageEnd > pageStart)
  const page = source.slice(pageStart, pageEnd)
  const appStart = source.indexOf('function NovelStudioPage(')
  const app = source.slice(appStart, source.indexOf('class StudioErrorBoundary', appStart))
  const formatStart = page.indexOf('const formatOptions = [')
  const formatEnd = page.indexOf('];', formatStart)
  const formatOrder = [...page.slice(formatStart, formatEnd).matchAll(/value: "(pdf|docx|md)"/gu)].map(match => match[1])
  assert.deepEqual(formatOrder, ['pdf', 'docx', 'md'])
  assert.match(page, /function ExportPage\(\{ t, data, book, notify, downloadExport, downloadBookExport, onGoChapters \}\)/)
  assert.match(page, /const \[format, setFormat\] = useState\("docx"\);/)
  assert.match(page, /"aria-pressed": format === option\.value/)
  assert.match(page, /const result = await downloadExport\(selectedReady\.map\(item => item\.chapter\.id\), target\);/)
  assert.match(page, /const result = await downloadBookExport\(target\);/)
  assert.match(page, /t\("toast\.bookExported"/)
  assert.match(page, /t\("export\.bookAction"\)/)
  assert.doesNotMatch(page, /export\.pdfHint|若当前环境没有 Office/)
  assert.match(page, /t\("export\.selectedAction"\)/)
  assert.match(page, /className: "ns-export-action-block"/)
  assert.match(page, /titleKey: "export\.markdownTitle", descKey: "export\.markdownDesc"/)
  assert.doesNotMatch(page, /export\.wordAction|export\.pdfAction/)
  assert.match(source, /async function downloadBookExport\(format\) \{[\s\S]*?downloadFromApi\("\/export-book", \{[\s\S]*?bookId: currentBook\.id, format/u)
  assert.match(app, /downloadExport, downloadBookExport, onGoChapters: \(\) => goTo\("chapters"\)/)
  assert.match(source, /\.ns-format-card\[aria-pressed="true"\] \{[^}]*border-color: var\(--ns-accent-line\);/)
  const strings = stringsFrom(source)
  assert.equal(strings['chapters.exportMarkdown'][0], '导出 Markdown')
  assert.equal(strings['export.markdownTitle'][0], 'Markdown 文档')
  assert.equal(strings['export.bookAction'][0], '导出全书')
  assert.equal(strings['export.bookAction'][1], 'Export whole book')
  assert.equal('export.wordAction' in strings, false)
  assert.equal('export.pdfAction' in strings, false)
  assert.equal('export.pdfHint' in strings, false)
})

test('chapter copy explains the first-version exception and confirms destructive AI replacement', () => {
  const strings = stringsFrom(source)
  for (const key of ['chapters.selectDesc']) {
    assert.match(strings[key][0], /版本 1/u, `${key} zh should explain version 1`)
    assert.match(strings[key][1], /version 1/iu, `${key} en should explain version 1`)
  }
  for (const removed of [
    'chapters.subtitle', 'books.safetyTitle', 'books.safetyDesc', 'world.lockTitle', 'world.lockActive', 'world.lockEmpty',
    'dash.portalsTitle', 'dash.portalsDesc', 'dash.portalChapters',
    'dash.recent', 'dash.moreTitle', 'dash.moreDesc', 'tabs.relationships',
    'books.backup', 'books.backupDesc', 'toast.backupStarted', 'chapters.versionsHint',
    'chapters.autoSaveNote', 'chapters.autoSaveSaved', 'chapters.versionAi', 'chapters.versionAutosave', 'chapters.versionManual',
    'chapters.versionModel', 'chapters.versionInstruction', 'chapters.archivedBadge', 'common.details',
    'export.pdfHint',
  ]) {
    assert.equal(removed in strings, false, removed + ' should no longer be shipped')
  }
  assert.doesNotMatch(source, /ns-safety|ns-lock-banner|books\.safety|world\.lock|dash\.portals/)
  assert.equal('chapters.generationTitle' in strings, false)
  assert.equal('chapters.generationSubtitle' in strings, false)
  assert.equal(strings['chapters.context'][0], '{world} 条世界观 · {characters} 位人物 · {relations} 条关系 · {storylines} 条故事线')
  assert.equal(strings['chapters.context'][1], '{world} world entries · {characters} characters · {relations} relationships · {storylines} storylines')
  assert.ok(strings['chapters.generateConfirmTitle'] && strings['chapters.generateConfirm'] && strings['chapters.generateConfirmAction'])
  assert.ok(strings['toast.firstVersionSaved'])
  const start = source.indexOf('function Chapters(')
  const chapters = source.slice(start, source.indexOf('function ExportPage(', start))
  assert.match(chapters, /const currentIsVersioned = versions\.some\(item => item\.content === proseValue\);/)
  assert.doesNotMatch(chapters, /h\(PageHead, \{[\s\S]*?t\("chapters\.title"\)/)
  assert.match(chapters, /setGenerationConfirm\(true\)/)
  assert.match(chapters, /t\("chapters\.generateConfirmTitle"\)/)
  assert.match(chapters, /t\("chapters\.generateConfirmAction"\)/)
  assert.doesNotMatch(chapters, /ns-ai-head|ns-ai-title|chapters\.generationTitle|chapters\.generationSubtitle/)
  assert.match(chapters, /placeholder: t\("chapters\.focusPlaceholder"\) \+ "\\n" \+ contextText/)
})
