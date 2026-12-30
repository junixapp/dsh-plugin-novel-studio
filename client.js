/* Novel Studio browser plugin. Single-file client module loaded by DSH's module loader. */
window.__ModuleLoader__.load({
  id: "dsh-plugin-novel-studio",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const { useState, useEffect, useRef, useMemo, useCallback } = React;

    const NS = "novelStudio";
    const API = "/api/novel-studio";
    const THEME_KEY = "novelStudio.theme";
    const BOOK_KEY = "novelStudio.currentBook";
    const MODEL_KEY = "novelStudio.model";
    const DRAFT_PREFIX = "novelStudio.draft.";

    // BEGIN NOVEL STUDIO STRINGS
    const STRINGS = {
      "app.title": ["小说工坊", "Novel Studio"],
      "app.tagline": ["把想象写成一部完整的书", "Write the book you imagine"],
      "app.navAria": ["小说工坊导航", "Novel Studio navigation"],
      "app.loading": ["正在铺开稿纸…", "Opening your manuscript…"],
      "app.loadErrorTitle": ["无法读取创作数据", "Could not load your manuscript"],
      "app.loadErrorDesc": ["数据仍安全保存在本机。请确认 DSH 正常运行后重试。", "Your data is still stored safely on this host. Check DSH and try again."],
      "app.retry": ["重试", "Retry"],
      "app.noBookTitle": ["先创建一本书", "Create your first book"],
      "app.noBookDesc": ["人物、世界与章节都需要一本书作为容器。", "Characters, worlds, and chapters all live inside a book."],
      "app.newBook": ["新建书籍", "New book"],
      "app.savedLocally": ["数据写入本机", "Stored on this host"],
      "app.crashTitle": ["界面遇到了问题", "Something went wrong in the interface"],
      "app.crashDesc": ["您的书籍与版本仍保存在本机。请刷新页面或重试。", "Your books and versions are still saved on this host. Refresh the page or try again."],

      "tabs.overview": ["总览", "Overview"],
      "tabs.books": ["书架", "Books"],
      "tabs.characters": ["人物", "Characters"],
      "tabs.relationships": ["人物关系", "Relationships"],
      "tabs.storylines": ["故事线", "Storylines"],
      "tabs.world": ["世界观", "World"],
      "tabs.chapters": ["章节", "Chapters"],
      "tabs.export": ["导出", "Export"],

      "theme.aria": ["主题", "Theme"],
      "theme.host": ["跟随宿主", "Follow DSH"],
      "theme.paper": ["青竹", "Bamboo"],
      "theme.night": ["夜航", "Night Voyage"],

      "model.label": ["生成模型", "Model"],
      "model.none": ["暂无可用模型", "No model available"],
      "model.loading": ["读取模型中…", "Loading models…"],
      "model.noneHint": ["请先在 DSH 中配置可用的语言模型。", "Configure a language model in DSH first."],
      "model.aria": ["选择生成使用的模型", "Choose the generation model"],

      "common.edit": ["编辑", "Edit"],
      "common.add": ["新建", "Add"],
      "common.create": ["创建", "Create"],
      "common.cancel": ["取消", "Cancel"],
      "common.save": ["保存", "Save"],
      "common.saving": ["保存中…", "Saving…"],
      "common.close": ["关闭", "Close"],
      "common.search": ["搜索", "Search"],
      "common.all": ["全部", "All"],
      "common.none": ["无", "None"],
      "common.archived": ["已归档", "Archived"],
      "common.showArchived": ["显示已归档（{count}）", "Show archived ({count})"],
      "common.hideArchived": ["隐藏已归档", "Hide archived"],
      "common.archiveHint": ["归档只会隐藏条目，不会删除任何数据；之后可在这里恢复。", "Archiving only hides an item. Nothing is deleted; restore it here at any time."],
      "common.data": ["数据", "Data"],
      "common.refresh": ["刷新", "Refresh"],
      "common.refreshHint": ["重新读取本书全部数据", "Reload all data for this book"],
      "common.onlyArchived": ["当前条目都已归档", "All items are archived"],
      "common.items": ["{count} 项", "{count} items"],
      "common.words": ["{count} 字", "{count} chars"],
      "common.optional": ["选填", "Optional"],
      "common.required": ["必填", "Required"],
      "common.details": ["详情", "Details"],
      "common.noneLinked": ["尚未关联", "Not linked"],
      "common.unknown": ["未知", "Unknown"],

      "status.planning": ["筹备中", "Planning"],
      "status.writing": ["创作中", "Drafting"],
      "status.revising": ["修订中", "Revising"],
      "status.done": ["已完成", "Complete"],
      "status.paused": ["已暂停", "Paused"],
      "status.planned": ["规划中", "Planned"],
      "status.active": ["进行中", "In progress"],
      "status.resolved": ["已回收", "Resolved"],

      "story.type.main": ["主线", "Main plot"],
      "story.type.subplot": ["支线", "Subplot"],
      "story.type.character": ["人物弧", "Character arc"],
      "story.type.romance": ["感情线", "Romance"],
      "story.type.foreshadow": ["伏笔线", "Foreshadowing"],
      "story.type.other": ["其他", "Other"],

      "relation.kind.family": ["亲属", "Family"],
      "relation.kind.mentor": ["师徒", "Mentor"],
      "relation.kind.friend": ["朋友", "Friend"],
      "relation.kind.rival": ["对手", "Rival"],
      "relation.kind.enemy": ["敌人", "Enemy"],
      "relation.kind.lover": ["恋人", "Lover"],
      "relation.kind.ally": ["盟友", "Ally"],
      "relation.kind.subordinate": ["上下级", "Subordinate"],
      "relation.kind.other": ["其他", "Other"],

      "world.category.geography": ["地理", "Geography"],
      "world.category.history": ["历史", "History"],
      "world.category.system": ["力量体系", "Magic & systems"],
      "world.category.faction": ["势力", "Factions"],
      "world.category.rule": ["规则", "Rules"],
      "world.category.culture": ["文化", "Culture"],
      "world.category.item": ["物品", "Items"],
      "world.category.other": ["其他", "Other"],

      "field.title": ["标题", "Title"],
      "field.bookTitle": ["书名", "Book title"],
      "field.author": ["作者", "Author"],
      "field.genre": ["类型", "Genre"],
      "field.status": ["状态", "Status"],
      "field.logline": ["一句话故事", "Logline"],
      "field.synopsis": ["故事简介", "Synopsis"],
      "field.tone": ["整体基调", "Tone"],
      "field.styleGuide": ["文风与写作要求", "Style guide"],
      "field.name": ["姓名", "Name"],
      "field.role": ["角色定位", "Role"],
      "field.aliases": ["别名", "Aliases"],
      "field.identity": ["身份", "Identity"],
      "field.gender": ["性别", "Gender"],
      "field.age": ["年龄", "Age"],
      "field.appearance": ["外貌", "Appearance"],
      "field.personality": ["性格", "Personality"],
      "field.motivation": ["核心动机", "Motivation"],
      "field.abilities": ["能力", "Abilities"],
      "field.background": ["背景", "Background"],
      "field.arc": ["人物弧光", "Character arc"],
      "field.secrets": ["秘密", "Secrets"],
      "field.speechStyle": ["说话方式", "Speech style"],
      "field.kind": ["关系类型", "Relationship type"],
      "field.label": ["关系标签", "Label"],
      "field.description": ["具体表现", "How it shows"],
      "field.tension": ["矛盾与张力", "Tension"],
      "field.development": ["变化轨迹", "Development"],
      "field.type": ["故事线类型", "Storyline type"],
      "field.summary": ["概要", "Summary"],
      "field.beats": ["关键节拍", "Key beats"],
      "field.characterIds": ["关联人物", "Linked characters"],
      "field.worldEntryIds": ["关联世界观", "Linked world entries"],
      "field.category": ["分类", "Category"],
      "field.details": ["详细设定", "Details"],
      "field.constraints": ["硬性约束", "Hard constraints"],
      "field.keywords": ["关键词", "Keywords"],
      "field.fromCharacterId": ["关系起点", "From"],
      "field.toCharacterId": ["关系终点", "To"],
      "field.order": ["章节序号", "Chapter number"],
      "field.orderHint": ["数字越小越靠前。", "Lower numbers appear first."],
      "field.archived": ["归档", "Archive"],
      "field.select": ["请选择…", "Choose…"],
      "field.noCharacters": ["还没有人物，请先到“人物”中添加。", "No characters yet. Add some in Characters first."],
      "field.noWorld": ["还没有世界观条目，请先到“世界观”中添加。", "No world entries yet. Add some in World first."],
      "field.commaHint": ["用逗号分隔", "Separate with commas"],
      "field.bookTitlePlaceholder": ["例如：雾海纪事", "e.g. The Mistbound Atlas"],
      "field.authorPlaceholder": ["您的笔名", "Your pen name"],
      "field.genrePlaceholder": ["例如：奇幻、悬疑、科幻", "e.g. fantasy, mystery, science fiction"],
      "field.loglinePlaceholder": ["用一句话说清主角、目标与阻碍。", "One sentence: protagonist, goal, obstacle."],
      "field.synopsisPlaceholder": ["故事从哪里开始，将发生什么？", "Where does it begin, and what unfolds?"],
      "field.tonePlaceholder": ["例如：冷峻、温柔、黑色幽默", "e.g. wry, tender, gothic"],
      "field.styleGuidePlaceholder": ["叙事视角、语言节奏、禁忌与偏好。", "POV, rhythm, prose preferences, things to avoid."],
      "field.namePlaceholder": ["人物姓名", "Character name"],
      "field.rolePlaceholder": ["例如：主角、导师、反派", "e.g. protagonist, mentor, antagonist"],
      "field.aliasesPlaceholder": ["用逗号分隔", "Comma-separated"],
      "field.identityPlaceholder": ["公开身份与真实身份", "Public and hidden identity"],
      "field.genderPlaceholder": ["选填", "Optional"],
      "field.agePlaceholder": ["例如：二十七岁", "e.g. 27"],
      "field.appearancePlaceholder": ["习惯、外形、第一印象", "Habits, looks, first impression"],
      "field.personalityPlaceholder": ["性格的矛盾与底色", "Contradictions and core temperament"],
      "field.motivationPlaceholder": ["最想要什么？为什么？", "What do they want most, and why?"],
      "field.abilitiesPlaceholder": ["能力、局限与代价", "Abilities, limits, costs"],
      "field.backgroundPlaceholder": ["关键经历与创伤", "Formative history and wounds"],
      "field.arcPlaceholder": ["从何处出发，走向何处？", "Where they start and where they change"],
      "field.secretsPlaceholder": ["不愿被谁知道的事", "What they hide, and from whom"],
      "field.speechStylePlaceholder": ["口癖、语速、用词", "Diction, rhythm, verbal habits"],
      "field.labelPlaceholder": ["例如：亦敌亦友", "e.g. Uneasy allies"],
      "field.descriptionPlaceholder": ["这段关系平时如何表现？", "How does it show day to day?"],
      "field.tensionPlaceholder": ["两人的目标在哪里冲突？", "Where do their goals collide?"],
      "field.developmentPlaceholder": ["关系可能如何变化？", "How might the relationship change?"],
      "field.summaryPlaceholder": ["用几句话概括", "A few sentences"],
      "field.beatsPlaceholder": ["按顺序写关键事件，每行一个。", "Key events in order, one per line."],
      "field.detailsPlaceholder": ["展开世界的规则、历史、地点或运作方式。", "Expand the rules, history, places, or workings."],
      "field.constraintsPlaceholder": ["每行一条不可违背的设定。", "One inviolable rule per line."],
      "field.keywordsPlaceholder": ["用逗号分隔", "Comma-separated"],
      "field.chapterTitle": ["章节标题", "Chapter title"],
      "field.chapterTitlePlaceholder": ["例如：雾起", "e.g. Mist Rising"],

      "modal.book.new": ["新建书籍", "New book"],
      "modal.book.edit": ["编辑书籍", "Edit book"],
      "modal.character.new": ["新建人物", "New character"],
      "modal.character.edit": ["编辑人物", "Edit character"],
      "modal.relationship.new": ["新建人物关系", "New relationship"],
      "modal.relationship.edit": ["编辑人物关系", "Edit relationship"],
      "modal.storyline.new": ["新建故事线", "New storyline"],
      "modal.storyline.edit": ["编辑故事线", "Edit storyline"],
      "modal.world.new": ["新建世界观条目", "New world entry"],
      "modal.world.edit": ["编辑世界观条目", "Edit world entry"],
      "modal.chapter.new": ["新建章节", "New chapter"],
      "modal.chapter.edit": ["编辑章节", "Edit chapter"],
      "modal.required": ["请填写“{label}”。", "Please fill in “{label}”."],
      "modal.discardTitle": ["放弃本地草稿？", "Discard local draft?"],
      "modal.discardDesc": ["这会清空尚未保存为版本的编辑内容；服务器上已保存的版本不会受影响。", "This clears edits not yet saved as a version. Versions already saved on the host are untouched."],
      "modal.discardConfirm": ["放弃草稿", "Discard draft"],
      "modal.unsavedTitle": ["放弃未保存的修改？", "Discard unsaved changes?"],
      "modal.unsavedDesc": ["关闭后，本次表单里尚未保存的内容会丢失。", "Closing will discard what you entered in this form."],
      "modal.unsavedConfirm": ["放弃修改", "Discard changes"],

      "err.generic": ["操作失败：{message}", "Something went wrong: {message}"],
      "err.validation": ["请检查输入：{message}", "Please check your input: {message}"],
      "err.not_found": ["找不到所需的数据。", "The requested data could not be found."],
      "err.conflict": ["当前操作无法完成：{message}", "This action could not be completed: {message}"],
      "err.no_model": ["没有可用的语言模型，请先在 DSH 中配置模型。", "No language model is available. Configure one in DSH first."],
      "err.llm_unavailable": ["当前环境未提供语言模型服务。", "The language model service is unavailable in this environment."],
      "err.llm_failed": ["模型调用失败：{message}", "Model call failed: {message}"],
      "err.generation_timeout": ["生成超时，未保存不完整版本。", "Generation timed out. No partial version was saved."],
      "err.truncated": ["模型输出达到上限，未保存不完整版本。请降低目标字数后重试。", "The model hit its output limit. No partial version was saved; try a shorter target."],
      "err.llm_empty": ["模型没有返回内容，未创建版本。", "The model returned no content. No version was created."],
      "err.pdf_unavailable": ["当前环境未提供 PDF 转换组件，请先导出 Word。", "PDF conversion is unavailable on this host; export Word instead."],
      "err.pdf_failed": ["PDF 转换失败：{message}", "PDF conversion failed: {message}"],
      "err.body_too_large": ["内容过大，无法提交。", "The content is too large to submit."],
      "err.invalid_json": ["请求格式无效。", "The request was malformed."],
      "err.forbidden": ["仅限本机所有者访问。", "Only the local owner may access this data."],
      "err.internal": ["服务器内部错误，请稍后重试。", "Internal server error. Please try again."],
      "err.generation_cancelled": ["生成已取消。", "Generation was cancelled."],

      "toast.created": ["已保存", "Saved"],
      "toast.saved": ["已更新", "Updated"],
      "toast.exported": ["已导出 {count} 章为 {format} 文件。", "Exported {count} chapters as {format}."],
      "toast.exportPartial": ["已导出 {count} 章；{skipped} 章没有正文，已跳过。", "Exported {count} chapters; skipped {skipped} chapters with no prose."],
      "toast.backupStarted": ["备份下载已开始。", "Backup download started."],
      "toast.draftDiscarded": ["草稿已放弃，已保存的版本保持不变。", "Draft discarded; saved versions are unchanged."],
      "toast.versionSelected": ["已切换当前版本。", "Current version changed."],
      "toast.generatedOutline": ["已生成新大纲版本并设为当前。", "New outline version generated and selected."],
      "toast.generatedContent": ["已生成新正文版本并设为当前。", "New prose version generated and selected."],
      "toast.versionSaved": ["已保存为版本 v{v}。", "Saved as version v{v}."],

      "books.title": ["书架", "Bookshelf"],
      "books.subtitle": ["每本书都是独立的宇宙。书籍永久保留，不提供删除。", "Every book is its own universe. Books are kept permanently and cannot be deleted."],
      "books.safetyTitle": ["数据安全", "Data safety"],
      "books.safetyDesc": ["书籍不可删除；人物、设定与章节可归档而不丢失；版本只增不删。每次更改都会逐条写入 DSH 本地存储。", "Books cannot be deleted; characters, settings, and chapters can be archived without loss; versions are append-only. Every change is written to DSH local storage."],
      "books.backup": ["下载全部数据备份", "Download full backup"],
      "books.backupDesc": ["将当前所有书籍与版本导出为一个 JSON 备份文件。", "Exports every book and version into one JSON backup file."],
      "books.new": ["新建书籍", "New book"],
      "books.newHint": ["把下一段故事放进一个新世界。", "Start another story in a new world."],
      "books.enter": ["进入创作", "Open workspace"],
      "books.edit": ["编辑书籍", "Edit book"],
      "books.current": ["当前", "Current"],
      "books.selectLabel": ["当前书籍", "Book"],
      "books.keep": ["永久保留", "Kept forever"],
      "books.noBooksTitle": ["让第一本书开始存在", "Bring your first book into being"],
      "books.noBooksDesc": ["先建一本书，再逐步添加人物、世界观与章节。这里没有“删除书籍”这个按钮。", "Start with a book, then add characters, a world, and chapters. There is no delete-book button here."],
      "books.count": ["{count} 本书", "{count} books"],
      "books.statsChapters": ["{count} 章", "{count} chapters"],
      "books.statsWorld": ["{count} 条世界观", "{count} world entries"],
      "books.statsVersions": ["{count} 个版本", "{count} versions"],

      "dash.eyebrow": ["当前作品", "Current book"],
      "dash.continue": ["继续写作", "Keep writing"],
      "dash.editBook": ["编辑书籍", "Edit book"],
      "dash.words": ["已选正文字数", "Selected prose"],
      "dash.chapters": ["章节", "Chapters"],
      "dash.outlines": ["大纲版本", "Outline versions"],
      "dash.proseVersions": ["正文版本", "Prose versions"],
      "dash.worldEntries": ["世界观条目", "World entries"],
      "dash.characters": ["人物", "Characters"],
      "dash.relationships": ["人物关系", "Relationships"],
      "dash.storylines": ["故事线", "Storylines"],
      "dash.pipelineTitle": ["这本书的创作准备", "This book’s foundations"],
      "dash.pipelineDesc": ["设定越完整，每次生成能带入的上下文就越可靠。", "The richer your foundations, the more reliable the context for every generation."],
      "dash.stepWorld": ["世界观", "World"],
      "dash.stepCharacters": ["人物", "Characters"],
      "dash.stepRelationships": ["人物关系", "Relationships"],
      "dash.stepStory": ["故事线", "Storyline"],
      "dash.stepChapters": ["章节", "Chapters"],
      "dash.ready": ["已就绪", "Ready"],
      "dash.todo": ["待补充", "To add"],
      "dash.stepCount": ["{count} 项", "{count} entries"],
      "dash.worldLockTitle": ["世界观锁已开启", "World bible lock is on"],
      "dash.worldLockActive": ["全书 {chapters} 章、{world} 条设定：每次生成大纲或正文都会完整带入，不由单章选择覆盖。", "Across all {chapters} chapters, all {world} world entries are included in every outline and prose generation."],
      "dash.worldLockEmpty": ["尚未填写世界观。添加后，它会自动贯穿全书每一次生成。", "No world entries yet. Once added, they automatically apply to every generation in the book."],
      "dash.manage": ["管理世界观", "Manage world"],
      "dash.recent": ["最近章节", "Recent chapters"],
      "dash.recentEmpty": ["还没有章节。先在“章节”中创建第一章，再生成大纲与正文。", "No chapters yet. Create the first one in Chapters, then generate an outline and prose."],
      "dash.openChapter": ["打开章节", "Open chapter"],
      "dash.addChapter": ["新建章节", "New chapter"],
      "dash.noOutline": ["待大纲", "No outline"],
      "dash.noContent": ["待正文", "No prose"],
      "dash.outlineV": ["大纲 v{v}", "Outline v{v}"],
      "dash.contentV": ["正文 v{v}", "Prose v{v}"],

      "characters.title": ["人物", "Characters"],
      "characters.subtitle": ["记录每个人的动机、秘密与弧光；他们会连同关系网络一起进入每一次生成。", "Capture each person’s motives, secrets, and arc. They enter every generation together with the relationship web."],
      "characters.add": ["新建人物", "New character"],
      "characters.search": ["搜索姓名、身份、动机…", "Search names, identities, motives…"],
      "characters.empty": ["还没有人物", "No characters yet"],
      "characters.emptyDesc": ["从主角开始，或先写下那个最让你着迷的配角。", "Start with your protagonist, or the supporting character who fascinates you most."],
      "characters.archivedCount": ["已归档 {count} 人", "{count} archived"],
      "characters.noSearch": ["没有匹配的人物", "No characters match"],
      "characters.motivation": ["动机：{text}", "Motivation: {text}"],
      "characters.identity": ["身份：{text}", "Identity: {text}"],

      "rels.title": ["人物关系", "Relationships"],
      "rels.subtitle": ["关系是有方向的：写下彼此如何表现、在哪里冲突、可能怎样变化。", "Relationships have direction. Note how each side behaves, where they clash, and how they might change."],
      "rels.add": ["新建关系", "New relationship"],
      "rels.empty": ["还没有人物关系", "No relationships yet"],
      "rels.emptyDesc": ["先添加至少两个人物，再把他们之间的张力与变化写下来。", "Add at least two characters, then record the tension and change between them."],
      "rels.needTwo": ["需要至少两个人物才能建立关系。", "At least two characters are needed to create a relationship."],
      "rels.archivedCount": ["已归档 {count} 条", "{count} archived"],
      "rels.tension": ["张力", "Tension"],
      "rels.development": ["变化", "Development"],

      "lines.title": ["故事线", "Storylines"],
      "lines.subtitle": ["主线、支线、人物弧与伏笔都在这里。生成时会全部进入上下文，确保故事不断线。", "Main plots, subplots, character arcs, and foreshadowing live here. All of them enter generation context so the story stays connected."],
      "lines.add": ["新建故事线", "New storyline"],
      "lines.empty": ["还没有故事线", "No storylines yet"],
      "lines.emptyDesc": ["先写下贯穿全书的主线，或那个你不想忘记的伏笔。", "Start with the main thread that runs through the book, or the foreshadowing you must not forget."],
      "lines.linkedCharacters": ["关联人物", "Linked characters"],
      "lines.linkedWorld": ["关联世界观", "Linked world entries"],
      "lines.archivedCount": ["已归档 {count} 条", "{count} archived"],
      "lines.order": ["顺序 {n}", "Order {n}"],

      "world.title": ["世界观", "World bible"],
      "world.subtitle": ["这里的每一条有效设定都会进入全书每一次大纲与正文生成；硬性约束不可被单章覆盖。", "Every active entry here enters every outline and prose generation in the book. Hard constraints cannot be overridden by a single chapter."],
      "world.lockTitle": ["世界观锁", "World lock"],
      "world.lockActive": ["已开启：全书的生成都会完整带入 {count} 条世界观设定及硬约束。", "On: all {count} active world entries and hard constraints are included in every generation."],
      "world.lockEmpty": ["尚无设定。添加第一条后，它会自动贯穿全书。", "No entries yet. Once you add the first, it automatically applies across the whole book."],
      "world.add": ["新建世界观条目", "New world entry"],
      "world.noMatch": ["这个分类下暂时没有条目。", "There are no entries in this category yet."],
      "world.empty": ["世界还是一张白纸", "The world is still blank"],
      "world.emptyDesc": ["从一条规则、一个地点或一种力量开始。之后每一次生成都会记得它。", "Begin with one rule, one place, or one power. Every later generation will remember it."],
      "world.archivedCount": ["已归档 {count} 条", "{count} archived"],
      "world.showDetails": ["展开详细设定", "Show details"],
      "world.hideDetails": ["收起详细设定", "Hide details"],

      "chapters.numberTitle": ["第 {n} 章 · {title}", "Chapter {n} · {title}"],
      "chapters.title": ["章节", "Chapters"],
      "chapters.subtitle": ["先大纲，再正文。每次生成都会保存为新的不可变版本；你可以随时切换当前版本。", "Outline first, then prose. Every generation becomes a new immutable version; switch the current one whenever you like."],
      "chapters.add": ["新建章节", "New chapter"],
      "chapters.list": ["章节目录", "Chapter list"],
      "chapters.empty": ["还没有章节", "No chapters yet"],
      "chapters.emptyDesc": ["添加第一章，然后生成大纲与正文。", "Add your first chapter, then generate an outline and prose."],
      "chapters.select": ["选择一个章节开始写作", "Select a chapter to begin"],
      "chapters.selectDesc": ["章节会保留全部大纲与正文版本，不会因为重新生成而覆盖旧稿。", "Every chapter keeps all outline and prose versions; regenerating never overwrites earlier drafts."],
      "chapters.exportWord": ["导出 Word", "Export Word"],
      "chapters.exportPdf": ["导出 PDF", "Export PDF"],
      "chapters.exporting": ["导出中…", "Exporting…"],
      "chapters.edit": ["编辑章节", "Edit chapter"],
      "chapters.outline": ["大纲", "Outline"],
      "chapters.prose": ["正文", "Prose"],
      "chapters.versions": ["版本", "Versions"],
      "chapters.outlineVersions": ["大纲版本", "Outline versions"],
      "chapters.proseVersions": ["正文版本", "Prose versions"],
      "chapters.versionCount": ["{count} 个版本", "{count} versions"],
      "chapters.generationTitle": ["生成新版本", "Generate a new version"],
      "chapters.generationSubtitle": ["世界观、人物、关系、故事线与前文章节都会作为上下文。", "World bible, characters, relationships, storylines, and earlier chapters are all included."],
      "chapters.context": ["{world} 条世界观 · {characters} 位人物 · {relations} 条关系 · {storylines} 条故事线", "{world} world entries · {characters} characters · {relations} relationships · {storylines} storylines"],
      "chapters.focus": ["补充创作要求", "Optional direction"],
      "chapters.focusPlaceholder": ["例如：这一章让雾墙首次显出代价，结尾停在沈砚没有说出口的话上。", "e.g. Let the mist wall show its cost for the first time; end on what Shen Yan leaves unsaid."],
      "chapters.targetWords": ["目标正文字数", "Target prose length"],
      "chapters.wordsOption": ["{count} 字", "{count} chars"],
      "chapters.generateOutline": ["生成新大纲", "Generate new outline"],
      "chapters.generateContent": ["生成新正文", "Generate new prose"],
      "chapters.regenHint": ["生成不会覆盖旧版本；新内容会追加为最新版本并自动选中。", "Nothing is overwritten. New content is appended as the latest version and selected automatically."],
      "chapters.needOutline": ["先生成或选择一个章节大纲，才能生成正文。", "Generate or select an outline before generating prose."],
      "chapters.noModel": ["当前没有可用的模型。请先在 DSH 中配置模型。", "No model is available. Configure one in DSH first."],
      "chapters.dirtyBlock": ["有未保存的草稿。请先保存为新版本，或放弃草稿后再生成或切换版本。", "You have an unsaved draft. Save it as a new version or discard it before generating or switching versions."],
      "chapters.generatingOutline": ["正在生成大纲…", "Generating outline…"],
      "chapters.generatingContent": ["正在生成正文…", "Generating prose…"],
      "chapters.elapsed": ["已用时 {seconds} 秒", "{seconds}s elapsed"],
      "chapters.generationSlow": ["模型仍在写作。完成后会自动保存为新版本。", "The model is still writing. The result is saved as a new version when complete."],
      "chapters.outlinePlaceholder": ["可以在这里手写大纲，或点击“生成新大纲”。", "Write an outline here, or generate a new one."],
      "chapters.prosePlaceholder": ["可以在这里手写正文，或点击“生成新正文”。", "Write prose here, or generate new prose."],
      "chapters.saveOutline": ["保存为新大纲版本", "Save as new outline version"],
      "chapters.saveContent": ["保存为新正文版本", "Save as new prose version"],
      "chapters.draftSavedLocally": ["草稿会自动暂存在本机浏览器；只有“保存为新版本”才会写入书籍数据。", "Drafts are autosaved in this browser; only “Save as new version” writes to your book data."],
      "chapters.draftUnavailable": ["浏览器未能暂存草稿，请及时保存为新版本。", "This browser could not cache the draft. Save it as a new version soon."],
      "chapters.unsavedDraft": ["未保存草稿", "Unsaved draft"],
      "chapters.discard": ["放弃草稿", "Discard draft"],
      "chapters.basedOn": ["基于 v{v}", "Based on v{v}"],
      "chapters.noVersionYet": ["尚无已选版本", "No selected version yet"],
      "chapters.current": ["当前", "Current"],
      "chapters.setCurrent": ["设为当前", "Select"],
      "chapters.versionAi": ["AI 生成", "AI generated"],
      "chapters.versionManual": ["手工保存", "Manual save"],
      "chapters.versionModel": ["模型：{name}", "Model: {name}"],
      "chapters.versionInstruction": ["要求：{text}", "Direction: {text}"],
      "chapters.versionOutline": ["基于大纲 v{v}", "Based on outline v{v}"],
      "chapters.versionsHint": ["版本永久保留，不可删除或覆盖。切换只会改变当前用于继续写作与导出的版本。", "Versions are kept forever: they can be neither deleted nor overwritten. Selecting one changes only the version used for further work and export."],
      "chapters.archivedBanner": ["本章已归档。可查看和导出；恢复后才能编辑或生成。", "This chapter is archived. You can read and export it; restore it before editing or generating."],
      "chapters.archivedBadge": ["已归档", "Archived"],
      "chapters.draftBadge": ["有草稿", "Draft"],
      "chapters.runningBadge": ["生成中", "Generating"],
      "chapters.emptyVersions": ["还没有版本。生成或手工保存后会出现这里。", "No versions yet. Generate or save something and it will appear here."],
      "chapters.noOutline": ["尚无大纲", "No outline yet"],
      "chapters.noProse": ["尚无正文", "No prose yet"],
      "chapters.noProseExport": ["还没有可导出的已选正文。", "There is no selected prose to export yet."],
      "chapters.noModelTitle": ["模型不可用", "Model unavailable"],

      "export.title": ["导出章节", "Export chapters"],
      "export.subtitle": ["将已选正文版本合并为一份文档，导出为 Word 或 PDF。每个章节都使用它当前选中的版本。", "Combine selected prose versions into one document for Word or PDF. Each chapter uses its currently selected version."],
      "export.selectTitle": ["选择章节", "Choose chapters"],
      "export.selectAll": ["全选可导出章节", "Select all with prose"],
      "export.clear": ["清空选择", "Clear"],
      "export.ready": ["{count} 章已选 · {words} 字", "{count} chapters selected · {words} chars"],
      "export.noProse": ["尚无正文", "No prose yet"],
      "export.formatTitle": ["选择格式", "Choose a format"],
      "export.wordTitle": ["Word 文档", "Word document"],
      "export.wordDesc": ["可继续编辑的 .docx，带封面、章节标题与中文排版。", "An editable .docx with cover, chapter headings, and CJK typography."],
      "export.pdfTitle": ["PDF 文档", "PDF document"],
      "export.pdfDesc": ["由宿主 Office 转换组件生成，适合阅读与分享。", "Generated through the host Office converter for reading and sharing."],
      "export.wordAction": ["导出为 Word", "Export as Word"],
      "export.pdfAction": ["导出为 PDF", "Export as PDF"],
      "export.pdfHint": ["若当前环境没有 Office 转换组件，可先导出 Word。", "If the host lacks the Office converter, export Word first."],
      "export.noContentTitle": ["还没有可以导出的正文", "Nothing to export yet"],
      "export.noContentDesc": ["先到“章节”中生成或保存至少一章正文，再回来导出。", "Generate or save prose for at least one chapter in Chapters, then return here."],
      "export.goChapters": ["去写章节", "Go to Chapters"],
      "export.nothingSelected": ["请至少选择一章。", "Select at least one chapter."],
      "export.note": ["导出只读取当前选中的版本，不会修改或删除任何版本。", "Export only reads the currently selected versions; it changes nothing and deletes nothing."],
      "export.hasDraft": ["有未保存草稿，请先保存", "Unsaved draft — save first"],
      "export.draftWarn": ["有 {count} 章存在未保存草稿，已暂时禁止导出；请先到“章节”保存为新版本。", "{count} chapters have unsaved drafts and cannot be exported yet. Save them as new versions in Chapters first."],
    };
    // END NOVEL STUDIO STRINGS

    const zh = Object.fromEntries(Object.entries(STRINGS).map(([key, value]) => [key, value[0]]));
    const en = Object.fromEntries(Object.entries(STRINGS).map(([key, value]) => [key, value[1]]));
    const DICTS = { zh, en };

    const BOOK_STATUSES = ["planning", "writing", "revising", "done", "paused"];
    const STORY_STATUSES = ["planned", "active", "resolved", "paused"];
    const STORY_TYPES = ["main", "subplot", "character", "romance", "foreshadow", "other"];
    const RELATION_KINDS = ["family", "mentor", "friend", "rival", "enemy", "lover", "ally", "subordinate", "other"];
    const WORLD_CATEGORIES = ["geography", "history", "system", "faction", "rule", "culture", "item", "other"];
    const TAB_KEYS = ["overview", "books", "characters", "relationships", "storylines", "world", "chapters", "export"];
    const TAB_NEEDS_BOOK = new Set(["overview", "characters", "relationships", "storylines", "world", "chapters", "export"]);
    const TAB_ICONS = {
      overview: "overview", books: "books", characters: "characters", relationships: "relationships",
      storylines: "storylines", world: "world", chapters: "chapters", export: "export",
    };
    const LIQUID_WORDS = [1500, 2500, 4000, 6000];
    // Browser-storage failures must not drop a draft while the client lives.
    const FALLBACK_DRAFTS = new Map();
    // Generation outlives top-level tab switches and chapter remounts. Jobs are
    // keyed by chapter so a completion never touches another chapter's drafts.
    const GENERATION_JOBS = new Map();
    const GENERATION_LISTENERS = new Set();
    // Broadcast completed mutations so a page mounted while an earlier page's
    // request was still in flight still reloads the authoritative state.
    let DATA_EPOCH = 0;
    const DATA_LISTENERS = new Set();
    // Success notices are broadcast so a page that mounted while an operation
    // was in flight still receives the completion feedback.
    const NOTICE_LISTENERS = new Set();

    function notifyNotice(text, tone = "success") {
      for (const listener of [...NOTICE_LISTENERS]) {
        try { listener(text, tone); } catch (_error) { /* a toast is best-effort */ }
      }
    }

    function notifyDataChanged() {
      DATA_EPOCH += 1;
      for (const listener of [...DATA_LISTENERS]) {
        try { listener(); } catch (_error) { /* refresh requests are independent */ }
      }
    }

    function notifyGenerationListeners() {
      for (const listener of [...GENERATION_LISTENERS]) {
        try { listener(); } catch (_error) { /* a listener is a render refresh only */ }
      }
    }

    function storageGet(key, fallback) {
      try {
        const value = window.localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch (_error) {
        return fallback;
      }
    }

    function storageSet(key, value) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch (_error) {
        return false;
      }
    }

    function storageRemove(key) {
      try { window.localStorage.removeItem(key); } catch (_error) { /* browser storage unavailable */ }
    }

    function modelToken(model) {
      return JSON.stringify([model.provider, model.model]);
    }

    function parseModelToken(token) {
      if (!token) return null;
      try {
        const value = JSON.parse(token);
        return Array.isArray(value) && typeof value[0] === "string" && typeof value[1] === "string"
          ? { provider: value[0], model: value[1] } : null;
      } catch (_error) {
        return null;
      }
    }

    function errorText(t, error) {
      const code = error && error.code ? error.code : "";
      const known = {
        validation: "err.validation", not_found: "err.not_found", conflict: "err.conflict",
        no_model: "err.no_model", llm_unavailable: "err.llm_unavailable", llm_failed: "err.llm_failed",
        generation_timeout: "err.generation_timeout", truncated: "err.truncated", llm_empty: "err.llm_empty",
        pdf_unavailable: "err.pdf_unavailable", pdf_failed: "err.pdf_failed", body_too_large: "err.body_too_large",
        invalid_json: "err.invalid_json", forbidden: "err.forbidden", internal: "err.internal",
        generation_cancelled: "err.generation_cancelled",
      };
      const key = known[code] || "err.generic";
      return t(key, { message: error && error.message ? error.message : String(error) });
    }

    async function apiRequest(path, options = {}) {
      const hasBody = options.body !== undefined;
      let response;
      try {
        response = await fetch(API + path, {
          method: options.method || "GET",
          credentials: "same-origin",
          headers: hasBody ? { "content-type": "application/json" } : undefined,
          body: hasBody ? JSON.stringify(options.body) : undefined,
        });
      } catch (error) {
        const wrapped = new Error(error && error.message ? error.message : "network error");
        wrapped.code = "network";
        throw wrapped;
      }
      let payload = null;
      const type = response.headers.get("content-type") || "";
      if (type.includes("application/json")) {
        try { payload = await response.json(); } catch (_error) { payload = null; }
      }
      if (!response.ok) {
        const failure = new Error(payload && payload.error && payload.error.message ? payload.error.message : "HTTP " + response.status);
        failure.code = payload && payload.error && payload.error.code ? payload.error.code : "http";
        failure.status = response.status;
        throw failure;
      }
      return payload;
    }

    function filenameFromDisposition(value) {
      if (!value) return "";
      const star = /filename\*=UTF-8''([^;]+)/i.exec(value);
      if (star) {
        try { return decodeURIComponent(star[1]); } catch (_error) { return star[1]; }
      }
      const plain = /filename="?([^";]+)"?/i.exec(value);
      return plain ? plain[1] : "";
    }

    async function downloadFromApi(path, options = {}) {
      const hasBody = options.body !== undefined;
      let response;
      try {
        response = await fetch(API + path, {
          method: options.method || "GET",
          credentials: "same-origin",
          headers: hasBody ? { "content-type": "application/json" } : undefined,
          body: hasBody ? JSON.stringify(options.body) : undefined,
        });
      } catch (error) {
        const wrapped = new Error(error && error.message ? error.message : "network error");
        wrapped.code = "network";
        throw wrapped;
      }
      if (!response.ok) {
        let payload = null;
        try { payload = await response.json(); } catch (_error) { payload = null; }
        const failure = new Error(payload && payload.error && payload.error.message ? payload.error.message : "HTTP " + response.status);
        failure.code = payload && payload.error && payload.error.code ? payload.error.code : "http";
        failure.status = response.status;
        throw failure;
      }
      const blob = await response.blob();
      const filename = filenameFromDisposition(response.headers.get("content-disposition")) || "novel-studio-export";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      return {
        filename,
        count: Number(response.headers.get("x-novel-studio-exported") || 0),
        skipped: Number(response.headers.get("x-novel-studio-skipped") || 0),
      };
    }

    function countChars(text) {
      return String(text || "").replace(/\s+/gu, "").length;
    }

    function excerpt(text, max) {
      const value = String(text || "").replace(/\s+/gu, " ").trim();
      return value.length > max ? value.slice(0, max) + "…" : value;
    }

    function formatDate(iso, locale) {
      if (!iso) return "";
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return "";
      try {
        return date.toLocaleString(locale === "zh" ? "zh-CN" : "en-US", {
          year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
        });
      } catch (_error) {
        return iso.slice(0, 16).replace("T", " ");
      }
    }

    function draftKey(chapterId, kind) {
      return DRAFT_PREFIX + chapterId + "." + kind;
    }

    function readDraft(chapterId, kind) {
      const key = draftKey(chapterId, kind);
      const inMemory = FALLBACK_DRAFTS.get(key);
      if (inMemory) return { ...inMemory, memoryOnly: true };
      const raw = storageGet(key, "");
      if (!raw) return null;
      try {
        const draft = JSON.parse(raw);
        if (draft && typeof draft.text === "string") return draft;
      } catch (_error) { /* ignore a malformed local draft */ }
      return null;
    }

    function writeDraft(chapterId, kind, draft) {
      const key = draftKey(chapterId, kind);
      if (!draft) {
        FALLBACK_DRAFTS.delete(key);
        storageRemove(key);
        return true;
      }
      const { memoryOnly: _memoryOnly, ...cleanDraft } = draft;
      const cached = storageSet(key, JSON.stringify(cleanDraft));
      if (cached) FALLBACK_DRAFTS.delete(key);
      else FALLBACK_DRAFTS.set(key, { ...cleanDraft });
      return cached;
    }

    function labelFor(t, prefix, value) {
      const key = prefix + "." + value;
      const result = t(key);
      return result === key ? (value || t("common.unknown")) : result;
    }

    const bookStatusLabel = (t, value) => labelFor(t, "status", value);
    const storyTypeLabel = (t, value) => labelFor(t, "story.type", value);
    const storyStatusLabel = (t, value) => labelFor(t, "status", value);
    const relationKindLabel = (t, value) => labelFor(t, "relation.kind", value);
    const worldCategoryLabel = (t, value) => labelFor(t, "world.category", value);

    const ICONS = {
      mark: [
        "M4.5 5.5c2.5-.8 5-.8 7.5.5 2.5-1.3 5-1.3 7.5-.5v12c-2.5-.8-5-.8-7.5.5-2.5-1.3-5-1.3-7.5-.5z",
        "M12 6v12.5",
        "M18.5 2.8c1.2 1.7.8 3.9-.9 6l-2.6 3-.8-3.5c2.2-.2 3.3-1.9 4.3-5.5z"
      ],
      overview: ["M4 4h6.5v6.5H4z", "M13.5 4H20v6.5h-6.5z", "M4 13.5h6.5V20H4z", "M13.5 13.5H20V20h-6.5z"],
      books: ["M5.5 4.5H18a2 2 0 0 1 2 2v13H7.5a2.5 2.5 0 0 1-2-2.4z", "M5.5 4.5v12.6", "M9 8.5h7", "M9 12h5"],
      characters: ["M9 11.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z", "M3.3 20c.4-3.3 2.5-5.6 5.7-5.6s5.3 2.3 5.7 5.6", "M16.5 5.4a2.6 2.6 0 1 1 .1 5.2", "M17.2 14.6c1.9.5 3.1 2.3 3.4 5"],
      relationships: ["M7 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M17 15.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M8.8 8.8l6.4 3.4", "M4.2 18.2h5.3a3 3 0 0 0 2.6-1.5l1-1.8"],
      storylines: ["M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M19 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M7 7l3 3", "M14 14l3 3"],
      world: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c-3 3-3 15 0 18c3-3 3-15 0-18z"],
      chapters: ["M6 3h9l3 3v15H6z", "M15 3v3h3", "M9 11h6", "M9 15h6", "M9 18h4"],
      export: ["M12 3v12", "M8 11l4 4 4-4", "M4 18v2h16v-2"],
      plus: ["M12 5v14", "M5 12h14"],
      close: ["M6 6l12 12", "M18 6L6 18"],
      edit: ["M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z", "M14 5l4 4"],
      check: ["M5 12l4 4L19 6"],
      archive: ["M3 7h18v3H3z", "M5 10v9h14v-9", "M9 14h6"],
      history: ["M12 7v5l3 2", "M4 12a8 8 0 1 0 2-5.3", "M4 4v4h4"],
      sparkles: ["M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z", "M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"],
      save: ["M5 4h12l3 3v13H5z", "M8 4v5h8V4", "M8 20v-6h8v6"],
      lock: ["M7 11V8a5 5 0 0 1 10 0v3", "M5 11h14v9H5z", "M12 14v3"],
      download: ["M12 4v11", "M8 11l4 4 4-4", "M5 20h14"],
      arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
      chevronDown: ["M6 9l6 6 6-6"],
    };

    function Icon({ name, size = 16 }) {
      const paths = ICONS[name] || ICONS.overview;
      return h("svg", {
        width: size, height: size, viewBox: "0 0 24 24", fill: "none",
        stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round",
        "aria-hidden": true, focusable: "false", className: "ns-icon",
      }, paths.map((d, index) => h("path", { key: index, d })));
    }

    function NsSelect({ compact = false, className = "", children, ...rest }) {
      return h("span", { className: "ns-select-wrap" + (compact ? " ns-select-wrap-compact" : "") },
        h("select", { ...rest, className: "ns-select" + (className ? " " + className : "") }, children),
        h("span", { className: "ns-select-caret", "aria-hidden": "true" }, h(Icon, { name: "chevronDown", size: 14 })));
    }

    const CSS = `
.ns-root { --ns-radius: 14px; height: 100%; min-height: 0; min-width: 0; display: flex; flex-direction: column; overflow: hidden; color: var(--ns-text); background: var(--ns-bg); font-family: inherit; font-size: 14px; line-height: 1.6; -webkit-font-smoothing: antialiased; transition: background-color 260ms ease, color 260ms ease; }
.ns-root[data-theme="host"] { --ns-bg: var(--dsw-alias-bg-base); --ns-surface: var(--dsw-alias-bg-layer-1); --ns-surface-2: var(--dsw-alias-bg-layer-2); --ns-overlay: var(--dsw-alias-bg-overlay); --ns-border: var(--dsw-alias-border-l1); --ns-border-strong: var(--dsw-alias-border-l2); --ns-border-control: var(--dsw-alias-border-l2); --ns-text: var(--dsw-alias-label-primary); --ns-muted: var(--dsw-alias-label-secondary); --ns-accent: var(--dsw-alias-brand-primary); --ns-success: var(--dsw-alias-state-success-primary); --ns-warn: var(--dsw-alias-state-warn-primary); --ns-danger: var(--dsw-alias-state-error-primary); --ns-idle: var(--dsw-alias-state-idle-primary); --ns-accent-soft: color-mix(in srgb, var(--ns-accent) 13%, var(--ns-surface)); --ns-accent-line: color-mix(in srgb, var(--ns-accent) 42%, var(--ns-border)); --ns-shadow: 0 18px 46px color-mix(in srgb, var(--ns-text) 12%, transparent); --ns-scrim: rgba(0, 0, 0, 0.46); }
.ns-root[data-theme="paper"] { color-scheme: light; --ns-bg: #edf2e4; --ns-surface: #f8faf2; --ns-surface-2: #e2ead6; --ns-overlay: #fcfdf7; --ns-border: #d3dec8; --ns-border-strong: #b6c7a8; --ns-border-control: #6e8769; --ns-text: #1f2e24; --ns-muted: #526453; --ns-accent: #2f6b4f; --ns-accent-soft: #dfece0; --ns-accent-line: #9fbea5; --ns-success: #326a4a; --ns-warn: #7d5612; --ns-danger: #9e3b32; --ns-idle: #8e9f8f; --ns-shadow: 0 18px 46px rgba(27, 54, 36, 0.16); --ns-scrim: rgba(20, 40, 28, 0.38); }
.ns-root[data-theme="night"] { color-scheme: dark; --ns-bg: #0f141c; --ns-surface: #171f2b; --ns-surface-2: #212b3a; --ns-overlay: #1b2432; --ns-border: #2b3747; --ns-border-strong: #415169; --ns-border-control: #5c6e86; --ns-text: #ede5d8; --ns-muted: #a4a699; --ns-accent: #d5a55f; --ns-accent-soft: #2a251e; --ns-accent-line: #75603f; --ns-success: #84bc97; --ns-warn: #e0b368; --ns-danger: #e28277; --ns-idle: #7d8b9c; --ns-shadow: 0 20px 52px rgba(0, 0, 0, 0.45); --ns-scrim: rgba(0, 0, 0, 0.62); }
.ns-root *, .ns-root *::before, .ns-root *::after { box-sizing: border-box; }
.ns-root :where(button, select, input, textarea, summary, a):focus-visible { outline: 2px solid var(--ns-accent); outline-offset: 2px; }
.ns-root button, .ns-root select, .ns-root input, .ns-root textarea { font: inherit; }
.ns-app { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--ns-bg); transition: background-color 260ms ease, color 260ms ease; }
.ns-chrome { flex: none; padding: calc(12px + var(--dsh-frame-top-clearance, 0px)) clamp(18px, 3vw, 36px) 0; background: color-mix(in srgb, var(--ns-bg) 90%, var(--ns-surface)); border-bottom: 1px solid var(--ns-border); transition: background-color 260ms ease, border-color 260ms ease; }
.ns-chrome-inner { width: 100%; max-width: 1280px; margin: 0 auto; }
.ns-topline { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; }
.ns-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
.ns-brand-mark { width: 38px; height: 38px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); }
.ns-brand-text { display: flex; flex-direction: column; min-width: 0; }
.ns-brand-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 21px; line-height: 1.2; font-weight: 600; letter-spacing: 0.02em; color: var(--ns-text); }
.ns-brand-tagline { margin-top: 2px; font-size: 11px; color: var(--ns-muted); letter-spacing: 0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 330px; }
.ns-top-controls { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: flex-end; gap: 10px 14px; }
.ns-control-group { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ns-control-label { font-size: 10px; line-height: 1.4; color: var(--ns-muted); letter-spacing: 0.08em; text-transform: uppercase; }
.ns-select { width: 100%; min-height: 34px; padding: 6px 28px 6px 10px; color: var(--ns-text); background: var(--ns-surface); border: 1px solid var(--ns-border-control); border-radius: 10px; font-size: 13px; line-height: 1.5; cursor: pointer; transition: background-color 240ms ease, border-color 170ms ease, color 240ms ease, box-shadow 180ms ease; }
.ns-select:hover:not(:disabled) { border-color: var(--ns-border-strong); }
.ns-select:disabled { opacity: 0.55; cursor: not-allowed; }
.ns-select option { background: var(--ns-surface); color: var(--ns-text); }
.ns-select-wrap { position: relative; display: block; width: 100%; min-width: 0; }
.ns-select-wrap > .ns-select { appearance: none; -webkit-appearance: none; padding-right: 32px; }
.ns-select-wrap-compact { display: inline-block; width: auto; max-width: 100%; }
.ns-select-wrap-compact > .ns-select { width: auto; }
.ns-select-caret { position: absolute; right: 10px; top: 50%; display: inline-flex; transform: translateY(-50%); color: var(--ns-muted); pointer-events: none; }
.ns-select-wrap > .ns-select:disabled + .ns-select-caret { opacity: 0.5; }
.ns-select-compact { width: auto; max-width: 220px; min-height: 32px; padding-top: 5px; padding-bottom: 5px; }
.ns-theme-switch { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--ns-border-control); border-radius: 10px; background: var(--ns-surface); }
.ns-theme-option { border: 0; background: transparent; color: var(--ns-muted); font-size: 12px; line-height: 1.4; padding: 5px 9px; min-height: 28px; border-radius: 8px; cursor: pointer; white-space: nowrap; }
.ns-theme-option:hover { color: var(--ns-text); background: var(--ns-surface-2); }
.ns-theme-option[aria-pressed="true"] { color: var(--ns-accent); background: var(--ns-accent-soft); font-weight: 600; }
.ns-tabs { display: flex; align-items: stretch; gap: 2px; margin-top: 10px; overflow-x: auto; scrollbar-width: none; }
.ns-tabs::-webkit-scrollbar { display: none; }
.ns-tab { display: inline-flex; align-items: center; gap: 7px; flex: none; padding: 9px 12px 11px; border: 0; border-bottom: 2px solid transparent; margin-bottom: -1px; background: transparent; color: var(--ns-muted); font-size: 13px; line-height: 1.4; cursor: pointer; white-space: nowrap; border-radius: 8px 8px 0 0; transition: color 160ms ease, background-color 160ms ease, border-color 180ms ease; }
.ns-tab:hover:not(:disabled) { color: var(--ns-text); background: color-mix(in srgb, var(--ns-surface) 65%, transparent); }
.ns-tab[aria-selected="true"] { color: var(--ns-text); border-bottom-color: var(--ns-accent); font-weight: 600; }
.ns-tab:disabled { opacity: 0.36; cursor: not-allowed; }
.ns-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; background: var(--ns-bg); scrollbar-gutter: stable; }
.ns-root[data-theme="paper"] .ns-scroll { background-image: radial-gradient(color-mix(in srgb, var(--ns-accent) 5%, transparent) 0.7px, transparent 0.8px); background-size: 7px 7px; }
.ns-content { width: 100%; max-width: 1280px; margin: 0 auto; padding: 26px clamp(18px, 3vw, 36px) 64px; }
.ns-icon { flex: none; display: block; }
.ns-serif { font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; }
.ns-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.ns-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 34px; padding: 0 13px; border: 1px solid var(--ns-border-control); border-radius: 10px; background: var(--ns-surface); color: var(--ns-text); font-size: 13px; line-height: 1.4; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background-color 170ms ease, border-color 170ms ease, color 170ms ease, transform 110ms ease, box-shadow 170ms ease; }
.ns-btn:hover:not(:disabled) { background: var(--ns-surface-2); border-color: var(--ns-border-strong); }
.ns-btn:active:not(:disabled) { transform: translateY(1px) scale(0.985); }
.ns-btn:disabled { opacity: 0.46; cursor: not-allowed; }
.ns-btn-primary { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); font-weight: 600; }
.ns-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-accent) 19%, var(--ns-surface)); border-color: var(--ns-accent); box-shadow: 0 5px 16px color-mix(in srgb, var(--ns-accent) 20%, transparent); }
.ns-btn-ghost { background: transparent; border-color: transparent; color: var(--ns-muted); }
.ns-btn-ghost:hover:not(:disabled) { background: var(--ns-surface-2); color: var(--ns-text); border-color: transparent; }
.ns-btn-sm { min-height: 29px; padding: 0 9px; border-radius: 8px; font-size: 12px; gap: 5px; }
.ns-btn-icon { width: 31px; height: 31px; min-height: 31px; padding: 0; }
.ns-btn-icon.ns-btn-sm { width: 27px; height: 27px; min-height: 27px; }
.ns-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; border: 1px solid transparent; font-size: 11px; line-height: 1.55; font-weight: 500; white-space: nowrap; background: var(--ns-surface-2); color: var(--ns-muted); }
.ns-badge-accent { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); }
.ns-badge-success { background: color-mix(in srgb, var(--ns-success) 14%, var(--ns-surface)); color: var(--ns-success); border-color: color-mix(in srgb, var(--ns-success) 35%, var(--ns-border)); }
.ns-badge-warn { background: color-mix(in srgb, var(--ns-warn) 14%, var(--ns-surface)); color: var(--ns-warn); border-color: color-mix(in srgb, var(--ns-warn) 35%, var(--ns-border)); }
.ns-badge-danger { background: color-mix(in srgb, var(--ns-danger) 13%, var(--ns-surface)); color: var(--ns-danger); border-color: color-mix(in srgb, var(--ns-danger) 35%, var(--ns-border)); }
.ns-badge-idle { color: var(--ns-muted); }
.ns-pagehead { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 14px 20px; margin-bottom: 20px; }
.ns-pagehead-text { max-width: 760px; }
.ns-page-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 25px; line-height: 1.3; font-weight: 600; letter-spacing: 0.015em; }
.ns-page-sub { margin: 7px 0 0; color: var(--ns-muted); font-size: 13px; line-height: 1.75; }
.ns-page-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ns-card { background: var(--ns-surface); border: 1px solid var(--ns-border); border-radius: 16px; }
.ns-pad { padding: 20px; }
.ns-empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 44px 22px; border: 1px dashed var(--ns-border-strong); border-radius: 18px; background: color-mix(in srgb, var(--ns-surface) 52%, transparent); }
.ns-empty-large { padding: 64px 24px; }
.ns-empty-icon { width: 52px; height: 52px; display: inline-flex; align-items: center; justify-content: center; border-radius: 15px; background: var(--ns-accent-soft); color: var(--ns-accent); margin-bottom: 14px; border: 1px solid var(--ns-accent-line); }
.ns-empty-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 20px; font-weight: 600; }
.ns-empty-desc { max-width: 520px; margin: 8px 0 18px; color: var(--ns-muted); font-size: 13px; line-height: 1.8; }
.ns-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-height: 60vh; color: var(--ns-muted); }
.ns-loading-mark { width: 48px; height: 48px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; background: var(--ns-accent-soft); color: var(--ns-accent); border: 1px solid var(--ns-accent-line); animation: ns-breathe 1.8s ease-in-out infinite; }
.ns-error-panel { max-width: 560px; margin: 10vh auto 0; text-align: center; padding: 32px; }
.ns-error-panel .ns-empty-title { color: var(--ns-text); }
.ns-safety { display: flex; align-items: flex-start; gap: 13px; padding: 16px 18px; border: 1px solid var(--ns-border); border-radius: 14px; background: color-mix(in srgb, var(--ns-surface) 72%, var(--ns-bg)); margin-bottom: 18px; }
.ns-safety-icon { flex: none; width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: var(--ns-accent-soft); color: var(--ns-accent); }
.ns-safety-body { min-width: 0; flex: 1; }
.ns-safety-title { margin: 0 0 2px; font-size: 13px; font-weight: 600; }
.ns-safety-desc { margin: 0; color: var(--ns-muted); font-size: 12px; line-height: 1.75; }
.ns-shelf-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
.ns-book-add { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 250px; width: 100%; padding: 24px; border: 1px dashed var(--ns-border-control); border-radius: 18px; background: color-mix(in srgb, var(--ns-surface) 34%, transparent); color: var(--ns-muted); text-align: center; cursor: pointer; transition: border-color 150ms ease, background 150ms ease, transform 150ms ease, color 150ms ease; }
.ns-book-add:hover { border-color: var(--ns-accent); background: var(--ns-accent-soft); color: var(--ns-text); transform: translateY(-1px); }
.ns-book-add-icon { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: 13px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); }
.ns-book-add-title { font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 17px; line-height: 1.4; font-weight: 600; color: var(--ns-text); }
.ns-book-add-desc { max-width: 195px; font-size: 12px; line-height: 1.7; color: var(--ns-muted); }
.ns-book-card { display: flex; flex-direction: column; overflow: hidden; border-radius: 18px; background: var(--ns-surface); border: 1px solid var(--ns-border); min-height: 100%; transition: border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease; }
.ns-book-card:hover { border-color: var(--ns-border-strong); transform: translateY(-1px); box-shadow: 0 8px 28px color-mix(in srgb, var(--ns-text) 7%, transparent); }
.ns-book-card-current { border-color: var(--ns-accent-line); box-shadow: inset 3px 0 0 var(--ns-accent); }
.ns-book-top { display: flex; gap: 14px; padding: 18px 18px 12px; }
.ns-book-cover { flex: none; width: 82px; height: 112px; border-radius: 5px 10px 10px 5px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; background: linear-gradient(150deg, var(--ns-surface-2), var(--ns-bg)); border: 1px solid var(--ns-border-strong); box-shadow: 3px 4px 0 color-mix(in srgb, var(--ns-border-strong) 50%, transparent); }
.ns-book-cover::before { content: ""; position: absolute; left: 8px; top: 0; bottom: 0; width: 1px; background: color-mix(in srgb, var(--ns-accent) 35%, transparent); }
.ns-book-cover-glyph { font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 32px; line-height: 1; color: var(--ns-accent); opacity: 0.92; padding-left: 8px; }
.ns-book-cover-rule { position: absolute; right: 11px; top: 14px; bottom: 14px; width: 1px; background: var(--ns-border-strong); opacity: 0.55; }
.ns-book-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.ns-book-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 19px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.ns-book-author { color: var(--ns-muted); font-size: 12px; }
.ns-book-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 3px; }
.ns-book-logline { color: var(--ns-muted); font-size: 12px; line-height: 1.7; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; }
.ns-book-stats { display: flex; flex-wrap: wrap; gap: 6px 12px; padding: 10px 18px 0; color: var(--ns-muted); font-size: 11px; }
.ns-book-actions { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 14px 18px 16px; margin-top: auto; }
.ns-backup-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 20px; margin-top: 20px; padding: 18px 20px; border: 1px solid var(--ns-border); border-radius: 16px; background: color-mix(in srgb, var(--ns-surface) 72%, var(--ns-bg)); }
.ns-backup-copy { min-width: 0; max-width: 720px; }
.ns-backup-title { margin: 0; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
.ns-backup-desc { margin: 4px 0 0; color: var(--ns-muted); font-size: 12px; }
.ns-hero { position: relative; overflow: hidden; padding: clamp(22px, 3vw, 34px); border: 1px solid var(--ns-border); border-radius: 22px; background: radial-gradient(110% 150% at 100% 0%, color-mix(in srgb, var(--ns-accent) 20%, transparent), transparent 58%), linear-gradient(135deg, var(--ns-surface), color-mix(in srgb, var(--ns-accent) 7%, var(--ns-surface))); }
.ns-hero::after { content: ""; position: absolute; right: -46px; bottom: -70px; width: 230px; height: 230px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--ns-accent) 25%, transparent); pointer-events: none; }
.ns-hero-inner { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 18px 30px; }
.ns-hero-copy { min-width: 0; max-width: 720px; }
.ns-eyebrow { margin: 0 0 8px; color: var(--ns-accent); font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
.ns-hero-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: clamp(29px, 4vw, 42px); line-height: 1.25; font-weight: 600; letter-spacing: 0.01em; overflow-wrap: anywhere; }
.ns-hero-logline { margin: 12px 0 0; max-width: 640px; color: var(--ns-text); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 15px; line-height: 1.85; opacity: 0.86; }
.ns-hero-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 14px; color: var(--ns-muted); font-size: 12px; }
.ns-hero-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
.ns-hero-seal { flex: none; width: 76px; height: 76px; border-radius: 20px; display: inline-flex; align-items: center; justify-content: center; color: var(--ns-accent); border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-surface) 65%, transparent); transform: rotate(3deg); }
.ns-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 11px; margin-top: 16px; }
.ns-stat { padding: 15px 16px 14px; border: 1px solid var(--ns-border); border-radius: 15px; background: var(--ns-surface); }
.ns-stat-value { display: block; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 25px; line-height: 1.25; font-weight: 600; font-variant-numeric: tabular-nums; }
.ns-stat-label { display: block; margin-top: 3px; color: var(--ns-muted); font-size: 11px; line-height: 1.5; }
.ns-dash-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 18px; margin-top: 18px; align-items: start; }
.ns-panel { border: 1px solid var(--ns-border); border-radius: 17px; background: var(--ns-surface); padding: 20px; min-width: 0; }
.ns-section-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.ns-section-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 17px; line-height: 1.4; font-weight: 600; }
.ns-section-desc { margin: 4px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-pipeline { display: flex; flex-direction: column; gap: 7px; }
.ns-step { display: flex; align-items: center; gap: 11px; width: 100%; padding: 9px 10px; border: 1px solid transparent; border-radius: 11px; background: transparent; color: var(--ns-text); text-align: left; cursor: pointer; }
.ns-step:hover { background: var(--ns-surface-2); border-color: var(--ns-border); }
.ns-step-index { flex: none; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 13px; font-weight: 600; background: var(--ns-surface-2); color: var(--ns-muted); border: 1px solid var(--ns-border); }
.ns-step-ready .ns-step-index { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); }
.ns-step-body { flex: 1; min-width: 0; }
.ns-step-title { display: block; font-size: 13px; font-weight: 500; }
.ns-step-meta { display: block; color: var(--ns-muted); font-size: 11px; margin-top: 1px; }
.ns-step-state { flex: none; font-size: 11px; color: var(--ns-muted); }
.ns-step-ready .ns-step-state { color: var(--ns-success); }
.ns-lock-card { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; padding: 14px; border-radius: 13px; border: 1px solid var(--ns-accent-line); background: var(--ns-accent-soft); }
.ns-lock-head { display: flex; align-items: center; gap: 8px; color: var(--ns-accent); font-size: 13px; font-weight: 600; }
.ns-lock-text { margin: 0; color: var(--ns-text); font-size: 12px; line-height: 1.75; }
.ns-lock-empty { border-color: var(--ns-border-strong); background: var(--ns-surface-2); }
.ns-lock-empty .ns-lock-head { color: var(--ns-muted); }
.ns-recent-list { display: flex; flex-direction: column; gap: 4px; }
.ns-recent-row { display: flex; align-items: center; gap: 11px; width: 100%; padding: 9px 8px; border: 1px solid transparent; border-radius: 11px; background: transparent; color: var(--ns-text); text-align: left; cursor: pointer; }
.ns-recent-row:hover { background: var(--ns-surface-2); border-color: var(--ns-border); }
.ns-recent-index { flex: none; width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: var(--ns-surface-2); border: 1px solid var(--ns-border); color: var(--ns-muted); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 13px; }
.ns-recent-body { min-width: 0; flex: 1; }
.ns-recent-title { display: block; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ns-recent-meta { display: block; margin-top: 2px; color: var(--ns-muted); font-size: 11px; }
.ns-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 14px; margin-bottom: 16px; }
.ns-toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.ns-search { min-width: 210px; flex: 1 1 220px; max-width: 360px; }
.ns-input, .ns-textarea, .ns-search { width: 100%; color: var(--ns-text); background: var(--ns-surface); border: 1px solid var(--ns-border-control); border-radius: 10px; padding: 8px 10px; font-size: 13px; line-height: 1.65; transition: border-color 170ms ease, background-color 240ms ease, color 240ms ease, box-shadow 180ms ease; }
.ns-input, .ns-search { min-height: 35px; }
.ns-search { min-height: 34px; }
.ns-input:hover, .ns-textarea:hover, .ns-search:hover { border-color: var(--ns-border-strong); }
.ns-input:focus, .ns-textarea:focus, .ns-search:focus { border-color: var(--ns-accent); outline: 2px solid color-mix(in srgb, var(--ns-accent) 32%, transparent); outline-offset: 1px; }
.ns-input::placeholder, .ns-textarea::placeholder, .ns-search::placeholder { color: var(--ns-muted); opacity: 0.74; }
.ns-textarea { resize: vertical; min-height: 72px; }
.ns-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(255px, 1fr)); gap: 14px; align-items: start; }
.ns-person-card { display: flex; flex-direction: column; padding: 16px; border: 1px solid var(--ns-border); border-radius: 15px; background: var(--ns-surface); min-width: 0; transition: border-color 130ms ease, transform 130ms ease; }
.ns-person-card:hover, .ns-rel-card:hover, .ns-line-card:hover, .ns-world-card:hover { border-color: var(--ns-border-strong); }
.ns-person-top { display: flex; align-items: flex-start; gap: 11px; min-width: 0; }
.ns-initial { flex: none; width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 17px; font-weight: 600; }
.ns-person-heading { min-width: 0; flex: 1; }
.ns-person-name { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 17px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.ns-person-role { margin-top: 2px; color: var(--ns-muted); font-size: 12px; }
.ns-person-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
.ns-person-text { margin: 10px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-person-text-clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.ns-card-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 13px; }
.ns-small-meta { color: var(--ns-muted); font-size: 11px; }
.ns-archived-note { width: 100%; margin: 0 0 14px; padding: 9px 12px; border-radius: 10px; background: var(--ns-surface-2); color: var(--ns-muted); font-size: 12px; line-height: 1.65; }
.ns-rel-card { display: flex; flex-direction: column; gap: 9px; padding: 16px; border: 1px solid var(--ns-border); border-radius: 15px; background: var(--ns-surface); min-width: 0; }
.ns-rel-route { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 16px; line-height: 1.4; font-weight: 600; }
.ns-rel-person { color: var(--ns-text); overflow-wrap: anywhere; }
.ns-rel-arrow { color: var(--ns-accent); font-family: inherit; font-size: 15px; }
.ns-rel-card-title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ns-rel-text { margin: 0; color: var(--ns-muted); font-size: 12px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-rel-sub { margin: 0; font-size: 11px; color: var(--ns-accent); font-weight: 600; letter-spacing: 0.04em; }
.ns-rel-block { padding: 10px 11px; border-radius: 11px; background: color-mix(in srgb, var(--ns-surface-2) 62%, transparent); border: 1px solid color-mix(in srgb, var(--ns-border) 70%, transparent); }
.ns-rel-block + .ns-rel-block { margin-top: -1px; }
.ns-rel-block .ns-rel-text { margin-top: 2px; color: var(--ns-text); opacity: 0.86; }
.ns-line-card { display: flex; flex-direction: column; gap: 11px; padding: 18px; border: 1px solid var(--ns-border); border-radius: 16px; background: var(--ns-surface); min-width: 0; margin-bottom: 10px; }
.ns-line-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.ns-line-title-wrap { min-width: 0; flex: 1; }
.ns-line-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 18px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.ns-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ns-line-summary { margin: 0; color: var(--ns-text); font-size: 13px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; opacity: 0.9; }
.ns-subhead { margin: 0 0 3px; color: var(--ns-accent); font-size: 11px; font-weight: 600; letter-spacing: 0.06em; }
.ns-line-beats { margin: 0; padding: 11px 13px; border-radius: 11px; background: color-mix(in srgb, var(--ns-surface-2) 55%, transparent); color: var(--ns-text); font-size: 12px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; font-family: inherit; }
.ns-line-links { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; color: var(--ns-muted); font-size: 12px; }
.ns-line-link-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 5px; min-width: 0; }
.ns-line-link-label { color: var(--ns-muted); font-size: 11px; }
.ns-lock-banner { display: flex; align-items: flex-start; gap: 12px; padding: 15px 17px; border: 1px solid var(--ns-accent-line); border-radius: 14px; background: var(--ns-accent-soft); margin-bottom: 16px; }
.ns-lock-banner .ns-lock-iconbox { flex: none; width: 33px; height: 33px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; background: color-mix(in srgb, var(--ns-surface) 58%, transparent); color: var(--ns-accent); border: 1px solid var(--ns-accent-line); }
.ns-lock-banner-body { min-width: 0; }
.ns-lock-banner-title { margin: 0; font-size: 13px; font-weight: 600; color: var(--ns-text); }
.ns-lock-banner-desc { margin: 3px 0 0; font-size: 12px; line-height: 1.7; color: var(--ns-text); opacity: 0.84; }
.ns-filter-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.ns-filter-pill { border: 1px solid var(--ns-border-control); background: transparent; color: var(--ns-muted); font-size: 12px; line-height: 1.5; padding: 4px 10px; border-radius: 999px; cursor: pointer; white-space: nowrap; }
.ns-filter-pill:hover { color: var(--ns-text); border-color: var(--ns-border-strong); background: var(--ns-surface); }
.ns-filter-pill[aria-pressed="true"] { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); font-weight: 600; }
.ns-world-card { display: flex; flex-direction: column; gap: 10px; padding: 18px; border: 1px solid var(--ns-border); border-radius: 16px; background: var(--ns-surface); min-width: 0; }
.ns-world-head { display: flex; align-items: flex-start; gap: 10px; }
.ns-world-cat { flex: none; }
.ns-world-title { margin: 0; flex: 1; min-width: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 18px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.ns-world-summary { margin: 0; color: var(--ns-text); font-size: 13px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; opacity: 0.88; }
.ns-constraint-box { padding: 10px 12px; border-left: 2px solid var(--ns-accent); background: color-mix(in srgb, var(--ns-accent) 7%, transparent); border-radius: 0 10px 10px 0; }
.ns-constraint-box .ns-subhead { color: var(--ns-accent); }
.ns-constraint-box .ns-rel-text { color: var(--ns-text); opacity: 0.9; }
.ns-details { border-top: 1px solid var(--ns-border); padding-top: 8px; }
.ns-details summary { cursor: pointer; color: var(--ns-muted); font-size: 12px; line-height: 1.6; list-style: none; display: flex; align-items: center; gap: 5px; width: fit-content; }
.ns-details summary::-webkit-details-marker { display: none; }
.ns-details summary::before { content: "▸"; color: var(--ns-accent); font-size: 10px; transition: transform 120ms ease; }
.ns-details[open] summary::before { transform: rotate(90deg); }
.ns-details-body { margin: 9px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-keywords { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.ns-chapter-layout { display: grid; grid-template-columns: 262px minmax(0, 1fr); gap: 16px; align-items: start; }
.ns-chapter-side { position: sticky; top: 14px; border: 1px solid var(--ns-border); border-radius: 16px; background: var(--ns-surface); padding: 14px; max-height: calc(100vh - 170px); display: flex; flex-direction: column; min-height: 0; }
.ns-chapter-side-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.ns-chapter-side-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 16px; font-weight: 600; }
.ns-chapter-list { display: flex; flex-direction: column; gap: 3px; overflow-y: auto; min-height: 0; margin: 0 -4px; padding: 0 4px 2px; }
.ns-chapter-item { display: flex; flex-direction: column; gap: 3px; width: 100%; text-align: left; padding: 9px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--ns-text); cursor: pointer; }
.ns-chapter-item:hover:not(:disabled) { background: var(--ns-surface-2); border-color: var(--ns-border); }
.ns-chapter-item:disabled { cursor: not-allowed; opacity: 0.65; }
.ns-chapter-item-selected { background: var(--ns-accent-soft); border-color: var(--ns-accent-line); }
.ns-chapter-item-selected:hover:not(:disabled) { background: var(--ns-accent-soft); }
.ns-chapter-item-top { display: flex; align-items: baseline; gap: 7px; min-width: 0; }
.ns-chapter-no { flex: none; color: var(--ns-accent); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 12px; font-weight: 600; }
.ns-chapter-name { min-width: 0; flex: 1; font-size: 13px; line-height: 1.5; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ns-chapter-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; color: var(--ns-muted); font-size: 11px; padding-left: 25px; }
.ns-chapter-list-foot { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--ns-border); }
.ns-chapter-work { min-width: 0; display: flex; flex-direction: column; gap: 13px; }
.ns-work-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 14px; }
.ns-work-heading { min-width: 0; flex: 1; }
.ns-work-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 22px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.ns-work-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; color: var(--ns-muted); font-size: 12px; }
.ns-work-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.ns-archived-banner { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border: 1px solid var(--ns-border-strong); border-radius: 11px; background: var(--ns-surface-2); color: var(--ns-muted); font-size: 12px; line-height: 1.65; }
.ns-gen-panel { padding: 16px; border: 1px solid var(--ns-border); border-radius: 16px; background: color-mix(in srgb, var(--ns-surface-2) 43%, var(--ns-surface)); }
.ns-gen-top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 14px; margin-bottom: 11px; }
.ns-gen-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 16px; line-height: 1.4; font-weight: 600; }
.ns-gen-sub { margin: 4px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-gen-context { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 11px; }
.ns-gen-grid { display: grid; grid-template-columns: minmax(0, 1fr) 150px; gap: 10px; align-items: start; }
.ns-gen-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ns-gen-label { color: var(--ns-muted); font-size: 11px; line-height: 1.5; }
.ns-gen-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.ns-gen-hint { margin: 9px 0 0; color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-inline-error { margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-danger) 40%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 9%, var(--ns-surface)); color: var(--ns-danger); font-size: 12px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-error-row { display: flex; align-items: flex-start; gap: 8px; margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-danger) 40%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 9%, var(--ns-surface)); color: var(--ns-danger); font-size: 12px; line-height: 1.7; }
.ns-error-row .ns-btn { flex: none; color: var(--ns-danger); border-color: transparent; background: transparent; }
.ns-error-text { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-inline-warn { margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-warn) 38%, var(--ns-border)); background: color-mix(in srgb, var(--ns-warn) 9%, var(--ns-surface)); color: var(--ns-warn); font-size: 12px; line-height: 1.7; }
.ns-gen-progress { margin-top: 11px; padding: 11px 12px; border-radius: 11px; border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-surface) 76%, transparent); }
.ns-progress-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; margin-bottom: 8px; font-size: 12px; color: var(--ns-text); }
.ns-progress-time { color: var(--ns-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.ns-progress-track { height: 4px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--ns-accent) 17%, var(--ns-surface-2)); }
.ns-progress-bar { height: 100%; width: 36%; border-radius: inherit; background: var(--ns-accent); animation: ns-slide 1.45s ease-in-out infinite; }
.ns-progress-note { margin: 8px 0 0; color: var(--ns-muted); font-size: 11px; line-height: 1.65; }
.ns-subtabs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; border-bottom: 1px solid var(--ns-border); padding-bottom: 0; }
.ns-subtab { display: inline-flex; align-items: center; gap: 6px; padding: 8px 11px 10px; border: 0; border-bottom: 2px solid transparent; margin-bottom: -1px; background: transparent; color: var(--ns-muted); font-size: 13px; cursor: pointer; border-radius: 8px 8px 0 0; white-space: nowrap; transition: color 160ms ease, background-color 160ms ease, border-color 180ms ease; }
.ns-subtab:hover:not(:disabled) { color: var(--ns-text); background: color-mix(in srgb, var(--ns-surface-2) 60%, transparent); }
.ns-subtab[aria-selected="true"] { color: var(--ns-text); border-bottom-color: var(--ns-accent); font-weight: 600; }
.ns-subtab:disabled { opacity: 0.5; cursor: not-allowed; }
.ns-subtab-count { color: var(--ns-muted); font-size: 11px; font-weight: 400; }
.ns-editor-wrap { display: flex; flex-direction: column; gap: 9px; animation: ns-panel-in 260ms cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.ns-editor-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.ns-editor-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.ns-editor-note { color: var(--ns-muted); font-size: 11px; line-height: 1.65; }
.ns-editor { width: 100%; min-height: 390px; resize: vertical; padding: 17px 18px; border: 1px solid var(--ns-border-control); border-radius: 14px; background: var(--ns-surface); color: var(--ns-text); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 15px; line-height: 1.95; letter-spacing: 0.01em; white-space: pre-wrap; transition: border-color 160ms ease, box-shadow 180ms ease, background-color 260ms ease, color 260ms ease; }
.ns-editor:focus { border-color: var(--ns-accent); outline: 2px solid color-mix(in srgb, var(--ns-accent) 32%, transparent); outline-offset: 1px; }
.ns-editor-prose { min-height: 480px; }
.ns-editor:disabled { opacity: 0.72; cursor: not-allowed; }
.ns-editor-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ns-draft-note { display: flex; align-items: flex-start; gap: 6px; color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-version-intro { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; padding: 11px 13px; border: 1px solid var(--ns-border); border-radius: 11px; background: color-mix(in srgb, var(--ns-surface-2) 45%, transparent); color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-version-section { margin-top: 18px; }
.ns-version-section-title { display: flex; align-items: center; gap: 7px; margin: 0 0 9px; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 15px; font-weight: 600; }
.ns-version-list { display: flex; flex-direction: column; gap: 9px; }
.ns-version-card { border: 1px solid var(--ns-border); border-radius: 13px; background: var(--ns-surface); padding: 12px 13px; }
.ns-version-card-current { border-color: var(--ns-accent-line); box-shadow: inset 3px 0 0 var(--ns-accent); background: color-mix(in srgb, var(--ns-accent-soft) 38%, var(--ns-surface)); }
.ns-version-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 12px; }
.ns-version-heading { min-width: 0; flex: 1; }
.ns-version-title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ns-version-no { font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 15px; font-weight: 600; color: var(--ns-text); }
.ns-version-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 9px; margin-top: 4px; color: var(--ns-muted); font-size: 11px; line-height: 1.6; }
.ns-version-excerpt { margin: 9px 0 0; color: var(--ns-text); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 13px; line-height: 1.8; opacity: 0.82; overflow-wrap: anywhere; }
.ns-version-details { margin-top: 7px; }
.ns-version-details summary { color: var(--ns-muted); font-size: 11px; cursor: pointer; width: fit-content; }
.ns-version-preview { margin: 9px 0 0; padding: 12px; max-height: 320px; overflow: auto; border-radius: 10px; background: var(--ns-surface-2); color: var(--ns-text); font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 13px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-version-empty { color: var(--ns-muted); font-size: 12px; padding: 12px 0; }
.ns-modal-backdrop { position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--ns-scrim); -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); animation: ns-fade-in 190ms ease-out both; }
.ns-modal { width: min(760px, 100%); max-height: min(90vh, 940px); display: flex; flex-direction: column; overflow: hidden; border-radius: 22px; border: 1px solid var(--ns-border-strong); background: var(--ns-overlay); color: var(--ns-text); box-shadow: var(--ns-shadow); animation: ns-modal-in 250ms cubic-bezier(0.22, 0.9, 0.28, 1) both; }
.ns-modal-narrow { width: min(460px, 100%); }
.ns-modal-head { flex: none; position: relative; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 20px 22px 17px; border-bottom: 1px solid var(--ns-border); background: radial-gradient(120% 160% at 100% 0%, color-mix(in srgb, var(--ns-accent) 15%, transparent), transparent 62%), linear-gradient(135deg, var(--ns-surface), var(--ns-overlay)); }
.ns-modal-head::after { content: ""; position: absolute; left: 22px; right: 22px; bottom: -1px; height: 1px; background: linear-gradient(90deg, var(--ns-accent-line), transparent 72%); pointer-events: none; }
.ns-modal-heading { flex: 1; min-width: 0; display: flex; align-items: center; gap: 11px; }
.ns-modal-icon { flex: none; width: 39px; height: 39px; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 78%, var(--ns-surface)); color: var(--ns-accent); }
.ns-modal-title { margin: 0; min-width: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 20px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.ns-modal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 19px 22px 0; background: var(--ns-overlay); overscroll-behavior: contain; }
.ns-modal-body-copy { margin: 0; color: var(--ns-muted); font-size: 13px; line-height: 1.8; }
.ns-modal-actions { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 14px 22px 18px; border-top: 1px solid var(--ns-border); background: color-mix(in srgb, var(--ns-overlay) 92%, var(--ns-surface)); }
.ns-modal-actions-split { justify-content: space-between; }
.ns-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px 16px; padding-bottom: 4px; }
.ns-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.ns-field-full { grid-column: 1 / -1; }
.ns-field-label { display: flex; align-items: center; gap: 5px; color: var(--ns-text); font-size: 12px; font-weight: 500; line-height: 1.5; }
.ns-required-mark { color: var(--ns-danger); }
.ns-field-hint { color: var(--ns-muted); font-size: 11px; line-height: 1.6; }
.ns-form-error { margin: 12px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-danger) 40%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 9%, var(--ns-overlay)); color: var(--ns-danger); font-size: 12px; line-height: 1.7; white-space: pre-wrap; }
.ns-form-note { margin: 13px 0 0; color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-check-row { display: flex; align-items: flex-start; gap: 8px; color: var(--ns-text); font-size: 12px; font-weight: 400; line-height: 1.6; cursor: pointer; }
.ns-check-row input { margin: 3px 0 0; accent-color: var(--ns-accent); width: 14px; height: 14px; flex: none; }
.ns-chip-group { display: flex; flex-wrap: wrap; gap: 6px; padding: 3px 0; }
.ns-chip { border: 1px solid var(--ns-border-control); background: var(--ns-surface); color: var(--ns-muted); border-radius: 999px; padding: 3px 9px; font-size: 12px; line-height: 1.55; cursor: pointer; }
.ns-chip:hover { color: var(--ns-text); border-color: var(--ns-border-strong); }
.ns-chip[aria-pressed="true"] { color: var(--ns-accent); border-color: var(--ns-accent-line); background: var(--ns-accent-soft); font-weight: 500; }
.ns-chip:disabled { opacity: 0.5; cursor: not-allowed; }
.ns-char-count { color: var(--ns-muted); font-size: 11px; font-weight: 400; }
.ns-export-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 16px; align-items: start; }
.ns-export-section { padding: 19px; }
.ns-chapter-check-list { display: flex; flex-direction: column; gap: 3px; margin-top: 4px; max-height: 410px; overflow-y: auto; }
.ns-chapter-check { display: flex; align-items: flex-start; gap: 9px; padding: 8px 9px; border: 1px solid transparent; border-radius: 10px; cursor: pointer; }
.ns-chapter-check:hover { background: var(--ns-surface-2); }
.ns-chapter-check input { flex: none; width: 15px; height: 15px; margin: 3px 0 0; accent-color: var(--ns-accent); }
.ns-chapter-check-body { min-width: 0; flex: 1; }
.ns-chapter-check-title { display: block; font-size: 13px; font-weight: 500; line-height: 1.5; overflow-wrap: anywhere; }
.ns-chapter-check-meta { display: block; color: var(--ns-muted); font-size: 11px; line-height: 1.6; margin-top: 2px; }
.ns-chapter-check-disabled { cursor: not-allowed; opacity: 0.56; }
.ns-export-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin-bottom: 7px; }
.ns-export-total { color: var(--ns-muted); font-size: 12px; line-height: 1.6; }
.ns-format-grid { display: flex; flex-direction: column; gap: 10px; margin-top: 11px; }
.ns-format-card { display: flex; align-items: flex-start; gap: 12px; padding: 14px; border: 1px solid var(--ns-border); border-radius: 13px; background: color-mix(in srgb, var(--ns-surface-2) 35%, var(--ns-surface)); }
.ns-format-icon { flex: none; width: 37px; height: 37px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; background: var(--ns-accent-soft); color: var(--ns-accent); border: 1px solid var(--ns-accent-line); }
.ns-format-copy { min-width: 0; flex: 1; }
.ns-format-title { margin: 0; font-family: Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", serif; font-size: 15px; font-weight: 600; line-height: 1.5; }
.ns-format-desc { margin: 2px 0 9px; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-export-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--ns-border); color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-toast { position: fixed; right: 26px; bottom: 26px; z-index: 1400; display: flex; align-items: flex-start; gap: 9px; max-width: min(440px, calc(100vw - 36px)); padding: 12px 15px; border-radius: 13px; border: 1px solid var(--ns-border-strong); background: var(--ns-overlay); color: var(--ns-text); box-shadow: var(--ns-shadow); font-size: 13px; line-height: 1.65; animation: ns-toast-in 180ms ease-out; }
.ns-toast-error { border-color: color-mix(in srgb, var(--ns-danger) 48%, var(--ns-border)); color: var(--ns-danger); }
.ns-toast-dot { flex: none; width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: var(--ns-success); }
.ns-toast-error .ns-toast-dot { background: var(--ns-danger); }
.ns-toast-message { min-width: 0; overflow-wrap: anywhere; }
.ns-modal [role="button"], .ns-root summary { -webkit-tap-highlight-color: transparent; }
.ns-page-transition { animation: ns-page-in 290ms cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.ns-card, .ns-panel, .ns-hero, .ns-stat, .ns-safety, .ns-backup-row, .ns-chapter-side, .ns-modal, .ns-modal-head, .ns-modal-actions, .ns-gen-panel, .ns-version-card { transition: background-color 260ms ease, border-color 260ms ease, color 260ms ease, box-shadow 260ms ease; }
.ns-chip, .ns-filter-pill, .ns-theme-option, .ns-theme-switch { transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease, box-shadow 180ms ease; }
.ns-select-caret { transition: color 240ms ease, opacity 160ms ease; }
.ns-modal-icon, .ns-book-add-icon { transition: background-color 260ms ease, border-color 260ms ease, color 260ms ease; }
.ns-modal .ns-form-grid > .ns-field { animation: ns-field-in 300ms cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.ns-modal .ns-form-grid > .ns-field:nth-child(2) { animation-delay: 24ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(3) { animation-delay: 48ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(4) { animation-delay: 72ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(5) { animation-delay: 96ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(6) { animation-delay: 118ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(7) { animation-delay: 138ms; }
.ns-modal .ns-form-grid > .ns-field:nth-child(n+8) { animation-delay: 152ms; }
.ns-form-error, .ns-inline-error, .ns-error-row, .ns-inline-warn { animation: ns-notice-in 200ms ease-out both; }
.ns-modal-backdrop-closing { animation: ns-fade-out 180ms ease-in both; pointer-events: none; }
.ns-modal-closing { animation: ns-modal-out 180ms cubic-bezier(0.4, 0, 1, 1) both; }
@keyframes ns-slide { 0% { transform: translateX(-105%); } 100% { transform: translateX(290%); } }
@keyframes ns-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ns-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes ns-modal-in { from { opacity: 0; transform: translateY(12px) scale(0.975); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes ns-modal-out { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(7px) scale(0.985); } }
@keyframes ns-page-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-panel-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-field-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-notice-in { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-breathe { 0%, 100% { transform: translateY(0); opacity: 0.8; } 50% { transform: translateY(-3px); opacity: 1; } }
@keyframes ns-toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 1020px) {
  .ns-dash-grid { grid-template-columns: minmax(0, 1fr); }
  .ns-export-grid { grid-template-columns: minmax(0, 1fr); }
  .ns-chapter-layout { grid-template-columns: 230px minmax(0, 1fr); }
  .ns-brand-tagline { max-width: 250px; }
}
@media (max-width: 820px) {
  .ns-chapter-layout { grid-template-columns: minmax(0, 1fr); }
  .ns-chapter-side { position: static; max-height: 270px; }
  .ns-chapter-list { max-height: 160px; }
  .ns-brand-tagline { display: none; }
  .ns-topline { align-items: flex-start; }
  .ns-top-controls { width: 100%; justify-content: flex-start; }
  .ns-select-compact { max-width: 100%; }
  .ns-control-group { flex: 1 1 170px; }
  .ns-control-group:last-child { flex: 0 0 auto; }
}
@media (max-width: 620px) {
  .ns-chrome { padding-inline: 16px; }
  .ns-content { padding: 20px 16px 48px; }
  .ns-page-title { font-size: 22px; }
  .ns-hero { padding: 20px; border-radius: 18px; }
  .ns-hero-seal { width: 54px; height: 54px; border-radius: 15px; }
  .ns-hero-seal .ns-icon { width: 26px; height: 26px; }
  .ns-form-grid { grid-template-columns: minmax(0, 1fr); }
  .ns-gen-grid { grid-template-columns: minmax(0, 1fr); }
  .ns-editor { padding: 14px; font-size: 14.5px; min-height: 330px; }
  .ns-modal-backdrop { padding: 10px; align-items: flex-end; }
  .ns-modal { max-height: 92vh; border-radius: 18px; }
  .ns-modal-head { padding: 17px 17px 12px; }
  .ns-modal-body { padding: 14px 17px 0; }
  .ns-modal-actions { padding: 12px 17px 15px; }
  .ns-work-head { gap: 8px; }
  .ns-work-actions { width: 100%; }
  .ns-control-group:last-child { flex: 0 0 auto; }
  .ns-theme-switch { width: fit-content; }
  .ns-toast { right: 16px; left: 16px; bottom: 16px; max-width: none; }
  .ns-panel, .ns-export-section { padding: 16px; }
  .ns-toolbar { align-items: flex-start; }
  .ns-search { max-width: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ns-root *, .ns-root *::before, .ns-root *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
}
`;

    function Button({ tone = "default", size = "md", icon, className = "", children, ...rest }) {
      const classes = [
        "ns-btn",
        tone === "primary" ? "ns-btn-primary" : "",
        tone === "ghost" ? "ns-btn-ghost" : "",
        size === "sm" ? "ns-btn-sm" : "",
        className,
      ].filter(Boolean).join(" ");
      return h("button", { type: "button", ...rest, className: classes },
        icon ? h(Icon, { name: icon, size: size === "sm" ? 13 : 15 }) : null,
        children === undefined || children === null || children === false ? null : children);
    }

    function IconButton({ label, icon, size = "md", ...rest }) {
      return h(Button, {
        ...rest, icon, size, "aria-label": label, title: label,
        className: "ns-btn-icon" + (rest.className ? " " + rest.className : ""),
      });
    }

    function Badge({ tone = "neutral", children }) {
      return h("span", { className: "ns-badge" + (tone === "neutral" ? "" : " ns-badge-" + tone) }, children);
    }

    function PageHead({ title, subtitle, actions }) {
      return h("div", { className: "ns-pagehead" },
        h("div", { className: "ns-pagehead-text" },
          h("h2", { className: "ns-page-title" }, title),
          subtitle ? h("p", { className: "ns-page-sub" }, subtitle) : null),
        actions ? h("div", { className: "ns-page-actions" }, actions) : null);
    }

    function EmptyState({ icon = "sparkles", title, desc, action, large = false }) {
      return h("div", { className: "ns-empty" + (large ? " ns-empty-large" : "") },
        h("span", { className: "ns-empty-icon" }, h(Icon, { name: icon, size: 25 })),
        h("h3", { className: "ns-empty-title" }, title),
        desc ? h("p", { className: "ns-empty-desc" }, desc) : null,
        action || null);
    }

    function CheckRow({ checked, onChange, label, disabled = false, ...rest }) {
      return h("label", { className: "ns-check-row" },
        h("input", { type: "checkbox", checked: !!checked, onChange: event => onChange(event.target.checked), disabled, ...rest }),
        h("span", null, label));
    }

    function Modal({ title, children, footer, onClose, narrow = false, busy = false, closing = false, icon = "sparkles", t }) {
      const dialogRef = useRef(null);
      const restoreRef = useRef(null);
      const closeRef = useRef(onClose);
      const busyRef = useRef(busy);
      closeRef.current = onClose;
      busyRef.current = busy;
      useEffect(() => {
        restoreRef.current = typeof document !== "undefined" ? document.activeElement : null;
        const dialog = dialogRef.current;
        if (dialog) {
          const preferred = dialog.querySelector('[data-autofocus="true"]') || dialog.querySelector("input, textarea, select") || dialog.querySelector("button");
          if (preferred) preferred.focus();
          else dialog.focus();
        }
        const onKeyDown = event => {
          if (event.key === "Escape") {
            if (!busyRef.current) {
              event.preventDefault();
              event.stopPropagation();
              closeRef.current();
            }
            return;
          }
          if (event.key !== "Tab") return;
          const focusable = dialog ? Array.from(dialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(element => element.getClientRects().length > 0) : [];
          if (focusable.length === 0) { event.preventDefault(); return; }
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          const active = document.activeElement;
          if (event.shiftKey && (active === first || !dialog.contains(active))) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
            event.preventDefault();
            first.focus();
          }
        };
        document.addEventListener("keydown", onKeyDown, true);
        return () => {
          document.removeEventListener("keydown", onKeyDown, true);
          const target = restoreRef.current;
          if (target && typeof target.focus === "function") {
            try { target.focus(); } catch (_error) { /* the invoker may be gone */ }
          }
        };
      }, []);
      return h("div", {
        className: "ns-modal-backdrop" + (closing ? " ns-modal-backdrop-closing" : ""),
        onMouseDown: event => { if (event.target === event.currentTarget && !busyRef.current) closeRef.current(); },
      }, h("div", {
        className: "ns-modal" + (narrow ? " ns-modal-narrow" : "") + (closing ? " ns-modal-closing" : ""),
        role: "dialog", "aria-modal": "true", "aria-label": title, ref: dialogRef, tabIndex: -1,
      },
        h("div", { className: "ns-modal-head" },
          h("div", { className: "ns-modal-heading" },
            icon ? h("span", { className: "ns-modal-icon", "aria-hidden": "true" }, h(Icon, { name: icon, size: 19 })) : null,
            h("h2", { className: "ns-modal-title" }, title)),
          h(IconButton, { label: t("common.close"), icon: "close", size: "sm", onClick: onClose, disabled: busy })),
        h("div", { className: "ns-modal-body" }, children),
        footer ? h("div", { className: "ns-modal-actions" }, footer) : null));
    }

    function FieldControl({ field, value, onChange, t, first = false, disabled = false, id, invalid = false }) {
      const placeholder = field.placeholderKey ? t(field.placeholderKey) : undefined;
      const shared = {
        "data-autofocus": first ? "true" : undefined,
        disabled,
        id,
        "aria-required": field.required ? "true" : undefined,
        "aria-invalid": invalid ? "true" : undefined,
        "aria-describedby": invalid ? "ns-form-error" : undefined,
      };
      if (field.type === "textarea") {
        return h("textarea", {
          ...shared, className: "ns-textarea", rows: field.rows || 3, value: value ?? "",
          placeholder, onChange: event => onChange(event.target.value),
        });
      }
      if (field.type === "select") {
        const options = field.options || [];
        return h(NsSelect, {
          ...shared, value: value ?? "",
          onChange: event => onChange(event.target.value),
        },
          h("option", { value: "" }, t("field.select")),
          options.map(option => h("option", { key: option.value, value: option.value }, option.label)));
      }
      if (field.type === "chips") {
        const options = field.options || [];
        const selected = Array.isArray(value) ? value : [];
        if (options.length === 0) {
          return h("p", { className: "ns-field-hint" }, field.emptyKey ? t(field.emptyKey) : t("common.noneLinked"));
        }
        return h("div", { className: "ns-chip-group", role: "group", "aria-label": t(field.labelKey) },
          options.map(option => h("button", {
            key: option.value, type: "button", className: "ns-chip", disabled,
            "aria-pressed": selected.includes(option.value),
            onClick: () => onChange(selected.includes(option.value) ? selected.filter(item => item !== option.value) : [...selected, option.value]),
          }, option.label)));
      }
      if (field.type === "number") {
        return h("input", {
          ...shared, className: "ns-input", type: "number", min: 0, step: 1,
          value: value ?? "", placeholder, onChange: event => onChange(event.target.value),
        });
      }
      return h("input", {
        ...shared, className: "ns-input", type: "text", value: value ?? "", placeholder,
        onChange: event => onChange(event.target.value),
      });
    }

    function EntityModal({ t, modal, data, book, closing = false, onClose, onSaved }) {
      const kind = modal.type;
      const record = modal.record || null;
      const isNew = !record;
      const [saving, setSaving] = useState(false);
      const [formError, setFormError] = useState("");
      const [errorField, setErrorField] = useState(null);
      const [confirmClose, setConfirmClose] = useState(false);
      const fields = useMemo(() => buildFields(kind, record, data, book, t, isNew), [kind, record, data, book, t, isNew]);
      const [values, setValues] = useState(() => initialValues(fields, record));
      const baselineRef = useRef(JSON.stringify(values));
      const dirty = JSON.stringify(values) !== baselineRef.current;

      const change = useCallback((key, value) => {
        setValues(previous => ({ ...previous, [key]: value }));
        setFormError("");
        setErrorField(null);
      }, []);

      function requestClose() {
        if (saving || closing) return;
        if (dirty) setConfirmClose(true);
        else onClose();
      }

      async function submit() {
        if (saving || closing) return;
        for (const field of fields) {
          if (!field.required) continue;
          const value = values[field.key];
          if ((typeof value === "string" && value.trim() === "") || (Array.isArray(value) && value.length === 0)) {
            setErrorField(field.key);
            setFormError(t("modal.required", { label: t(field.labelKey) }));
            return;
          }
        }
        setErrorField(null);
        setSaving(true);
        setFormError("");
        try {
          const payload = payloadFromValues(fields, values);
          let result;
          if (kind === "book") {
            result = await apiRequest("/books", { method: "POST", body: { ...payload, ...(record ? { id: record.id } : {}) } });
          } else if (kind === "chapter") {
            if (record) result = await apiRequest("/chapters/" + encodeURIComponent(record.id), { method: "POST", body: payload });
            else result = await apiRequest("/chapters", { method: "POST", body: { ...payload, bookId: book.id } });
          } else {
            const endpoint = { character: "/characters", relationship: "/relationships", storyline: "/storylines", world: "/world-entries" }[kind];
            result = await apiRequest(endpoint, {
              method: "POST",
              body: { ...payload, bookId: book ? book.id : "", ...(record ? { id: record.id } : {}) },
            });
          }
          onSaved(kind, result, isNew);
        } catch (error) {
          setErrorField(null);
          setFormError(errorText(t, error));
          setSaving(false);
        }
      }

      const title = t("modal." + kind + "." + (isNew ? "new" : "edit"));
      const modalIcon = { book: "books", character: "characters", relationship: "relationships", storyline: "storylines", world: "world", chapter: "chapters" }[kind] || "edit";
      const formModal = h(Modal, {
        title, icon: modalIcon, t, onClose: requestClose, busy: saving || closing, closing,
        footer: [
          h(Button, { key: "cancel", tone: "ghost", onClick: requestClose, disabled: saving || closing }, t("common.cancel")),
          h(Button, { key: "save", tone: "primary", icon: "save", onClick: submit, disabled: saving || closing }, saving ? t("common.saving") : t("common.save")),
        ],
      },
        h("div", { className: "ns-form-grid" },
          fields.map((field, index) => {
            if (field.type === "checkbox") {
              return h("div", { key: field.key, className: "ns-field ns-field-full" },
                h(CheckRow, { checked: !!values[field.key], onChange: next => change(field.key, next), label: t(field.labelKey), disabled: saving || closing }));
            }
            const controlId = "ns-field-" + field.key;
            const invalid = errorField === field.key;
            const control = h(FieldControl, {
              id: controlId, field, value: values[field.key], onChange: next => change(field.key, next),
              t, first: index === 0, disabled: saving || closing, invalid,
            });
            return h("div", { key: field.key, className: "ns-field" + (field.full ? " ns-field-full" : "") },
              h("label", { className: "ns-field-label", htmlFor: field.type === "chips" ? undefined : controlId },
                t(field.labelKey),
                field.required ? h("span", { className: "ns-required-mark", "aria-hidden": true }, "*") : null,
                field.type === "textarea" && field.showCount ? h("span", { className: "ns-char-count" }, String(values[field.key] ?? "").length) : null),
              control,
              field.hintKey ? h("span", { className: "ns-field-hint" }, t(field.hintKey)) : null);
          })),
        formError ? h("p", { id: "ns-form-error", className: "ns-form-error", role: "alert" }, formError) : null,
        kind !== "book" && !isNew ? h("p", { className: "ns-form-note" }, t("common.archiveHint")) : null);
      const discardModal = confirmClose ? h(Modal, {
        title: t("modal.unsavedTitle"), icon: "edit", t, narrow: true, onClose: () => setConfirmClose(false), busy: closing, closing,
        footer: [
          h(Button, { key: "keep", tone: "ghost", onClick: () => setConfirmClose(false), disabled: closing, "data-autofocus": "true" }, t("common.cancel")),
          h(Button, { key: "discard", tone: "primary", icon: "close", onClick: onClose, disabled: closing }, t("modal.unsavedConfirm")),
        ],
      }, h("p", { className: "ns-modal-body-copy" }, t("modal.unsavedDesc"))) : null;
      return h(React.Fragment, null, formModal, discardModal);
    }

    function selectOptions(values, labelFn) {
      return values.map(value => ({ value, label: labelFn(value) }));
    }

    function buildFields(kind, record, data, book, t, isNew) {
      const archived = { key: "archived", labelKey: "field.archived", type: "checkbox", full: true };
      if (kind === "book") {
        return [
          { key: "title", labelKey: "field.bookTitle", type: "text", required: true, full: true, placeholderKey: "field.bookTitlePlaceholder" },
          { key: "genre", labelKey: "field.genre", type: "text", placeholderKey: "field.genrePlaceholder" },
          { key: "status", labelKey: "field.status", type: "select", full: true, defaultValue: "planning", options: selectOptions(BOOK_STATUSES, value => bookStatusLabel(t, value)) },
          { key: "synopsis", labelKey: "field.synopsis", type: "textarea", rows: 4, full: true, placeholderKey: "field.synopsisPlaceholder" },
          { key: "tone", labelKey: "field.tone", type: "textarea", rows: 2, full: true, placeholderKey: "field.tonePlaceholder" },
          { key: "styleGuide", labelKey: "field.styleGuide", type: "textarea", rows: 3, full: true, placeholderKey: "field.styleGuidePlaceholder" },
        ];
      }
      if (kind === "character") {
        return [
          { key: "name", labelKey: "field.name", type: "text", required: true, placeholderKey: "field.namePlaceholder" },
          { key: "role", labelKey: "field.role", type: "text", placeholderKey: "field.rolePlaceholder" },
          { key: "aliases", labelKey: "field.aliases", type: "tags", full: true, placeholderKey: "field.aliasesPlaceholder" },
          { key: "identity", labelKey: "field.identity", type: "text", full: true, placeholderKey: "field.identityPlaceholder" },
          { key: "gender", labelKey: "field.gender", type: "text", placeholderKey: "field.genderPlaceholder" },
          { key: "age", labelKey: "field.age", type: "text", placeholderKey: "field.agePlaceholder" },
          { key: "appearance", labelKey: "field.appearance", type: "textarea", rows: 2, full: true, placeholderKey: "field.appearancePlaceholder" },
          { key: "personality", labelKey: "field.personality", type: "textarea", rows: 2, full: true, placeholderKey: "field.personalityPlaceholder" },
          { key: "motivation", labelKey: "field.motivation", type: "textarea", rows: 2, full: true, placeholderKey: "field.motivationPlaceholder" },
          { key: "abilities", labelKey: "field.abilities", type: "textarea", rows: 2, full: true, placeholderKey: "field.abilitiesPlaceholder" },
          { key: "background", labelKey: "field.background", type: "textarea", rows: 2, full: true, placeholderKey: "field.backgroundPlaceholder" },
          { key: "arc", labelKey: "field.arc", type: "textarea", rows: 2, full: true, placeholderKey: "field.arcPlaceholder" },
          { key: "secrets", labelKey: "field.secrets", type: "textarea", rows: 2, full: true, placeholderKey: "field.secretsPlaceholder" },
          { key: "speechStyle", labelKey: "field.speechStyle", type: "textarea", rows: 2, full: true, placeholderKey: "field.speechStylePlaceholder" },
          ...(!isNew ? [archived] : []),
        ];
      }
      const bookId = record ? record.bookId : (book ? book.id : "");
      const characters = (data ? data.characters : []).filter(item => item.bookId === bookId);
      const characterOptions = characters.map(item => ({
        value: item.id,
        label: item.name + (item.archived ? " · " + t("common.archived") : "") + (item.role ? " · " + item.role : ""),
      }));
      const characterChips = characters.map(item => ({ value: item.id, label: item.name + (item.archived ? " (" + t("common.archived") + ")" : "") }));
      if (kind === "relationship") {
        return [
          { key: "fromCharacterId", labelKey: "field.fromCharacterId", type: "select", required: true, options: characterOptions },
          { key: "toCharacterId", labelKey: "field.toCharacterId", type: "select", required: true, options: characterOptions },
          { key: "kind", labelKey: "field.kind", type: "select", full: true, defaultValue: "other", options: selectOptions(RELATION_KINDS, value => relationKindLabel(t, value)) },
          { key: "label", labelKey: "field.label", type: "text", full: true, placeholderKey: "field.labelPlaceholder" },
          { key: "description", labelKey: "field.description", type: "textarea", rows: 2, full: true, placeholderKey: "field.descriptionPlaceholder" },
          { key: "tension", labelKey: "field.tension", type: "textarea", rows: 2, full: true, placeholderKey: "field.tensionPlaceholder" },
          { key: "development", labelKey: "field.development", type: "textarea", rows: 2, full: true, placeholderKey: "field.developmentPlaceholder" },
          ...(!isNew ? [archived] : []),
        ];
      }
      const worldEntries = (data ? data.worldEntries : []).filter(item => item.bookId === bookId);
      const worldChips = worldEntries.map(item => ({ value: item.id, label: item.title + (item.archived ? " (" + t("common.archived") + ")" : "") }));
      if (kind === "storyline") {
        return [
          { key: "title", labelKey: "field.title", type: "text", required: true, full: true, placeholderKey: "field.chapterTitlePlaceholder" },
          { key: "type", labelKey: "field.type", type: "select", defaultValue: "main", options: selectOptions(STORY_TYPES, value => storyTypeLabel(t, value)) },
          { key: "status", labelKey: "field.status", type: "select", defaultValue: "planned", options: selectOptions(STORY_STATUSES, value => storyStatusLabel(t, value)) },
          { key: "order", labelKey: "field.order", type: "number", hintKey: "field.orderHint" },
          { key: "summary", labelKey: "field.summary", type: "textarea", rows: 3, full: true, placeholderKey: "field.summaryPlaceholder" },
          { key: "beats", labelKey: "field.beats", type: "textarea", rows: 5, full: true, placeholderKey: "field.beatsPlaceholder" },
          { key: "characterIds", labelKey: "field.characterIds", type: "chips", full: true, options: characterChips, emptyKey: "field.noCharacters" },
          { key: "worldEntryIds", labelKey: "field.worldEntryIds", type: "chips", full: true, options: worldChips, emptyKey: "field.noWorld" },
          ...(!isNew ? [archived] : []),
        ];
      }
      if (kind === "world") {
        return [
          { key: "category", labelKey: "field.category", type: "select", required: true, defaultValue: "geography", options: selectOptions(WORLD_CATEGORIES, value => worldCategoryLabel(t, value)) },
          { key: "title", labelKey: "field.title", type: "text", required: true, placeholderKey: "field.chapterTitlePlaceholder" },
          { key: "summary", labelKey: "field.summary", type: "textarea", rows: 2, full: true, placeholderKey: "field.summaryPlaceholder" },
          { key: "details", labelKey: "field.details", type: "textarea", rows: 5, full: true, placeholderKey: "field.detailsPlaceholder" },
          { key: "constraints", labelKey: "field.constraints", type: "textarea", rows: 4, full: true, placeholderKey: "field.constraintsPlaceholder" },
          { key: "keywords", labelKey: "field.keywords", type: "tags", full: true, placeholderKey: "field.keywordsPlaceholder" },
          ...(!isNew ? [archived] : []),
        ];
      }
      return [
        { key: "title", labelKey: "field.chapterTitle", type: "text", required: true, full: true, placeholderKey: "field.chapterTitlePlaceholder" },
        { key: "order", labelKey: "field.order", type: "number", hintKey: "field.orderHint" },
        ...(!isNew ? [archived] : []),
      ];
    }

    function initialValues(fields, record) {
      const values = {};
      for (const field of fields) {
        let value = record && record[field.key] !== undefined ? record[field.key] : field.defaultValue;
        if (field.type === "tags") value = Array.isArray(value) ? value.join(", ") : (value || "");
        else if (field.type === "chips") value = Array.isArray(value) ? value.slice() : [];
        else if (field.type === "checkbox") value = !!value;
        else if (value === undefined || value === null) value = "";
        else if (field.type === "number") value = String(value);
        values[field.key] = value;
      }
      return values;
    }

    function payloadFromValues(fields, values) {
      const payload = {};
      for (const field of fields) {
        const value = values[field.key];
        if (field.type === "checkbox") payload[field.key] = !!value;
        else if (field.type === "chips") payload[field.key] = Array.isArray(value) ? value.slice() : [];
        else if (field.type === "tags") payload[field.key] = String(value || "").split(/[,，、\n]/u).map(item => item.trim()).filter(Boolean);
        else if (field.type === "number") {
          if (value === "" || value === undefined || value === null) continue;
          const number = Number(value);
          payload[field.key] = Number.isFinite(number) ? number : value;
        } else payload[field.key] = value === undefined || value === null ? "" : String(value);
      }
      return payload;
    }

    function bookMetrics(data, bookId) {
      const chapters = data.chapters.filter(item => item.bookId === bookId);
      const activeChapters = chapters.filter(item => !item.archived);
      const chapterVersions = data.chapterVersions.filter(item => item.bookId === bookId);
      const outlineVersions = data.outlineVersions.filter(item => item.bookId === bookId);
      const versionById = new Map(chapterVersions.map(item => [item.id, item]));
      let selectedWords = 0;
      for (const chapter of activeChapters) {
        const version = chapter.selectedContentVersionId ? versionById.get(chapter.selectedContentVersionId) : null;
        if (version) selectedWords += version.wordCount || countChars(version.content);
      }
      return {
        characters: data.characters.filter(item => item.bookId === bookId && !item.archived).length,
        archivedCharacters: data.characters.filter(item => item.bookId === bookId && item.archived).length,
        relationships: data.relationships.filter(item => item.bookId === bookId && !item.archived).length,
        archivedRelationships: data.relationships.filter(item => item.bookId === bookId && item.archived).length,
        storylines: data.storylines.filter(item => item.bookId === bookId && !item.archived).length,
        archivedStorylines: data.storylines.filter(item => item.bookId === bookId && item.archived).length,
        worldEntries: data.worldEntries.filter(item => item.bookId === bookId && !item.archived).length,
        archivedWorldEntries: data.worldEntries.filter(item => item.bookId === bookId && item.archived).length,
        chapters: activeChapters.length,
        archivedChapters: chapters.filter(item => item.archived).length,
        chaptersWithContent: activeChapters.filter(item => item.selectedContentVersionId).length,
        outlineVersions: outlineVersions.length,
        contentVersions: chapterVersions.length,
        selectedWords,
      };
    }

    function BookShelf({ t, data, bookId, onSelect, onNewBook, onEdit, onBackup }) {
      const books = data.books;
      return h("div", null,
        h(PageHead, {
          title: t("books.title"),
          subtitle: t("books.subtitle"),
        }),
        h("div", { className: "ns-safety" },
          h("span", { className: "ns-safety-icon" }, h(Icon, { name: "lock", size: 17 })),
          h("div", { className: "ns-safety-body" },
            h("p", { className: "ns-safety-title" }, t("books.safetyTitle")),
            h("p", { className: "ns-safety-desc" }, t("books.safetyDesc")))),
        books.length === 0
          ? h(EmptyState, {
              icon: "books", title: t("books.noBooksTitle"), desc: t("books.noBooksDesc"), large: true,
              action: h(Button, { tone: "primary", icon: "plus", onClick: onNewBook }, t("app.newBook")),
            })
          : h("div", { className: "ns-shelf-grid" },
              books.map(book => {
                const metrics = bookMetrics(data, book.id);
                const glyph = Array.from(String(book.title || "").trim())[0] || "·";
                return h("article", { key: book.id, className: "ns-book-card" + (book.id === bookId ? " ns-book-card-current" : "") },
                  h("div", { className: "ns-book-top" },
                    h("div", { className: "ns-book-cover", "aria-hidden": "true" },
                      h("span", { className: "ns-book-cover-glyph" }, glyph),
                      h("span", { className: "ns-book-cover-rule" })),
                    h("div", { className: "ns-book-info" },
                      h("h3", { className: "ns-book-title" }, book.title),
                      book.genre ? h("span", { className: "ns-book-author" }, book.genre) : null,
                      h("div", { className: "ns-book-badges" },
                        h(Badge, { tone: "accent" }, bookStatusLabel(t, book.status)),
                        book.id === bookId ? h(Badge, { tone: "success" }, t("books.current")) : null,
                        h(Badge, null, t("books.keep"))))),
                  h("div", { className: "ns-book-stats" },
                    h("span", null, t("books.statsChapters", { count: metrics.chapters })),
                    h("span", null, t("books.statsWorld", { count: metrics.worldEntries })),
                    h("span", null, t("books.statsVersions", { count: metrics.outlineVersions + metrics.contentVersions }))),
                  h("div", { className: "ns-book-actions" },
                    h(Button, { size: "sm", tone: "ghost", icon: "edit", onClick: () => onEdit(book) }, t("books.edit")),
                    h(Button, { size: "sm", tone: book.id === bookId ? "default" : "primary", icon: "arrowRight", onClick: () => onSelect(book.id) }, t("books.enter"))));
              }),
              h("button", { type: "button", className: "ns-book-add", onClick: onNewBook },
                h("span", { className: "ns-book-add-icon", "aria-hidden": "true" }, h(Icon, { name: "plus", size: 22 })),
                h("span", { className: "ns-book-add-title" }, t("books.new")),
                h("span", { className: "ns-book-add-desc" }, t("books.newHint")))),
        h("div", { className: "ns-backup-row" },
          h("div", { className: "ns-backup-copy" },
            h("p", { className: "ns-backup-title" }, h(Icon, { name: "download", size: 15 }), t("books.backup")),
            h("p", { className: "ns-backup-desc" }, t("books.backupDesc"))),
          h(Button, { icon: "download", onClick: onBackup }, t("books.backup"))));
    }

    function Dashboard({ t, data, book, locale, onTab, onEditBook, onOpenChapter, onNewChapter }) {
      const metrics = bookMetrics(data, book.id);
      const metricsRows = [
        { label: t("dash.words"), value: metrics.selectedWords.toLocaleString(locale === "zh" ? "zh-CN" : "en-US") },
        { label: t("dash.chapters"), value: metrics.chapters },
        { label: t("dash.outlines"), value: metrics.outlineVersions },
        { label: t("dash.proseVersions"), value: metrics.contentVersions },
        { label: t("dash.worldEntries"), value: metrics.worldEntries },
        { label: t("dash.characters"), value: metrics.characters },
        { label: t("dash.relationships"), value: metrics.relationships },
        { label: t("dash.storylines"), value: metrics.storylines },
      ];
      const steps = [
        { key: "world", label: t("dash.stepWorld"), count: metrics.worldEntries, ready: metrics.worldEntries > 0, tab: "world" },
        { key: "characters", label: t("dash.stepCharacters"), count: metrics.characters, ready: metrics.characters > 0, tab: "characters" },
        { key: "relationships", label: t("dash.stepRelationships"), count: metrics.relationships, ready: metrics.relationships > 0, tab: "relationships" },
        { key: "storylines", label: t("dash.stepStory"), count: metrics.storylines, ready: metrics.storylines > 0, tab: "storylines" },
        { key: "chapters", label: t("dash.stepChapters"), count: metrics.chapters, ready: metrics.chapters > 0, tab: "chapters" },
      ];
      const outlineById = new Map(data.outlineVersions.map(item => [item.id, item]));
      const contentById = new Map(data.chapterVersions.map(item => [item.id, item]));
      const recent = data.chapters.filter(item => item.bookId === book.id)
        .slice().sort((a, b) => b.order - a.order || b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
      return h("div", null,
        h("section", { className: "ns-hero" },
          h("div", { className: "ns-hero-inner" },
            h("div", { className: "ns-hero-copy" },
              h("p", { className: "ns-eyebrow" }, t("dash.eyebrow")),
              h("h2", { className: "ns-hero-title" }, book.title),
              h("div", { className: "ns-hero-meta" },
                h(Badge, { tone: "accent" }, bookStatusLabel(t, book.status)),
                book.genre ? h("span", null, book.genre) : null),
              h("div", { className: "ns-hero-actions" },
                h(Button, { tone: "primary", icon: "sparkles", onClick: () => onTab("chapters") }, t("dash.continue")),
                h(Button, { icon: "edit", onClick: onEditBook }, t("dash.editBook")))),
            h("div", { className: "ns-hero-seal", "aria-hidden": "true" }, h(Icon, { name: "mark", size: 34 })))),
        h("div", { className: "ns-stats" },
          metricsRows.map(item => h("div", { key: item.label, className: "ns-stat" },
            h("span", { className: "ns-stat-value" }, item.value),
            h("span", { className: "ns-stat-label" }, item.label)))),
        h("div", { className: "ns-dash-grid" },
          h("section", { className: "ns-panel" },
            h("div", { className: "ns-section-head" },
              h("div", null,
                h("h3", { className: "ns-section-title" }, t("dash.pipelineTitle")),
                h("p", { className: "ns-section-desc" }, t("dash.pipelineDesc")))),
            h("div", { className: "ns-pipeline" },
              steps.map((step, index) => h("button", {
                key: step.key, type: "button", className: "ns-step" + (step.ready ? " ns-step-ready" : ""),
                onClick: () => onTab(step.tab),
              },
                h("span", { className: "ns-step-index" }, step.ready ? h(Icon, { name: "check", size: 13 }) : index + 1),
                h("span", { className: "ns-step-body" },
                  h("span", { className: "ns-step-title" }, step.label),
                  h("span", { className: "ns-step-meta" }, t("dash.stepCount", { count: step.count }))),
                h("span", { className: "ns-step-state" }, step.ready ? t("dash.ready") : t("dash.todo"))))),
            h("div", { className: "ns-lock-card" + (metrics.worldEntries === 0 ? " ns-lock-empty" : "") },
              h("div", { className: "ns-lock-head" },
                h(Icon, { name: "lock", size: 15 }),
                t("dash.worldLockTitle")),
              h("p", { className: "ns-lock-text" }, metrics.worldEntries === 0
                ? t("dash.worldLockEmpty")
                : t("dash.worldLockActive", { chapters: metrics.chapters, world: metrics.worldEntries })),
              metrics.worldEntries === 0 ? h(Button, { size: "sm", icon: "plus", onClick: () => onTab("world") }, t("dash.manage")) : null)),
          h("section", { className: "ns-panel" },
            h("div", { className: "ns-section-head" },
              h("div", null, h("h3", { className: "ns-section-title" }, t("dash.recent"))),
              h(Button, { size: "sm", icon: "plus", onClick: onNewChapter }, t("dash.addChapter"))),
            recent.length === 0
              ? h("p", { className: "ns-section-desc" }, t("dash.recentEmpty"))
              : h("div", { className: "ns-recent-list" },
                  recent.map(chapter => {
                    const outline = chapter.selectedOutlineVersionId ? outlineById.get(chapter.selectedOutlineVersionId) : null;
                    const prose = chapter.selectedContentVersionId ? contentById.get(chapter.selectedContentVersionId) : null;
                    return h("button", { key: chapter.id, type: "button", className: "ns-recent-row", onClick: () => onOpenChapter(chapter.id) },
                      h("span", { className: "ns-recent-index" }, chapter.order),
                      h("span", { className: "ns-recent-body" },
                        h("span", { className: "ns-recent-title" }, chapter.title),
                        h("span", { className: "ns-recent-meta" },
                          outline ? t("dash.outlineV", { v: outline.versionNo }) : t("dash.noOutline"),
                          " · ",
                          prose ? t("dash.contentV", { v: prose.versionNo }) : t("dash.noContent"),
                          chapter.archived ? " · " + t("common.archived") : "")),
                      h(Icon, { name: "arrowRight", size: 15 }));
                  })))));
    }

    function Characters({ t, data, book, onAdd, onEdit }) {
      const [showArchived, setShowArchived] = useState(false);
      const [query, setQuery] = useState("");
      const all = data.characters.filter(item => item.bookId === book.id);
      const archivedCount = all.filter(item => item.archived).length;
      const needle = query.trim().toLowerCase();
      const visible = all.filter(item => (showArchived || !item.archived))
        .filter(item => !needle || [item.name, item.role, item.identity, item.motivation, ...(item.aliases || [])].join(" ").toLowerCase().includes(needle))
        .slice().sort((a, b) => Number(a.archived) - Number(b.archived) || a.createdAt.localeCompare(b.createdAt));
      return h("div", null,
        h(PageHead, {
          title: t("characters.title"), subtitle: t("characters.subtitle"),
          actions: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("characters.add")),
        }),
        h("div", { className: "ns-toolbar" },
          h("div", { className: "ns-toolbar-group" },
            h("input", {
              className: "ns-search", type: "search", value: query,
              "aria-label": t("common.search"), placeholder: t("characters.search"),
              onChange: event => setQuery(event.target.value),
            })),
          archivedCount > 0 ? h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, onClick: () => setShowArchived(value => !value) },
            showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount })) : null),
        showArchived && archivedCount > 0 ? h("p", { className: "ns-archived-note" }, t("common.archiveHint")) : null,
        all.length === 0
          ? h(EmptyState, {
              icon: "characters", title: t("characters.empty"), desc: t("characters.emptyDesc"),
              action: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("characters.add")),
            })
          : visible.length === 0
            ? h(EmptyState, { icon: "characters", title: t("characters.noSearch"), desc: t("characters.emptyDesc") })
            : h("div", { className: "ns-grid-cards" },
                visible.map(person => {
                  const initial = Array.from(String(person.name || "").trim())[0] || "·";
                  const lines = [];
                  if (person.identity) lines.push(t("characters.identity", { text: person.identity }));
                  if (person.motivation) lines.push(t("characters.motivation", { text: person.motivation }));
                  if (person.personality) lines.push(person.personality);
                  return h("article", { key: person.id, className: "ns-person-card" },
                    h("div", { className: "ns-person-top" },
                      h("span", { className: "ns-initial", "aria-hidden": "true" }, initial),
                      h("div", { className: "ns-person-heading" },
                        h("h3", { className: "ns-person-name" }, person.name),
                        person.role ? h("div", { className: "ns-person-role" }, person.role) : null)),
                    h("div", { className: "ns-person-tags" },
                      person.archived ? h(Badge, { tone: "idle", icon: null }, t("common.archived")) : null,
                      (person.aliases || []).slice(0, 3).map(alias => h(Badge, { key: alias }, alias))),
                    lines.length > 0 ? h("p", { className: "ns-person-text ns-person-text-clamp" }, lines.join("\n")) : null,
                    h("div", { className: "ns-card-actions" },
                      h("span", { className: "ns-small-meta" }, person.age || person.gender || ""),
                      h(Button, { size: "sm", icon: "edit", onClick: () => onEdit(person) }, t("common.edit"))));
                })));
    }

    function Relationships({ t, data, book, onAdd, onEdit }) {
      const [showArchived, setShowArchived] = useState(false);
      const all = data.relationships.filter(item => item.bookId === book.id);
      const archivedCount = all.filter(item => item.archived).length;
      const characters = data.characters.filter(item => item.bookId === book.id);
      const names = new Map(characters.map(item => [item.id, item.name]));
      const canCreate = characters.length >= 2;
      const visible = all.filter(item => showArchived || !item.archived)
        .slice().sort((a, b) => Number(a.archived) - Number(b.archived) || a.createdAt.localeCompare(b.createdAt));
      const addButton = h(Button, { tone: "primary", icon: "plus", onClick: onAdd, disabled: !canCreate, title: canCreate ? undefined : t("rels.needTwo") }, t("rels.add"));
      return h("div", null,
        h(PageHead, { title: t("rels.title"), subtitle: t("rels.subtitle"), actions: addButton }),
        archivedCount > 0 ? h("div", { className: "ns-toolbar" },
          h("div", { className: "ns-toolbar-group" }),
          h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, onClick: () => setShowArchived(value => !value) },
            showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount }))) : null,
        showArchived && archivedCount > 0 ? h("p", { className: "ns-archived-note" }, t("common.archiveHint")) : null,
        !canCreate ? h("p", { className: "ns-inline-warn" }, t("rels.needTwo")) : null,
        all.length === 0
          ? h(EmptyState, {
              icon: "relationships", title: t("rels.empty"), desc: canCreate ? t("rels.emptyDesc") : t("rels.needTwo"),
              action: h(Button, { tone: "primary", icon: "plus", onClick: onAdd, disabled: !canCreate, title: canCreate ? undefined : t("rels.needTwo") }, t("rels.add")),
            })
          : visible.length === 0
            ? h(EmptyState, {
                icon: "archive", title: t("common.onlyArchived"), desc: t("common.archiveHint"),
                action: h(Button, { icon: "archive", onClick: () => setShowArchived(true) }, t("common.showArchived", { count: archivedCount })),
              })
            : h("div", { className: "ns-grid-cards" },
              visible.map(relation => {
                const fromName = names.get(relation.fromCharacterId) || t("common.unknown");
                const toName = names.get(relation.toCharacterId) || t("common.unknown");
                return h("article", { key: relation.id, className: "ns-rel-card" },
                  h("div", { className: "ns-rel-route" },
                    h("span", { className: "ns-rel-person" }, fromName),
                    h("span", { className: "ns-rel-arrow", "aria-hidden": "true" }, "→"),
                    h("span", { className: "ns-rel-person" }, toName)),
                  h("div", { className: "ns-rel-card-title" },
                    h(Badge, { tone: "accent" }, relationKindLabel(t, relation.kind)),
                    relation.label ? h(Badge, null, relation.label) : null,
                    relation.archived ? h(Badge, { tone: "idle" }, t("common.archived")) : null),
                  relation.description ? h("p", { className: "ns-rel-text" }, relation.description) : null,
                  relation.tension ? h("div", { className: "ns-rel-block" },
                    h("p", { className: "ns-rel-sub" }, t("rels.tension")),
                    h("p", { className: "ns-rel-text" }, relation.tension)) : null,
                  relation.development ? h("div", { className: "ns-rel-block" },
                    h("p", { className: "ns-rel-sub" }, t("rels.development")),
                    h("p", { className: "ns-rel-text" }, relation.development)) : null,
                  h("div", { className: "ns-card-actions" },
                    h("span", { className: "ns-small-meta" }),
                    h(Button, { size: "sm", icon: "edit", onClick: () => onEdit(relation) }, t("common.edit"))));
              })));
    }

    function Storylines({ t, data, book, onAdd, onEdit }) {
      const [showArchived, setShowArchived] = useState(false);
      const all = data.storylines.filter(item => item.bookId === book.id);
      const archivedCount = all.filter(item => item.archived).length;
      const names = new Map(data.characters.filter(item => item.bookId === book.id).map(item => [item.id, item.name]));
      const worldNames = new Map(data.worldEntries.filter(item => item.bookId === book.id).map(item => [item.id, item.title]));
      const visible = all.filter(item => showArchived || !item.archived)
        .slice().sort((a, b) => Number(a.archived) - Number(b.archived) || a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      return h("div", null,
        h(PageHead, {
          title: t("lines.title"), subtitle: t("lines.subtitle"),
          actions: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("lines.add")),
        }),
        archivedCount > 0 ? h("div", { className: "ns-toolbar" },
          h("div", { className: "ns-toolbar-group" }),
          h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, onClick: () => setShowArchived(value => !value) },
            showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount }))) : null,
        showArchived && archivedCount > 0 ? h("p", { className: "ns-archived-note" }, t("common.archiveHint")) : null,
        all.length === 0
          ? h(EmptyState, {
              icon: "storylines", title: t("lines.empty"), desc: t("lines.emptyDesc"),
              action: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("lines.add")),
            })
          : visible.length === 0
            ? h(EmptyState, {
                icon: "archive", title: t("common.onlyArchived"), desc: t("common.archiveHint"),
                action: h(Button, { icon: "archive", onClick: () => setShowArchived(true) }, t("common.showArchived", { count: archivedCount })),
              })
            : visible.map(line => {
              const linkedChars = (line.characterIds || []).map(id => ({ id, name: names.get(id) })).filter(item => item.name);
              const linkedWorld = (line.worldEntryIds || []).map(id => ({ id, name: worldNames.get(id) })).filter(item => item.name);
              return h("article", { key: line.id, className: "ns-line-card" },
                h("div", { className: "ns-line-head" },
                  h("div", { className: "ns-line-title-wrap" },
                    h("h3", { className: "ns-line-title" }, line.title),
                    h("div", { className: "ns-badges", style: { marginTop: "6px" } },
                      h(Badge, { tone: "accent" }, storyTypeLabel(t, line.type)),
                      h(Badge, { tone: line.status === "resolved" ? "success" : line.status === "active" ? "warn" : "neutral" }, storyStatusLabel(t, line.status)),
                      h(Badge, null, t("lines.order", { n: line.order })),
                      line.archived ? h(Badge, { tone: "idle" }, t("common.archived")) : null)),
                  h(Button, { size: "sm", icon: "edit", onClick: () => onEdit(line) }, t("common.edit"))),
                line.summary ? h("p", { className: "ns-line-summary" }, line.summary) : null,
                line.beats ? h("div", null,
                  h("p", { className: "ns-subhead" }, t("field.beats")),
                  h("pre", { className: "ns-line-beats" }, line.beats)) : null,
                (linkedChars.length > 0 || linkedWorld.length > 0) ? h("div", { className: "ns-line-links" },
                  linkedChars.length > 0 ? h("span", { className: "ns-line-link-group" },
                    h("span", { className: "ns-line-link-label" }, t("lines.linkedCharacters")),
                    linkedChars.map(person => h(Badge, { key: "c-" + person.id }, person.name))) : null,
                  linkedWorld.length > 0 ? h("span", { className: "ns-line-link-group" },
                    h("span", { className: "ns-line-link-label" }, t("lines.linkedWorld")),
                    linkedWorld.map(entry => h(Badge, { key: "w-" + entry.id, tone: "accent" }, entry.name))) : null) : null);
            }));
    }

    function WorldBible({ t, data, book, onAdd, onEdit }) {
      const [showArchived, setShowArchived] = useState(false);
      const [filter, setFilter] = useState("all");
      const all = data.worldEntries.filter(item => item.bookId === book.id);
      const archivedCount = all.filter(item => item.archived).length;
      const activeCount = all.length - archivedCount;
      const base = all.filter(item => showArchived || !item.archived);
      const presentCategories = Array.from(new Set(base.map(item => item.category)));
      const effectiveFilter = filter !== "all" && presentCategories.includes(filter) ? filter : "all";
      const visible = base.filter(item => effectiveFilter === "all" || item.category === effectiveFilter)
        .slice().sort((a, b) => Number(a.archived) - Number(b.archived) || a.category.localeCompare(b.category) || a.createdAt.localeCompare(b.createdAt));
      const categoryCount = category => base.filter(item => item.category === category).length;
      return h("div", null,
        h(PageHead, {
          title: t("world.title"), subtitle: t("world.subtitle"),
          actions: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("world.add")),
        }),
        h("div", { className: "ns-lock-banner" },
          h("span", { className: "ns-lock-iconbox" }, h(Icon, { name: "lock", size: 17 })),
          h("div", { className: "ns-lock-banner-body" },
            h("p", { className: "ns-lock-banner-title" }, t("world.lockTitle")),
            h("p", { className: "ns-lock-banner-desc" }, activeCount > 0 ? t("world.lockActive", { count: activeCount }) : t("world.lockEmpty")))),
        h("div", { className: "ns-filter-row", role: "group", "aria-label": t("field.category") },
          h("button", { type: "button", className: "ns-filter-pill", "aria-pressed": effectiveFilter === "all", onClick: () => setFilter("all") }, t("common.all") + " · " + base.length),
          presentCategories.map(category => h("button", {
            key: category, type: "button", className: "ns-filter-pill", "aria-pressed": effectiveFilter === category,
            onClick: () => setFilter(category),
          }, worldCategoryLabel(t, category) + " · " + categoryCount(category)))),
        h("div", { className: "ns-toolbar" },
          h("div", { className: "ns-toolbar-group" }),
          archivedCount > 0 ? h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, onClick: () => setShowArchived(value => !value) },
            showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount })) : null),
        showArchived && archivedCount > 0 ? h("p", { className: "ns-archived-note" }, t("common.archiveHint")) : null,
        all.length === 0
          ? h(EmptyState, {
              icon: "world", title: t("world.empty"), desc: t("world.emptyDesc"),
              action: h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("world.add")),
            })
          : visible.length === 0
            ? (base.length === 0
                ? h(EmptyState, {
                    icon: "archive", title: t("common.onlyArchived"), desc: t("common.archiveHint"),
                    action: h(Button, { icon: "archive", onClick: () => setShowArchived(true) }, t("common.showArchived", { count: archivedCount })),
                  })
                : h(EmptyState, { icon: "world", title: t("world.noMatch"), desc: t("world.emptyDesc") }))
            : h("div", { className: "ns-grid-cards" },
                visible.map(entry => h("article", { key: entry.id, className: "ns-world-card" },
                  h("div", { className: "ns-world-head" },
                    h(Badge, { tone: "accent" }, worldCategoryLabel(t, entry.category)),
                    h("h3", { className: "ns-world-title" }, entry.title),
                    entry.archived ? h(Badge, { tone: "idle" }, t("common.archived")) : null),
                  entry.summary ? h("p", { className: "ns-world-summary" }, entry.summary) : null,
                  entry.constraints ? h("div", { className: "ns-constraint-box" },
                    h("p", { className: "ns-subhead" }, t("field.constraints")),
                    h("p", { className: "ns-rel-text" }, entry.constraints)) : null,
                  entry.details ? h("details", { className: "ns-details" },
                    h("summary", null, t("field.details")),
                    h("p", { className: "ns-details-body" }, entry.details)) : null,
                  (entry.keywords || []).length > 0 ? h("div", { className: "ns-keywords" },
                    (entry.keywords || []).map(keyword => h(Badge, { key: keyword }, keyword))) : null,
                  h("div", { className: "ns-card-actions" },
                    h("span", { className: "ns-small-meta" }),
                    h(Button, { size: "sm", icon: "edit", onClick: () => onEdit(entry) }, t("common.edit")))))));
    }

    function Chapters({ t, data, book, locale, models, modelsLoading, chosenModel, onAddChapter, onEditChapter, refresh, notify, downloadExport, jump, onJumpConsumed, generationJobs, onGenerate, onDismissGenerationError }) {
      const chaptersAll = data.chapters.filter(item => item.bookId === book.id)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      const archivedCount = chaptersAll.filter(item => item.archived).length;
      const jumpNonce = jump ? jump.nonce : null;
      const chapterIdsKey = chaptersAll.map(item => item.id).join("|");
      const [selectedId, setSelectedId] = useState(() => {
        const jumped = jump && chaptersAll.find(item => item.id === jump.chapterId);
        const initial = jumped || chaptersAll.find(item => !item.archived) || chaptersAll[0];
        return initial ? initial.id : null;
      });
      const [showArchived, setShowArchived] = useState(false);
      const [view, setView] = useState("outline");
      const [focus, setFocus] = useState("");
      const [targetWords, setTargetWords] = useState(2500);
      const [drafts, setDrafts] = useState({ outline: null, content: null });
      const [savingKind, setSavingKind] = useState(null);
      const [selectingId, setSelectingId] = useState(null);
      const [exporting, setExporting] = useState(null);
      const [discardKind, setDiscardKind] = useState(null);
      const [discardClosing, setDiscardClosing] = useState(false);
      const [storageOk, setStorageOk] = useState(true);
      const [clock, setClock] = useState(Date.now());
      const discardTimerRef = useRef(null);

      const selectedChapter = selectedId ? chaptersAll.find(item => item.id === selectedId) || null : null;
      const selected = selectedChapter || null;
      const job = selected && generationJobs ? generationJobs[selected.id] || null : null;
      const runningJob = job && job.running ? job : null;
      const jobError = job && !job.running && job.error ? job.error : "";
      const runningJobStart = runningJob ? runningJob.startedAt : null;
      useEffect(() => {
        if (!jump || !jump.chapterId) return;
        const jumped = chaptersAll.find(item => item.id === jump.chapterId);
        if (jumped) setSelectedId(jumped.id);
        if (typeof onJumpConsumed === "function") onJumpConsumed();
      }, [jumpNonce]);
      useEffect(() => {
        if (selectedId && chaptersAll.some(item => item.id === selectedId)) return;
        const next = chaptersAll.find(item => !item.archived) || chaptersAll[0];
        setSelectedId(next ? next.id : null);
      }, [chapterIdsKey]);

      const selectedKey = selected ? selected.id : null;
      useEffect(() => {
        if (!selectedKey) return;
        const savedOutlineDraft = readDraft(selectedKey, "outline");
        const savedContentDraft = readDraft(selectedKey, "content");
        setDrafts({ outline: savedOutlineDraft, content: savedContentDraft });
        // Open a prose-only draft directly instead of hiding it behind Outline.
        setView(!savedOutlineDraft && savedContentDraft ? "content" : "outline");
        setFocus("");
        setTargetWords(2500);
        setDiscardKind(null);
        setDiscardClosing(false);
        setSavingKind(null);
        setSelectingId(null);
        setStorageOk(!((savedOutlineDraft && savedOutlineDraft.memoryOnly) || (savedContentDraft && savedContentDraft.memoryOnly)));
      }, [selectedKey]);

      useEffect(() => {
        if (!runningJobStart) return undefined;
        setClock(Date.now());
        const timer = window.setInterval(() => setClock(Date.now()), 1000);
        return () => window.clearInterval(timer);
      }, [runningJobStart]);

      useEffect(() => () => {
        if (discardTimerRef.current) window.clearTimeout(discardTimerRef.current);
      }, []);

      const outlineVersions = selected ? data.outlineVersions.filter(item => item.chapterId === selected.id).slice().sort((a, b) => b.versionNo - a.versionNo) : [];
      const contentVersions = selected ? data.chapterVersions.filter(item => item.chapterId === selected.id).slice().sort((a, b) => b.versionNo - a.versionNo) : [];
      const outlineById = new Map(outlineVersions.map(item => [item.id, item]));
      const contentById = new Map(contentVersions.map(item => [item.id, item]));
      const selectedOutline = selected && selected.selectedOutlineVersionId ? outlineById.get(selected.selectedOutlineVersionId) || null : null;
      const selectedContent = selected && selected.selectedContentVersionId ? contentById.get(selected.selectedContentVersionId) || null : null;
      const outlineText = selectedOutline ? selectedOutline.content : "";
      const contentText = selectedContent ? selectedContent.content : "";
      const outlineDraft = drafts.outline;
      const contentDraft = drafts.content;
      const outlineValue = outlineDraft ? outlineDraft.text : outlineText;
      const contentValue = contentDraft ? contentDraft.text : contentText;
      const dirtyOutline = !!outlineDraft && outlineDraft.text !== outlineText;
      const dirtyContent = !!contentDraft && contentDraft.text !== contentText;
      const hasDirty = dirtyOutline || dirtyContent;
      const archived = !!(selected && selected.archived);
      const actionBusy = savingKind !== null || selectingId !== null || exporting !== null;
      const listLocked = actionBusy;
      const workBusy = actionBusy || !!runningJob;
      const metrics = bookMetrics(data, book.id);
      const canStart = !!(models && models.available && !archived && !runningJob && !hasDirty && !workBusy);
      const canOutline = canStart;
      const canContent = canStart && !!selectedOutline;
      const visibleChapters = chaptersAll.filter(item => showArchived || !item.archived || item.id === selectedId);
      const elapsedSeconds = runningJob ? Math.max(0, Math.floor((clock - runningJob.startedAt) / 1000)) : 0;
      const canExport = !!selectedContent && !workBusy && !hasDirty;
      const exportTitle = !selectedContent ? t("chapters.noProseExport") : hasDirty ? t("chapters.dirtyBlock") : undefined;

      useEffect(() => {
        if (!selected) return;
        const clearOutline = !!outlineDraft && outlineDraft.text === outlineText;
        const clearContent = !!contentDraft && contentDraft.text === contentText;
        if (!clearOutline && !clearContent) return;
        // A draft that now exactly equals the selected version is redundant.
        // This also clears a stale component draft after an older save (made
        // before a remount) finished and selected that same content.
        if (clearOutline) writeDraft(selected.id, "outline", null);
        if (clearContent) writeDraft(selected.id, "content", null);
        setDrafts(previous => ({
          outline: clearOutline && previous.outline && previous.outline.text === outlineText ? null : previous.outline,
          content: clearContent && previous.content && previous.content.text === contentText ? null : previous.content,
        }));
      }, [outlineDraft, contentDraft, outlineText, contentText, selectedKey]);

      useEffect(() => {
        if (!hasDirty) return undefined;
        const onBeforeUnload = event => {
          event.preventDefault();
          event.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
      }, [hasDirty]);

      function editText(kind, text) {
        if (!selected || archived || workBusy) return;
        const serverText = kind === "outline" ? outlineText : contentText;
        const baseVersion = kind === "outline" ? selectedOutline : selectedContent;
        const nextDraft = text === serverText ? null : { text, baseVersionId: baseVersion ? baseVersion.id : null, savedAt: Date.now() };
        const next = { ...drafts, [kind]: nextDraft };
        setDrafts(next);
        const cached = writeDraft(selected.id, kind, nextDraft);
        if (!cached) setStorageOk(false);
      }

      function closeDiscardModal(after) {
        if (discardClosing) return;
        setDiscardClosing(true);
        discardTimerRef.current = window.setTimeout(() => {
          discardTimerRef.current = null;
          setDiscardKind(null);
          setDiscardClosing(false);
          if (typeof after === "function") after();
        }, 180);
      }

      function discardDraft(kind) {
        if (!selected) return;
        writeDraft(selected.id, kind, null);
        const next = { ...drafts, [kind]: null };
        setDrafts(next);
        setStorageOk(true);
        notify(t("toast.draftDiscarded"), "success");
      }

      async function saveDraft(kind) {
        if (!selected || workBusy) return;
        const draft = kind === "outline" ? outlineDraft : contentDraft;
        if (!draft) return;
        setSavingKind(kind);
        try {
          const result = await apiRequest("/chapters/" + encodeURIComponent(selected.id) + "/" + (kind === "outline" ? "outline" : "content"), {
            method: "POST", body: { content: draft.text },
          });
          // Clearing is safe only if the stored draft is still the text that
          // was saved. A newer draft created after leaving this component must
          // survive an older request that resolves late.
          const currentDraft = readDraft(selected.id, kind);
          if (!currentDraft || currentDraft.text === draft.text) {
            writeDraft(selected.id, kind, null);
            setDrafts({ ...drafts, [kind]: null });
          }
          notifyDataChanged();
          await refresh();
          notifyNotice(t("toast.versionSaved", { v: result.version.versionNo }), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          setSavingKind(null);
        }
      }

      function requestGeneration(kind) {
        if (!selected || workBusy) return;
        if (hasDirty) {
          notify(t("chapters.dirtyBlock"), "error");
          return;
        }
        if (!models || !models.available || !chosenModel) {
          notify(t("chapters.noModel"), "error");
          return;
        }
        if (kind === "content" && !selectedOutline) {
          notify(t("chapters.needOutline"), "error");
          return;
        }
        onGenerate(selected.id, kind, {
          focus,
          targetWords,
          provider: chosenModel.provider,
          model: chosenModel.model,
        });
      }

      async function selectVersion(kind, versionId) {
        if (!selected || hasDirty || archived || workBusy) return;
        setSelectingId(versionId);
        try {
          await apiRequest("/chapters/" + encodeURIComponent(selected.id) + "/" + (kind === "outline" ? "select-outline" : "select-content"), {
            method: "POST", body: { versionId },
          });
          notifyDataChanged();
          await refresh();
          notifyNotice(t("toast.versionSelected"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          setSelectingId(null);
        }
      }

      async function exportChapter(format) {
        if (!selected || !selectedContent || workBusy || hasDirty) return;
        setExporting(format);
        try {
          const result = await downloadExport([selected.id], format);
          if (result.skipped > 0) notify(t("toast.exportPartial", { count: result.count, skipped: result.skipped }), "success");
          else notify(t("toast.exported", { count: result.count, format: format === "pdf" ? "PDF" : "Word" }), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          setExporting(null);
        }
      }

      function versionCard(kind, version) {
        const isSelected = kind === "outline" ? !!(selected && selected.selectedOutlineVersionId === version.id) : !!(selected && selected.selectedContentVersionId === version.id);
        const current = isSelected;
        const versionLabel = t(kind === "outline" ? "dash.outlineV" : "dash.contentV", { v: version.versionNo });
        const baseOutline = kind === "content" && version.outlineVersionId ? outlineById.get(version.outlineVersionId) : null;
        const model = version.provider || version.model ? (version.provider ? version.provider + " / " : "") + (version.model || "") : "";
        return h("article", { key: version.id, className: "ns-version-card" + (current ? " ns-version-card-current" : "") },
          h("div", { className: "ns-version-head" },
            h("div", { className: "ns-version-heading" },
              h("div", { className: "ns-version-title" },
                h("span", { className: "ns-version-no" }, versionLabel),
                current ? h(Badge, { tone: "success" }, t("chapters.current")) : null),
              h("div", { className: "ns-version-meta" },
                h("span", null, version.origin === "ai" ? t("chapters.versionAi") : t("chapters.versionManual")),
                h("span", null, formatDate(version.createdAt, locale)),
                h("span", null, t("common.words", { count: version.wordCount || countChars(version.content) })),
                baseOutline ? h("span", null, t("chapters.versionOutline", { v: baseOutline.versionNo })) : null,
                model ? h("span", null, t("chapters.versionModel", { name: model })) : null),
              version.instruction ? h("div", { className: "ns-version-meta" },
                h("span", null, t("chapters.versionInstruction", { text: excerpt(version.instruction, 90) }))) : null),
            current ? null : h(Button, {
              size: "sm", icon: "check", onClick: () => selectVersion(kind, version.id),
              disabled: archived || hasDirty || workBusy,
              title: archived ? t("chapters.archivedBanner") : hasDirty ? t("chapters.dirtyBlock") : undefined,
            }, selectingId === version.id ? t("common.saving") : t("chapters.setCurrent"))),
          h("p", { className: "ns-version-excerpt" }, excerpt(version.content, 220)),
          h("details", { className: "ns-version-details" },
            h("summary", null, t("common.details")),
            h("pre", { className: "ns-version-preview" }, version.content)));
      }

      const versionSections = [
        { kind: "outline", title: t("chapters.outlineVersions"), versions: outlineVersions, icon: "sparkles" },
        { kind: "content", title: t("chapters.proseVersions"), versions: contentVersions, icon: "save" },
      ];

      return h("div", null,
        h(PageHead, {
          title: t("chapters.title"), subtitle: t("chapters.subtitle"),
          actions: h(Button, { tone: "primary", icon: "plus", onClick: onAddChapter, disabled: actionBusy }, t("chapters.add")),
        }),
        chaptersAll.length === 0
          ? h(EmptyState, {
              icon: "chapters", title: t("chapters.empty"), desc: t("chapters.emptyDesc"), large: true,
              action: h(Button, { tone: "primary", icon: "plus", onClick: onAddChapter }, t("chapters.add")),
            })
          : h("div", { className: "ns-chapter-layout" },
              h("aside", { className: "ns-chapter-side" },
                h("div", { className: "ns-chapter-side-head" },
                  h("h3", { className: "ns-chapter-side-title" }, t("chapters.list")),
                  h(IconButton, { label: t("chapters.add"), icon: "plus", size: "sm", onClick: onAddChapter, disabled: actionBusy })),
                h("div", { className: "ns-chapter-list", "aria-label": t("chapters.list") },
                  visibleChapters.map(chapter => {
                    const outline = chapter.selectedOutlineVersionId ? data.outlineVersions.find(item => item.id === chapter.selectedOutlineVersionId) : null;
                    const prose = chapter.selectedContentVersionId ? data.chapterVersions.find(item => item.id === chapter.selectedContentVersionId) : null;
                    const isSelected = chapter.id === selectedId;
                    const hasDraft = !!(readDraft(chapter.id, "outline") || readDraft(chapter.id, "content")) || (isSelected && hasDirty);
                    const isRunning = !!(generationJobs && generationJobs[chapter.id] && generationJobs[chapter.id].running);
                    return h("button", {
                      key: chapter.id, type: "button", disabled: listLocked && !isSelected,
                      className: "ns-chapter-item" + (isSelected ? " ns-chapter-item-selected" : ""),
                      "aria-current": isSelected ? "true" : undefined,
                      onClick: () => setSelectedId(chapter.id),
                    },
                      h("span", { className: "ns-chapter-item-top" },
                        h("span", { className: "ns-chapter-no" }, chapter.order),
                        h("span", { className: "ns-chapter-name" }, chapter.title),
                        isRunning ? h(Badge, { tone: "accent" }, t("chapters.runningBadge")) : null,
                        hasDraft ? h(Badge, { tone: "warn" }, t("chapters.draftBadge")) : null,
                        chapter.archived ? h(Badge, { tone: "idle" }, t("common.archived")) : null),
                      h("span", { className: "ns-chapter-meta" },
                        outline ? t("dash.outlineV", { v: outline.versionNo }) : t("dash.noOutline"),
                        " · ",
                        prose ? t("dash.contentV", { v: prose.versionNo }) : t("dash.noContent")));
                  })),
                archivedCount > 0 ? h("div", { className: "ns-chapter-list-foot" },
                  h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, onClick: () => setShowArchived(value => !value) },
                    showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount }))) : null),
              selected ? h("section", { className: "ns-chapter-work" },
                h("div", { className: "ns-work-head" },
                  h("div", { className: "ns-work-heading" },
                    h("h3", { className: "ns-work-title" }, t("chapters.numberTitle", { n: selected.order, title: selected.title })),
                    h("div", { className: "ns-work-meta" },
                      selectedOutline ? h(Badge, { tone: "accent" }, t("dash.outlineV", { v: selectedOutline.versionNo })) : h(Badge, { tone: "idle" }, t("chapters.noOutline")),
                      selectedContent ? h(Badge, { tone: "success" }, t("dash.contentV", { v: selectedContent.versionNo })) : h(Badge, { tone: "idle" }, t("chapters.noProse")),
                      selectedContent ? h("span", null, t("common.words", { count: selectedContent.wordCount || countChars(selectedContent.content) })) : null,
                      archived ? h(Badge, { tone: "idle" }, t("chapters.archivedBadge")) : null)),
                  h("div", { className: "ns-work-actions" },
                    h(Button, { size: "sm", icon: "edit", onClick: () => onEditChapter(selected), disabled: workBusy }, t("chapters.edit")),
                    h(Button, {
                      size: "sm", icon: "download", onClick: () => exportChapter("docx"),
                      disabled: !canExport, title: exportTitle,
                    }, exporting === "docx" ? t("chapters.exporting") : t("chapters.exportWord")),
                    h(Button, {
                      size: "sm", icon: "download", onClick: () => exportChapter("pdf"),
                      disabled: !canExport, title: exportTitle,
                    }, exporting === "pdf" ? t("chapters.exporting") : t("chapters.exportPdf")))),
                archived ? h("div", { className: "ns-archived-banner" },
                  h(Icon, { name: "archive", size: 15 }), t("chapters.archivedBanner")) : null,
                h("div", { className: "ns-gen-panel" },
                  h("div", { className: "ns-gen-top" },
                    h("div", null,
                      h("h4", { className: "ns-gen-title" }, t("chapters.generationTitle")),
                      h("p", { className: "ns-gen-sub" }, t("chapters.generationSubtitle")))),
                  h("p", { className: "ns-gen-sub", style: { marginTop: "-5px", marginBottom: "10px" } },
                    t("chapters.context", { world: metrics.worldEntries, characters: metrics.characters, relations: metrics.relationships, storylines: metrics.storylines })),
                  h("div", { className: "ns-gen-grid" },
                    h("div", { className: "ns-gen-field" },
                      h("label", { className: "ns-gen-label", htmlFor: "ns-focus" }, t("chapters.focus")),
                      h("textarea", {
                        id: "ns-focus", className: "ns-textarea", rows: 2, value: focus,
                        placeholder: t("chapters.focusPlaceholder"), disabled: archived || !!runningJob,
                        onChange: event => setFocus(event.target.value),
                      })),
                    h("div", { className: "ns-gen-field" },
                      h("label", { className: "ns-gen-label", htmlFor: "ns-target" }, t("chapters.targetWords")),
                      h(NsSelect, {
                        id: "ns-target", value: targetWords, disabled: archived || !!runningJob,
                        onChange: event => setTargetWords(Number(event.target.value)),
                      }, LIQUID_WORDS.map(words => h("option", { key: words, value: words }, t("chapters.wordsOption", { count: words })))))),
                  h("div", { className: "ns-gen-actions" },
                    h(Button, {
                      icon: "sparkles", onClick: () => requestGeneration("outline"), disabled: !canOutline,
                      title: hasDirty ? t("chapters.dirtyBlock") : !models || !models.available ? t("chapters.noModel") : archived ? t("chapters.archivedBanner") : undefined,
                    }, runningJob && runningJob.kind === "outline" ? t("chapters.generatingOutline") : t("chapters.generateOutline")),
                    h(Button, {
                      tone: "primary", icon: "sparkles", onClick: () => requestGeneration("content"), disabled: !canContent,
                      title: hasDirty ? t("chapters.dirtyBlock") : !selectedOutline ? t("chapters.needOutline") : !models || !models.available ? t("chapters.noModel") : archived ? t("chapters.archivedBanner") : undefined,
                    }, runningJob && runningJob.kind === "content" ? t("chapters.generatingContent") : t("chapters.generateContent"))),
                  modelsLoading ? h("p", { className: "ns-gen-hint" }, t("model.loading")) : !models || !models.available ? h("p", { className: "ns-inline-warn" }, t("chapters.noModel")) : null,
                  !selectedOutline && models && models.available ? h("p", { className: "ns-gen-hint" }, t("chapters.needOutline")) : null,
                  hasDirty ? h("p", { className: "ns-inline-warn" }, t("chapters.dirtyBlock")) : null,
                  h("p", { className: "ns-gen-hint" }, t("chapters.regenHint")),
                  runningJob ? h("div", { className: "ns-gen-progress", role: "status", "aria-live": "polite" },
                    h("div", { className: "ns-progress-head" },
                      h("span", null, runningJob.kind === "outline" ? t("chapters.generatingOutline") : t("chapters.generatingContent")),
                      h("span", { className: "ns-progress-time" }, t("chapters.elapsed", { seconds: elapsedSeconds }))),
                    h("div", { className: "ns-progress-track", role: "progressbar", "aria-label": runningJob.kind === "outline" ? t("chapters.generatingOutline") : t("chapters.generatingContent") },
                      h("div", { className: "ns-progress-bar" })),
                    h("p", { className: "ns-progress-note" }, t("chapters.generationSlow"))) : null,
                  jobError ? h("div", { className: "ns-error-row", role: "alert" },
                    h("span", { className: "ns-error-text" }, jobError),
                    h(IconButton, {
                      label: t("common.close"), icon: "close", size: "sm",
                      onClick: () => onDismissGenerationError && onDismissGenerationError(selected.id),
                    })) : null),
                h("div", { className: "ns-subtabs", role: "tablist", "aria-label": t("chapters.title") },
                  h("button", { id: "ns-chapter-tab-outline", type: "button", role: "tab", "aria-controls": "ns-chapter-panel", "aria-selected": view === "outline", className: "ns-subtab", onClick: () => setView("outline") },
                    h(Icon, { name: "sparkles", size: 14 }), t("chapters.outline"), h("span", { className: "ns-subtab-count" }, outlineVersions.length)),
                  h("button", { id: "ns-chapter-tab-content", type: "button", role: "tab", "aria-controls": "ns-chapter-panel", "aria-selected": view === "content", className: "ns-subtab", onClick: () => setView("content") },
                    h(Icon, { name: "chapters", size: 14 }), t("chapters.prose"), h("span", { className: "ns-subtab-count" }, contentVersions.length)),
                  h("button", { id: "ns-chapter-tab-versions", type: "button", role: "tab", "aria-controls": "ns-chapter-panel", "aria-selected": view === "versions", className: "ns-subtab", onClick: () => setView("versions") },
                    h(Icon, { name: "history", size: 14 }), t("chapters.versions"), h("span", { className: "ns-subtab-count" }, outlineVersions.length + contentVersions.length))),
                view === "outline" ? h("div", { id: "ns-chapter-panel", className: "ns-editor-wrap", role: "tabpanel", "aria-labelledby": "ns-chapter-tab-outline" },
                  h("div", { className: "ns-editor-head" },
                    h("div", { className: "ns-editor-badges" },
                      selectedOutline ? h(Badge, { tone: "accent" }, t("dash.outlineV", { v: selectedOutline.versionNo })) : h(Badge, { tone: "idle" }, t("chapters.noVersionYet")),
                      dirtyOutline ? h(Badge, { tone: "warn" }, t("chapters.unsavedDraft")) : null,
                      outlineDraft && outlineDraft.baseVersionId && (!selectedOutline || outlineDraft.baseVersionId !== selectedOutline.id)
                        ? h(Badge, null, t("chapters.basedOn", { v: (outlineById.get(outlineDraft.baseVersionId) || {}).versionNo || "?" })) : null),
                    h("span", { className: "ns-editor-note" }, t("chapters.draftSavedLocally"))),
                  h("textarea", {
                    className: "ns-editor", "aria-label": t("chapters.outline"), value: outlineValue,
                    placeholder: t("chapters.outlinePlaceholder"), disabled: archived || workBusy,
                    onChange: event => editText("outline", event.target.value),
                  }),
                  h("div", { className: "ns-editor-actions" },
                    h(Button, {
                      tone: "primary", icon: "save", onClick: () => saveDraft("outline"),
                      disabled: !dirtyOutline || archived || workBusy,
                    }, savingKind === "outline" ? t("common.saving") : t("chapters.saveOutline")),
                    dirtyOutline ? h(Button, { tone: "ghost", icon: "close", onClick: () => setDiscardKind("outline"), disabled: workBusy }, t("chapters.discard")) : null),
                  !storageOk && dirtyOutline ? h("p", { className: "ns-inline-warn" }, t("chapters.draftUnavailable")) : null)
                  : null,
                view === "content" ? h("div", { id: "ns-chapter-panel", className: "ns-editor-wrap", role: "tabpanel", "aria-labelledby": "ns-chapter-tab-content" },
                  h("div", { className: "ns-editor-head" },
                    h("div", { className: "ns-editor-badges" },
                      selectedContent ? h(Badge, { tone: "success" }, t("dash.contentV", { v: selectedContent.versionNo })) : h(Badge, { tone: "idle" }, t("chapters.noVersionYet")),
                      dirtyContent ? h(Badge, { tone: "warn" }, t("chapters.unsavedDraft")) : null,
                      contentDraft && contentDraft.baseVersionId && (!selectedContent || contentDraft.baseVersionId !== selectedContent.id)
                        ? h(Badge, null, t("chapters.basedOn", { v: (contentById.get(contentDraft.baseVersionId) || {}).versionNo || "?" })) : null),
                    h("span", { className: "ns-editor-note" }, t("chapters.draftSavedLocally"))),
                  h("textarea", {
                    className: "ns-editor ns-editor-prose", "aria-label": t("chapters.prose"), value: contentValue,
                    placeholder: t("chapters.prosePlaceholder"), disabled: archived || workBusy,
                    onChange: event => editText("content", event.target.value),
                  }),
                  h("div", { className: "ns-editor-actions" },
                    h(Button, {
                      tone: "primary", icon: "save", onClick: () => saveDraft("content"),
                      disabled: !dirtyContent || archived || workBusy,
                    }, savingKind === "content" ? t("common.saving") : t("chapters.saveContent")),
                    dirtyContent ? h(Button, { tone: "ghost", icon: "close", onClick: () => setDiscardKind("content"), disabled: workBusy }, t("chapters.discard")) : null),
                  !storageOk && dirtyContent ? h("p", { className: "ns-inline-warn" }, t("chapters.draftUnavailable")) : null)
                  : null,
                view === "versions" ? h("div", { id: "ns-chapter-panel", className: "ns-editor-wrap", role: "tabpanel", "aria-labelledby": "ns-chapter-tab-versions" },
                  h("div", { className: "ns-version-intro" }, t("chapters.versionsHint")),
                  versionSections.map(section => h("section", { key: section.kind, className: "ns-version-section" },
                    h("h4", { className: "ns-version-section-title" }, h(Icon, { name: section.icon, size: 15 }), section.title),
                    section.versions.length === 0
                      ? h("p", { className: "ns-version-empty" }, t("chapters.emptyVersions"))
                      : h("div", { className: "ns-version-list" }, section.versions.map(version => versionCard(section.kind, version))))))
                  : null) : h(EmptyState, { icon: "chapters", title: t("chapters.select"), desc: t("chapters.selectDesc") })),
        discardKind ? h(Modal, {
          title: t("modal.discardTitle"), icon: "history", t, narrow: true, closing: discardClosing, busy: discardClosing,
          onClose: () => closeDiscardModal(),
          footer: [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => closeDiscardModal(), disabled: discardClosing, "data-autofocus": "true" }, t("common.cancel")),
            h(Button, { key: "confirm", tone: "primary", icon: "close", onClick: () => closeDiscardModal(() => discardDraft(discardKind)), disabled: discardClosing }, t("modal.discardConfirm")),
          ],
        }, h("p", { className: "ns-modal-body-copy" }, t("modal.discardDesc"))) : null);
    }

    function ExportPage({ t, data, book, notify, downloadExport, onGoChapters }) {
      const chapters = data.chapters.filter(item => item.bookId === book.id && !item.archived)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      const versions = new Map(data.chapterVersions.map(item => [item.id, item]));
      // Export reads only the persisted selected version. A chapter with a
      // local prose draft is deliberately not selectable until it is saved.
      const draftIds = new Set(chapters.filter(chapter => !!readDraft(chapter.id, "content")).map(chapter => chapter.id));
      const ready = chapters.map(chapter => {
        const version = chapter.selectedContentVersionId ? versions.get(chapter.selectedContentVersionId) : null;
        return version && !draftIds.has(chapter.id) ? { chapter, version } : null;
      }).filter(Boolean);
      const readyIds = ready.map(item => item.chapter.id);
      const [selected, setSelected] = useState(() => new Set(readyIds));
      const [pending, setPending] = useState(null);
      const [error, setError] = useState("");
      const selectedReady = ready.filter(item => selected.has(item.chapter.id));
      const totalWords = selectedReady.reduce((sum, item) => sum + (item.version.wordCount || countChars(item.version.content)), 0);

      function toggle(id) {
        setSelected(previous => {
          const next = new Set(previous);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      }

      async function exportChosen(format) {
        if (pending) return;
        if (selectedReady.length === 0) {
          setError(t("export.nothingSelected"));
          return;
        }
        setPending(format);
        setError("");
        try {
          const result = await downloadExport(selectedReady.map(item => item.chapter.id), format);
          if (result.skipped > 0) notify(t("toast.exportPartial", { count: result.count, skipped: result.skipped }), "success");
          else notify(t("toast.exported", { count: result.count, format: format === "pdf" ? "PDF" : "Word" }), "success");
        } catch (failure) {
          setError(errorText(t, failure));
          notify(errorText(t, failure), "error");
        } finally {
          setPending(null);
        }
      }

      return h("div", null,
        h(PageHead, {
          title: t("export.title"), subtitle: t("export.subtitle"),
          actions: h(Button, { tone: "ghost", icon: "arrowRight", onClick: onGoChapters }, t("export.goChapters")),
        }),
        draftIds.size > 0 ? h("p", { className: "ns-inline-warn", role: "status" }, t("export.draftWarn", { count: draftIds.size })) : null,
        ready.length === 0
          ? h(EmptyState, {
              icon: "export", title: t("export.noContentTitle"), desc: draftIds.size > 0 ? t("export.draftWarn", { count: draftIds.size }) : t("export.noContentDesc"), large: true,
              action: h(Button, { tone: "primary", icon: "arrowRight", onClick: onGoChapters }, t("export.goChapters")),
            })
          : h("div", { className: "ns-export-grid" },
              h("section", { className: "ns-card ns-export-section" },
                h("div", { className: "ns-section-head" },
                  h("div", null, h("h3", { className: "ns-section-title" }, t("export.selectTitle")))),
                h("div", { className: "ns-export-toolbar" },
                  h("div", { className: "ns-toolbar-group" },
                    h(Button, { size: "sm", tone: "ghost", icon: "check", onClick: () => setSelected(new Set(readyIds)) }, t("export.selectAll")),
                    h(Button, { size: "sm", tone: "ghost", icon: "close", onClick: () => setSelected(new Set()) }, t("export.clear"))),
                  h("span", { className: "ns-export-total" }, t("export.ready", { count: selectedReady.length, words: totalWords.toLocaleString() }))),
                h("div", { className: "ns-chapter-check-list" },
                  chapters.map(chapter => {
                    const version = chapter.selectedContentVersionId ? versions.get(chapter.selectedContentVersionId) : null;
                    const hasDraft = draftIds.has(chapter.id);
                    const disabled = !version || hasDraft;
                    const checked = !disabled && selected.has(chapter.id);
                    return h("label", { key: chapter.id, className: "ns-chapter-check" + (disabled ? " ns-chapter-check-disabled" : "") },
                      h("input", {
                        type: "checkbox", checked, disabled: !!disabled,
                        onChange: () => toggle(chapter.id),
                      }),
                      h("span", { className: "ns-chapter-check-body" },
                        h("span", { className: "ns-chapter-check-title" }, t("chapters.numberTitle", { n: chapter.order, title: chapter.title })),
                        h("span", { className: "ns-chapter-check-meta" },
                          version ? t("dash.contentV", { v: version.versionNo }) + " · " + t("common.words", { count: version.wordCount || countChars(version.content) }) : t("export.noProse"),
                          hasDraft ? " · " + t("export.hasDraft") : "")));
                  }))),
              h("section", { className: "ns-card ns-export-section" },
                h("h3", { className: "ns-section-title" }, t("export.formatTitle")),
                h("div", { className: "ns-format-grid" },
                  h("div", { className: "ns-format-card" },
                    h("span", { className: "ns-format-icon" }, h(Icon, { name: "chapters", size: 19 })),
                    h("div", { className: "ns-format-copy" },
                      h("h4", { className: "ns-format-title" }, t("export.wordTitle")),
                      h("p", { className: "ns-format-desc" }, t("export.wordDesc")),
                      h(Button, {
                        tone: "primary", icon: "download", disabled: !!pending || selectedReady.length === 0,
                        onClick: () => exportChosen("docx"),
                      }, pending === "docx" ? t("chapters.exporting") : t("export.wordAction")))),
                  h("div", { className: "ns-format-card" },
                    h("span", { className: "ns-format-icon" }, h(Icon, { name: "export", size: 19 })),
                    h("div", { className: "ns-format-copy" },
                      h("h4", { className: "ns-format-title" }, t("export.pdfTitle")),
                      h("p", { className: "ns-format-desc" }, t("export.pdfDesc")),
                      h(Button, {
                        icon: "download", disabled: !!pending || selectedReady.length === 0,
                        onClick: () => exportChosen("pdf"),
                      }, pending === "pdf" ? t("chapters.exporting") : t("export.pdfAction"))))),
                error ? h("p", { className: "ns-inline-error", role: "alert" }, error) : null,
                h("p", { className: "ns-export-note" }, h(Icon, { name: "lock", size: 14 }), t("export.note")),
                h("p", { className: "ns-export-note" }, h(Icon, { name: "export", size: 14 }), t("export.pdfHint")))));
    }

    function NovelStudioPage({ ctx }) {
      const t = ctx.locale.bind(NS);
      const [, bumpLocale] = React.useReducer(value => value + 1, 0);
      useEffect(() => {
        const unsubscribe = ctx.locale.subscribe(() => bumpLocale());
        return () => { if (typeof unsubscribe === "function") unsubscribe(); };
      }, [ctx]);
      const locale = ctx.locale.getSnapshot().active;
      const savedTheme = storageGet(THEME_KEY, "host");
      const [theme, setTheme] = useState(["host", "paper", "night"].includes(savedTheme) ? savedTheme : "host");
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [reloadToken, setReloadToken] = useState(0);
      const [models, setModels] = useState({ available: false, models: [], default: null });
      const [modelsLoading, setModelsLoading] = useState(true);
      const [choiceToken, setChoiceToken] = useState(() => storageGet(MODEL_KEY, ""));
      const [bookId, setBookId] = useState(() => storageGet(BOOK_KEY, ""));
      const [tab, setTab] = useState(() => (storageGet(BOOK_KEY, "") ? "overview" : "books"));
      const [modal, setModal] = useState(null);
      const [modalClosing, setModalClosing] = useState(false);
      const [toast, setToast] = useState(null);
      const [jump, setJump] = useState(null);
      const [, bumpJobs] = React.useReducer(value => value + 1, 0);
      const scrollRef = useRef(null);
      const dataSeqRef = useRef(0);
      const dataEpochRef = useRef(DATA_EPOCH);
      const refreshRef = useRef(null);
      const modalCloseTimerRef = useRef(null);

      useEffect(() => {
        const listener = () => bumpJobs();
        GENERATION_LISTENERS.add(listener);
        return () => { GENERATION_LISTENERS.delete(listener); };
      }, []);

      useEffect(() => {
        const listener = () => {
          if (dataEpochRef.current === DATA_EPOCH) return;
          dataEpochRef.current = DATA_EPOCH;
          if (typeof refreshRef.current === "function") refreshRef.current(true);
        };
        DATA_LISTENERS.add(listener);
        return () => { DATA_LISTENERS.delete(listener); };
      }, []);

      const showToast = useCallback((text, tone = "success") => {
        setToast({ text, tone, id: Date.now() + Math.random() });
      }, []);
      const notify = useCallback((text, tone = "success") => showToast(text, tone), [showToast]);
      const notifyError = useCallback(error => showToast(errorText(t, error), "error"), [showToast, t]);

      useEffect(() => {
        const listener = (text, tone) => showToast(text, tone);
        NOTICE_LISTENERS.add(listener);
        return () => { NOTICE_LISTENERS.delete(listener); };
      }, [showToast]);

      useEffect(() => {
        let cancelled = false;
        const seq = ++dataSeqRef.current;
        setLoading(true);
        apiRequest("/state").then(next => {
          if (cancelled || seq !== dataSeqRef.current) return;
          setData(next);
          setLoading(false);
        }).catch(() => {
          if (cancelled || seq !== dataSeqRef.current) return;
          setLoading(false);
        });
        return () => { cancelled = true; };
      }, [reloadToken]);

      useEffect(() => {
        let alive = true;
        apiRequest("/models").then(info => {
          if (!alive) return;
          setModels(info && typeof info === "object" ? info : { available: false, models: [], default: null });
        }).catch(() => {
          if (alive) setModels({ available: false, models: [], default: null });
        }).finally(() => { if (alive) setModelsLoading(false); });
        return () => { alive = false; };
      }, []);

      useEffect(() => {
        if (!toast) return undefined;
        const timer = window.setTimeout(() => setToast(null), 4200);
        return () => window.clearTimeout(timer);
      }, [toast]);

      useEffect(() => {
        if (!data) return;
        if (data.books.length === 0) {
          if (bookId) {
            setBookId("");
            storageRemove(BOOK_KEY);
          }
          if (tab !== "books") setTab("books");
          return;
        }
        if (!data.books.some(book => book.id === bookId)) {
          const first = data.books[0];
          setBookId(first.id);
          storageSet(BOOK_KEY, first.id);
        }
      }, [data, bookId, tab]);

      const currentBook = data ? data.books.find(book => book.id === bookId) || null : null;
      const modelList = models.models || [];
      const selectedModel = useMemo(() => {
        const parsed = parseModelToken(choiceToken);
        if (parsed && modelList.some(item => item.provider === parsed.provider && item.model === parsed.model)) return parsed;
        if (models.default && modelList.some(item => item.provider === models.default.provider && item.model === models.default.model)) return models.default;
        return null;
      }, [choiceToken, models, modelList]);

      useEffect(() => {
        if (!models.available || !selectedModel) return;
        const token = modelToken(selectedModel);
        if (token !== choiceToken) {
          setChoiceToken(token);
          storageSet(MODEL_KEY, token);
        }
      }, [models.available, selectedModel, choiceToken]);

      const activeTab = currentBook ? tab : "books";
      // Book-specific destinations stay out of the navigation until a book is
      // actually selected; the shelf is the only global entry before that.
      const visibleTabKeys = currentBook ? TAB_KEYS : ["books"];

      useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }, [activeTab, currentBook ? currentBook.id : ""]);

      useEffect(() => {
        return () => {
          if (modalCloseTimerRef.current) window.clearTimeout(modalCloseTimerRef.current);
        };
      }, []);

      const refresh = useCallback(async (silent = false) => {
        const seq = ++dataSeqRef.current;
        try {
          const next = await apiRequest("/state");
          // Only the latest read may publish: an older read that resolves late
          // must not hide a just-saved version or book.
          if (seq === dataSeqRef.current) {
            setData(next);
            setLoading(false);
          }
          return true;
        } catch (error) {
          if (seq === dataSeqRef.current) {
            setLoading(false);
            if (!silent) notifyError(error);
          }
          return false;
        }
      }, [notifyError]);
      refreshRef.current = refresh;

      function changeTheme(next) {
        if (!["host", "paper", "night"].includes(next)) return;
        setTheme(next);
        storageSet(THEME_KEY, next);
      }

      function selectBook(id) {
        if (!id) return;
        setBookId(id);
        storageSet(BOOK_KEY, id);
        setTab("overview");
        setJump(null);
      }

      function handleTab(next) {
        if (TAB_NEEDS_BOOK.has(next) && !currentBook) return;
        setTab(next);
        setJump(null);
      }

      function openChapter(chapterId) {
        setJump({ chapterId, nonce: Date.now() });
        setTab("chapters");
      }

      function openModal(type, record = null) {
        if (modalCloseTimerRef.current) {
          window.clearTimeout(modalCloseTimerRef.current);
          modalCloseTimerRef.current = null;
        }
        setModalClosing(false);
        setModal({ type, record });
      }

      function closeModalAnimated() {
        if (modalClosing) return;
        setModalClosing(true);
        modalCloseTimerRef.current = window.setTimeout(() => {
          modalCloseTimerRef.current = null;
          setModal(null);
          setModalClosing(false);
        }, 180);
      }

      async function handleSaved(kind, record, isNew) {
        if (modalCloseTimerRef.current) {
          window.clearTimeout(modalCloseTimerRef.current);
          modalCloseTimerRef.current = null;
        }
        setModalClosing(false);
        setModal(null);
        // The record is already durable at this point. Invalidate older reads
        // and apply the creation optimistically so a slow /state response can
        // never make the selector fall back to an older book or chapter.
        dataSeqRef.current += 1;
        if (kind === "book" && isNew) {
          setData(previous => previous ? { ...previous, books: [...previous.books, record] } : previous);
          setBookId(record.id);
          storageSet(BOOK_KEY, record.id);
          setTab("overview");
        } else if (kind === "chapter" && isNew) {
          setData(previous => previous ? { ...previous, chapters: [...previous.chapters, record] } : previous);
          setJump({ chapterId: record.id, nonce: Date.now() });
          setTab("chapters");
        }
        notifyNotice(t(isNew ? "toast.created" : "toast.saved"), "success");
        await refresh();
      }

      async function startGeneration(chapterId, kind, params) {
        const existing = GENERATION_JOBS.get(chapterId);
        if (existing && existing.running) return;
        const job = { chapterId, kind, startedAt: Date.now(), running: true, error: "" };
        GENERATION_JOBS.set(chapterId, job);
        notifyGenerationListeners();
        try {
          const body = { provider: params.provider, model: params.model, focus: params.focus };
          if (kind === "content") body.targetWords = params.targetWords;
          const result = await apiRequest(
            "/chapters/" + encodeURIComponent(chapterId) + "/" + (kind === "outline" ? "generate-outline" : "generate-content"),
            { method: "POST", body },
          );
          await refresh();
          notifyDataChanged();
          notifyNotice(t(kind === "outline" ? "toast.generatedOutline" : "toast.generatedContent", { v: result.version.versionNo }), "success");
          if (GENERATION_JOBS.get(chapterId) === job) {
            GENERATION_JOBS.delete(chapterId);
            notifyGenerationListeners();
          }
        } catch (error) {
          const message = errorText(t, error);
          if (GENERATION_JOBS.get(chapterId) === job) {
            job.running = false;
            job.error = message;
            notifyGenerationListeners();
          }
          notify(message, "error");
        }
      }

      function dismissGenerationError(chapterId) {
        const job = GENERATION_JOBS.get(chapterId);
        if (!job || job.running) return;
        GENERATION_JOBS.delete(chapterId);
        notifyGenerationListeners();
      }

      async function downloadBackup() {
        try {
          await downloadFromApi("/backup");
          notify(t("toast.backupStarted"), "success");
        } catch (error) {
          notifyError(error);
        }
      }

      async function downloadExport(chapterIds, format) {
        if (!currentBook) throw Object.assign(new Error("No current book"), { code: "not_found" });
        return downloadFromApi("/export", {
          method: "POST",
          body: { bookId: currentBook.id, chapterIds, format },
        });
      }

      const themeButtons = [
        { value: "host", key: "theme.host" },
        { value: "paper", key: "theme.paper" },
        { value: "night", key: "theme.night" },
      ];

      const rootClass = "ns-root";
      const themeAttr = { "data-theme": theme };

      if (loading && !data) {
        return h("div", { className: rootClass, ...themeAttr },
          h("style", null, CSS),
          h("div", { className: "ns-loading", role: "status", "aria-live": "polite" },
            h("span", { className: "ns-loading-mark" }, h(Icon, { name: "mark", size: 25 })),
            h("span", null, t("app.loading"))));
      }
      if (!data) {
        return h("div", { className: rootClass, ...themeAttr },
          h("style", null, CSS),
          h("div", { className: "ns-loading" },
            h(EmptyState, {
              icon: "mark", title: t("app.loadErrorTitle"), desc: t("app.loadErrorDesc"),
              action: h(Button, { tone: "primary", icon: "history", onClick: () => setReloadToken(value => value + 1) }, t("app.retry")),
            })));
      }

      const modelOptions = modelList.map(model => {
        const value = modelToken(model);
        return h("option", { key: value, value }, (model.providerName || model.provider) + " · " + (model.name || model.model));
      });
      const modelSelect = !modelsLoading && (!models.available || modelList.length === 0)
        ? h(NsSelect, { compact: true, id: "ns-model-select", className: "ns-select-compact", disabled: true, "aria-label": t("model.aria") },
            h("option", { value: "" }, t("model.none")))
        : modelsLoading
          ? h(NsSelect, { compact: true, id: "ns-model-select", className: "ns-select-compact", disabled: true, "aria-label": t("model.aria") },
              h("option", { value: "" }, t("model.loading")))
          : h(NsSelect, {
              compact: true, id: "ns-model-select", className: "ns-select-compact", "aria-label": t("model.aria"),
              value: selectedModel ? modelToken(selectedModel) : "",
              onChange: event => { const value = event.target.value; setChoiceToken(value); storageSet(MODEL_KEY, value); },
            },
            selectedModel ? null : h("option", { value: "" }, t("field.select")),
            modelOptions);

      const generationJobs = {};
      for (const [chapterId, job] of GENERATION_JOBS) generationJobs[chapterId] = { ...job };

      let content = null;
      if (activeTab === "books" || !currentBook) {
        content = h(BookShelf, {
          t, data, bookId: currentBook ? currentBook.id : "",
          onSelect: selectBook, onNewBook: () => openModal("book"), onEdit: book => openModal("book", book), onBackup: downloadBackup,
        });
      } else if (activeTab === "overview") {
        content = h(Dashboard, {
          t, data, book: currentBook, locale,
          onTab: handleTab, onEditBook: () => openModal("book", currentBook),
          onOpenChapter: openChapter, onNewChapter: () => openModal("chapter"),
        });
      } else if (activeTab === "characters") {
        content = h(Characters, {
          key: "characters-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("character"), onEdit: person => openModal("character", person),
        });
      } else if (activeTab === "relationships") {
        content = h(Relationships, {
          key: "relationships-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("relationship"), onEdit: relation => openModal("relationship", relation),
        });
      } else if (activeTab === "storylines") {
        content = h(Storylines, {
          key: "storylines-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("storyline"), onEdit: line => openModal("storyline", line),
        });
      } else if (activeTab === "world") {
        content = h(WorldBible, {
          key: "world-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("world"), onEdit: entry => openModal("world", entry),
        });
      } else if (activeTab === "chapters") {
        content = h(Chapters, {
          key: "chapters-" + currentBook.id, t, data, book: currentBook, locale,
          models, modelsLoading, chosenModel: selectedModel,
          onAddChapter: () => openModal("chapter"), onEditChapter: chapter => openModal("chapter", chapter),
          refresh, notify, downloadExport, jump, onJumpConsumed: () => setJump(null),
          generationJobs, onGenerate: startGeneration, onDismissGenerationError: dismissGenerationError,
        });
      } else if (activeTab === "export") {
        content = h(ExportPage, {
          key: "export-" + currentBook.id, t, data, book: currentBook,
          notify, downloadExport, onGoChapters: () => handleTab("chapters"),
        });
      }

      return h("div", { className: rootClass, ...themeAttr },
        h("style", null, CSS),
        h("div", { className: "ns-app" },
          h("header", { className: "ns-chrome" },
            h("div", { className: "ns-chrome-inner" },
              h("div", { className: "ns-topline" },
                h("div", { className: "ns-brand" },
                  h("span", { className: "ns-brand-mark", "aria-hidden": "true" }, h(Icon, { name: "mark", size: 22 })),
                  h("div", { className: "ns-brand-text" },
                    h("h1", { className: "ns-brand-title" }, t("app.title")),
                    h("span", { className: "ns-brand-tagline" }, t("app.tagline")))),
                h("div", { className: "ns-top-controls" },
                  data.books.length > 0 ? h("div", { className: "ns-control-group" },
                    h("label", { className: "ns-control-label", htmlFor: "ns-book-select" }, t("books.selectLabel")),
                    h(NsSelect, {
                      compact: true, id: "ns-book-select", className: "ns-select-compact", value: currentBook ? currentBook.id : "",
                      onChange: event => selectBook(event.target.value),
                    }, data.books.map(book => h("option", { key: book.id, value: book.id }, book.title)))) : null,
                  h("div", { className: "ns-control-group" },
                    h("label", { className: "ns-control-label", htmlFor: "ns-model-select" }, t("model.label")),
                    modelSelect),
                  h("div", { className: "ns-control-group" },
                    h("span", { className: "ns-control-label" }, t("theme.aria")),
                    h("div", { className: "ns-theme-switch", role: "group", "aria-label": t("theme.aria") },
                      themeButtons.map(option => h("button", {
                        key: option.value, type: "button", className: "ns-theme-option", "aria-pressed": theme === option.value,
                        onClick: () => changeTheme(option.value),
                      }, t(option.key))))),
                  h("div", { className: "ns-control-group" },
                    h("span", { className: "ns-control-label" }, t("common.data")),
                    h(Button, { size: "sm", icon: "history", onClick: () => refresh(), title: t("common.refreshHint") }, t("common.refresh"))))),
              h("nav", { className: "ns-tabs", role: "tablist", "aria-label": t("app.navAria") },
                visibleTabKeys.map(key => {
                  const disabled = TAB_NEEDS_BOOK.has(key) && !currentBook;
                  return h("button", {
                    key, id: "ns-tab-" + key, type: "button", role: "tab", className: "ns-tab", "aria-selected": activeTab === key,
                    "aria-controls": "ns-tabpanel", disabled, onClick: () => handleTab(key),
                  }, h(Icon, { name: TAB_ICONS[key], size: 15 }), t("tabs." + key));
                })))),
          h("div", { className: "ns-scroll", ref: scrollRef },
            h("main", { id: "ns-tabpanel", className: "ns-content", role: "tabpanel", "aria-labelledby": "ns-tab-" + activeTab },
              h("div", { key: (currentBook ? currentBook.id : "shelf") + ":" + activeTab, className: "ns-page-transition" }, content)))),
        modal ? h(EntityModal, {
          key: modal.type + "-" + (modal.record ? modal.record.id : "new"),
          t, modal, data, book: currentBook, closing: modalClosing, onClose: closeModalAnimated, onSaved: handleSaved,
        }) : null,
        toast ? h("div", { className: "ns-toast" + (toast.tone === "error" ? " ns-toast-error" : ""), role: toast.tone === "error" ? "alert" : "status", "aria-live": toast.tone === "error" ? "assertive" : "polite" },
          h("span", { className: "ns-toast-dot", "aria-hidden": "true" }),
          h("span", { className: "ns-toast-message" }, toast.text)) : null);
    }

    class StudioErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { failed: false };
      }

      static getDerivedStateFromError() {
        return { failed: true };
      }

      componentDidCatch(error, info) {
        if (typeof console !== "undefined" && console.error) console.error("novel-studio UI error", error, info);
      }

      render() {
        if (!this.state.failed) return this.props.children;
        const ctx = this.props.ctx;
        const t = ctx.locale.bind(NS);
        return h("div", { className: "ns-root", "data-theme": "host" },
          h("style", null, CSS),
          h("div", { className: "ns-loading" },
            h(EmptyState, {
              icon: "mark", title: t("app.crashTitle"), desc: t("app.crashDesc"),
              action: h(Button, { icon: "history", onClick: () => window.location.reload() }, t("app.retry")),
            })));
      }
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICTS), "novel-studio: locale dictionaries");
      const t = ctx.locale.bind(NS);
      function SidebarIcon({ size = 18 }) {
        return h(Icon, { name: "mark", size: Math.min(size, 22) });
      }
      function PageSlot() {
        return h(StudioErrorBoundary, { ctx }, h(NovelStudioPage, { ctx }));
      }
      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist", id: "novel-studio", order: 20, label: () => t("app.title"),
      }, SidebarIcon));
      ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "novel-studio" }, PageSlot));
    }

    return { inject: ["slots", "locale"], apply };
  },
});
