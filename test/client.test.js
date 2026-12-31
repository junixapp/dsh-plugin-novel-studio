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
  assert.equal('model.none' in strings, true)
  assert.equal('model.noneHint' in strings, false)
  assert.equal('common.data' in strings, false)
  assert.equal('model.loading' in strings, true, 'chapter generation should still show model loading state')
  assert.doesNotMatch(source, /ns-backup|books\.backup|downloadBackup|\/backup/u)

  assert.equal(strings['theme.host'][0], '跟随系统')
  assert.equal(strings['theme.host'][1], 'Follow system')
  assert.equal(strings['app.tagline'][0], '写下你的想象')
  assert.equal(strings['app.tagline'][1], 'Write down your imagination')
  assert.doesNotMatch(source, /把想象写成一部完整的书/)
  assert.match(source, /\.ns-brand-title \{[^}]*font-size: 18px;/)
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
  const breadcrumbStart = source.indexOf('function BookBreadcrumb(')
  const breadcrumb = source.slice(breadcrumbStart, source.indexOf('function EmptyState(', breadcrumbStart))
  assert.match(source, /const showBook = page !== "overview";/)
  assert.equal((source.match(/showBook \?/g) ?? []).length, 2, 'the book-name segment should be hidden only on Overview')
  assert.match(breadcrumb, /className: "ns-breadcrumb ns-breadcrumb-compact"/)
  assert.equal((breadcrumb.match(/, size: 22 \}\)/g) ?? []).length, 3, 'every breadcrumb icon should use the compact size')
  assert.doesNotMatch(breadcrumb, /const (?:compact|iconSize)\b/)
  assert.match(source, /\.ns-breadcrumb-compact \.ns-crumb-link, \.ns-breadcrumb-compact \.ns-crumb-current \{[^}]*font-size: 20px;/)
  assert.doesNotMatch(source, /--ns-segment-track:/)
  assert.match(source, /--ns-segment-thumb:/)
  const solidButtonBackground = /\.ns-btn \{[^}]*background: ([^;]+);/u.exec(source)
  const themeGroupBackground = /\.ns-theme-switch \{[^}]*background: ([^;]+);/u.exec(source)
  assert.ok(solidButtonBackground && themeGroupBackground)
  assert.equal(themeGroupBackground[1], solidButtonBackground[1], 'the whole theme group should share the refresh button background')
  assert.match(themeGroupBackground[1], /var\(--ns-surface\) 66%, var\(--ns-border\) 34%/)
  assert.match(source, /\.ns-theme-switch \{[^}]*height: 24px; gap: 0; padding: 2px; border: 0; border-radius: 8px;/)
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

test('plugin navigation bar uses the desktop window drag region for native maximize', () => {
  const headerStart = source.indexOf('h("header", { className: "ns-chrome", "data-window-drag": "true" }')
  const headerEnd = source.indexOf('h("div", { className: "ns-scroll"', headerStart)
  assert.ok(headerStart > 0 && headerEnd > headerStart, 'the plugin header should opt into DSH window dragging')
  const header = source.slice(headerStart, headerEnd)
  assert.match(header, /h\("div", \{ className: "ns-top-controls ns-top-controls-compact" \}/)
  assert.match(header, /className: "ns-theme-option", "aria-pressed": theme === option\.value,\s*onClick: \(\) => changeTheme\(option\.value\),/)
  assert.match(header, /className: "ns-refresh-compact",\s*onClick: \(\) => refresh\(\)/)
})

test('bookshelf exposes guarded book deletion with confirmation', () => {
  const strings = stringsFrom(source)
  const appStart = source.indexOf('function NovelStudioPage(')
  const appEnd = source.indexOf('class StudioErrorBoundary', appStart)
  const app = source.slice(appStart, appEnd)
  const shelfStart = source.indexOf('function BookShelf(')
  const shelf = source.slice(shelfStart, source.indexOf('function Dashboard(', shelfStart))
  assert.match(shelf, /function BookShelf\(\{ t, data, onSelect, onNewBook, onEdit, onDelete \}\)/)
  assert.match(shelf, /t\("books\.statsChapters", \{ count: metrics\.chapters \}\)/)
  assert.match(shelf, /t\("books\.statsWords", \{ count: metrics\.selectedWords \}\)/)
  assert.doesNotMatch(shelf, /books\.statsWorld|books\.statsVersions|metrics\.contentVersions/, 'book cards should show only chapter and word totals')
  assert.equal(strings['books.statsChapters'][0], '{count} 章节')
  assert.equal(strings['books.statsChapters'][1], '{count} chapters')
  assert.equal(strings['books.statsWords'][0], '{count} 字数')
  assert.equal(strings['books.statsWords'][1], '{count} words')
  assert.match(shelf, /label: t\("books\.delete"\), icon: "trash", size: "sm", tone: "ghost"/)
  assert.match(shelf, /className: "ns-book-delete ns-btn-danger-text", onClick: \(\) => onDelete\(book\)/)
  assert.match(source, /\.ns-book-delete \{ position: absolute; top: 10px; right: 10px; z-index: 2; \}/)
  assert.match(source, /\.ns-book-title \{[^}]*padding-right: 32px;/)
  assert.match(app, /onDelete: book => openModal\("book-delete", book\)/)
  assert.match(app, /modal && modal\.type === "book-delete"/)
  assert.match(app, /h\(BookDeleteModal, \{/)
  assert.match(app, /onDeleted: handleBookDeleted/)
  assert.match(app, /notify\(t\("books\.deleted", \{ title: book\.title \}\), "success"\)/)

  const modalStart = source.indexOf('function BookDeleteModal(')
  const modal = source.slice(modalStart, source.indexOf('function NovelStudioPage(', modalStart))
  assert.match(modal, /const chapterCount = data\.chapters\.filter\(item => item\.bookId === book\.id\)\.length;/)
  assert.match(modal, /const blocked = chapterCount > 0;/)
  assert.match(modal, /if \(busy \|\| blocked\) return;/)
  assert.match(modal, /apiRequest\("\/books\/" \+ encodeURIComponent\(book\.id\) \+ "\/delete", \{ method: "POST", body: \{\} \}\)/)
  assert.match(modal, /title: blocked \? t\("books\.deleteBlockedTitle"\) : t\("books\.deleteTitle"\)/)
  assert.match(modal, /t\(blocked \? "books\.deleteBlocked" : "books\.deleteConfirm", \{ title: book\.title, count: chapterCount \}\)/)
  assert.match(modal, /key: "delete", tone: "danger", onClick: \(\) => void confirmDelete\(\), disabled: busy/)
  assert.equal(strings['books.delete'][0], '删除书籍')
  assert.match(strings['books.deleteConfirm'][0], /无法恢复/u)
  assert.match(strings['books.deleteBlocked'][0], /\{count\}/u)
  assert.equal(strings['books.deleteBlockedAction'][1], 'Got it')
  assert.doesNotMatch(strings['books.noBooksDesc'][0], /没有“删除书籍”这个按钮/u)
})

test('bookshelf cards open from a full-card hit layer and highlight on hover', () => {
  const strings = stringsFrom(source)
  const shelfStart = source.indexOf('function BookShelf(')
  const shelf = source.slice(shelfStart, source.indexOf('function Dashboard(', shelfStart))
  assert.match(shelf, /h\("button", \{\s*type: "button", className: "ns-book-open",\s*"aria-label": t\("books\.openNamed", \{ title: book\.title \}\),\s*onClick: \(\) => onSelect\(book\.id\),/)
  assert.match(source, /\.ns-book-card \{[^}]*cursor: pointer;/)
  assert.match(source, /\.ns-book-card:hover, \.ns-book-card:focus-within \{ border-color: var\(--ns-accent-line\);[^}]*background: color-mix\(in srgb, var\(--ns-surface\) 93%, var\(--ns-accent\)\);/)
  assert.match(source, /\.ns-book-card:hover \.ns-book-title, \.ns-book-card:focus-within \.ns-book-title \{ color: var\(--ns-accent\); \}/)
  assert.match(source, /\.ns-book-open \{ position: absolute; inset: 0; z-index: 1;[^}]*cursor: pointer;/)
  assert.match(source, /\.ns-book-actions > \.ns-btn \{ position: relative; z-index: 2; \}/)
  assert.match(source, /\.ns-book-delete \{ position: absolute; top: 10px; right: 10px; z-index: 2; \}/)
  assert.equal(strings['books.openNamed'][0], '进入《{title}》的总览')
  assert.equal(strings['books.openNamed'][1], 'Open the overview of “{title}”')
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
  const modalSurfaceRules = source.match(/\.ns-modal(?:-head|-body)? \{[^}]*\}/gu) ?? []
  assert.ok(modalSurfaceRules.length >= 3)
  for (const rule of modalSurfaceRules) assert.doesNotMatch(rule, /gradient/)
  assert.match(source, /\.ns-modal-head \{[^}]*background: transparent; \}/)
  assert.doesNotMatch(source, /h\(IconButton, \{ label: t\("common\.close"\), icon: "close", size: "sm", onClick: onClose, disabled: busy \}\)/)
  assert.match(source, /h\(Button, \{ className: "ns-modal-close", tone: "ghost", size: "sm", onClick: onClose, disabled: busy \}, t\("common\.close"\)\)/)
  assert.match(source, /\.ns-modal-close \{ flex: none; \}/)
  assert.doesNotMatch(source, /h\(Button, \{ key: "save", tone: "primary", icon:/)
  assert.doesNotMatch(source, /h\(Button, \{ key: "discard", tone: "primary", icon:/)
  assert.doesNotMatch(source, /h\(Button, \{ key: "delete", tone: "danger", icon:/)
  assert.doesNotMatch(source, /h\(Button, \{ key: "use", tone: "primary", icon:/)
  assert.doesNotMatch(source, /h\(Button, \{\s*key: "save", tone: "primary", icon:/)
  assert.doesNotMatch(source, /h\(Button, \{\s*key: "delete", tone: "danger", icon:/)
})

test('buttons use solid backgrounds without borders while selected states keep outlines', () => {
  assert.match(source, /\.ns-btn \{[^}]*border: 0;[^}]*background: color-mix\(in srgb, var\(--ns-surface\) 66%, var\(--ns-border\) 34%\);/)
  assert.match(source, /\.ns-btn:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--ns-surface\) 52%, var\(--ns-border\) 48%\); \}/)
  assert.match(source, /\.ns-book-delete\.ns-btn-danger-text,\s*\.ns-version-actions \.ns-btn-danger-text \{ background: color-mix\(in srgb, var\(--ns-danger\) 12%, var\(--ns-surface\)\); color: var\(--ns-danger\); \}/)
  assert.match(source, /\.ns-book-delete\.ns-btn-danger-text:hover:not\(:disabled\),\s*\.ns-version-actions \.ns-btn-danger-text:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--ns-danger\) 20%, var\(--ns-surface\)\); color: var\(--ns-danger\); \}/)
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

test('operation notices are anchored to the top-right corner', () => {
  assert.match(source, /\.ns-toast \{ position: fixed; right: 26px; top: 26px; z-index: 1400;/)
  assert.doesNotMatch(source, /\.ns-toast \{[^}]*bottom: 26px;/)
  assert.match(source, /@keyframes ns-toast-in \{ from \{ opacity: 0; transform: translateY\(-6px\); \}/)
  assert.match(source, /\.ns-toast \{ right: 16px; left: 16px; top: 16px; max-width: none; \}/)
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

test('version comparison uses Myers alignment, folds matching runs, and edits only a temporary overlay', () => {
  const start = source.indexOf('function Chapters(')
  const end = source.indexOf('function ExportPage(', start)
  assert.ok(start > 0 && end > start)
  const chapters = source.slice(start, end)
  const compareStart = chapters.indexOf('function compareOverlay()')
  const compareEnd = chapters.indexOf('function toggleVolume(', compareStart)
  assert.ok(compareStart > 0 && compareEnd > compareStart)
  const compareOverlay = chapters.slice(compareStart, compareEnd)
  const versionCardStart = chapters.indexOf('function versionCard(')
  const versionCard = chapters.slice(versionCardStart, chapters.indexOf('function compareOverlay(', versionCardStart))

  assert.match(versionCard, /label: t\("chapters\.compare"\), icon: "compare", size: "sm",\s*disabled: compareEntryDisabled, title: compareEntryTitle,\s*onClick: \(\) => enterCompare\(version\),/)
  assert.match(chapters, /const \[compareVersionId, setCompareVersionId\] = useState\(null\);/)
  assert.match(chapters, /const \[compareWorkingText, setCompareWorkingText\] = useState\(""\);/)
  assert.match(chapters, /const \[compareHistory, setCompareHistory\] = useState\(\[\]\);/)
  assert.match(chapters, /const \[compareExpanded, setCompareExpanded\] = useState\(\(\) => new Set\(\)\);/)
  assert.match(chapters, /const \[compareIgnoreTrailing, setCompareIgnoreTrailing\] = useState\(false\);/)
  assert.match(chapters, /const \[compareTabsAsSpaces, setCompareTabsAsSpaces\] = useState\(false\);/)
  assert.match(chapters, /const compareWorkingRef = useRef\(""\);/)
  assert.match(chapters, /const compareHistoryRef = useRef\(\[\]\);/)
  assert.doesNotMatch(chapters, /compareBusy|const \[compareUndo|setCompareUndo|compareError\b/)
  assert.doesNotMatch(chapters, /replace-prose-line|replaceCompareLine|copyCompareLine|undoCompareLine/)

  // Myers is the alignment source. Each side keeps its own native line
  // numbers, and inline character segments are built only for modified rows.
  assert.match(chapters, /const compareData = useMemo\(\(\) => \{[\s\S]*?return buildCompareRows\(compareWorkingText, compareVersion\.content, \{[\s\S]*?ignoreTrailingWhitespace: compareIgnoreTrailing,[\s\S]*?tabsAsSpaces: compareTabsAsSpaces,[\s\S]*?\}\);[\s\S]*?\}, \[compareVersion, compareWorkingText, selected, compareIgnoreTrailing, compareTabsAsSpaces\]\);/)
  assert.match(chapters, /const compareVisibleRows = useMemo\([\s\S]*?foldCompareRows\(compareData\.rows, compareExpanded\)/)
  assert.match(chapters, /const compareDirty = compareMode && compareWorkingText !== normalizeLineEndings\(proseText\);/)
  assert.doesNotMatch(chapters, /const rows = Array\.from\(\{ length: count \}/)
  assert.doesNotMatch(chapters, /mismatch: proseLines\.length !== versionLines\.length/)
  assert.match(chapters, /function enterCompare\(version\) \{[\s\S]*?if \(version\.chapterId !== selected\.id \|\| !versions\.some\(item => item\.id === version\.id\)\) return;[\s\S]*?compareWorkingRef\.current = normalizeLineEndings\(proseText\);/)
  assert.match(chapters, /function applyCompareWorkingText\(nextText\) \{[\s\S]*?compareHistoryRef\.current = \[\.\.\.compareHistoryRef\.current, compareWorkingRef\.current\];[\s\S]*?setCompareHistory\(compareHistoryRef\.current\);/)
  assert.match(chapters, /function moveCompareRightLine\(row\) \{[\s\S]*?next\[row\.leftIndex\] = row\.rightText;[\s\S]*?next\.splice\(row\.leftIndex, 0, row\.rightText\);[\s\S]*?applyCompareWorkingText\(next\.join\("\\n"\)\);/)
  assert.match(chapters, /function undoCompareChange\(\) \{[\s\S]*?const previous = history\[history\.length - 1\];[\s\S]*?setCompareWorkingText\(previous\);/)
  assert.match(chapters, /function expandCompareRun\(runKey\) \{[\s\S]*?const next = new Set\(previous\);[\s\S]*?next\.add\(runKey\);/)

  // Compare edits are temporary state. Only Save commits the left result to
  // current prose through the normal prose autosave path; it creates no version.
  const applyStart = chapters.indexOf('function applyCompareWorkingText(')
  const applyEnd = chapters.indexOf('function saveCompareChanges(', applyStart)
  const temporaryEdits = chapters.slice(applyStart, applyEnd)
  assert.ok(applyStart > 0 && applyEnd > applyStart)
  assert.doesNotMatch(temporaryEdits, /apiRequest|writeDraft|setPending|autoSaveEditor|notifyDataChanged/)
  assert.match(chapters, /function saveCompareChanges\(\) \{[\s\S]*?setPending\(next\);[\s\S]*?writeDraft\(chapterId, "content", next\);[\s\S]*?void autoSaveEditor\(chapterId, nextText, null\);/)
  assert.match(chapters, /function resetCompareSession\(\) \{[\s\S]*?compareWorkingRef\.current = "";[\s\S]*?compareHistoryRef\.current = \[\];[\s\S]*?setCompareWorkingText\(""\);[\s\S]*?setCompareHistory\(\[\]\);[\s\S]*?setCompareExpanded\(new Set\(\)\);[\s\S]*?setCompareIgnoreTrailing\(false\);[\s\S]*?setCompareTabsAsSpaces\(false\);/)

  assert.match(compareOverlay, /className: "ns-compare-overlay", role: "dialog", "aria-modal": "true",/)
  assert.match(compareOverlay, /className: "ns-compare-panel"/)
  assert.match(compareOverlay, /t\("chapters\.compareTitle", \{ version: compareVersionName \}\)/)
  assert.doesNotMatch(compareOverlay, /chapters\.compareLineCounts|ns-compare-meta/)
  assert.match(compareOverlay, /t\("chapters\.compareColumnTitle", \{ name: t\("chapters\.compareLeftTitle"\), count: compareData\.leftCount \}\)/)
  assert.match(compareOverlay, /t\("chapters\.compareColumnTitle", \{ name: compareVersionName, count: compareData\.rightCount \}\)/)
  assert.ok(compareOverlay.indexOf('className: "ns-compare-title"') < compareOverlay.indexOf('className: "ns-compare-options"'), 'the centered main comparison title should precede the shared options row')
  assert.match(compareOverlay, /className: "ns-compare-options", role: "group", "aria-label": t\("chapters\.compareOptions"\)/)
  assert.match(compareOverlay, /checked: compareIgnoreTrailing,\s*onChange: event => setCompareIgnoreTrailing\(event\.target\.checked\),/)
  assert.match(compareOverlay, /checked: compareTabsAsSpaces,\s*onChange: event => setCompareTabsAsSpaces\(event\.target\.checked\),/)
  assert.match(compareOverlay, /t\("chapters\.compareIgnoreTrailing"\)/)
  assert.match(compareOverlay, /t\("chapters\.compareTabsAsSpaces"\)/)
  assert.match(compareOverlay, /t\("chapters\.compareLeftTitle"\)/)
  assert.match(compareOverlay, /t\("chapters\.compareUndo", \{ count: compareHistory\.length \}\)/)
  assert.match(compareOverlay, /onClick: undoCompareChange/)
  assert.match(compareOverlay, /className: "ns-compare-scroll", tabIndex: 0/)
  assert.match(compareOverlay, /compareVisibleRows\.map\(row => \{/)
  assert.match(compareOverlay, /row\.kind === "fold"/)
  assert.match(compareOverlay, /t\("chapters\.compareFold", \{ count: row\.count \}\)/)
  assert.match(compareOverlay, /onClick: \(\) => expandCompareRun\(row\.runKey\)/)
  assert.match(compareOverlay, /h\(segment\.changed \? "mark" : "span",/)
  assert.match(compareOverlay, /t\("chapters\.compareMoveRightLine", \{ n: row\.rightNumber \}\)/)
  assert.match(compareOverlay, /t\(row\.kind === "modified" \? "chapters\.compareMoveReplaceHint" : "chapters\.compareMoveInsertHint"\)/)
  assert.match(compareOverlay, /onClick: \(\) => moveCompareRightLine\(row\)/)
  assert.doesNotMatch(compareOverlay, /deleteCompareLeftLine|chapters\.compareDeleteLeftLine|ns-compare-action-delete/)
  assert.doesNotMatch(chapters, /deleteCompareLeftLine|chapters\.compareDeleteLeftLine|chapters\.compareHint|ns-compare-action-delete/)
  assert.match(compareOverlay, /data-line-number": lineNumber === null \? "" : String\(lineNumber\)/)
  assert.match(compareOverlay, /className: "ns-compare-footer"[\s\S]*?t\("chapters\.exitCompare"\)[\s\S]*?t\("chapters\.saveCompareChanges"\)/)
  assert.match(compareOverlay, /onClick: saveCompareChanges/)
  assert.doesNotMatch(compareOverlay, /"aria-readonly": "true"/)

  assert.doesNotMatch(chapters, /chapters\.editorActions|toggleEditorActions|editorActionsMenu|clearMarkdownFormattingFromProse/)
  assert.doesNotMatch(chapters, /compareMode\s*\?\s*compareOverlay\(\)\s*:\s*h\(React\.Fragment, null,\s*saveIndicatorVisible \? saveStateIcon : null,/)
  assert.match(chapters, /className: "ns-prose-paper" \},\s*h\(React\.Fragment, null,\s*saveIndicatorVisible \? saveStateIcon : null,/)
  assert.match(chapters, /aiPanel\(\)\) : null,\s*compareMode \? compareOverlay\(\) : null\),/)

  // All three chapter regions stay underneath the overlay, visibly dimmed,
  // inert, and with key controls disabled for assistive technology.
  assert.match(chapters, /className: "ns-chapter-side" \+ \(compareMode \? " ns-compare-locked" : ""\),\s*ref: chapterSideRef, inert: compareMode \? "" : undefined,/)
  assert.match(chapters, /className: "ns-chapter-work" \+ \(compareMode \? " ns-compare-locked" : ""\),\s*inert: compareMode \? "" : undefined,/)
  assert.match(chapters, /className: "ns-chapter-versions" \+ \(compareMode \? " ns-compare-locked" : ""\),\s*"aria-label": t\("chapters\.versionsAndPrompt"\),\s*inert: compareMode \? "" : undefined,/)
  assert.equal((chapters.match(/inert: compareMode \? "" : undefined/g) || []).length, 3)
  assert.match(chapters, /"aria-disabled": compareMode \? "true" : undefined/)
  assert.match(chapters, /disabled: compareMode \|\| \(listLocked && !isSelected\)/)
  assert.match(chapters, /"aria-controls": "ns-volume-panel-" \+ volume\.id,\s*disabled: compareMode,/)
  assert.match(chapters, /"aria-pressed": showArchived, disabled: compareMode,/)
  assert.match(chapters, /disabled: compareMode,\s*onClick: \(\) => setCardTab\("versions"\)/)
  assert.match(chapters, /disabled: compareMode,\s*onClick: \(\) => setCardTab\("outline"\)/)
  assert.match(chapters, /placeholder: promptHint, disabled: archived \|\| !!runningJob \|\| compareMode/)
  assert.match(chapters, /id: "ns-target", value: targetWords, disabled: archived \|\| !!runningJob \|\| compareMode,/)
  assert.match(chapters, /disabled: archived \|\| compareMode, onChange: event => editOutline\(event\.target\.value\)/)
  assert.match(chapters, /const editorBusy = savingVersion \|\| versionBusy \|\| volumeBusy \|\| exporting !== null \|\| !!runningJob \|\| !!versionDialog \|\| !!volumeDialog \|\| compareMode;/)
  assert.match(chapters, /const versionActionsDisabled = archived \|\| autoSaving \|\| dirtyEditor \|\| savingVersion \|\| versionBusy \|\| volumeBusy \|\| exporting !== null \|\| !!runningJob \|\| !!versionDialog \|\| !!volumeDialog \|\| compareMode;/)

  assert.match(source, /\.ns-compare-locked \{ opacity: 0\.5; filter: grayscale\(0\.25\); user-select: none;/)
  assert.match(source, /\.ns-compare-locked button, \.ns-compare-locked input, \.ns-compare-locked textarea, \.ns-compare-locked select \{ cursor: not-allowed; \}/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*position: relative;/)
  assert.match(source, /\.ns-compare-overlay \{ position: absolute; inset: 0; z-index: 50;[^}]*background: color-mix\(in srgb, var\(--ns-bg\) 84%, transparent\);[^}]*backdrop-filter: blur\(5px\);/)
  assert.match(source, /\.ns-compare-panel \{[^}]*display: flex; flex-direction: column;[^}]*background: color-mix\(in srgb, var\(--ns-surface\) 92%, transparent\);/)
  assert.match(source, /\.ns-compare-scroll \{[^}]*overflow-y: auto;[^}]*display: flex; flex-direction: column;/)
  assert.match(source, /\.ns-compare-row \{[^}]*display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/)
  assert.match(source, /\.ns-compare-cell-same \{[^}]*opacity: 0\.55;/)
  assert.match(source, /\.ns-compare-cell-left \{ grid-template-columns: 32px minmax\(0, 1fr\); \}/)
  assert.match(source, /\.ns-compare-cell-right \{ grid-template-columns: 27px 32px minmax\(0, 1fr\); \}/)
  assert.match(source, /\.ns-compare-cell-delete\[data-side="left"\], \.ns-compare-cell-modified\[data-side="left"\] \{ border-color: color-mix\(in srgb, var\(--ns-success\) 36%, var\(--ns-border\)\); background: color-mix\(in srgb, var\(--ns-success\) 9%, var\(--ns-surface\)\); \}/)
  assert.match(source, /\.ns-compare-cell-insert\[data-side="right"\], \.ns-compare-cell-modified\[data-side="right"\] \{ border-color: color-mix\(in srgb, var\(--ns-danger\) 32%, var\(--ns-border\)\); background: color-mix\(in srgb, var\(--ns-danger\) 8%, var\(--ns-surface\)\); \}/)
  assert.match(source, /\.ns-compare-cell-left \.ns-compare-inline-changed \{ background: color-mix\(in srgb, var\(--ns-success\) 26%, transparent\);/)
  assert.match(source, /\.ns-compare-cell-right \.ns-compare-inline-changed \{ background: color-mix\(in srgb, var\(--ns-danger\) 28%, transparent\);/)
  assert.doesNotMatch(source, /\.ns-compare-hint\b|\.ns-compare-action-delete\b/)
  assert.match(source, /\.ns-compare-topbar \{ flex: none; display: grid; grid-template-columns: minmax\(0, 1fr\) auto minmax\(0, 1fr\);/)
  assert.match(source, /\.ns-compare-title \{[^}]*text-align: center;/)
  assert.match(source, /\.ns-compare-column-title \{[^}]*text-align: center;/)
  assert.doesNotMatch(source, /\.ns-compare-heading\b|\.ns-compare-meta\b|chapters\.compareLineCounts/)
  assert.match(source, /\.ns-compare-options \{[^}]*display: flex; flex-wrap: wrap;/)
  assert.match(source, /\.ns-compare-option \{[^}]*display: inline-flex; align-items: center;/)
  assert.match(source, /\.ns-compare-footer \{[^}]*justify-content: center;/)
  assert.doesNotMatch(source, /\.ns-compare-view\b|\.ns-compare-pair\b|\.ns-compare-line-prose\b|\.ns-compare-line-version\b/)
})

test('Myers line comparison normalizes newlines, aligns edits, folds long equal runs, and highlights inline changes', () => {
  const start = source.indexOf('function normalizeLineEndings(')
  const end = source.indexOf('function chapterGroupsForBook(', start)
  assert.ok(start > 0 && end > start)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext([
    source.slice(start, end),
    'globalThis.__buildCompareRows = buildCompareRows;',
    'globalThis.__foldCompareRows = foldCompareRows;',
  ].join('\n'), sandbox)
  const compare = sandbox.__buildCompareRows
  const fold = sandbox.__foldCompareRows

  const normalized = compare('甲\r\n乙\r\n丙', '甲\n乙\n丙')
  assert.equal(normalized.leftCount, 3)
  assert.equal(normalized.rightCount, 3)
  assert.equal(normalized.rows.map(row => row.kind).join(','), 'equal,equal,equal')
  assert.equal(normalized.rows.some(row => row.leftText.includes('\r') || row.rightText.includes('\r')), false)

  const deleted = compare('共同\n仅左\n锚点', '共同\n锚点')
  assert.equal(deleted.rows.map(row => row.kind).join(','), 'equal,delete,equal')
  assert.equal(deleted.rows.map(row => row.leftNumber).join(','), '1,2,3')
  assert.equal(deleted.rows.map(row => row.rightNumber).join(','), '1,,2')
  assert.equal(deleted.rows[1].leftText, '仅左')
  assert.equal(deleted.rows[1].rightText, null)

  const inserted = compare('共同\n锚点', '共同\n仅右\n锚点')
  assert.equal(inserted.rows.map(row => row.kind).join(','), 'equal,insert,equal')
  assert.equal(inserted.rows.map(row => row.leftNumber).join(','), '1,,2')
  assert.equal(inserted.rows.map(row => row.rightNumber).join(','), '1,2,3')
  assert.equal(inserted.rows[1].leftIndex, 1)
  assert.equal(inserted.rows[1].rightText, '仅右')

  const modified = compare('开头\nfox\n结尾', '开头\nfix\n结尾')
  assert.equal(modified.rows.map(row => row.kind).join(','), 'equal,modified,equal')
  const pair = modified.rows[1]
  assert.equal(pair.leftText, 'fox')
  assert.equal(pair.rightText, 'fix')
  assert.equal(JSON.stringify(pair.leftSegments), JSON.stringify([
    { text: 'f', changed: false },
    { text: 'o', changed: true },
    { text: 'x', changed: false },
  ]))
  assert.equal(JSON.stringify(pair.rightSegments), JSON.stringify([
    { text: 'f', changed: false },
    { text: 'i', changed: true },
    { text: 'x', changed: false },
  ]))

  assert.equal(compare('alpha  ', 'alpha').rows[0].kind, 'modified')
  const ignoredTrailing = compare('alpha  ', 'alpha', { ignoreTrailingWhitespace: true })
  assert.equal(ignoredTrailing.rows[0].kind, 'equal')
  assert.equal(ignoredTrailing.rows[0].leftText, 'alpha  ')
  assert.equal(ignoredTrailing.rows[0].leftDisplay, 'alpha')
  assert.equal(ignoredTrailing.rows[0].rightDisplay, 'alpha')
  assert.equal(compare('a\tb', 'a    b').rows[0].kind, 'modified')
  assert.equal(compare('a\tb', 'a    b', { tabsAsSpaces: true }).rows[0].kind, 'equal')

  const equalRun = compare('一\n二\n三\n四\n五', '一\n二\n三\n四\n五')
  const collapsed = fold(equalRun.rows, new Set())
  assert.equal(collapsed.length, 1)
  assert.equal(collapsed[0].kind, 'fold')
  assert.equal(collapsed[0].count, 5)
  assert.equal(collapsed[0].leftStart, 1)
  assert.equal(collapsed[0].leftEnd, 5)
  assert.equal(collapsed[0].rightStart, 1)
  assert.equal(collapsed[0].rightEnd, 5)
  assert.equal(fold(equalRun.rows, new Set([collapsed[0].runKey])).length, 5)
  assert.equal(fold(compare('一\n二\n三', '一\n二\n三').rows, new Set()).length, 3)
})

test('AI generation exposes a reference version, task mode, and a model selector beside Generate', () => {
  const start = source.indexOf('function Chapters(')
  const end = source.indexOf('function ExportPage(', start)
  assert.ok(start > 0 && end > start)
  const chapters = source.slice(start, end)
  const aiStart = chapters.indexOf('function aiPanel() {')
  const aiEnd = chapters.indexOf('\n      }', aiStart)
  assert.ok(aiStart > 0 && aiEnd > aiStart)
  const aiPanelSource = chapters.slice(aiStart, aiEnd)
  const appStart = source.indexOf('function NovelStudioPage(')
  const appEnd = source.indexOf('class StudioErrorBoundary', appStart)
  assert.ok(appStart > 0 && appEnd > appStart)
  const app = source.slice(appStart, appEnd)
  const strings = stringsFrom(source)

  assert.match(chapters, /const \[referenceVersionId, setReferenceVersionId\] = useState\(""\);/)
  assert.match(chapters, /const \[taskMode, setTaskMode\] = useState\("generate"\);/)
  assert.match(chapters, /const referenceVersion = referenceVersionId \? versions\.find\(item => item\.id === referenceVersionId\) \|\| null : null;/)
  assert.match(chapters, /const selectedReferenceVersionId = referenceVersion \? referenceVersion\.id : "";/)
  assert.match(chapters, /const polishUnavailable = taskMode === "polish" && !proseText\.trim\(\);/)
  assert.match(chapters, /const canGenerate = .*?!polishUnavailable\);/)
  assert.match(chapters, /else if \(selected && !archived && polishUnavailable\) notify\(t\("chapters\.polishEmpty"\), "error"\);/)
  assert.match(chapters, /: polishUnavailable \? t\("chapters\.polishEmpty"\) : undefined;/)
  assert.match(chapters, /useEffect\(\(\) => \{\s*if \(!referenceVersionId\) return;\s*if \(versions\.some\(item => item\.id === referenceVersionId\)\) return;\s*setReferenceVersionId\(""\);\s*\}, \[referenceVersionId, selectedKey, versions\]\);/)
  assert.match(chapters, /referenceVersionId: selectedReferenceVersionId \|\| null,\s*taskMode,/)
  assert.match(source, /referenceVersionId: params\.referenceVersionId \|\| null, taskMode: params\.taskMode \|\| "generate",/)

  assert.match(aiPanelSource, /id: "ns-reference-version", value: selectedReferenceVersionId,/)
  assert.match(aiPanelSource, /h\("option", \{ value: "" \}, t\("chapters\.referenceNone"\)\)/)
  assert.match(aiPanelSource, /versions\.map\(version => h\("option", \{ key: version\.id, value: version\.id \}, referenceOptionLabel\(version\)\)\)/)
  assert.match(aiPanelSource, /onChange: event => setReferenceVersionId\(event\.target\.value\)/)
  assert.match(aiPanelSource, /id: "ns-task-mode", value: taskMode,/)
  assert.match(aiPanelSource, /h\("option", \{ value: "generate" \}, t\("chapters\.taskGenerate"\)\)/)
  assert.match(aiPanelSource, /h\("option", \{ value: "polish" \}, t\("chapters\.taskPolish"\)\)/)
  assert.match(aiPanelSource, /onChange: event => setTaskMode\(event\.target\.value\)/)
  assert.ok(aiPanelSource.indexOf('className: "ns-ai-settings"') > 0 && aiPanelSource.indexOf('className: "ns-ai-settings"') < aiPanelSource.indexOf('id: "ns-focus"'), 'reference version and task mode should sit above the AI prompt input')
  assert.ok(aiPanelSource.indexOf('htmlFor: "ns-reference-version"') < aiPanelSource.indexOf('htmlFor: "ns-task-mode"'))

  const actionsStart = aiPanelSource.indexOf('className: "ns-ai-actions"')
  const targetAt = aiPanelSource.indexOf('className: "ns-ai-target"', actionsStart)
  const modelAt = aiPanelSource.indexOf('className: "ns-ai-model"', actionsStart)
  const generateAt = aiPanelSource.indexOf('className: "ns-ai-generate"', actionsStart)
  assert.ok(actionsStart > 0 && targetAt > actionsStart && modelAt > targetAt && generateAt > modelAt, 'the target, model, and Generate controls should be three direct siblings in that order')
  assert.doesNotMatch(aiPanelSource, /ns-ai-controls/)
  assert.match(aiPanelSource, /id: "ns-model", value: modelSelectValue,/)
  assert.match(aiPanelSource, /disabled: archived \|\| !!runningJob \|\| compareMode \|\| modelsLoading \|\| modelOptions\.length === 0,/)
  assert.match(aiPanelSource, /modelOptions\.map\(item => h\("option", \{ key: modelToken\(item\), value: modelToken\(item\) \}, modelOptionLabel\(item\)\)\)/)
  assert.match(aiPanelSource, /h\("option", \{ value: "" \}, modelsLoading \? t\("model\.loading"\) : t\("model\.none"\)\)/)
  assert.match(aiPanelSource, /const next = modelOptions\.find\(item => modelToken\(item\) === event\.target\.value\);\s*if \(next && typeof onChooseModel === "function"\) onChooseModel\(next\);/)
  const labelStart = source.indexOf('function modelOptionLabel(')
  const labelEnd = source.indexOf('function errorText(', labelStart)
  assert.ok(labelStart > 0 && labelEnd > labelStart)
  const modelLabelSource = source.slice(labelStart, labelEnd)
  assert.match(modelLabelSource, /return model\.name \|\| model\.model \|\| "";/)
  assert.doesNotMatch(modelLabelSource, /providerName|provider\)|join\(" · "\)/)

  assert.match(chapters, /chosenModel, onChooseModel, onAddChapter/)
  assert.match(app, /const selectedModel = useMemo\(\(\) => \{[\s\S]*?if \(models\.default && modelList\.some\(item => item\.provider === models\.default\.provider && item\.model === models\.default\.model\)\) return models\.default;\s*return null;/)
  assert.match(app, /const chooseModel = useCallback\(model => \{[\s\S]*?storageSet\(MODEL_KEY, token\);/)
  assert.match(app, /chosenModel: selectedModel, onChooseModel: chooseModel,/)
  assert.match(source, /\.ns-ai-settings \{ flex: none; display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\); align-items: start; gap: 8px 10px; margin-bottom: 10px; \}/)
  assert.match(source, /\.ns-ai-setting \{ display: flex; flex-direction: column; align-items: stretch; gap: 4px; min-width: 0; \}/)
  assert.match(source, /\.ns-ai-setting-label \{[^}]*white-space: nowrap;/)
  assert.match(source, /\.ns-ai-setting \.ns-select-wrap \{ flex: none; width: 100%; min-width: 0; \}/)
  assert.ok(aiPanelSource.indexOf('className: "ns-ai-settings"') < aiPanelSource.indexOf('htmlFor: "ns-reference-version"') && aiPanelSource.indexOf('htmlFor: "ns-reference-version"') < aiPanelSource.indexOf('htmlFor: "ns-task-mode"'), 'reference version and task mode should be two settings in one shared row')
  assert.equal(strings['chapters.referenceVersion'][0], '参考版本')
  assert.equal(strings['chapters.referenceNone'][0], '无')
  assert.equal(strings['chapters.taskGenerate'][0], '生成新正文')
  assert.equal(strings['chapters.taskPolish'][0], '润色/优化节奏')
  assert.equal(strings['chapters.model'][0], '模型')
})

test('malformed AI output stays in a raw preview until retry or explicit use-full', () => {
  const start = source.indexOf('function Chapters(')
  const end = source.indexOf('function ExportPage(', start)
  assert.ok(start > 0 && end > start)
  const chapters = source.slice(start, end)
  const aiStart = chapters.indexOf('function aiPanel() {')
  const aiEnd = chapters.indexOf('\n      }', aiStart)
  const aiPanelSource = chapters.slice(aiStart, aiEnd)
  const appStart = source.indexOf('function NovelStudioPage(')
  const appEnd = source.indexOf('class StudioErrorBoundary', appStart)
  const app = source.slice(appStart, appEnd)
  const strings = stringsFrom(source)

  assert.match(chapters, /const jobError = job && !job\.running && job\.error \? job\.error : "";/)
  assert.match(chapters, /const rawPreview = job && !job\.running && job\.rawContent \? String\(job\.rawContent\) : "";/)
  assert.match(aiPanelSource, /rawPreview \? h\("div", \{\s*className: "ns-gen-format", role: "region", "aria-label": t\("chapters\.rawPreviewTitle"\),/)
  assert.match(aiPanelSource, /className: "ns-gen-raw-preview", tabIndex: 0, "aria-label": t\("chapters\.rawPreviewTitle"\),\s*\}, rawPreview\)/)
  assert.match(aiPanelSource, /t\("chapters\.rawPreviewHint"\)/)
  assert.match(aiPanelSource, /onClick: requestGeneration,\s*\}, t\("chapters\.retryGeneration"\)\)/)
  assert.match(aiPanelSource, /onClick: \(\) => void saveRawGeneration\(\),\s*\}, t\("chapters\.useRawGeneration"\)\)/)
  assert.match(chapters, /async function saveRawGeneration\(\) \{[\s\S]*?apiRequest\("\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ "\/ai-raw-content", \{[\s\S]*?content: rawPreview,[\s\S]*?focus: request\.focus \|\| "",\s*provider: request\.provider \|\| "",\s*model: request\.model \|\| "",/)
  assert.match(app, /if \(result && result\.formatError\) \{\s*if \(GENERATION_JOBS\.get\(chapterId\) === job\) \{\s*job\.running = false;\s*job\.error = result\.formatError\.message;\s*job\.formatError = result\.formatError;\s*job\.rawContent = result\.rawContent;\s*notifyGenerationListeners\(\);\s*\}\s*notify\(result\.formatError\.message, "error"\);\s*return result;\s*\}/)
  assert.match(source, /\.ns-gen-format \{ display: flex; flex-direction: column; gap: 8px;[^}]*border: 1px solid var\(--ns-border-strong\);/)
  assert.match(source, /\.ns-gen-raw-preview \{[^}]*max-height: 190px;[^}]*overflow: auto;[^}]*white-space: pre-wrap;/)
  assert.equal(strings['chapters.rawPreviewTitle'][0], '原始返回预览（尚未保存为版本）')
  assert.equal(strings['chapters.retryGeneration'][0], '重试生成')
  assert.equal(strings['chapters.useRawGeneration'][0], '使用全文')
  assert.equal(strings['toast.rawAiVersionSaved'][0], '已将完整原始返回保存为 AI 版本。')
})

test('chapter UI keeps prose independent, edits saved versions, and adds autosaved chapter outline tabs', () => {
  assert.match(source, /const AUTOSAVE_DELAY = 1500;/)
  const start = source.indexOf('function Chapters(')
  const end = source.indexOf('function ExportPage(', start)
  assert.ok(start > 0 && end > start)
  const chapters = source.slice(start, end)

  assert.doesNotMatch(chapters, /ns-chapter-tab|ns-subtabs|ns-subtab|setView|view ===/)
  assert.doesNotMatch(chapters, /ns-work-title|ns-work-heading|ns-work-meta/)
  assert.match(chapters, /const selectedVersion = selectedVersionId \? versions\.find\(item => item\.id === selectedVersionId\) \|\| null : null;/)
  assert.match(chapters, /const draftKind = editorDraftKind\(selectedVersion \? selectedVersion\.id : null\);/)
  assert.match(chapters, /const pendingDraft = pending && pending\.targetKey === draftKind \? pending : null;/)
  assert.match(chapters, /const editorServerText = selectedVersion \? String\(selectedVersion\.content \|\| ""\) : proseText;/)
  assert.match(chapters, /const proseValue = !selectedVersion && pendingDraft \? pendingDraft\.text : proseText;/)
  assert.match(chapters, /const displayText = pendingDraft \? pendingDraft\.text : editorServerText;/)
  assert.match(chapters, /const dirtyEditor = !!pendingDraft && pendingDraft\.text !== editorServerText;/)
  assert.match(chapters, /const \[selectedVersionId, setSelectedVersionId\] = useState\(null\);/)
  assert.match(chapters, /useEffect\(\(\) => \{\s*selectedVersionIdRef\.current = null;\s*setSelectedVersionId\(null\);\s*\}, \[selectedKey\]\);/)
  assert.match(chapters, /className: "ns-version-card ns-version-card-prose" \+ \(isActive \? " ns-version-card-current" : ""\)/)
  assert.match(chapters, /className: "ns-version-card" \+ \(isActive \? " ns-version-card-current" : ""\)/)
  assert.match(chapters, /"aria-current": isActive \? "true" : undefined/)
  assert.doesNotMatch(chapters, /ns-chapter-side-title-row|className: "ns-chapter-menu"/)
  assert.match(chapters, /isSelected \? h\("span", \{ className: "ns-chapter-item-menu", ref: chapterMenuTriggerRef \}/)
  assert.match(chapters, /function chapterActionsMenu\(\)/)
  assert.match(chapters, /id: "ns-chapter-actions-menu", className: "ns-chapter-menu-panel", role: "menu"/)
  assert.match(chapters, /style: \{ top: chapterMenuPosition\.top, left: chapterMenuPosition\.left, right: "auto" \}/)
  assert.match(chapters, /label: t\("chapters\.moreActions"\), icon: "more", size: "sm"/)
  assert.match(source, /"chapters\.edit": \["编辑章节", "Edit chapter"\]/)
  assert.match(source, /\.ns-chapter-item-menu \.ns-btn \{ background: color-mix\(in srgb, var\(--ns-surface\) 55%, transparent\); \}/)
  assert.match(chapters, /"aria-haspopup": "menu", "aria-expanded": chapterMenuOpen/)
  assert.match(chapters, /chapterActionsMenu\(\)\),\s*selected \? h\("section", \{\s*className: "ns-chapter-work" \+ \(compareMode \? " ns-compare-locked" : ""\),/)
  assert.match(chapters, /role: "menuitem", className: "ns-menu-item"/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); onEditChapter\(selected\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("docx"\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("pdf"\); \}/)
  assert.match(chapters, /onClick: \(\) => \{ setChapterMenuOpen\(false\); void exportChapter\("md"\); \}/)
  assert.match(chapters, /t\("chapters\.exportMarkdown"\)/)
  assert.doesNotMatch(chapters, /ns-work-toolbar|ns-work-actions/)
  assert.match(chapters, /className: "ns-version-card-top"/)
  assert.doesNotMatch(chapters, /ns-version-excerpt\b/)
  assert.match(chapters, /className: "ns-version-meta-row"/)
  assert.match(chapters, /className: "ns-version-modified" \}, modifiedTimeLabel\(proseUpdatedAt\)\)/)
  assert.match(chapters, /className: "ns-version-words" \}, t\("common\.words", \{ count: countChars\(versionContent\) \}\)\)/)
  assert.match(chapters, /h\("div", \{ className: "ns-version-list" \}, proseCard\(\), versions\.map\(versionCard\)\)/)
  assert.match(chapters, /className: "ns-version-pane-body" \+ \(versions\.length === 0 \? " ns-version-pane-body-empty" : ""\)/)
  assert.match(chapters, /className: "ns-version-tabs", role: "tablist", "aria-label": t\("chapters\.versionTabs"\)/)
  assert.match(chapters, /className: "ns-version-tab", "aria-selected": cardTab === "versions"/)
  assert.match(chapters, /id: "ns-version-tab-outline"/)
  assert.match(chapters, /"aria-selected": cardTab === "outline"/)
  assert.match(chapters, /onClick: \(\) => setCardTab\("outline"\)/)
  assert.match(chapters, /const \[cardTab, setCardTab\] = useState\("versions"\);/)
  assert.match(chapters, /className: "ns-version-tab", "aria-selected": cardTab === "versions"[\s\S]*?t\("chapters\.versions"\)[\s\S]*?id: "ns-version-tab-outline"[\s\S]*?t\("chapters\.chapterOutline"\)/)
  assert.match(chapters, /className: "ns-outline-editor", "aria-label": t\("chapters\.chapterOutline"\)/)
  assert.match(chapters, /placeholder: t\("chapters\.chapterOutlinePlaceholder"\)/)
  assert.match(chapters, /onChange: event => editOutline\(event\.target\.value\)/)
  assert.match(chapters, /const outlineDirty = !!outlinePending && outlinePending\.text !== outlineText;/)
  assert.match(source, /\.ns-outline-panel \.ns-outline-editor \{[^}]*width: 100%; flex: 1 1 auto; min-height: 220px; resize: none;/)
  assert.doesNotMatch(chapters, /ns-version-pane-(?:head|title)\b/)
  assert.match(chapters, /versions\.length === 0\s*\? h\("div", \{ className: "ns-empty ns-version-empty" \},\s*h\("div", \{ className: "ns-version-empty-content" \},/)
  assert.match(chapters, /h\("p", \{ className: "ns-version-empty-text" \}, t\("chapters\.emptyVersions"\)\)/)
  assert.match(source, /\.ns-chapter-versions \.ns-version-pane-body-empty \{ display: flex; flex-direction: column; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-empty\.ns-version-empty \{ flex: 1 1 auto; display: flex; align-items: center; justify-content: center; margin-top: 20px; padding: 24px 12px; border: 0; border-radius: 14px; background: transparent; text-align: center; \}/)
  assert.match(source, /\.ns-version-empty-content \{[^}]*animation: ns-version-empty-in 520ms ease-out 180ms both;/)
  assert.match(source, /@keyframes ns-version-empty-in \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/)
  assert.match(chapters, /h\("span", \{ className: "ns-version-match" \}, t\("chapters\.versionMatchesProse"\)\)/)
  const proseCardStart = chapters.indexOf('function proseCard()')
  const proseCard = chapters.slice(proseCardStart, chapters.indexOf('function versionCard(', proseCardStart))
  assert.match(proseCard, /h\("span", \{ className: "ns-version-name" \}, t\("chapters\.prose"\)\)/)
  assert.match(proseCard, /onClick: \(\) => selectVersionForEditing\(null\)/)
  assert.match(proseCard, /className: "ns-version-meta-row"/)
  assert.match(proseCard, /modifiedTimeLabel\(proseUpdatedAt\)/)
  assert.match(proseCard, /t\("common\.words", \{ count: countChars\(proseValue\) \}\)/)
  assert.match(proseCard, /className: "ns-version-actions ns-version-prose-actions"/)
  assert.match(proseCard, /label: t\("chapters\.saveVersion"\), icon: "save", size: "sm", tone: "primary"/)
  assert.match(proseCard, /disabled: !canSaveVersion, title: saveVersionTitle \|\| t\("chapters\.saveVersion"\)/)
  assert.match(proseCard, /onClick: requestSaveVersion/)
  assert.doesNotMatch(chapters, /ns-version-(?:head|heading|details)\b|ns-version-meta(?!-row)\b|ns-version-preview\b/)
  const versionCardStart = chapters.indexOf('function versionCard(')
  const versionCard = chapters.slice(versionCardStart, chapters.indexOf('function toggleVolume(', versionCardStart))
  assert.match(versionCard, /className: "ns-version-card-select ns-version-card-select-overlay"/)
  assert.match(versionCard, /onClick: \(\) => selectVersionForEditing\(version\.id\)/)
  assert.match(versionCard, /"aria-label": t\("chapters\.editVersionContent"\) \+ " · " \+ displayName/)
  assert.match(versionCard, /const versionContent = isActive && pendingDraft \? pendingDraft\.text : version\.content;/)
  assert.match(versionCard, /const matchesProse = versionContent === proseValue;/)
  assert.match(versionCard, /modifiedTimeLabel\(version\.updatedAt \|\| version\.createdAt\)/)
  assert.match(versionCard, /className: "ns-version-match"/)
  assert.match(versionCard, /label: t\("chapters\.useVersion"\), icon: "check", size: "sm", tone: "primary"/)
  assert.match(versionCard, /onClick: \(\) => requestUseVersion\(version\)/)
  assert.match(chapters, /function selectVersionForEditing\(versionId\)/)
  assert.match(chapters, /if \(version\.content === proseValue\) \{\s*notify\(t\("chapters\.versionMatchesProseToast"\), "success"\);/)
  assert.match(chapters, /setVersionDialog\(\{ kind: "use", version \}\);/)
  assert.match(chapters, /const canSaveProseVersion = !archived/)
  assert.match(chapters, /const canSaveVersion = canSaveProseVersion && !versionDialog && !volumeDialog;/)
  assert.match(chapters, /function requestSaveVersion\(\)/)
  assert.match(chapters, /setVersionDialog\(\{ kind: "save" \}\);/)
  assert.match(chapters, /versionDialog\.kind === "save"/)
  assert.match(chapters, /t\("chapters\.saveVersionConfirm"\)/)
  assert.match(chapters, /setVersionDialog\(current => current && current\.kind === "save" \? null : current\);/)
  assert.match(chapters, /if \(mountedRef\.current && selectedIdRef\.current === chapterId\) \{\s*setSelectedVersionId\(null\);/)
  assert.match(versionCard, /h\("span", \{ className: "ns-version-title-group" \},\s*h\("span", \{ className: "ns-version-name", title: displayName \}, displayName\),\s*h\(IconButton, \{\s*label: t\("chapters\.renameVersion"\), icon: "edit", size: "sm",\s*className: "ns-version-title-edit", disabled: versionActionsDisabled,/)
  assert.match(versionCard, /label: t\("chapters\.deleteVersion"\), icon: "trash", size: "sm",/)
  const versionActionsAt = versionCard.indexOf('className: "ns-version-actions"')
  assert.ok(versionActionsAt > versionCard.indexOf('className: "ns-version-title-group"'))
  assert.doesNotMatch(versionCard.slice(versionActionsAt), /chapters\.renameVersion/, 'the rename icon should be next to the title, not in the trailing action group')
  assert.doesNotMatch(versionCard, /tone: "ghost"/)
  assert.match(source, /\.ns-version-card:hover \{ border-color: transparent; background: color-mix\(in srgb, var\(--ns-surface-2\) 82%, var\(--ns-text\) 8%\); \}/)
  assert.match(source, /\.ns-version-card-select \{[^}]*border: 0;[^}]*cursor: pointer;/)
  assert.match(source, /\.ns-version-card-select-overlay \{ position: absolute; inset: 0; z-index: 1; width: auto; padding: 0; \}/)
  assert.match(source, /\.ns-version-card-content \{[^}]*pointer-events: none;/)
  assert.match(source, /\.ns-version-title-edit \{ flex: none; pointer-events: auto; width: 24px; height: 24px; min-height: 24px; \}/)
  assert.match(source, /\.ns-version-actions \{ position: absolute; top: 8px; right: 9px; z-index: 3;/)
  assert.doesNotMatch(chapters, /大纲|草稿|outlineVersion|selectedOutline/u)
  assert.doesNotMatch(chapters, /autosave: true/)
  assert.match(chapters, /body: \{ content: text \}/)
  assert.match(chapters, /const target = versionId\s*\? "\/versions\/" \+ encodeURIComponent\(versionId\) \+ "\/autosave"\s*: "\/prose";/)
  assert.match(chapters, /apiRequest\("\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ target, \{/)
  assert.match(chapters, /"\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ "\/content"/)
  assert.match(chapters, /t\("chapters\.saveVersion"\)/)
  assert.match(chapters, /"\/versions\/" \+ encodeURIComponent\(version\.id\) \+ "\/rename"/)
  assert.match(chapters, /"\/versions\/" \+ encodeURIComponent\(version\.id\) \+ "\/delete"/)
  assert.match(chapters, /t\("chapters\.renameVersion"\)/)
  assert.match(chapters, /t\("chapters\.deleteVersion"\)/)
  assert.match(chapters, /t\("chapters\.useVersion"\)/)
  assert.match(chapters, /const result = await onGenerate\(chapterId, \{/)
  assert.match(chapters, /setSelectedVersionId\(result\.version\.id\)/)
  assert.doesNotMatch(chapters, /generationConfirm|generateConfirm/)
  assert.match(chapters, /async function autoSaveEditor\(chapterId, text, versionId = null\)/)
  assert.match(chapters, /const targetKey = editorDraftKind\(versionId\);\s*const rawText = text;\s*text = cleanEditorTextForSave\(chapterId, targetKey, text\);/)
  assert.match(chapters, /setPending\(current => current && current\.targetKey === targetKey && current\.text === rawText/)
  assert.match(chapters, /const text = cleanEditorTextForSave\(chapterId, kind, draft\.text\);/)
  assert.match(chapters, /if \(!current \|\| current\.text === text\) writeDraft\(chapterId, kind, null\);/)
  assert.match(chapters, /async function autoSaveOutline\(chapterId, text\)/)
  assert.match(chapters, /apiRequest\("\/chapters\/" \+ encodeURIComponent\(chapterId\) \+ "\/chapter-outline"/)
  assert.match(chapters, /async function autoSaveOutline\(chapterId, text\) \{[\s\S]*?if \(outlinePromiseRef\.current\) return outlinePromiseRef\.current\.promise;/)
  assert.match(chapters, /if \(outlinePromiseRef\.current\) await outlinePromiseRef\.current\.promise;\s*const outlineDraft = readDraft\(leaving, "outline"\);/)
  assert.match(chapters, /if \(!dirtyEditor && !outlineDirty\) return undefined;/)
  assert.match(chapters, /const targetKey = editorDraftKind\(versionId\);/)
  assert.match(chapters, /autoSaveEditor\(selected\.id, text, selectedVersion \? selectedVersion\.id : null\)/)
  assert.match(chapters, /writeDraft\(selected\.id, draftKind, next\)/)
  assert.match(chapters, /readDraft\(leaving, editorDraftKind\(leavingVersionId\)\)/)
  assert.match(chapters, /setAutoSaveStatus\(\{ chapterId, targetKey, status: "saving"/)
  assert.match(chapters, /selectedVersionIdRef\.current === versionId/)
  assert.doesNotMatch(chapters, /autoSaveProse|previewingVersion|ns-preview-state|chapters\.versionPreview/)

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
  assert.ok(rail.indexOf('proseCard()') < rail.indexOf('versions.map(versionCard)'), 'the prose option should come before saved versions')
  assert.ok(rail.indexOf('aiPanel()') > rail.indexOf('versions.map(versionCard)'), 'the prompt panel should follow the version list in the right rail')
  assert.doesNotMatch(chapters, /ns-work-title|ns-work-heading|ns-work-meta|ns-subtabs|ns-subtab/)
  assert.doesNotMatch(chapters, /ns-chapter-meta/)
  assert.doesNotMatch(source, /\.ns-chapter-meta\b/)
  assert.doesNotMatch(chapters, /chapters\.versionCount/)
  assert.doesNotMatch(chapters, /h\("span", null, t\("chapters\.versionCount", \{ count: versions\.length \}\)\)/)
  assert.doesNotMatch(chapters, /ns-editor-head|ns-editor-badges|ns-editor-note|ns-prose-actions|autoBadge/)
  assert.doesNotMatch(chapters, /chapters\.autoSaveNote/)
  assert.match(chapters, /className: "ns-save-state ns-save-state-" \+ saveState/)
  assert.doesNotMatch(chapters, /ns-editor-count/)
  assert.match(chapters, /const \[saveIndicatorVisible, setSaveIndicatorVisible\] = useState\(false\);/)
  assert.match(chapters, /if \(!saveIndicatorVisible \|\| dirtyEditor \|\| autoSaving\) return undefined;/)
  assert.match(chapters, /saveIndicatorTimerRef\.current = timer;/)
  assert.match(chapters, /setSaveIndicatorVisible\(true\);/)
  assert.match(chapters, /setSaveIndicatorVisible\(false\);/)
  assert.match(chapters, /SAVE_INDICATOR_HIDE_DELAY/)
  assert.match(chapters, /mountedRef\.current = false;[\s\S]*?window\.clearTimeout\(saveIndicatorTimerRef\.current\);/)
  assert.doesNotMatch(chapters, /ns-editor-save\b|ns-editor-save-btn/)
  assert.doesNotMatch(chapters, /ns-editor-actions|ns-editor-menu-panel|editorActionsOpen|editorActionsRef|canUseEditorActions|editorActionsTitle|toggleEditorActions|clearMarkdownFormattingFromProse/)
  assert.doesNotMatch(chapters, /chapters\.editorActions|chapters\.clearMarkdown|toast\.markdownCleared|toast\.markdownNone/)
  assert.match(chapters, /h\("div", \{ className: "ns-prose-paper" \},\s*h\(React\.Fragment, null,\s*saveIndicatorVisible \? saveStateIcon : null,/)
  assert.doesNotMatch(chapters, /countChars\(displayText\)/)
  assert.match(chapters, /"aria-label": selectedVersion \? t\("chapters\.editVersionContent"\) : t\("chapters\.prose"\),\s*value: displayText,/)
  assert.doesNotMatch(chapters, /readOnly: previewingVersion|ns-preview-state|chapters\.versionPreview/)
  assert.doesNotMatch(chapters, /h\("label"[^\n]*"ns-focus"/, 'the AI prompt should not have a visible label')
  assert.match(chapters, /"aria-label": t\("chapters\.focus"\)/)
  assert.doesNotMatch(chapters, /"ns-prose-shell"/)
  assert.match(chapters, /"ns-prose-paper"/)
  assert.doesNotMatch(source, /\.ns-prose-shell\b/)
  assert.match(source, /\.ns-editor\.ns-editor-prose \{/)
  assert.match(source, /\.ns-editor\.ns-editor-prose \{[^}]*line-height: 1\.75;/)
  assert.match(source, /\.ns-editor\.ns-editor-prose \{[^}]*color: color-mix\(in srgb, var\(--ns-text\) 90%, var\(--ns-surface\)\);/)
  assert.doesNotMatch(source, /\.ns-editor\.ns-editor-prose:focus-visible/)
  assert.match(source, /\.ns-prose-paper \{[^}]*max-width: 900px;[^}]*margin: 0 auto;/)
  assert.match(source, /\.ns-prose-paper \{[^}]*border: 0;[^}]*border-radius: 15px;[^}]*background: var\(--ns-surface\);[^}]*box-shadow: none;/)
  assert.doesNotMatch(source, /\.ns-prose-paper::before/)
  assert.match(source, /\.ns-ai-panel \{[^}]*max-width: 900px;[^}]*margin: 0 auto;/)
  assert.match(source, /\.ns-ai-panel \{[^}]*border: 0;/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-panel \{[^}]*flex: 1 1 0;[^}]*min-height: 0;[^}]*display: flex;[^}]*flex-direction: column;[^}]*overflow-y: auto;[^}]*max-width: none;[^}]*margin: 0;/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-prompt \{ flex: 1 1 0; min-height: 226px; \}/)
  assert.match(source, /\.ns-ai-actions \{ display: grid; grid-template-columns: minmax\(72px, 84px\) minmax\(0, 1fr\) minmax\(0, 1fr\); align-items: center; gap: 9px; margin-top: 12px; \}/)
  assert.match(source, /\.ns-ai-target, \.ns-ai-model \{ width: 100%; min-width: 0; \}/)
  assert.match(source, /\.ns-ai-target \.ns-select-wrap, \.ns-ai-model \.ns-select-wrap \{ width: 100%; min-width: 0; \}/)
  assert.match(source, /\.ns-ai-actions \.ns-ai-generate \{ width: 100%; min-width: 0; \}/)
  assert.match(source, /\.ns-ai-spinner \{[^}]*animation: ns-spin 800ms linear infinite;/)
  assert.match(source, /\.ns-ai-generate-running:disabled \{ opacity: 1; cursor: progress; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-actions \{ flex: none; align-items: center; gap: 9px; margin-top: 12px; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-actions \.ns-select \{ min-height: 34px; padding-top: 4px; padding-bottom: 4px; font-size: 12px; \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-actions \.ns-btn\.ns-ai-generate \{ width: 100%; min-width: 0; padding-left: 8px; padding-right: 8px; background: var\(--ns-accent\); color: var\(--ns-surface\); \}/)
  assert.match(source, /\.ns-chapter-versions \.ns-ai-actions \.ns-btn\.ns-ai-generate:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--ns-accent\) 86%, var\(--ns-text\)\); color: var\(--ns-surface\); \}/)
  assert.match(chapters, /tone: "primary", icon: runningJob \? undefined : "sparkles",\s*className: "ns-ai-generate" \+ \(runningJob \? " ns-ai-generate-running" : ""\),\s*"aria-busy": runningJob \? "true" : undefined,/)
  assert.match(chapters, /runningJob\s*\? h\(React\.Fragment, null, h\("span", \{ className: "ns-ai-spinner", "aria-hidden": "true" \}\), t\("chapters\.generateContent"\)\)/)
  assert.match(chapters, /className: "ns-ai-target"[\s\S]*?className: "ns-ai-model"[\s\S]*?className: "ns-ai-generate"/)
  assert.doesNotMatch(chapters, /ns-ai-controls/)
  assert.doesNotMatch(chapters, /ns-gen-progress|ns-progress-|versionBlockNote|elapsedSeconds|setClock|const \[clock|chapters\.generatingContent|chapters\.generationSlow|chapters\.elapsed|chapters\.runningBadge|isRunning/)
  assert.doesNotMatch(source, /\.ns-gen-progress\b|\.ns-progress-head\b|\.ns-progress-time\b|\.ns-progress-track\b|\.ns-progress-bar\b|\.ns-progress-note\b|@keyframes ns-slide\b/)
  assert.match(source, /"chapters\.generateContent": \["生成", "Generate"\]/)
  assert.match(chapters, /const promptHint = chapterPromptHint\(t, metrics\);/)
  assert.match(chapters, /placeholder: promptHint, disabled: archived \|\| !!runningJob/)
  assert.doesNotMatch(chapters, /ns-ai-context|ns-ai-sub/)
  assert.doesNotMatch(chapters, /h\("label", \{ className: "ns-gen-label", htmlFor: "ns-target" \}, t\("chapters\.targetWords"\)\)/)
  assert.match(chapters, /"aria-label": t\("chapters\.targetWords"\)/)
  assert.match(source, /\.ns-chapter-side-actions \{ display: flex; flex-wrap: nowrap; gap: 6px; \}/)
  assert.match(source, /\.ns-chapter-side-actions > \.ns-btn \{ flex: 1 1 0; min-width: 0; \}/)
  assert.match(chapters, /h\(Button, \{ size: "sm", icon: "volume", onClick: \(\) => openVolumeDialog\("create"\), disabled: actionsBusy \}, t\("chapters\.addVolume"\)\)/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*grid-template-areas: "side work rail";/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*grid-template-columns: 290px minmax\(0, 1fr\) minmax\(330px, 370px\);/)
  assert.match(source, /\.ns-chapter-layout \{[^}]*--ns-chapter-pane-height: calc\(100vh - 90px\);[^}]*align-items: stretch;/)
  assert.match(source, /@media \(max-width: 1260px\) \{\s*\.ns-chapter-layout \{ grid-template-columns: 270px minmax\(0, 1fr\) minmax\(310px, 350px\); \}/)
  assert.match(source, /@media \(max-width: 1020px\) \{[\s\S]*?\.ns-scroll-chapter \{ overflow-y: auto; \}[\s\S]*?\.ns-chapter-layout \{ grid-template-columns: 290px minmax\(0, 1fr\); grid-template-areas: "side work" "rail rail"; \}/)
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
  assert.doesNotMatch(source, /\.ns-preview-state\b/)
  assert.doesNotMatch(source, /\.ns-editor-count\b/)
  assert.doesNotMatch(source, /\.ns-editor-save\b/)
  assert.doesNotMatch(source, /\.ns-editor-actions\b|\.ns-editor-menu-panel\b/)
  assert.match(source, /\.ns-version-card-top \{[^}]*display: flex;[^}]*align-items: center;/)
  assert.match(source, /\.ns-version-card-top \{[^}]*padding-right: 104px;/)
  assert.match(source, /\.ns-version-card-prose \.ns-version-card-top \{ padding-right: 36px; \}/)
  assert.match(source, /\.ns-version-meta-row \{[^}]*display: flex;[^}]*align-items: baseline;[^}]*gap: 6px;[^}]*margin-top: 7px;/)
  assert.match(source, /\.ns-version-modified \{[^}]*min-width: 0;[^}]*flex: 1;[^}]*white-space: nowrap; overflow: hidden; text-overflow: ellipsis;/)
  assert.match(source, /\.ns-version-words \{[^}]*flex: none;[^}]*font-variant-numeric: tabular-nums;/)
  assert.match(source, /\.ns-version-match \{[^}]*display: inline-flex;[^}]*background: color-mix\(in srgb, var\(--ns-accent-soft\) 78%, var\(--ns-surface\)\);/)
  assert.match(source, /\.ns-version-actions \{ position: absolute; top: 8px; right: 9px; z-index: 3; display: flex; flex: none; align-items: center; gap: 7px; \}/)
  assert.match(source, /\.ns-chapter-item-wrap \{ position: relative; \}/)
  assert.match(source, /\.ns-chapter-item-wrap-selected \.ns-chapter-item \{ padding-right: 38px; \}/)
  assert.match(source, /\.ns-chapter-item-menu \{ position: absolute; top: 50%; right: 5px; z-index: 2; display: inline-flex; transform: translateY\(-50%\); \}/)
  assert.match(source, /\.ns-content \{[^}]*max-width: none;[^}]*padding: 0;/)
  assert.match(source, /\.ns-page-transition \{[^}]*padding: 16px var\(--ns-page-gutter\) 48px;/)

  assert.doesNotMatch(chapters, /大纲|草稿|outlineVersions|selectedOutlineVersionId|generate-outline/u)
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
  assert.match(chapters, /const nextVolumeOrder = Math\.max\(0, \.\.\.volumesForBook\.map\(volume => Number\(volume\.order\) \|\| 0\)\) \+ 1;/)
  assert.match(chapters, /volumeDialog\.kind === "create"\s*\? h\("div", \{ className: "ns-field" \},\s*h\("label", \{ className: "ns-field-label", htmlFor: "ns-volume-order" \}, t\("field\.volumeOrder"\)\),/)
  assert.match(chapters, /id: "ns-volume-order", className: "ns-input", type: "number", value: nextVolumeOrder,\s*readOnly: true, "aria-readonly": "true"/)
  assert.match(chapters, /t\("field\.volumeOrderHint"\)/)
  assert.match(source, /onAddChapter: volumeId => openModal\("chapter", null, volumeId \? \{ volumeId \} : null\)/)
  assert.doesNotMatch(chapters, /h\(PageHead, \{\s*title: t\("chapters\.title"\)/)
  assert.match(source, /\{ key: "volumeId", labelKey: "field\.volume", type: "select", required: true/)
})

test('chapter and volume labels use Arabic ordinals while sorting by stored order', () => {
  const strings = stringsFrom(source)
  assert.equal(strings['chapters.chapterNo'][0], '第{n}章')
  assert.equal(strings['chapters.chapterNo'][1], 'Chapter {n}')
  assert.equal(strings['chapters.volumeNumber'][0], '第{n}卷')
  assert.equal(strings['chapters.volumeNumber'][1], 'Volume {n}')
  assert.equal(strings['field.volumeOrder'][0], '卷序号')
  assert.equal(strings['field.volumeOrder'][1], 'Volume number')
  assert.equal(strings['field.volumeOrderHint'][0], '自动按现有最大卷序号递增，不能修改。')
  assert.equal(strings['chapters.volumeNamePlaceholder'][0], '例如：初入宗门')

  const helperStart = source.indexOf('const VOLUME_ORDINAL_PREFIX')
  const helperEnd = source.indexOf('function chapterGroupsForBook(', helperStart)
  assert.ok(helperStart > 0 && helperEnd > helperStart)
  const sandbox = {
    t: (key, values) => strings[key][0].replace('{n}', String(values.n)),
  }
  vm.createContext(sandbox)
  vm.runInContext(source.slice(helperStart, helperEnd) + '\nglobalThis.__volumeDisplayTitle = volumeDisplayTitle;\nglobalThis.__volumeNamePart = volumeNamePart;', sandbox)
  const display = sandbox.__volumeDisplayTitle
  const namePart = sandbox.__volumeNamePart
  assert.equal(display({ title: '第一卷', order: 1 }, sandbox.t), '第1卷')
  assert.equal(display({ title: '第二卷 潮声', order: 2 }, sandbox.t), '第2卷 潮声')
  assert.equal(display({ title: '第三卷：雾散', order: 3 }, sandbox.t), '第3卷 雾散')
  assert.equal(display({ title: '第1卷 起雾', order: 1 }, sandbox.t), '第1卷 起雾', 'saving the displayed title should not duplicate the ordinal')
  assert.equal(display({ title: 'Volume 4 Tides', order: 4 }, sandbox.t), '第4卷 Tides')
  assert.equal(display({ title: '归途', order: 5 }, sandbox.t), '第5卷 归途')
  assert.equal(display({ title: '第六卷 旧名', order: 2 }, sandbox.t), '第2卷 旧名', 'the stored order should control the displayed volume number')
  assert.equal(namePart({ title: '第一卷 起雾', order: 1 }), '起雾')
  assert.equal(namePart({ title: '第2卷 潮声', order: 2 }), '潮声')
  assert.equal(namePart({ title: '第一卷', order: 1 }), '', 'an unnamed volume should not put its generated ordinal into the rename field')

  const chaptersStart = source.indexOf('function Chapters(')
  const chapters = source.slice(chaptersStart, source.indexOf('function ExportPage(', chaptersStart))
  assert.match(chapters, /const chaptersAll = data\.chapters\.filter\(item => item\.bookId === book\.id\)\s*\.slice\(\)\.sort\(\(a, b\) => a\.order - b\.order \|\| a\.createdAt\.localeCompare\(b\.createdAt\)\);/)
  assert.match(chapters, /const volumesForBook = \(data\.volumes \|\| \[\]\)\.filter\(item => item\.bookId === book\.id\)\s*\.slice\(\)\.sort\(\(a, b\) => a\.order - b\.order \|\| a\.createdAt\.localeCompare\(b\.createdAt\)\);/)
  assert.match(chapters, /const volumeGroups = volumesForBook\.map\(volume => \(\{/)
  assert.match(chapters, /h\("span", \{ className: "ns-chapter-no" \}, t\("chapters\.chapterNo", \{ n: chapter\.order \}\)\)/)
  assert.match(chapters, /h\("span", \{ className: "ns-volume-title" \}, volumeDisplayTitle\(volume, t\)\)/)
  assert.match(chapters, /label: t\("chapters\.renameVolume"\) \+ " · " \+ volumeDisplayTitle\(volume, t\), icon: "edit", size: "sm",/)
  assert.match(chapters, /setVolumeName\(kind === "rename" \? volumeNamePart\(volume\) : ""\);/)

  const fieldsStart = source.indexOf('function buildFields(')
  const fields = source.slice(fieldsStart, source.indexOf('function initialValues(', fieldsStart))
  assert.match(fields, /const volumes = \(data \? data\.volumes : \[\]\)\.filter\(item => item\.bookId === bookId\)\s*\.slice\(\)\.sort\(\(a, b\) => a\.order - b\.order \|\| a\.createdAt\.localeCompare\(b\.createdAt\)\);/)
  assert.match(fields, /options: volumes\.map\(item => \(\{ value: item\.id, label: volumeDisplayTitle\(item, t\) \}\)\)/)

  const chapterFieldsStart = fields.lastIndexOf('const volumes = (data ? data.volumes : [])')
  assert.ok(chapterFieldsStart > 0)
  const chapterFields = fields.slice(chapterFieldsStart)
  assert.match(chapterFields, /hintKey: "field\.volumeMoveHint"/)
  assert.doesNotMatch(chapterFields, /key: "order"/, 'chapter editing should no longer offer an editable chapter number')
})

test('chapter dialog previews a readonly number and inserts after a chapter in the selected volume', () => {
  const dialogStart = source.indexOf('function ChapterModal(')
  const dialogEnd = source.indexOf('function selectOptions(', dialogStart)
  assert.ok(dialogStart > 0 && dialogEnd > dialogStart)
  const dialog = source.slice(dialogStart, dialogEnd)
  assert.match(dialog, /useMemo\(\(\) => chapterGroupsForBook\(data, book\.id\), \[data, book\.id\]\)/)
  assert.match(dialog, /const last = group && group\.chapters\.length > 0 \? group\.chapters\[group\.chapters\.length - 1\] : null;/)
  assert.match(dialog, /return \{ title: "", volumeId: group \? group\.volume\.id : "", insertAfterId: last \? last\.id : "", archived: false \};/)
  assert.match(dialog, /const previewOrder = isNew\s*\? chapterInsertOrder\(groups, draft\.volumeId, draft\.insertAfterId\)\s*: chapterMoveOrder\(groups, record\.id, draft\.volumeId, draft\.insertAfterId\);/)
  assert.match(dialog, /id: "ns-field-insertAfterId", value: draft\.insertAfterId,/)
  assert.match(dialog, /id: "ns-field-order", className: "ns-input", type: "number", value: previewOrder === null \? "" : previewOrder,\s*readOnly: true, "aria-readonly": "true"/)
  assert.match(dialog, /h\("span", \{ id: "ns-chapter-order-hint", className: "ns-field-hint" \}, t\("field\.chapterOrderHint"\)\)/)
  assert.match(dialog, /const payload = \{ title: draft\.title\.trim\(\), volumeId: draft\.volumeId \};/)
  assert.match(dialog, /if \(isNew\) \{\s*payload\.bookId = book\.id;\s*if \(draft\.insertAfterId\) payload\.insertAfterChapterId = draft\.insertAfterId;/)
  assert.match(dialog, /payload\.archived = !!draft\.archived;\s*payload\.insertAfterChapterId = draft\.insertAfterId \|\| null;/)
  assert.match(dialog, /const result = await apiRequest\(isNew \? "\/chapters" : "\/chapters\/" \+ encodeURIComponent\(record\.id\), \{ method: "POST", body: payload \}\);/)
  assert.match(dialog, /onSaved\("chapter", result, isNew, \{\s*insertAfterChapterId: draft\.insertAfterId \|\| null,\s*volumeId: draft\.volumeId,/)
  assert.doesNotMatch(dialog, /payload\.order|order:/, 'the chapter number is derived by the server, not submitted as an editable value')
  assert.match(dialog, /onChange: event => changeVolume\(event\.target\.value\)/)
  assert.match(source, /modal && modal\.type === "chapter"\s*\? h\(ChapterModal, \{/)
  assert.doesNotMatch(source, /nextChapterOrder|selectedChapterOrder/)

  const strings = stringsFrom(source)
  assert.equal(strings['field.chapterOrder'][0], '章节序号')
  assert.equal(strings['field.chapterOrderHint'][0], '由系统按卷顺序和插入位置计算，保存后生效，不能修改。')
  assert.equal(strings['field.insertPosition'][0], '插入到【选定章节】后面')
  assert.equal(strings['field.insertPositionHint'][0], '新章节会插入到所选章节之后；保存时全书章节将从第1章起重新编号。')
  assert.equal(strings['field.insertPositionEmpty'][0], '本卷暂无章节，新章节将作为本卷第一章；保存时全书章节将从第1章起重新编号。')
  assert.equal(strings['chapters.insertTargetRequired'][0], '请选择要插入到哪一章之后。')
  assert.equal(strings['chapters.insertAtVolumeStartOption'][0], '卷首（插入到本卷开头）')

  const helperStart = source.indexOf('function chapterGroupsForBook(')
  const helperEnd = source.indexOf('function draftKey(', helperStart)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext(source.slice(helperStart, helperEnd) + '\nglobalThis.__chapterGroupsForBook = chapterGroupsForBook;\nglobalThis.__chapterInsertOrder = chapterInsertOrder;\nglobalThis.__chapterMoveOrder = chapterMoveOrder;', sandbox)
  const groups = sandbox.__chapterGroupsForBook({
    volumes: [
      { id: 'v2', bookId: 'b', title: '二', order: 2, createdAt: '2026-01-01' },
      { id: 'v1', bookId: 'b', title: '一', order: 1, createdAt: '2026-01-01' },
    ],
    chapters: [
      { id: 'c1', bookId: 'b', volumeId: 'v1', order: 1, title: '甲', createdAt: '2026-01-01' },
      { id: 'c2', bookId: 'b', volumeId: 'v2', order: 3, title: '丙', createdAt: '2026-01-01' },
      { id: 'c3', bookId: 'b', volumeId: 'v2', order: 2, title: '乙', createdAt: '2026-01-01' },
    ],
  }, 'b')
  assert.equal(groups.map(group => group.volume.id).join('|'), 'v1|v2')
  assert.equal(groups.map(group => group.chapters.map(chapter => chapter.id).join(',')).join('|'), 'c1|c3,c2')
  assert.equal(sandbox.__chapterInsertOrder(groups, 'v2', 'c3'), 3, 'inserting after the first chapter of volume two should make it book chapter three')
  assert.equal(sandbox.__chapterInsertOrder(groups, 'v2', 'c2'), 4, 'omitting or changing the target should preview the final inserted position')
  assert.equal(sandbox.__chapterInsertOrder(groups, 'v2', ''), 4)
  assert.equal(sandbox.__chapterInsertOrder([{ volume: { id: 'empty' }, chapters: [] }], 'empty', ''), 1)
  assert.equal(sandbox.__chapterMoveOrder(groups, 'c2', 'v2', ''), 2, 'moving an existing chapter to the volume start should use its final position')
  assert.equal(sandbox.__chapterMoveOrder(groups, 'c2', 'v1', ''), 1)
  assert.equal(sandbox.__chapterMoveOrder(groups, 'c2', 'v1', 'c1'), 2)

  const applyStart = source.indexOf('function withInsertedChapter(')
  const applyEnd = source.indexOf('function draftKey(', applyStart)
  assert.ok(applyStart > 0 && applyEnd > applyStart)
  const state = {
    chapters: [
      { id: 'c1', bookId: 'b', volumeId: 'v1', order: 1 },
      { id: 'c2', bookId: 'b', volumeId: 'v1', order: 2 },
      { id: 'c3', bookId: 'b', volumeId: 'v2', order: 3 },
      { id: 'other', bookId: 'x', volumeId: 'vx', order: 1 },
    ],
  }
  vm.runInContext(source.slice(applyStart, applyEnd) + '\nglobalThis.__withInsertedChapter = withInsertedChapter;', sandbox)
  const updated = sandbox.__withInsertedChapter({ ...state, volumes: groups.map(group => group.volume) }, 'b', {
    id: 'new', bookId: 'b', volumeId: 'v1', order: 2,
  }, 'c1')
  const byId = new Map(updated.chapters.map(chapter => [chapter.id, chapter]))
  assert.equal(byId.get('c1').order, 1)
  assert.equal(byId.get('new').order, 2)
  assert.equal(byId.get('c2').order, 3)
  assert.equal(byId.get('c3').order, 4, 'the optimistic local update should shift later volumes as well')
  assert.equal(byId.get('other').order, 1, 'other books should not be renumbered')
  assert.equal(updated.chapters.length, 5)
  assert.match(dialog, /const previous = index > 0 \? group\.chapters\[index - 1\] : null;/)
  assert.match(dialog, /insertAfterId: previous \? previous\.id : "",/)
  assert.match(dialog, /!isNew \? h\("option", \{ value: "" \}, t\("chapters\.insertAtVolumeStartOption"\)\) : null,/)
  assert.match(dialog, /h\(CheckRow, \{\s*checked: !!draft\.archived, onChange: next => updateDraft\(\{ archived: next \}\),/)
  assert.match(source, /withInsertedChapter\(previous, record\.bookId, record, context \? context\.insertAfterChapterId : null\)/)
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
  assert.match(page, /tone: "primary", icon: "export", disabled: !!pending,/)
  assert.match(page, /tone: "primary", icon: "download", disabled: !!pending \|\| selectedReady\.length === 0,/)
  assert.match(page, /className: "ns-export-action-block"/)
  assert.match(page, /titleKey: "export\.markdownTitle", descKey: "export\.markdownDesc"/)
  assert.doesNotMatch(page, /export\.wordAction|export\.pdfAction/)
  assert.match(source, /async function downloadBookExport\(format\) \{[\s\S]*?downloadFromApi\("\/export-book", \{[\s\S]*?bookId: currentBook\.id, format/u)
  assert.match(app, /downloadExport, downloadBookExport, onGoChapters: \(\) => goTo\("chapters"\)/)
  assert.match(source, /\.ns-format-card\[aria-pressed="true"\] \{[^}]*border-color: var\(--ns-accent-line\);/)
  assert.match(source, /\.ns-export-action-block \.ns-btn \{ flex: 0 0 190px; width: 190px; \}/)
  const strings = stringsFrom(source)
  assert.equal(strings['chapters.exportMarkdown'][0], '导出 Markdown')
  assert.equal(strings['export.markdownTitle'][0], 'Markdown 文档')
  assert.equal(strings['export.bookAction'][0], '导出全书')
  assert.equal(strings['export.bookAction'][1], 'Export whole book')
  assert.equal('export.wordAction' in strings, false)
  assert.equal('export.pdfAction' in strings, false)
  assert.equal('export.pdfHint' in strings, false)
})

test('chapter copy explains version saving and replacement without editor actions', () => {
  const strings = stringsFrom(source)
  assert.equal(strings['chapters.selectDesc'][0], '每章有一份自动保存的当前正文和若干可手动保存的版本。版本可重命名、删除或重新使用。')
  assert.equal(strings['chapters.selectDesc'][1], 'Each chapter has auto-saved current prose and saved versions. Versions can be renamed, deleted, or used again.')
  for (const removed of [
    'chapters.subtitle', 'books.safetyTitle', 'books.safetyDesc', 'world.lockTitle', 'world.lockActive', 'world.lockEmpty',
    'dash.portalsTitle', 'dash.portalsDesc', 'dash.portalChapters',
    'dash.recent', 'dash.moreTitle', 'dash.moreDesc', 'tabs.relationships',
    'books.backup', 'books.backupDesc', 'toast.backupStarted', 'chapters.versionsHint',
    'chapters.autoSaveNote', 'chapters.autoSaveSaved', 'chapters.versionAi', 'chapters.versionAutosave', 'chapters.versionManual',
    'chapters.versionModel', 'chapters.versionInstruction', 'chapters.archivedBadge', 'common.details',
    'chapters.generateConfirmTitle', 'chapters.generateConfirm', 'chapters.generateConfirmAction',
    'toast.firstVersionSaved', 'chapters.noVersionsTitle',
    'export.pdfHint',
  ]) {
    assert.equal(removed in strings, false, removed + ' should no longer be shipped')
  }
  assert.doesNotMatch(source, /ns-safety|ns-lock-banner|books\.safety|world\.lock|dash\.portals/)
  assert.equal('chapters.generationTitle' in strings, false)
  assert.equal('chapters.generationSubtitle' in strings, false)
  assert.equal(strings['chapters.context'][0], '{items}会贯穿全文，告诉我你想怎么写......')
  assert.equal(strings['chapters.context'][1], '{items} run through the whole book. Tell me how you want to write it......')
  assert.equal(strings['chapters.contextSeparator'][0], '，')
  assert.equal(strings['chapters.contextWorld'][0], '{count}条世界观')
  assert.equal(strings['chapters.contextCharacters'][0], '{count}位人物')
  assert.equal(strings['chapters.contextStorylines'][0], '{count}条故事线')
  assert.equal(strings['chapters.focusPlaceholder'][0], '告诉我你想怎么写......')
  assert.equal(strings['chapters.prosePlaceholder'][0], '写下你的想象，所有文字会自动保存')
  assert.equal(strings['chapters.versionMatchesProse'][0], '和正文一致')
  assert.equal(strings['chapters.versionMatchesProseToast'][0], '该版本和正文一致，无需替换')
  assert.equal(strings['chapters.emptyVersions'][0], '暂无版本，可点击正文的保存图标将正文备份为一个版本。')
  assert.equal(strings['chapters.emptyVersions'][1], 'No versions. Use the save icon in the Prose row to back up the current prose as a version.')
  assert.equal(strings['chapters.useVersionConfirm'][0], '确定要使用此版本替换正文内容吗？若想恢复之前正文内容，可先把正文内容保存为新版本。')
  assert.equal(strings['chapters.useVersionConfirm'][1], 'Replace the current prose with this version? If you may want to restore the previous prose, save it as a new version first.')
  assert.equal(strings['chapters.saveVersionConfirm'][0], '是否将当前正文内容备份为一个版本？')
  assert.equal(strings['chapters.saveVersionConfirm'][1], 'Back up the current prose as a new version?')
  assert.equal(strings['chapters.saveVersionSelectProse'][0], '当前选中了一个版本，请先选中正文再保存新版本。')
  assert.equal(strings['chapters.editVersionContent'][0], '编辑版本内容')
  for (const removed of [
    'chapters.editorActions', 'chapters.clearMarkdown', 'toast.markdownCleared', 'toast.markdownNone',
    'chapters.editorActionsPreview', 'chapters.versionPreview', 'chapters.saveVersionPreview', 'chapters.viewVersion',
  ]) {
    assert.equal(removed in strings, false, removed + ' should no longer be shipped')
  }
  assert.doesNotMatch(source, /firstVersionSaved/u)
  const start = source.indexOf('function Chapters(')
  const chapters = source.slice(start, source.indexOf('function ExportPage(', start))
  assert.doesNotMatch(chapters, /h\(PageHead, \{[\s\S]*?t\("chapters\.title"\)/)
  assert.doesNotMatch(chapters, /ns-ai-head|ns-ai-title|chapters\.generationTitle|chapters\.generationSubtitle/)
  assert.match(chapters, /placeholder: promptHint, disabled: archived \|\| !!runningJob/)

  const hintStart = source.indexOf('function chapterPromptHint(')
  const hintEnd = source.indexOf('function withInsertedChapter(', hintStart)
  assert.ok(hintStart > 0 && hintEnd > hintStart)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext(source.slice(hintStart, hintEnd) + '\nglobalThis.__chapterPromptHint = chapterPromptHint;', sandbox)
  const translate = (key, params = {}) => {
    let value = strings[key][0]
    for (const [name, replacement] of Object.entries(params)) value = value.replace('{' + name + '}', String(replacement))
    return value
  }
  const hint = sandbox.__chapterPromptHint
  assert.equal(hint(translate, { worldEntries: 0, characters: 0, storylines: 0, relationships: 9 }), '告诉我你想怎么写......', 'all-zero counts should leave only the writing prompt')
  assert.equal(hint(translate, { worldEntries: 2, characters: 0, storylines: 1, relationships: 9 }), '2条世界观，1条故事线会贯穿全文，告诉我你想怎么写......', 'zero items and relationships should be omitted')
  assert.equal(hint(translate, { worldEntries: 2, characters: 3, storylines: 1 }), '2条世界观，3位人物，1条故事线会贯穿全文，告诉我你想怎么写......', 'all positive counts should appear in the requested order')
})

test('editor Markdown cleanup strips common syntax, collapses blank lines, and preserves plain prose', () => {
  const start = source.indexOf('function stripMarkdownFormatting(')
  const end = source.indexOf('function chapterGroupsForBook(', start)
  assert.ok(start > 0 && end > start)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext(source.slice(start, end) + '\nglobalThis.__stripMarkdownFormatting = stripMarkdownFormatting;', sandbox)
  const strip = sandbox.__stripMarkdownFormatting
  const input = [
    '# 第一章 雾起',
    '',
    '这是**加粗**、*斜体*、__下划线加粗__、_强调_和~~删除~~，以及`行内代码`。',
    '',
    '> 引用一句。',
    '> - 引用列表',
    '',
    '- 无序项目',
    '* 星号项目',
    '1. 有序项目',
    '- [x] 已完成任务',
    '',
    '[链接文字](https://example.com/path) 和 ![图片说明](image.png)',
    '',
    '```js',
    'const x = 1;',
    '```',
    '',
    '---',
    '',
    '[ref]: https://example.com',
  ].join('\n')
  assert.equal(strip(input), [
    '第一章 雾起',
    '',
    '这是加粗、斜体、下划线加粗、强调和删除，以及行内代码。',
    '',
    '引用一句。',
    '引用列表',
    '',
    '无序项目',
    '星号项目',
    '有序项目',
    '已完成任务',
    '',
    '链接文字 和 图片说明',
    '',
    'const x = 1;',
  ].join('\n'))
  assert.equal(strip('普通正文，保留 snake_case 与 C:\\Users\\name。'), '普通正文，保留 snake_case 与 C:\\Users\\name。')
  assert.equal(strip('##标题\n#1 不是标题\n==高亮=='), '标题\n#1 不是标题\n高亮')
  assert.equal(strip('这是*斜体*文字，2*3*4 保持不变。'), '这是斜体文字，2*3*4 保持不变。')
  assert.equal(strip('标题\n====\n\n正文'), '标题\n\n正文')
  assert.equal(strip('第一段\n\n\n第二段'), '第一段\n\n第二段')
  assert.equal(strip('\n\n第一段\n \n\t\n第二段\n\n\n\n'), '第一段\n\n第二段')
  assert.equal(strip('第一段\n\n第二段'), '第一段\n\n第二段')
  assert.equal(strip(''), '')
})

test('editor save cleanup refreshes the recovery draft with the normalized text', () => {
  const stripStart = source.indexOf('function stripMarkdownFormatting(')
  const helperEnd = source.indexOf('function formatModifiedTime(', stripStart)
  assert.ok(stripStart > 0 && helperEnd > stripStart)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext([
    'const drafts = new Map();',
    'function readDraft(chapterId, kind) { return drafts.get(chapterId + "." + kind) || null; }',
    'function writeDraft(chapterId, kind, draft) { drafts.set(chapterId + "." + kind, draft); return true; }',
    source.slice(stripStart, helperEnd),
    'globalThis.__cleanEditorTextForSave = cleanEditorTextForSave;',
    'globalThis.__readDraft = readDraft;',
    'globalThis.__writeDraft = writeDraft;',
  ].join('\n'), sandbox)
  const raw = '# 标题\n\n\n第一段**加粗**。\n \n\n第二段。'
  const cleaned = '标题\n\n第一段加粗。\n\n第二段。'
  sandbox.__writeDraft('c1', 'content', { text: raw, targetKey: 'content', savedAt: 1 })
  assert.equal(sandbox.__cleanEditorTextForSave('c1', 'content', raw), cleaned)
  const saved = sandbox.__readDraft('c1', 'content')
  assert.equal(saved.text, cleaned)
  assert.equal(saved.targetKey, 'content')
  assert.ok(saved.savedAt > 1)
  assert.equal(sandbox.__cleanEditorTextForSave('c1', 'content', cleaned), cleaned)

  sandbox.__writeDraft('c1', 'version:chv_1', { text: raw, targetKey: 'version:chv_1', savedAt: 3 })
  assert.equal(sandbox.__cleanEditorTextForSave('c1', 'version:chv_1', raw), cleaned)
  assert.equal(sandbox.__readDraft('c1', 'version:chv_1').text, cleaned)
})

test('book word totals include only active current prose, not saved versions', () => {
  const countStart = source.indexOf('function countChars(')
  const countEnd = source.indexOf('const VOLUME_ORDINAL_PREFIX', countStart)
  const metricsStart = source.indexOf('function bookMetrics(')
  const metricsEnd = source.indexOf('function BookShelf(', metricsStart)
  assert.ok(countStart > 0 && countEnd > countStart && metricsStart > 0 && metricsEnd > metricsStart)
  const sandbox = {}
  vm.createContext(sandbox)
  vm.runInContext(
    source.slice(countStart, countEnd) + '\n' + source.slice(metricsStart, metricsEnd) + '\nglobalThis.__bookMetrics = bookMetrics;',
    sandbox,
  )
  const metrics = sandbox.__bookMetrics({
    chapters: [
      { bookId: 'b', archived: false, proseContent: '当前正文。' },
      { bookId: 'b', archived: true, proseContent: '归档正文。' },
      { bookId: 'other', archived: false, proseContent: '其他书正文。' },
    ],
    chapterVersions: [
      { bookId: 'b', content: '版本内容不计入字数。' },
      { bookId: 'b', content: '另一个版本。' },
    ],
    characters: [],
    relationships: [],
    storylines: [],
    worldEntries: [],
  }, 'b')
  assert.equal(metrics.selectedWords, 5)
  assert.equal(metrics.contentVersions, 2)
})
