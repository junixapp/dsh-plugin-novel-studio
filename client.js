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
    const MODEL_KEY = "novelStudio.model";
    const DRAFT_PREFIX = "novelStudio.draft.";

    // BEGIN NOVEL STUDIO STRINGS
    const STRINGS = {
      "app.title": ["小说工坊", "Novel Studio"],
      "app.tagline": ["写下你的想象", "Write down your imagination"],
      "app.navAria": ["页面路径", "Page path"],
      "nav.backToShelf": ["返回书架", "Back to bookshelf"],
      "nav.backToOverview": ["返回总览", "Back to Overview"],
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
      "tabs.characters": ["人物与关系", "Characters & relationships"],
      "tabs.storylines": ["故事线", "Storylines"],
      "tabs.world": ["世界观", "World"],
      "tabs.chapters": ["章节", "Chapters"],
      "tabs.export": ["导出", "Export"],

      "theme.aria": ["主题", "Theme"],
      "theme.host": ["跟随系统", "Follow system"],
      "theme.paper": ["青竹", "Bamboo"],
      "theme.night": ["夜航", "Night Voyage"],

      "model.loading": ["读取模型中…", "Loading models…"],
      "model.none": ["无可用模型", "No models available"],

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
      "common.refresh": ["刷新", "Refresh"],
      "common.refreshHint": ["重新读取全部创作数据", "Reload all creative data"],
      "common.onlyArchived": ["当前条目都已归档", "All items are archived"],
      "common.items": ["{count} 项", "{count} items"],
      "common.words": ["{count} 字", "{count} chars"],
      "common.optional": ["选填", "Optional"],
      "common.required": ["必填", "Required"],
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
      "field.chapterOrder": ["章节序号", "Chapter number"],
      "field.chapterOrderHint": ["由系统按卷顺序和插入位置计算，保存后生效，不能修改。", "Calculated from the volume order and insertion position; takes effect after saving and cannot be changed."],
      "field.insertPosition": ["插入到【选定章节】后面", "Insert after a chapter"],
      "field.insertPositionHint": ["新章节会插入到所选章节之后；保存时全书章节将从第1章起重新编号。", "The new chapter is inserted after the selected chapter; all chapters are renumbered from 1 when you save."],
      "field.insertPositionEmpty": ["本卷暂无章节，新章节将作为本卷第一章；保存时全书章节将从第1章起重新编号。", "This volume has no chapters yet. The new chapter will be its first; all chapters are renumbered from 1 when you save."],
      "field.chapterEditInsertHint": ["默认保持在该章节原来的上一章节之后；可选择本卷其他章节之后或卷首。保存后全书章节将从第1章起重新编号。", "By default the chapter stays after its previous chapter; choose another chapter in this volume or the start. All chapters are renumbered from 1 when you save."],
      "field.volumeMoveHint": ["更换所属卷后默认追加到新卷末尾，可在“插入到【选定章节】后面”调整位置；全书章节会重新编号。", "Changing the volume appends the chapter to the end of the new volume by default; use “Insert after a chapter” to choose another position. All chapters are renumbered."],
      "field.volumeOrder": ["卷序号", "Volume number"],
      "field.volumeOrderHint": ["自动按现有最大卷序号递增，不能修改。", "Automatically increments from the largest existing volume number and cannot be changed."],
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
      "field.volume": ["所属卷", "Volume"],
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
      "toast.bookExported": ["已导出全书压缩包：{count} 个章节文档（{format}）。", "Book archive exported: {count} chapter documents ({format})."],
      "toast.generatedProse": ["已生成新版本并加入版本列表。", "Generated a new version and added it to the version list."],
      "toast.versionUsed": ["已使用该版本替换当前正文。", "Current prose replaced with the selected version."],
      "toast.versionRenamed": ["版本名称已更新。", "Version renamed."],
      "toast.versionDeleted": ["版本已删除。", "Version deleted."],
      "toast.rawAiVersionSaved": ["已将完整原始返回保存为 AI 版本。", "Saved the complete raw response as an AI version."],
      "toast.volumeCreated": ["已新建卷。", "Volume created."],
      "toast.volumeRenamed": ["卷名已更新。", "Volume renamed."],
      "toast.versionSaved": ["已保存为版本 v{v}。", "Saved as version v{v}."],

      "books.title": ["书架", "Bookshelf"],
      "books.new": ["新建书籍", "New book"],
      "books.newHint": ["把下一段故事放进一个新世界。", "Start another story in a new world."],
      "books.enter": ["进入总览", "Open overview"],
      "books.openNamed": ["进入《{title}》的总览", "Open the overview of “{title}”"],
      "books.edit": ["编辑书籍", "Edit book"],
      "books.delete": ["删除书籍", "Delete book"],
      "books.deleteTitle": ["删除书籍", "Delete book"],
      "books.deleteConfirm": ["确认删除《{title}》？该书的卷、世界观、人物、关系与故事线将一并移除，且无法恢复。", "Delete “{title}”? Its volumes, world entries, characters, relationships, and storylines will be permanently removed."],
      "books.deleteAction": ["确认删除", "Delete book"],
      "books.deleteBlockedTitle": ["无法删除书籍", "Cannot delete book"],
      "books.deleteBlocked": ["《{title}》的章节数为 {count}。只有章节数量为 0 时才能删除。", "“{title}” has a chapter count of {count}. A book can only be deleted when it has no chapters."],
      "books.deleteBlockedAction": ["知道了", "Got it"],
      "books.deleted": ["已删除《{title}》。", "Deleted “{title}”."],
      "books.noBooksTitle": ["让第一本书开始存在", "Bring your first book into being"],
      "books.noBooksDesc": ["先建一本书，再逐步添加人物、世界观与章节。没有章节的书籍可以从书架中删除。", "Start with a book, then add characters, a world, and chapters. Books without chapters can be deleted from the bookshelf."],
      "books.count": ["{count} 本书", "{count} books"],
      "books.statsChapters": ["{count} 章节", "{count} chapters"],
      "books.statsWords": ["{count} 字数", "{count} words"],

      "dash.eyebrow": ["当前作品", "Current book"],
      "dash.continue": ["继续写作", "Keep writing"],
      "dash.editBook": ["编辑书籍", "Edit book"],
      "dash.words": ["字数", "Words"],
      "dash.chapters": ["章节", "Chapters"],
      "dash.worldEntries": ["世界观", "World"],
      "dash.characters": ["人物", "Characters"],
      "dash.relationships": ["人物关系", "Relationships"],
      "dash.storylines": ["故事线", "Storylines"],
      "dash.stepCount": ["{count} 项", "{count} entries"],
      "dash.portalWorld": ["世界观、规则与硬性约束", "World, rules, and hard constraints"],
      "dash.portalCharactersTitle": ["人物", "Characters"],
      "dash.portalCharacters": ["人物档案、关系网络、动机与秘密", "Dossiers, relationship web, motives, and secrets"],
      "dash.portalCharactersCount": ["{characters} 位人物 · {relations} 条关系", "{characters} characters · {relations} relationships"],
      "dash.portalStorylines": ["主线、支线与伏笔节拍", "Main arcs, subplots, and foreshadowing"],
      "dash.latestChapter": ["最新章节", "Latest chapter"],
      "dash.latestChapterEmpty": ["还没有章节，点击开始写第一章", "No chapters yet. Start your first chapter."],
      "dash.exportBook": ["导出全书", "Export book"],

      "characters.title": ["人物与关系", "Characters & relationships"],
      "characters.subtitle": ["记录每个人物的档案、动机与关系网络；人物与关系会一起进入每一次生成。", "Capture every character’s dossier, motives, and relationship web. Both enter every generation together."],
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
      "world.subtitle": ["这里的每一条有效设定都会进入全书每一次正文生成；硬性约束不可被单章覆盖。", "Every active entry here enters every prose generation in the book. Hard constraints cannot be overridden by a single chapter."],
      "world.add": ["新建世界观条目", "New world entry"],
      "world.noMatch": ["这个分类下暂时没有条目。", "There are no entries in this category yet."],
      "world.empty": ["世界还是一张白纸", "The world is still blank"],
      "world.emptyDesc": ["从一条规则、一个地点或一种力量开始。之后每一次生成都会记得它。", "Begin with one rule, one place, or one power. Every later generation will remember it."],
      "world.archivedCount": ["已归档 {count} 条", "{count} archived"],
      "world.showDetails": ["展开详细设定", "Show details"],
      "world.hideDetails": ["收起详细设定", "Hide details"],

      "chapters.numberTitle": ["第 {n} 章 · {title}", "Chapter {n} · {title}"],
      "chapters.chapterNo": ["第{n}章", "Chapter {n}"],
      "chapters.title": ["章节", "Chapters"],
      "chapters.add": ["新建章节", "New chapter"],
      "chapters.moreActions": ["章节操作", "Chapter actions"],
      "chapters.list": ["章节目录", "Chapter list"],
      "chapters.empty": ["还没有章节", "No chapters yet"],
      "chapters.emptyDesc": ["添加第一章，然后开始写作。", "Add your first chapter, then start writing."],
      "chapters.select": ["选择一个章节开始写作", "Select a chapter to begin"],
      "chapters.selectDesc": ["每章有一份自动保存的当前正文和若干可手动保存的版本。版本可重命名、删除或重新使用。", "Each chapter has auto-saved current prose and saved versions. Versions can be renamed, deleted, or used again."],
      "chapters.exportWord": ["导出 Word", "Export Word"],
      "chapters.exportPdf": ["导出 PDF", "Export PDF"],
      "chapters.exportMarkdown": ["导出 Markdown", "Export Markdown"],
      "chapters.exporting": ["导出中…", "Exporting…"],
      "chapters.edit": ["编辑章节", "Edit chapter"],
      "chapters.prose": ["正文", "Prose"],
      "chapters.versions": ["版本", "Versions"],
      "chapters.chapterOutline": ["章节大纲", "Chapter outline"],
      "chapters.chapterOutlinePlaceholder": ["输入章节的故事大纲", "Enter the chapter outline"],
      "chapters.versionTabs": ["版本与章节大纲", "Versions and chapter outline"],
      "chapters.modifiedAt": ["修改于 {time}", "Modified {time}"],
      "chapters.compare": ["对比正文", "Compare with prose"],
      "chapters.compareTitle": ["正在对比：正文 ↔ {version}", "Comparing: Prose ↔ {version}"],
      "chapters.compareViewLabel": ["正文与版本对比", "Comparison of prose and a version"],
      "chapters.compareLeftTitle": ["当前正文", "Current prose"],
      "chapters.compareHint": ["左栏可直接删除差异行；右栏的“左移”会替换或插入对应行。修改只暂存在对比层，不会自动保存或创建版本，点击“保存修改”后才会应用到正文。", "Delete a differing line on the left, or use Move left on a right line to replace or insert the matching line. Changes stay in this overlay without autosaving or creating a version until Save changes is clicked."],
      "chapters.compareTemporary": ["有未保存的对比修改", "Unsaved comparison changes"],
      "chapters.compareOptions": ["空白比对选项", "Whitespace comparison options"],
      "chapters.compareIgnoreTrailing": ["忽略行尾空白", "Ignore trailing whitespace"],
      "chapters.compareTabsAsSpaces": ["Tab 视为 4 个空格", "Treat tabs as 4 spaces"],
      "chapters.exitCompare": ["退出对比模式", "Exit comparison mode"],
      "chapters.compareLineCounts": ["正文 {prose} 行 · 版本 {version} 行", "Prose: {prose} lines · Version: {version} lines"],
      "chapters.compareEmptyLine": ["（空行）", "(empty line)"],
      "chapters.compareMissingLine": ["（无此行）", "(no line)"],
      "chapters.compareUndo": ["撤销（{count}）", "Undo ({count})"],
      "chapters.compareUndoTitle": ["撤销上一次对比修改，共 {count} 步可撤销", "Undo the last comparison change; {count} steps available"],
      "chapters.saveCompareChanges": ["保存修改", "Save changes"],
      "chapters.compareDeleteLeftLine": ["删除左栏第 {n} 行", "Delete left line {n}"],
      "chapters.compareMoveRightLine": ["将右栏第 {n} 行左移", "Move right line {n} left"],
      "chapters.compareMoveReplaceHint": ["用右栏此行替换左栏对应行", "Replace the matching left line with this right line"],
      "chapters.compareMoveInsertHint": ["在左栏对应位置插入此行", "Insert this right line at the matching left position"],
      "chapters.compareFold": ["{count} 行相同内容已折叠，点击展开", "{count} matching lines are folded. Click to expand"],
      "chapters.compareFoldRanges": ["左 {left} · 右 {right}", "Left {left} · Right {right}"],
      "chapters.compareWaitSave": ["请等待自动保存完成后再对比。", "Wait for autosave to finish before comparing."],
      "chapters.compareLocked": ["对比模式下已锁定", "Locked during comparison"],
      "chapters.versionCount": ["{count} 个版本", "{count} versions"],
      "chapters.addVolume": ["新建卷", "New volume"],
      "chapters.volumeNameLabel": ["卷名", "Volume name"],
      "chapters.volumeNamePlaceholder": ["例如：初入宗门", "e.g. First Steps into the Sect"],
      "chapters.insertAtVolumeStart": ["本卷暂无章节（插入到卷首）", "No chapters in this volume yet (insert at its start)"],
      "chapters.insertAtVolumeStartOption": ["卷首（插入到本卷开头）", "Beginning of this volume"],
      "chapters.insertTargetRequired": ["请选择要插入到哪一章之后。", "Choose the chapter to insert after."],
      "chapters.insertTargetInvalid": ["所选插入位置已失效，请重新选择。", "The selected insertion position is no longer valid. Choose another."],
      "chapters.volumeNumber": ["第{n}卷", "Volume {n}"],
      "chapters.renameVolume": ["重命名卷", "Rename volume"],
      "chapters.volumeChapterCount": ["{count} 章", "{count} chapters"],
      "chapters.volumeEmpty": ["本卷还没有章节", "No chapters in this volume yet"],
      "chapters.createVolumeAction": ["创建卷", "Create volume"],
      "chapters.context": ["{items}会贯穿全文，告诉我你想怎么写......", "{items} run through the whole book. Tell me how you want to write it......"],
      "chapters.contextSeparator": ["，", ", "],
      "chapters.contextWorld": ["{count}条世界观", "{count} world entries"],
      "chapters.contextCharacters": ["{count}位人物", "{count} characters"],
      "chapters.contextStorylines": ["{count}条故事线", "{count} storylines"],
      "chapters.focus": ["AI 提示词", "AI prompt"],
      "chapters.versionsAndPrompt": ["版本、章节大纲与 AI 提示词", "Versions, chapter outline, and AI prompt"],
      "chapters.focusPlaceholder": ["告诉我你想怎么写......", "Tell me how you want to write it......"],
      "chapters.targetWords": ["目标正文字数", "Target prose length"],
      "chapters.wordsOption": ["{count} 字", "{count} chars"],
      "chapters.generateContent": ["生成", "Generate"],
      "chapters.noModel": ["当前没有可用的模型。请先在 DSH 中配置模型。", "No model is available. Configure one in DSH first."],
      "chapters.referenceVersion": ["参考版本", "Reference version"],
      "chapters.referenceNone": ["无", "None"],
      "chapters.referenceOption": ["版本 {n} · {name}", "Version {n} · {name}"],
      "chapters.taskMode": ["任务模式", "Task mode"],
      "chapters.taskGenerate": ["生成新正文", "Generate new prose"],
      "chapters.taskPolish": ["润色/优化节奏", "Polish / optimize pacing"],
      "chapters.model": ["模型", "Model"],
      "chapters.polishEmpty": ["当前正文为空，无法润色。", "Current prose is empty, so there is nothing to polish."],
      "chapters.rawPreviewTitle": ["原始返回预览（尚未保存为版本）", "Raw response preview (not saved as a version yet)"],
      "chapters.rawPreviewHint": ["生成结果缺少唯一、闭合的正文标签。标签外内容不会进入版本。重试会按当前设置重新生成；使用全文会把包含标签外内容的完整原始返回保存为 AI 版本。", "The result is missing a single closed body block. Text outside the tags is not included. Retry regenerates with the current settings; Use full response saves the complete raw output, including text outside the tags, as an AI version."],
      "chapters.retryGeneration": ["重试生成", "Retry generation"],
      "chapters.useRawGeneration": ["使用全文", "Use full response"],
      "chapters.generatingContent": ["正在生成正文…", "Generating prose…"],
      "chapters.elapsed": ["已用时 {seconds} 秒", "{seconds}s elapsed"],
      "chapters.generationSlow": ["模型仍在写作。完成后会新增一个版本，不会修改当前正文。", "The model is still writing. A new version will be added when complete; current prose is not changed."],
      "chapters.prosePlaceholder": ["写下你的想象，所有文字会自动保存", "Write down your imagination. All text is saved automatically."],
      "chapters.autoSaveWaiting": ["等待自动保存…", "Auto-save pending…"],
      "chapters.autoSaveSaving": ["正在自动保存…", "Auto-saving…"],
      "chapters.saveStatusSaved": ["已保存", "Saved"],
      "chapters.autoSaveFailed": ["自动保存失败", "Auto-save failed"],
      "chapters.autoSaveError": ["自动保存失败：{message}", "Auto-save failed: {message}"],
      "chapters.autoSaveRetry": ["重试保存", "Retry save"],
      "chapters.autoSaveBlock": ["正文正在自动保存，完成后即可继续生成、导出或保存版本。", "Prose is being auto-saved. You can generate, export, or save a version once it finishes."],
      "chapters.saveVersion": ["保存为新版本", "Save as new version"],
      "chapters.saveVersionEmpty": ["正文为空，无法保存新版本。", "Empty prose cannot be saved as a version."],
      "chapters.saveVersionSame": ["当前正文与最新版本一致，无需重复保存。", "Current prose already matches the latest version."],
      "chapters.saveVersionSelectProse": ["当前选中了一个版本，请先选中正文再保存新版本。", "A saved version is selected. Select Prose before saving a new version."],
      "chapters.saveVersionConfirm": ["是否将当前正文内容备份为一个版本？", "Back up the current prose as a new version?"],
      "chapters.editVersionContent": ["编辑版本内容", "Edit version content"],
      "chapters.versionMatchesProse": ["和正文一致", "Matches prose"],
      "chapters.versionMatchesProseToast": ["该版本和正文一致，无需替换", "This version already matches the prose; no replacement is needed."],
      "chapters.defaultVersionName": ["版本 {n}", "Version {n}"],
      "chapters.versionNameLabel": ["版本名称", "Version name"],
      "chapters.versionNamePlaceholder": ["例如：终稿、修改前", "e.g. Final draft, Before revision"],
      "chapters.renameVersion": ["重命名版本", "Rename version"],
      "chapters.renameVersionHint": ["给这个版本起一个便于回看的名字。", "Give this version a name you can recognize later."],
      "chapters.useVersion": ["使用该版本", "Use this version"],
      "chapters.useVersionConfirm": ["确定要使用此版本替换正文内容吗？若想恢复之前正文内容，可先把正文内容保存为新版本。", "Replace the current prose with this version? If you may want to restore the previous prose, save it as a new version first."],
      "chapters.useVersionConfirmAction": ["替换当前正文", "Replace current prose"],
      "chapters.deleteVersion": ["删除版本", "Delete version"],
      "chapters.deleteVersionConfirm": ["确定删除“{name}”吗？删除后无法恢复；当前正文不会受到影响。", "Delete “{name}”? This cannot be undone. The current prose is not affected."],
      "chapters.deleteVersionConfirmAction": ["确认删除", "Delete version"],
      "chapters.archivedBanner": ["本章已归档。可查看和导出；恢复后才能编辑或生成。", "This chapter is archived. You can read and export it; restore it before editing or generating."],
      "chapters.runningBadge": ["生成中", "Generating"],
      "chapters.emptyVersions": ["暂无版本，可点击正文的保存图标将正文备份为一个版本。", "No versions. Use the save icon in the Prose row to back up the current prose as a version."],
      "chapters.noProse": ["尚无正文", "No prose yet"],
      "chapters.noProseExport": ["本章还没有正文，暂时无法导出。", "This chapter has no prose to export yet."],

      "export.title": ["导出", "Export"],
      "export.subtitle": ["导出整本书压缩包，或将所选章节合并为一份文档；支持 PDF、Word 与 Markdown。", "Export the whole book as a ZIP, or merge selected chapters into one document; supports PDF, Word, and Markdown."],
      "export.selectTitle": ["选择章节", "Choose chapters"],
      "export.selectAll": ["全选可导出章节", "Select all with prose"],
      "export.clear": ["清空选择", "Clear"],
      "export.ready": ["{count} 章已选 · {words} 字", "{count} chapters selected · {words} chars"],
      "export.noProse": ["尚无正文", "No prose yet"],
      "export.formatTitle": ["选择格式", "Choose a format"],
      "export.wordTitle": ["Word 文档", "Word document"],
      "export.wordDesc": ["可继续编辑的 .docx 文档。", "An editable .docx document."],
      "export.pdfTitle": ["PDF 文档", "PDF document"],
      "export.pdfDesc": ["由宿主 Office 转换组件生成，适合阅读与分享。", "Generated through the host Office converter for reading and sharing."],
      "export.markdownTitle": ["Markdown 文档", "Markdown document"],
      "export.markdownDesc": ["纯文本 .md，适合版本管理、检索与在其他工具中继续编辑。", "Plain-text .md for version control, search, and editing in other tools."],
      "export.bookTitle": ["全书压缩包", "Whole-book archive"],
      "export.bookDesc": ["按“书名 / 卷 / 章节-版本”生成压缩包；根目录包含世界观、人物、故事线，每个章节的当前正文与已保存版本各自成文。", "Creates a ZIP organized by book / volume / chapter-version. The book root contains world, character, and storyline documents, and each chapter's current prose and saved versions are exported as separate files."],
      "export.bookAction": ["导出全书", "Export whole book"],
      "export.selectedDesc": ["将选中的章节按顺序合并为一份文档，只使用各章当前正文。", "Merge the selected chapters in order into one document using each chapter's current prose."],
      "export.selectedAction": ["导出所选章节", "Export selected chapters"],
      "export.noContentTitle": ["还没有可以导出的正文", "Nothing to export yet"],
      "export.noContentDesc": ["先到“章节”中写下至少一章正文，再回来导出。", "Write prose for at least one chapter in Chapters, then return here."],
      "export.goChapters": ["去写章节", "Go to Chapters"],
      "export.nothingSelected": ["请至少选择一章。", "Select at least one chapter."],
      "export.note": ["章节合并导出只读取当前正文；全书压缩包会包含当前正文与所有已保存版本。导出不会修改或删除任何数据。", "Chapter merge export reads only current prose; the whole-book ZIP includes current prose and all saved versions. Exporting never changes or deletes data."],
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
    const BOOK_ROUTES = new Set(["overview", "characters", "storylines", "world", "chapters", "export"]);
    const LIQUID_WORDS = [1500, 2500, 4000, 6000];
    const AUTOSAVE_DELAY = 1500;
    const SAVE_INDICATOR_HIDE_DELAY = 1400;
    // Browser-storage failures must not drop a draft while the client lives.
    const FALLBACK_DRAFTS = new Map();
    // Generation outlives page switches and chapter remounts. Jobs are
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

    function modelOptionLabel(model) {
      const provider = model.providerName || model.provider || "";
      const name = model.name || model.model || "";
      return [provider, name].filter(Boolean).join(" · ");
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

    const VOLUME_ORDINAL_PREFIX = /^(?:第\s*[0-9零〇一二三四五六七八九十百千万两]+\s*卷|(?:volume|vol\.?)\s*[0-9]+)(?=$|[\s:：·\-—–、])/iu;

    function volumeNamePart(volume) {
      const raw = String(volume && volume.title != null ? volume.title : "").trim();
      return raw
        .replace(VOLUME_ORDINAL_PREFIX, "")
        .replace(/^[\s:：·\-—–、]+/u, "")
        .trim();
    }

    function volumeDisplayTitle(volume, t) {
      const raw = String(volume && volume.title != null ? volume.title : "").trim();
      const order = Number(volume && volume.order);
      if (!Number.isFinite(order) || order <= 0) return raw;
      const name = volumeNamePart(volume);
      const number = t("chapters.volumeNumber", { n: order });
      return name ? number + " " + name : number;
    }

    function stripMarkdownFormatting(source) {
      const original = String(source || "").replace(/\r\n?/gu, "\n");
      if (!original) return "";

      const text = original.split("\n").map(line => {
        let next = line.replace(/^[ \t]*(?:>[ \t]?)+/u, "");
        if (/^[ \t]*(?:```+|~~~+)[^\n]*$/u.test(next)) return "";
        if (/^[ \t]*(?:[-*_][ \t]*){3,}$/u.test(next)) return "";
        if (/^[ \t]*=+[ \t]*$/u.test(next)) return "";
        if (/^[ \t]*\[[^\]]+\]:[ \t]*\S+.*$/u.test(next)) return "";
        next = next.replace(/^[ \t]*#{1,6}(?:[ \t]+|(?=[^#\d])|$)/u, "");
        next = next.replace(/[ \t]+#+[ \t]*$/u, "");
        next = next.replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/u, "");
        return next;
      }).join("\n")
        .replace(/!\[([^\]]*)\]\([^)]*\)/gu, "$1")
        .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
        .replace(/\[([^\]]+)\]\[[^\]]*\]/gu, "$1")
        .replace(/<((?:https?|mailto):[^>]+)>/giu, "$1")
        .replace(/`+([^`\n]*?)`+/gu, "$1")
        .replace(/\*\*\*([^*\n]+?)\*\*\*/gu, "$1")
        .replace(/\*\*([^*\n]+?)\*\*/gu, "$1")
        .replace(/(^|[^A-Za-z0-9])__([^_\n]+?)__(?![A-Za-z0-9])/gu, "$1$2")
        .replace(/(^|[^A-Za-z0-9])\*([^*\n]+?)\*(?![A-Za-z0-9])/gu, "$1$2")
        .replace(/(^|[^A-Za-z0-9])_([^_\n]+?)_(?![A-Za-z0-9])/gu, "$1$2")
        .replace(/~~([^~\n]+?)~~/gu, "$1")
        .replace(/==([^=\n]+?)==/gu, "$1")
        .replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/gu, "$1")
        .replace(/[ \t]+$/gmu, "");

      return text.replace(/\n{3,}/gu, "\n\n").replace(/^\n+|\n+$/gu, "");
    }

    function cleanEditorTextForSave(chapterId, kind, text) {
      const cleaned = stripMarkdownFormatting(text);
      if (cleaned === text) return cleaned;
      const draft = readDraft(chapterId, kind);
      if (!draft || draft.text === text) {
        writeDraft(chapterId, kind, { ...(draft || {}), text: cleaned, targetKey: kind, savedAt: Date.now() });
      }
      return cleaned;
    }

    function formatModifiedTime(value, locale) {
      if (!value) return "";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "";
      try {
        return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
          year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit", hourCycle: "h23",
        }).format(date);
      } catch (_error) {
        return date.toLocaleString();
      }
    }

    function normalizeLineEndings(text) {
      return String(text ?? "").replace(/\r\n?/gu, "\n");
    }

    function normalizeCompareLine(text, options = {}) {
      let value = String(text ?? "");
      if (options.tabsAsSpaces) value = value.replace(/\t/gu, "    ");
      if (options.ignoreTrailingWhitespace) value = value.replace(/[ \t]+$/u, "");
      return value;
    }

    function myersDiff(left, right, equals = (a, b) => a === b) {
      const leftLength = left.length;
      const rightLength = right.length;
      const maxDepth = leftLength + rightLength;
      let furthest = new Map([[1, 0]]);
      const trace = [];
      const backtrack = depth => {
        let x = leftLength;
        let y = rightLength;
        const operations = [];
        for (let d = depth; d > 0; d -= 1) {
          const previous = trace[d];
          const diagonal = x - y;
          const down = diagonal === -d
            || (diagonal !== d && (previous.get(diagonal - 1) ?? -Infinity) < (previous.get(diagonal + 1) ?? -Infinity));
          const previousDiagonal = down ? diagonal + 1 : diagonal - 1;
          const previousX = previous.get(previousDiagonal) ?? 0;
          const previousY = previousX - previousDiagonal;
          while (x > previousX && y > previousY) {
            x -= 1;
            y -= 1;
            operations.push({ type: "equal", leftIndex: x, rightIndex: y });
          }
          if (x === previousX) {
            y -= 1;
            operations.push({ type: "insert", leftIndex: x, rightIndex: y });
          } else {
            x -= 1;
            operations.push({ type: "delete", leftIndex: x, rightIndex: null });
          }
        }
        while (x > 0 && y > 0) {
          x -= 1;
          y -= 1;
          operations.push({ type: "equal", leftIndex: x, rightIndex: y });
        }
        while (x > 0) {
          x -= 1;
          operations.push({ type: "delete", leftIndex: x, rightIndex: null });
        }
        while (y > 0) {
          y -= 1;
          operations.push({ type: "insert", leftIndex: x, rightIndex: y });
        }
        return operations.reverse();
      };

      for (let depth = 0; depth <= maxDepth; depth += 1) {
        trace.push(new Map(furthest));
        for (let diagonal = -depth; diagonal <= depth; diagonal += 2) {
          let x;
          if (diagonal === -depth
            || (diagonal !== depth
              && (furthest.get(diagonal - 1) ?? -Infinity) < (furthest.get(diagonal + 1) ?? -Infinity))) {
            x = furthest.get(diagonal + 1) ?? 0;
          } else {
            x = (furthest.get(diagonal - 1) ?? 0) + 1;
          }
          let y = x - diagonal;
          while (x < leftLength && y < rightLength && equals(left[x], right[y])) {
            x += 1;
            y += 1;
          }
          furthest.set(diagonal, x);
          if (x >= leftLength && y >= rightLength) return backtrack(depth);
        }
      }
      return [];
    }

    function buildInlineDiffSegments(leftText, rightText) {
      const left = Array.from(leftText);
      const right = Array.from(rightText);
      const operations = myersDiff(left, right);
      const leftSegments = [];
      const rightSegments = [];
      const append = (segments, text, changed) => {
        if (!text) return;
        const last = segments[segments.length - 1];
        if (last && last.changed === changed) last.text += text;
        else segments.push({ text, changed });
      };
      operations.forEach(operation => {
        if (operation.type === "equal") {
          append(leftSegments, left[operation.leftIndex], false);
          append(rightSegments, right[operation.rightIndex], false);
        } else if (operation.type === "delete") {
          append(leftSegments, left[operation.leftIndex], true);
        } else {
          append(rightSegments, right[operation.rightIndex], true);
        }
      });
      return { left: leftSegments, right: rightSegments };
    }

    function buildCompareRows(leftContent, rightContent, options = {}) {
      const leftLines = normalizeLineEndings(leftContent).split("\n");
      const rightLines = normalizeLineEndings(rightContent).split("\n");
      const leftComparable = leftLines.map(line => normalizeCompareLine(line, options));
      const rightComparable = rightLines.map(line => normalizeCompareLine(line, options));
      const operations = myersDiff(leftComparable, rightComparable);
      const rows = [];
      const addRow = (kind, left, right, segments) => {
        const leftText = left ? leftLines[left.leftIndex] : null;
        const rightText = right ? rightLines[right.rightIndex] : null;
        rows.push({
          kind,
          leftIndex: left ? left.leftIndex : (right ? right.leftIndex : null),
          rightIndex: right ? right.rightIndex : null,
          leftNumber: left ? left.leftIndex + 1 : null,
          rightNumber: right ? right.rightIndex + 1 : null,
          leftText,
          rightText,
          leftDisplay: leftText === null ? null : normalizeCompareLine(leftText, options),
          rightDisplay: rightText === null ? null : normalizeCompareLine(rightText, options),
          leftSegments: segments ? segments.left : null,
          rightSegments: segments ? segments.right : null,
        });
      };

      for (let index = 0; index < operations.length;) {
        if (operations[index].type === "equal") {
          const operation = operations[index];
          addRow("equal", operation, operation, null);
          index += 1;
          continue;
        }
        const deletes = [];
        const inserts = [];
        while (index < operations.length && operations[index].type !== "equal") {
          if (operations[index].type === "delete") deletes.push(operations[index]);
          else inserts.push(operations[index]);
          index += 1;
        }
        const count = Math.max(deletes.length, inserts.length);
        for (let pair = 0; pair < count; pair += 1) {
          const left = deletes[pair] || null;
          const right = inserts[pair] || null;
          if (left && right) {
            addRow("modified", left, right, buildInlineDiffSegments(leftComparable[left.leftIndex], rightComparable[right.rightIndex]));
          } else if (left) {
            addRow("delete", left, null, null);
          } else {
            addRow("insert", null, right, null);
          }
        }
      }

      return { rows, leftCount: leftLines.length, rightCount: rightLines.length };
    }

    function foldCompareRows(rows, expandedKeys) {
      const folded = [];
      for (let index = 0; index < rows.length;) {
        if (rows[index].kind !== "equal") {
          folded.push(rows[index]);
          index += 1;
          continue;
        }
        let end = index + 1;
        while (end < rows.length && rows[end].kind === "equal") end += 1;
        const run = rows.slice(index, end);
        const runKey = "equal:" + run[0].leftNumber + ":" + run[0].rightNumber + ":" + run.length;
        if (run.length > 3 && !expandedKeys.has(runKey)) {
          folded.push({
            kind: "fold",
            runKey,
            count: run.length,
            leftStart: run[0].leftNumber,
            leftEnd: run[run.length - 1].leftNumber,
            rightStart: run[0].rightNumber,
            rightEnd: run[run.length - 1].rightNumber,
          });
        } else {
          run.forEach(row => folded.push({ ...row, runKey, runLength: run.length }));
        }
        index = end;
      }
      return folded;
    }

    function chapterGroupsForBook(data, bookId) {
      const volumes = ((data && data.volumes) || []).filter(item => item.bookId === bookId)
        .slice().sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id || "").localeCompare(String(b.id || "")));
      const groups = volumes.map(volume => ({ volume, chapters: [] }));
      if (groups.length === 0) return groups;
      const byVolume = new Map(groups.map(group => [group.volume.id, group]));
      const chapters = ((data && data.chapters) || []).filter(item => item.bookId === bookId)
        .slice().sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id || "").localeCompare(String(b.id || "")));
      for (const chapter of chapters) {
        const group = byVolume.get(chapter.volumeId) || groups[0];
        group.chapters.push(chapter);
      }
      return groups;
    }

    function chapterInsertOrder(groups, volumeId, insertAfterId) {
      let before = 0;
      for (const group of groups) {
        if (group.volume.id === volumeId) {
          const targetIndex = insertAfterId ? group.chapters.findIndex(chapter => chapter.id === insertAfterId) : -1;
          const insertAt = targetIndex >= 0 ? targetIndex + 1 : group.chapters.length;
          return before + insertAt + 1;
        }
        before += group.chapters.length;
      }
      return null;
    }

    function chapterMoveOrder(groups, chapterId, volumeId, insertAfterId) {
      let before = 0;
      for (const group of groups) {
        const others = group.chapters.filter(chapter => chapter.id !== chapterId);
        if (group.volume.id === volumeId) {
          let insertAt = 0;
          if (insertAfterId) {
            const targetIndex = others.findIndex(chapter => chapter.id === insertAfterId);
            insertAt = targetIndex >= 0 ? targetIndex + 1 : others.length;
          }
          return before + insertAt + 1;
        }
        before += others.length;
      }
      return null;
    }

    function chapterPromptHint(t, metrics) {
      const items = [];
      if (metrics.worldEntries > 0) items.push(t("chapters.contextWorld", { count: metrics.worldEntries }));
      if (metrics.characters > 0) items.push(t("chapters.contextCharacters", { count: metrics.characters }));
      if (metrics.storylines > 0) items.push(t("chapters.contextStorylines", { count: metrics.storylines }));
      if (items.length === 0) return t("chapters.focusPlaceholder");
      return t("chapters.context", { items: items.join(t("chapters.contextSeparator")) });
    }

    function withInsertedChapter(data, bookId, record, insertAfterId) {
      const groups = chapterGroupsForBook(data, bookId);
      const group = groups.find(item => item.volume.id === record.volumeId) || groups[0];
      if (!group) return data;
      const targetIndex = insertAfterId ? group.chapters.findIndex(chapter => chapter.id === insertAfterId) : -1;
      group.chapters.splice(targetIndex >= 0 ? targetIndex + 1 : group.chapters.length, 0, record);
      const byId = new Map();
      let sequence = 0;
      for (const currentGroup of groups) {
        for (const chapter of currentGroup.chapters) {
          sequence += 1;
          byId.set(chapter.id, { order: sequence, volumeId: currentGroup.volume.id });
        }
      }
      return {
        ...data,
        chapters: [
          ...data.chapters.map(chapter => byId.has(chapter.id) ? { ...chapter, ...byId.get(chapter.id) } : chapter),
          { ...record, ...byId.get(record.id) },
        ],
      };
    }

    function draftKey(chapterId, kind) {
      return DRAFT_PREFIX + chapterId + "." + kind;
    }

    function editorDraftKind(versionId) {
      return versionId ? "version:" + versionId : "content";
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
    const exportFormatName = format => format === "pdf" ? "PDF" : format === "md" ? "Markdown" : "Word";

    const ICONS = {
      mark: [
        "M4.5 5.5c2.5-.8 5-.8 7.5.5 2.5-1.3 5-1.3 7.5-.5v12c-2.5-.8-5-.8-7.5.5-2.5-1.3-5-1.3-7.5-.5z",
        "M12 6v12.5",
        "M18.5 2.8c1.2 1.7.8 3.9-.9 6l-2.6 3-.8-3.5c2.2-.2 3.3-1.9 4.3-5.5z"
      ],
      overview: ["M4 4h6.5v6.5H4z", "M13.5 4H20v6.5h-6.5z", "M4 13.5h6.5V20H4z", "M13.5 13.5H20V20h-6.5z"],
      books: ["M5.5 4.5H18a2 2 0 0 1 2 2v13H7.5a2.5 2.5 0 0 1-2-2.4z", "M5.5 4.5v12.6", "M9 8.5h7", "M9 12h5"],
      volume: ["M4 5.5h6l2 2H20v11H4z", "M4 9.5h16", "M8 13h5"],
      characters: ["M9 11.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z", "M3.3 20c.4-3.3 2.5-5.6 5.7-5.6s5.3 2.3 5.7 5.6", "M16.5 5.4a2.6 2.6 0 1 1 .1 5.2", "M17.2 14.6c1.9.5 3.1 2.3 3.4 5"],
      relationships: ["M7 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M17 15.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M8.8 8.8l6.4 3.4", "M4.2 18.2h5.3a3 3 0 0 0 2.6-1.5l1-1.8"],
      storylines: ["M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M19 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M7 7l3 3", "M14 14l3 3"],
      world: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c-3 3-3 15 0 18c3-3 3-15 0-18z"],
      chapters: ["M6 3h9l3 3v15H6z", "M15 3v3h3", "M9 11h6", "M9 15h6", "M9 18h4"],
      export: ["M12 3v12", "M8 11l4 4 4-4", "M4 18v2h16v-2"],
      plus: ["M12 5v14", "M5 12h14"],
      close: ["M6 6l12 12", "M18 6L6 18"],
      edit: ["M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z", "M14 5l4 4"],
      trash: ["M4 7h16", "M9 7V4h6v3", "M7 7l1 13h8l1-13", "M10 11v6", "M14 11v6"],
      check: ["M5 12l4 4L19 6"],
      archive: ["M3 7h18v3H3z", "M5 10v9h14v-9", "M9 14h6"],
      history: ["M12 7v5l3 2", "M4 12a8 8 0 1 0 2-5.3", "M4 4v4h4"],
      sparkles: ["M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z", "M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"],
      save: ["M5 4h12l3 3v13H5z", "M8 4v5h8V4", "M8 20v-6h8v6"],
      more: ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
      lock: ["M7 11V8a5 5 0 0 1 10 0v3", "M5 11h14v9H5z", "M12 14v3"],
      download: ["M12 4v11", "M8 11l4 4 4-4", "M5 20h14"],
      arrowLeft: ["M19 12H5", "M11 6l-6 6 6 6"],
      arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
      chevronDown: ["M6 9l6 6 6-6"],
      compare: ["M4 5h6.5v14H4z", "M13.5 5H20v14h-6.5z", "M7.2 9h.1", "M16.7 15h.1"],
      copy: ["M9 9h10v11H9z", "M5 15V4h10"],
      replace: ["M4 8h12", "M13 5l3 3-3 3", "M20 16H8", "M11 13l-3 3 3 3"],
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
.ns-root { --ns-radius: 14px; --ns-page-gutter: clamp(10px, 1.2vw, 16px); --ns-font-ui: system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; height: 100%; min-height: 0; min-width: 0; display: flex; flex-direction: column; overflow: hidden; color: var(--ns-text); background: var(--ns-bg); font-family: var(--ns-font-ui); font-size: 14px; line-height: 1.6; -webkit-font-smoothing: antialiased; transition: background-color 260ms ease, color 260ms ease; }
.ns-root[data-theme="host"] { --ns-bg: var(--dsw-alias-bg-base); --ns-surface: var(--dsw-alias-bg-layer-1); --ns-surface-2: var(--dsw-alias-bg-layer-2); --ns-overlay: var(--dsw-alias-bg-overlay); --ns-border: var(--dsw-alias-border-l1); --ns-border-strong: var(--dsw-alias-border-l2); --ns-border-control: var(--dsw-alias-border-l2); --ns-text: var(--dsw-alias-label-primary); --ns-muted: var(--dsw-alias-label-secondary); --ns-accent: var(--dsw-alias-brand-primary); --ns-success: var(--dsw-alias-state-success-primary); --ns-warn: var(--dsw-alias-state-warn-primary); --ns-danger: var(--dsw-alias-state-error-primary); --ns-idle: var(--dsw-alias-state-idle-primary); --ns-accent-soft: color-mix(in srgb, var(--ns-accent) 13%, var(--ns-surface)); --ns-accent-line: color-mix(in srgb, var(--ns-accent) 42%, var(--ns-border)); --ns-shadow: 0 18px 46px color-mix(in srgb, var(--ns-text) 12%, transparent); --ns-scrim: rgba(0, 0, 0, 0.46); --ns-segment-thumb: var(--dsw-alias-bg-overlay); }
.ns-root[data-theme="paper"] { color-scheme: light; --ns-bg: #d7e0cb; --ns-surface: #e5ecdb; --ns-surface-2: #cbd7c0; --ns-overlay: #edf2e5; --ns-border: #b9c8ad; --ns-border-strong: #97aa88; --ns-border-control: #5d7656; --ns-text: #19251c; --ns-muted: #445646; --ns-accent: #286044; --ns-accent-soft: #c7d9bf; --ns-accent-line: #7e9a77; --ns-success: #2c5e40; --ns-warn: #76500f; --ns-danger: #91362d; --ns-idle: #7b8e7c; --ns-shadow: 0 18px 46px rgba(22, 46, 30, 0.18); --ns-scrim: rgba(16, 34, 23, 0.44); --ns-segment-thumb: #f0f4e9; }
.ns-root[data-theme="night"] { color-scheme: dark; --ns-bg: #0f141c; --ns-surface: #171f2b; --ns-surface-2: #212b3a; --ns-overlay: #1b2432; --ns-border: #2b3747; --ns-border-strong: #415169; --ns-border-control: #5c6e86; --ns-text: #ede5d8; --ns-muted: #a4a699; --ns-accent: #d5a55f; --ns-accent-soft: #2a251e; --ns-accent-line: #75603f; --ns-success: #84bc97; --ns-warn: #e0b368; --ns-danger: #e28277; --ns-idle: #7d8b9c; --ns-shadow: 0 20px 52px rgba(0, 0, 0, 0.45); --ns-scrim: rgba(0, 0, 0, 0.62); --ns-segment-thumb: #3d4b5f; }
.ns-root *, .ns-root *::before, .ns-root *::after { box-sizing: border-box; }
.ns-root :where(button, select, input, textarea, summary, a):focus-visible { outline: 2px solid var(--ns-accent); outline-offset: 2px; }
.ns-root button, .ns-root select, .ns-root input, .ns-root textarea { font: inherit; }
.ns-app { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--ns-bg); transition: background-color 260ms ease, color 260ms ease; }
.ns-chrome { flex: none; padding: 10px var(--ns-page-gutter) 8px; background: color-mix(in srgb, var(--ns-bg) 90%, var(--ns-surface)); border-bottom: 1px solid var(--ns-border); transition: background-color 260ms ease, border-color 260ms ease; }
.ns-chrome-inner { width: 100%; max-width: none; margin: 0; }
.ns-topline { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; }
.ns-brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
.ns-brand-mark { width: 38px; height: 38px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); }
.ns-brand-text { display: flex; flex-direction: column; min-width: 0; }
.ns-brand-title { margin: 0; font-family: inherit; font-size: 18px; line-height: 1.2; font-weight: 600; letter-spacing: 0.02em; color: var(--ns-text); }
.ns-brand-tagline { margin-top: 2px; font-size: 11px; color: var(--ns-muted); letter-spacing: 0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 330px; }
.ns-top-controls { --ns-top-control-font-size: 11px; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: flex-end; gap: 10px 14px; }
.ns-top-controls-compact { align-items: center; gap: 8px; }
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
.ns-theme-switch { display: inline-flex; align-items: center; height: 24px; gap: 0; padding: 2px; border: 0; border-radius: 8px; background: color-mix(in srgb, var(--ns-surface) 66%, var(--ns-border) 34%); }
.ns-theme-option { display: inline-flex; align-items: center; justify-content: center; height: 100%; border: 0; border-radius: 6px; background: transparent; color: var(--ns-muted); font-size: 11px; line-height: 1; padding: 0 8px; cursor: pointer; white-space: nowrap; transition: background-color 150ms ease, color 150ms ease, box-shadow 150ms ease; }
.ns-top-controls .ns-theme-option { font-size: var(--ns-top-control-font-size); font-weight: 500; }
.ns-theme-option:hover { color: var(--ns-text); }
.ns-theme-option[aria-pressed="true"] { color: var(--ns-text); background: var(--ns-segment-thumb); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--ns-text) 22%, transparent); }
.ns-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; background: var(--ns-bg); scrollbar-gutter: stable; }
.ns-scroll-chapter { overflow-y: hidden; }
.ns-root[data-theme="paper"] .ns-scroll { background-image: radial-gradient(color-mix(in srgb, var(--ns-accent) 5%, transparent) 0.7px, transparent 0.8px); background-size: 7px 7px; }
.ns-content { width: 100%; max-width: none; margin: 0; padding: 0; }
.ns-icon { flex: none; display: block; }
.ns-serif { font-family: inherit; }
.ns-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.ns-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 34px; padding: 0 13px; border: 0; border-radius: 10px; background: color-mix(in srgb, var(--ns-surface) 66%, var(--ns-border) 34%); color: var(--ns-text); font-size: 13px; line-height: 1.4; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background-color 170ms ease, color 170ms ease, transform 110ms ease, box-shadow 170ms ease; }
.ns-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-surface) 52%, var(--ns-border) 48%); }
.ns-btn:active:not(:disabled) { transform: translateY(1px) scale(0.985); }
.ns-btn:disabled { opacity: 0.46; cursor: not-allowed; }
.ns-btn-primary { background: var(--ns-accent-soft); color: var(--ns-accent); font-weight: 600; }
.ns-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-accent) 19%, var(--ns-surface)); box-shadow: 0 5px 16px color-mix(in srgb, var(--ns-accent) 20%, transparent); }
.ns-btn-danger { background: color-mix(in srgb, var(--ns-danger) 12%, var(--ns-surface)); color: var(--ns-danger); font-weight: 600; }
.ns-btn-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-danger) 20%, var(--ns-surface)); }
.ns-btn-danger-text { color: var(--ns-danger); }
.ns-btn-danger-text:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-danger) 10%, transparent); color: var(--ns-danger); }
.ns-btn-ghost { background: transparent; color: var(--ns-muted); }
.ns-btn-ghost:hover:not(:disabled) { background: var(--ns-surface-2); color: var(--ns-text); }
.ns-btn-ghost.ns-btn-danger-text { color: var(--ns-danger); }
.ns-btn-ghost.ns-btn-danger-text:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-danger) 10%, transparent); color: var(--ns-danger); }
.ns-book-delete.ns-btn-danger-text,
.ns-version-actions .ns-btn-danger-text { background: color-mix(in srgb, var(--ns-danger) 12%, var(--ns-surface)); color: var(--ns-danger); }
.ns-book-delete.ns-btn-danger-text:hover:not(:disabled),
.ns-version-actions .ns-btn-danger-text:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-danger) 20%, var(--ns-surface)); color: var(--ns-danger); }
.ns-btn-sm { min-height: 29px; padding: 0 9px; border-radius: 8px; font-size: 12px; gap: 5px; }
.ns-btn-icon { width: 31px; height: 31px; min-height: 31px; padding: 0; }
.ns-btn-icon.ns-btn-sm { width: 27px; height: 27px; min-height: 27px; }
.ns-btn.ns-btn-sm.ns-refresh-compact { min-height: 24px; padding: 0 7px; font-size: var(--ns-top-control-font-size); gap: 4px; border-radius: 999px; }
.ns-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; border: 1px solid transparent; font-size: 11px; line-height: 1.55; font-weight: 500; white-space: nowrap; background: var(--ns-surface-2); color: var(--ns-muted); }
.ns-badge-accent { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); }
.ns-badge-success { background: color-mix(in srgb, var(--ns-success) 14%, var(--ns-surface)); color: var(--ns-success); border-color: color-mix(in srgb, var(--ns-success) 35%, var(--ns-border)); }
.ns-badge-warn { background: color-mix(in srgb, var(--ns-warn) 14%, var(--ns-surface)); color: var(--ns-warn); border-color: color-mix(in srgb, var(--ns-warn) 35%, var(--ns-border)); }
.ns-badge-danger { background: color-mix(in srgb, var(--ns-danger) 13%, var(--ns-surface)); color: var(--ns-danger); border-color: color-mix(in srgb, var(--ns-danger) 35%, var(--ns-border)); }
.ns-badge-idle { color: var(--ns-muted); }
.ns-pagehead { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 14px 20px; margin-bottom: 20px; }
.ns-pagehead-text { max-width: 760px; }
.ns-page-title { margin: 0; font-family: inherit; font-size: 25px; line-height: 1.3; font-weight: 600; letter-spacing: 0.015em; }
.ns-page-sub { margin: 7px 0 0; color: var(--ns-muted); font-size: 13px; line-height: 1.75; }
.ns-page-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ns-card { background: var(--ns-surface); border: 1px solid var(--ns-border); border-radius: 16px; }
.ns-pad { padding: 20px; }
.ns-empty { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 44px 22px; border: 1px dashed var(--ns-border-strong); border-radius: 18px; background: color-mix(in srgb, var(--ns-surface) 52%, transparent); }
.ns-empty-large { padding: 64px 24px; }
.ns-empty-icon { width: 52px; height: 52px; display: inline-flex; align-items: center; justify-content: center; border-radius: 15px; background: var(--ns-accent-soft); color: var(--ns-accent); margin-bottom: 14px; border: 1px solid var(--ns-accent-line); }
.ns-empty-title { margin: 0; font-family: inherit; font-size: 20px; font-weight: 600; }
.ns-empty-desc { max-width: 520px; margin: 8px 0 18px; color: var(--ns-muted); font-size: 13px; line-height: 1.8; }
.ns-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-height: 60vh; color: var(--ns-muted); }
.ns-loading-mark { width: 48px; height: 48px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; background: var(--ns-accent-soft); color: var(--ns-accent); border: 1px solid var(--ns-accent-line); animation: ns-breathe 1.8s ease-in-out infinite; }
.ns-error-panel { max-width: 560px; margin: 10vh auto 0; text-align: center; padding: 32px; }
.ns-error-panel .ns-empty-title { color: var(--ns-text); }
.ns-shelf-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
.ns-book-card { position: relative; display: flex; flex-direction: column; overflow: hidden; border-radius: 18px; background: var(--ns-surface); border: 1px solid var(--ns-border); min-height: 100%; cursor: pointer; transition: background-color 170ms ease, border-color 170ms ease, color 170ms ease, transform 150ms ease, box-shadow 150ms ease; }
.ns-book-card:hover, .ns-book-card:focus-within { border-color: var(--ns-accent-line); background: color-mix(in srgb, var(--ns-surface) 93%, var(--ns-accent)); transform: translateY(-1px); box-shadow: 0 10px 30px color-mix(in srgb, var(--ns-accent) 12%, transparent); }
.ns-book-card:hover .ns-book-title, .ns-book-card:focus-within .ns-book-title { color: var(--ns-accent); }
.ns-book-open { position: absolute; inset: 0; z-index: 1; padding: 0; border: 0; border-radius: inherit; background: transparent; color: transparent; cursor: pointer; appearance: none; -webkit-appearance: none; }
.ns-book-open:focus-visible { outline: 2px solid var(--ns-accent); outline-offset: -2px; }
.ns-book-top { display: flex; gap: 14px; padding: 18px 18px 12px; }
.ns-book-cover { flex: none; width: 82px; height: 112px; border-radius: 5px 10px 10px 5px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; background: linear-gradient(150deg, var(--ns-surface-2), var(--ns-bg)); border: 1px solid var(--ns-border-strong); box-shadow: 3px 4px 0 color-mix(in srgb, var(--ns-border-strong) 50%, transparent); }
.ns-book-cover::before { content: ""; position: absolute; left: 8px; top: 0; bottom: 0; width: 1px; background: color-mix(in srgb, var(--ns-accent) 35%, transparent); }
.ns-book-cover-glyph { font-family: inherit; font-size: 32px; line-height: 1; color: var(--ns-accent); opacity: 0.92; padding-left: 8px; }
.ns-book-cover-rule { position: absolute; right: 11px; top: 14px; bottom: 14px; width: 1px; background: var(--ns-border-strong); opacity: 0.55; }
.ns-book-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.ns-book-title { margin: 0; padding-right: 32px; font-family: inherit; font-size: 19px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; transition: color 170ms ease; }
.ns-book-delete { position: absolute; top: 10px; right: 10px; z-index: 2; }
.ns-book-author { color: var(--ns-muted); font-size: 12px; }
.ns-book-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 3px; }
.ns-book-logline { color: var(--ns-muted); font-size: 12px; line-height: 1.7; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; }
.ns-book-stats { display: flex; flex-wrap: wrap; gap: 6px 12px; padding: 10px 18px 0; color: var(--ns-muted); font-size: 11px; }
.ns-book-actions { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 14px 18px 16px; margin-top: auto; }
.ns-book-actions > .ns-btn { position: relative; z-index: 2; }
.ns-hero { position: relative; overflow: hidden; padding: clamp(22px, 3vw, 34px); border: 0; border-radius: 22px; background: radial-gradient(110% 150% at 100% 0%, color-mix(in srgb, var(--ns-accent) 20%, transparent), transparent 58%), linear-gradient(135deg, var(--ns-surface), color-mix(in srgb, var(--ns-accent) 7%, var(--ns-surface))); }
.ns-hero::after { content: ""; position: absolute; right: -46px; bottom: -70px; width: 230px; height: 230px; border-radius: 50%; border: 1px solid color-mix(in srgb, var(--ns-accent) 25%, transparent); pointer-events: none; }
.ns-hero-inner { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 18px 30px; }
.ns-hero-copy { min-width: 0; max-width: 720px; }
.ns-eyebrow { margin: 0 0 8px; color: var(--ns-accent); font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
.ns-hero-title { margin: 0; font-family: inherit; font-size: clamp(29px, 4vw, 42px); line-height: 1.25; font-weight: 600; letter-spacing: 0.01em; overflow-wrap: anywhere; }
.ns-hero-logline { margin: 12px 0 0; max-width: 640px; color: var(--ns-text); font-family: inherit; font-size: 15px; line-height: 1.85; opacity: 0.86; }
.ns-hero-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 14px; color: var(--ns-muted); font-size: 12px; }
.ns-hero-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
.ns-hero-seal { flex: none; width: 76px; height: 76px; border-radius: 20px; display: inline-flex; align-items: center; justify-content: center; color: var(--ns-accent); border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-surface) 65%, transparent); transform: rotate(3deg); }
.ns-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 11px; margin-top: 16px; }
.ns-stat { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px 16px 18px; min-height: 130px; border: 0; border-radius: 15px; background: var(--ns-surface); text-align: center; }
.ns-stat-value { display: block; font-family: inherit; font-size: 25px; line-height: 1.25; font-weight: 600; font-variant-numeric: tabular-nums; }
.ns-stat-label { display: block; margin-top: 3px; color: var(--ns-muted); font-size: 11px; line-height: 1.5; }
.ns-panel { border: 1px solid var(--ns-border); border-radius: 17px; background: var(--ns-surface); padding: 20px; min-width: 0; }
.ns-section-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.ns-section-title { margin: 0; font-family: inherit; font-size: 17px; line-height: 1.4; font-weight: 600; }
.ns-section-desc { margin: 4px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-portal-section { margin-top: 18px; }
.ns-portal-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.ns-portal { display: flex; flex-direction: column; align-items: stretch; gap: 10px; min-height: 178px; padding: 18px; border: 0; border-radius: 17px; background: var(--ns-surface); color: var(--ns-text); text-align: left; cursor: pointer; transition: transform 170ms ease, box-shadow 170ms ease, background-color 240ms ease; }
.ns-portal:hover { background: var(--ns-surface-2); transform: translateY(-1px); box-shadow: 0 10px 26px color-mix(in srgb, var(--ns-text) 7%, transparent); }
.ns-portal-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); }
.ns-portal-title { display: block; font-size: 16px; line-height: 1.4; font-weight: 600; }
.ns-portal-count { display: block; margin-top: 2px; color: var(--ns-accent); font-size: 11px; font-weight: 600; }
.ns-portal-desc { display: block; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-portal-arrow { display: inline-flex; align-self: flex-end; margin-top: auto; color: var(--ns-muted); transition: color 170ms ease, transform 170ms ease; }
.ns-portal:hover .ns-portal-arrow { color: var(--ns-accent); transform: translateX(2px); }
.ns-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 14px; margin-bottom: 16px; }
.ns-toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.ns-search { min-width: 210px; flex: 1 1 220px; max-width: 360px; }
.ns-input, .ns-textarea, .ns-search { width: 100%; color: var(--ns-text); background: var(--ns-surface); border: 1px solid var(--ns-border-control); border-radius: 10px; padding: 8px 10px; font-size: 13px; line-height: 1.65; transition: border-color 170ms ease, background-color 240ms ease, color 240ms ease, box-shadow 180ms ease; }
.ns-input, .ns-search { min-height: 35px; }
.ns-search { min-height: 34px; }
.ns-input:hover, .ns-textarea:hover, .ns-search:hover { border-color: var(--ns-border-strong); }
.ns-input:focus, .ns-textarea:focus, .ns-search:focus { border-color: var(--ns-accent); outline: 2px solid color-mix(in srgb, var(--ns-accent) 32%, transparent); outline-offset: 1px; }
.ns-input[readonly] { background: color-mix(in srgb, var(--ns-surface-2) 72%, var(--ns-surface)); cursor: default; }
.ns-input::placeholder, .ns-textarea::placeholder, .ns-search::placeholder { color: var(--ns-muted); opacity: 0.74; }
.ns-textarea { resize: vertical; min-height: 72px; }
.ns-modal .ns-input, .ns-modal .ns-textarea, .ns-modal .ns-select { border-color: color-mix(in srgb, var(--ns-border) 68%, transparent); }
.ns-modal .ns-input:hover, .ns-modal .ns-textarea:hover, .ns-modal .ns-select:hover { border-color: var(--ns-border); }
.ns-modal .ns-input:focus, .ns-modal .ns-textarea:focus, .ns-modal .ns-select:focus { border-color: var(--ns-accent); }
.ns-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(255px, 1fr)); gap: 14px; align-items: start; }
.ns-people-section + .ns-people-section { margin-top: 30px; padding-top: 26px; border-top: 1px solid var(--ns-border); }
.ns-person-grid { align-items: stretch; grid-auto-rows: 1fr; }
.ns-person-card { display: flex; flex-direction: column; height: 100%; padding: 16px; border: 1px solid var(--ns-border); border-radius: 15px; background: var(--ns-surface); min-width: 0; transition: border-color 130ms ease, transform 130ms ease; }
.ns-person-card:hover, .ns-rel-card:hover, .ns-line-card:hover, .ns-world-card:hover { border-color: var(--ns-border-strong); }
.ns-person-top { display: flex; align-items: flex-start; gap: 11px; min-width: 0; }
.ns-initial { flex: none; width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; color: var(--ns-accent); background: var(--ns-accent-soft); border: 1px solid var(--ns-accent-line); font-family: inherit; font-size: 17px; font-weight: 600; }
.ns-person-heading { min-width: 0; flex: 1; }
.ns-person-name { margin: 0; font-family: inherit; font-size: 17px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }
.ns-person-role { margin-top: 2px; color: var(--ns-muted); font-size: 12px; }
.ns-person-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
.ns-person-text { margin: 10px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-person-text-clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.ns-card-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 13px; }
.ns-small-meta { color: var(--ns-muted); font-size: 11px; }
.ns-archived-note { width: 100%; margin: 0 0 14px; padding: 9px 12px; border-radius: 10px; background: var(--ns-surface-2); color: var(--ns-muted); font-size: 12px; line-height: 1.65; }
.ns-rel-card { display: flex; flex-direction: column; gap: 9px; padding: 16px; border: 1px solid var(--ns-border); border-radius: 15px; background: var(--ns-surface); min-width: 0; }
.ns-rel-route { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; font-family: inherit; font-size: 16px; line-height: 1.4; font-weight: 600; }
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
.ns-line-title { margin: 0; font-family: inherit; font-size: 18px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.ns-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ns-line-summary { margin: 0; color: var(--ns-text); font-size: 13px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; opacity: 0.9; }
.ns-subhead { margin: 0 0 3px; color: var(--ns-accent); font-size: 11px; font-weight: 600; letter-spacing: 0.06em; }
.ns-line-beats { margin: 0; padding: 11px 13px; border-radius: 11px; background: color-mix(in srgb, var(--ns-surface-2) 55%, transparent); color: var(--ns-text); font-size: 12px; line-height: 1.8; white-space: pre-wrap; overflow-wrap: anywhere; font-family: inherit; }
.ns-line-links { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; color: var(--ns-muted); font-size: 12px; }
.ns-line-link-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 5px; min-width: 0; }
.ns-line-link-label { color: var(--ns-muted); font-size: 11px; }
.ns-filter-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.ns-filter-pill { border: 1px solid transparent; background: var(--ns-surface-2); color: var(--ns-muted); font-size: 12px; line-height: 1.5; padding: 4px 10px; border-radius: 999px; cursor: pointer; white-space: nowrap; }
.ns-filter-pill:hover { color: var(--ns-text); border-color: transparent; background: color-mix(in srgb, var(--ns-surface-2) 82%, var(--ns-text) 8%); }
.ns-filter-pill[aria-pressed="true"] { background: var(--ns-accent-soft); color: var(--ns-accent); border-color: var(--ns-accent-line); font-weight: 600; }
.ns-world-card { display: flex; flex-direction: column; gap: 10px; padding: 18px; border: 1px solid var(--ns-border); border-radius: 16px; background: var(--ns-surface); min-width: 0; }
.ns-world-head { display: flex; align-items: flex-start; gap: 10px; }
.ns-world-cat { flex: none; }
.ns-world-title { margin: 0; flex: 1; min-width: 0; font-family: inherit; font-size: 18px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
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
.ns-chapter-layout { --ns-chapter-pane-height: calc(100vh - 90px); position: relative; display: grid; grid-template-columns: 290px minmax(0, 1fr) minmax(330px, 370px); grid-template-areas: "side work rail"; gap: 16px; align-items: stretch; }
.ns-chapter-side { grid-area: side; position: sticky; top: 14px; height: var(--ns-chapter-pane-height); border: 0; border-radius: 16px; background: var(--ns-surface); padding: 14px; display: flex; flex-direction: column; min-height: 0; }
.ns-chapter-side-head { display: flex; flex-direction: column; align-items: stretch; gap: 8px; margin-bottom: 8px; }
.ns-chapter-side-title { margin: 0; font-family: inherit; font-size: 16px; font-weight: 600; }
.ns-chapter-side-actions { display: flex; flex-wrap: nowrap; gap: 6px; }
.ns-chapter-side-actions > .ns-btn { flex: 1 1 0; min-width: 0; }
.ns-chapter-menu-panel { position: absolute; top: 0; left: 0; right: auto; z-index: 40; min-width: 176px; display: flex; flex-direction: column; gap: 2px; padding: 6px; border: 1px solid var(--ns-border-strong); border-radius: 12px; background: var(--ns-overlay); box-shadow: var(--ns-shadow); }
.ns-menu-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 9px; border: 0; border-radius: 8px; background: transparent; color: var(--ns-text); font-family: inherit; font-size: 13px; line-height: 1.5; text-align: left; cursor: pointer; white-space: nowrap; }
.ns-menu-item:hover:not(:disabled) { background: var(--ns-surface-2); }
.ns-menu-item:disabled { opacity: 0.46; cursor: not-allowed; }
.ns-menu-item .ns-icon { color: var(--ns-muted); }
.ns-volume-list { flex: 1 1 auto; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; min-height: 0; margin: 0 -4px; padding: 0 4px 2px; }
.ns-volume-group { border-radius: 10px; }
.ns-volume-head { display: flex; align-items: center; gap: 2px; }
.ns-volume-toggle { display: flex; flex: 1; min-width: 0; align-items: center; gap: 5px; padding: 7px 5px; border: 0; border-radius: 8px; background: transparent; color: var(--ns-text); text-align: left; cursor: pointer; }
.ns-volume-toggle:hover { background: var(--ns-surface-2); }
.ns-volume-caret { display: inline-flex; color: var(--ns-muted); transition: transform 150ms ease; }
.ns-volume-caret-collapsed { transform: rotate(-90deg); }
.ns-volume-title { min-width: 0; flex: 1; font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ns-volume-count { flex: none; color: var(--ns-muted); font-size: 10px; white-space: nowrap; }
.ns-volume-chapters { display: flex; flex-direction: column; gap: 2px; margin: 0 0 6px 10px; padding-left: 6px; border-left: 1px solid var(--ns-border); }
.ns-volume-empty { margin: 4px 8px 6px; color: var(--ns-muted); font-size: 11px; line-height: 1.5; }
.ns-chapter-item-wrap { position: relative; }
.ns-chapter-item-wrap-selected .ns-chapter-item { padding-right: 38px; }
.ns-chapter-item-menu { position: absolute; top: 50%; right: 5px; z-index: 2; display: inline-flex; transform: translateY(-50%); }
.ns-chapter-item-menu .ns-btn.ns-btn-icon.ns-btn-sm { width: 24px; height: 24px; min-height: 24px; }
.ns-chapter-item-menu .ns-btn { background: color-mix(in srgb, var(--ns-surface) 55%, transparent); }
.ns-chapter-item-menu .ns-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-surface) 78%, transparent); }
.ns-chapter-item { display: flex; flex-direction: column; gap: 3px; width: 100%; text-align: left; padding: 9px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--ns-text); cursor: pointer; }
.ns-chapter-item:hover:not(:disabled) { background: var(--ns-surface-2); border-color: transparent; }
.ns-chapter-item:disabled { cursor: not-allowed; opacity: 0.65; }
.ns-chapter-item-selected { background: var(--ns-accent-soft); border-color: var(--ns-accent-line); }
.ns-chapter-item-selected:hover:not(:disabled) { background: var(--ns-accent-soft); border-color: var(--ns-accent-line); }
.ns-chapter-item-top { display: flex; align-items: baseline; gap: 7px; min-width: 0; }
.ns-chapter-no { flex: none; color: var(--ns-accent); font-family: inherit; font-size: 12px; font-weight: 600; }
.ns-chapter-name { min-width: 0; flex: 1; font-size: 13px; line-height: 1.5; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ns-chapter-list-foot { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--ns-border); }
.ns-chapter-work { grid-area: work; min-width: 0; min-height: 0; height: var(--ns-chapter-pane-height); display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.ns-archived-banner { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border: 1px solid var(--ns-border-strong); border-radius: 11px; background: var(--ns-surface-2); color: var(--ns-muted); font-size: 12px; line-height: 1.65; }
.ns-gen-panel { padding: 16px; border: 1px solid var(--ns-border); border-radius: 16px; background: color-mix(in srgb, var(--ns-surface-2) 43%, var(--ns-surface)); }
.ns-gen-top { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 14px; margin-bottom: 11px; }
.ns-gen-title { margin: 0; font-family: inherit; font-size: 16px; line-height: 1.4; font-weight: 600; }
.ns-gen-sub { margin: 4px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-gen-context { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 11px; }
.ns-gen-grid { display: grid; grid-template-columns: minmax(0, 1fr) 150px; gap: 10px; align-items: start; }
.ns-gen-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ns-gen-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
.ns-gen-hint { margin: 9px 0 0; color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-inline-error { margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-danger) 40%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 9%, var(--ns-surface)); color: var(--ns-danger); font-size: 12px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-error-row { display: flex; align-items: flex-start; gap: 8px; margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-danger) 40%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 9%, var(--ns-surface)); color: var(--ns-danger); font-size: 12px; line-height: 1.7; }
.ns-error-row.ns-prose-error { width: 100%; max-width: 900px; margin-left: auto; margin-right: auto; }
.ns-error-row .ns-btn { flex: none; color: var(--ns-danger); background: transparent; }
.ns-error-text { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-inline-warn { margin: 9px 0 0; padding: 9px 11px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--ns-warn) 38%, var(--ns-border)); background: color-mix(in srgb, var(--ns-warn) 9%, var(--ns-surface)); color: var(--ns-warn); font-size: 12px; line-height: 1.7; }
.ns-gen-progress { margin-top: 11px; padding: 11px 12px; border-radius: 11px; border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-surface) 76%, transparent); }
.ns-progress-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; margin-bottom: 8px; font-size: 12px; color: var(--ns-text); }
.ns-progress-time { color: var(--ns-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.ns-progress-track { height: 4px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--ns-accent) 17%, var(--ns-surface-2)); }
.ns-progress-bar { height: 100%; width: 36%; border-radius: inherit; background: var(--ns-accent); animation: ns-slide 1.45s ease-in-out infinite; }
.ns-progress-note { margin: 8px 0 0; color: var(--ns-muted); font-size: 11px; line-height: 1.65; }
.ns-gen-format { display: flex; flex-direction: column; gap: 8px; margin-top: 9px; padding: 10px; border: 1px solid var(--ns-border-strong); border-radius: 10px; background: color-mix(in srgb, var(--ns-surface-2) 34%, var(--ns-surface)); }
.ns-gen-format-title { color: var(--ns-text); font-size: 12px; font-weight: 600; line-height: 1.5; }
.ns-gen-format-hint { margin: 0; color: var(--ns-muted); font-size: 11px; line-height: 1.65; }
.ns-gen-raw-preview { margin: 0; max-height: 190px; overflow: auto; padding: 9px 10px; border-radius: 8px; background: var(--ns-surface); color: var(--ns-text); font-family: inherit; font-size: 12px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-gen-format-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.ns-gen-format-actions .ns-btn { flex: none; }
.ns-editor-wrap { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 9px; animation: ns-panel-in 260ms cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.ns-editor { width: 100%; min-height: 390px; resize: vertical; padding: 17px 18px; border: 1px solid var(--ns-border-control); border-radius: 14px; background: var(--ns-surface); color: var(--ns-text); font-family: inherit; font-size: 15px; line-height: 1.95; letter-spacing: 0.01em; white-space: pre-wrap; transition: border-color 160ms ease, box-shadow 180ms ease, background-color 260ms ease, color 260ms ease; }
.ns-editor:focus { border-color: var(--ns-accent); outline: 2px solid color-mix(in srgb, var(--ns-accent) 32%, transparent); outline-offset: 1px; }
.ns-editor:disabled { opacity: 0.72; cursor: not-allowed; }
.ns-prose-paper { position: relative; overflow: hidden; flex: 1 1 auto; min-height: 0; width: 100%; max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; border: 0; border-radius: 15px; background: var(--ns-surface); box-shadow: none; }
.ns-editor.ns-editor-prose { position: relative; z-index: 1; flex: 1 1 auto; width: 100%; height: auto; max-width: none; margin: 0; min-height: 0; resize: none; padding: clamp(38px, 4vw, 52px) clamp(22px, 5vw, 58px) clamp(64px, 7vw, 88px); border: 0; border-radius: 15px; background: transparent; box-shadow: none; color: color-mix(in srgb, var(--ns-text) 90%, var(--ns-surface)); font-size: 16px; line-height: 1.75; letter-spacing: 0.015em; }
.ns-editor.ns-editor-prose:focus { outline: none; box-shadow: none; }
.ns-save-state { position: absolute; top: 10px; left: 12px; z-index: 3; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; background: color-mix(in srgb, var(--ns-surface) 84%, transparent); color: var(--ns-success); pointer-events: none; -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); }
.ns-save-state-idle { color: var(--ns-idle); opacity: 0.7; }
.ns-save-state-saving { color: var(--ns-warn); animation: ns-breathe 1.4s ease-in-out infinite; }
.ns-save-state-error { color: var(--ns-danger); }
.ns-compare-locked { opacity: 0.5; filter: grayscale(0.25); user-select: none; transition: opacity 180ms ease, filter 180ms ease; }
.ns-compare-locked button, .ns-compare-locked input, .ns-compare-locked textarea, .ns-compare-locked select { cursor: not-allowed; }
.ns-compare-overlay { position: absolute; inset: 0; z-index: 50; display: flex; min-width: 0; min-height: 0; overflow: hidden; border-radius: 18px; background: color-mix(in srgb, var(--ns-bg) 84%, transparent); -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); }
.ns-compare-panel { width: 100%; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--ns-border-strong); border-radius: 18px; background: color-mix(in srgb, var(--ns-surface) 92%, transparent); box-shadow: var(--ns-shadow); }
.ns-compare-topbar { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; padding: 16px 18px 10px; }
.ns-compare-heading { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ns-compare-title { margin: 0; font-family: inherit; font-size: 16px; line-height: 1.5; font-weight: 600; color: var(--ns-text); overflow-wrap: anywhere; }
.ns-compare-meta { margin: 0; color: var(--ns-muted); font-size: 12px; line-height: 1.6; }
.ns-compare-hint { margin: 4px 0 0; max-width: 80ch; color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-compare-options { display: flex; flex-wrap: wrap; gap: 5px 14px; margin-top: 4px; }
.ns-compare-option { display: inline-flex; align-items: center; gap: 5px; color: var(--ns-muted); font-size: 11px; line-height: 1.7; cursor: pointer; user-select: none; }
.ns-compare-option input { margin: 0; accent-color: var(--ns-accent); }
.ns-compare-dirty { align-self: flex-start; margin-top: 4px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--ns-accent-soft) 78%, var(--ns-surface)); color: var(--ns-accent); font-size: 11px; line-height: 1.6; font-weight: 600; }
.ns-compare-undo-btn { flex: none; }
.ns-compare-columns { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; padding: 0 14px 7px; }
.ns-compare-column-title { min-width: 0; padding: 0 10px; color: var(--ns-muted); font-size: 11px; line-height: 1.6; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ns-compare-column-title:last-child { color: var(--ns-accent); }
.ns-compare-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 2px 14px 12px; display: flex; flex-direction: column; gap: 4px; scrollbar-gutter: stable; overscroll-behavior: contain; }
.ns-compare-row { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; align-items: stretch; }
.ns-compare-cell { min-width: 0; display: grid; align-items: start; gap: 6px; padding: 6px 8px; border: 1px solid transparent; border-radius: 9px; background: color-mix(in srgb, var(--ns-surface-2) 26%, transparent); font-size: 13px; line-height: 1.75; }
.ns-compare-cell-left { grid-template-columns: 32px minmax(0, 1fr) 27px; }
.ns-compare-cell-right { grid-template-columns: 27px 32px minmax(0, 1fr); }
.ns-compare-line-number { padding-top: 2px; text-align: right; color: var(--ns-muted); font-size: 11px; line-height: 1.7; font-variant-numeric: tabular-nums; user-select: none; }
.ns-compare-text { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.ns-compare-text-missing { color: var(--ns-muted); font-style: italic; }
.ns-compare-cell-same { color: var(--ns-muted); background: color-mix(in srgb, var(--ns-surface-2) 30%, transparent); opacity: 0.55; }
.ns-compare-cell-delete[data-side="left"], .ns-compare-cell-modified[data-side="left"] { border-color: color-mix(in srgb, var(--ns-danger) 32%, var(--ns-border)); background: color-mix(in srgb, var(--ns-danger) 8%, var(--ns-surface)); }
.ns-compare-cell-insert[data-side="right"], .ns-compare-cell-modified[data-side="right"] { border-color: color-mix(in srgb, var(--ns-accent) 36%, var(--ns-border)); background: color-mix(in srgb, var(--ns-accent-soft) 62%, var(--ns-surface)); }
.ns-compare-inline { border-radius: 3px; }
.ns-compare-cell-left .ns-compare-inline-changed { background: color-mix(in srgb, var(--ns-danger) 28%, transparent); color: color-mix(in srgb, var(--ns-danger) 78%, var(--ns-text)); }
.ns-compare-cell-right .ns-compare-inline-changed { background: color-mix(in srgb, var(--ns-accent) 28%, transparent); color: color-mix(in srgb, var(--ns-accent) 82%, var(--ns-text)); }
.ns-compare-empty-text { color: var(--ns-muted); font-style: italic; opacity: 0.8; }
.ns-compare-action-slot, .ns-compare-action { align-self: start; justify-self: center; width: 27px; min-height: 27px; display: inline-flex; align-items: center; justify-content: center; }
.ns-compare-action.ns-btn.ns-btn-icon.ns-btn-sm { width: 24px; height: 24px; min-height: 24px; padding: 0; }
.ns-btn.ns-compare-action-delete { color: var(--ns-danger); background: color-mix(in srgb, var(--ns-danger) 12%, var(--ns-surface)); }
.ns-btn.ns-compare-action-delete:hover:not(:disabled) { color: var(--ns-danger); background: color-mix(in srgb, var(--ns-danger) 20%, var(--ns-surface)); }
.ns-btn.ns-compare-action-move { color: var(--ns-accent); background: var(--ns-accent-soft); }
.ns-btn.ns-compare-action-move:hover:not(:disabled) { color: var(--ns-accent); background: color-mix(in srgb, var(--ns-accent) 20%, var(--ns-surface)); }
.ns-compare-fold-row { flex: none; display: flex; }
.ns-compare-fold { width: 100%; min-height: 32px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 10px; padding: 7px 12px; border: 1px dashed var(--ns-border); border-radius: 9px; background: color-mix(in srgb, var(--ns-surface-2) 30%, transparent); color: var(--ns-muted); font-size: 12px; line-height: 1.6; text-align: center; cursor: pointer; }
.ns-compare-fold:hover { border-color: var(--ns-border-strong); background: var(--ns-surface-2); color: var(--ns-text); }
.ns-compare-fold-ranges { color: var(--ns-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
.ns-compare-footer { flex: none; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; padding: 11px 18px 14px; border-top: 1px solid var(--ns-border); background: color-mix(in srgb, var(--ns-surface-2) 26%, transparent); }
.ns-ai-panel { position: relative; overflow: hidden; width: 100%; max-width: 900px; margin: 0 auto; padding: 18px; border: 0; border-radius: 18px; background: radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--ns-accent) 11%, transparent), transparent 55%), linear-gradient(160deg, color-mix(in srgb, var(--ns-surface-2) 38%, var(--ns-surface)), var(--ns-surface)); }
.ns-ai-prompt { min-height: 112px; resize: vertical; font-size: 13px; line-height: 1.8; }
.ns-ai-settings { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: 8px 10px; margin-bottom: 10px; }
.ns-ai-setting { display: flex; flex-direction: column; align-items: stretch; gap: 4px; min-width: 0; }
.ns-ai-setting-label { flex: none; color: var(--ns-muted); font-size: 11px; line-height: 1.4; font-weight: 500; white-space: nowrap; }
.ns-ai-setting .ns-select-wrap { flex: none; width: 100%; min-width: 0; }
.ns-ai-setting .ns-select { min-height: 32px; padding-top: 4px; padding-bottom: 4px; font-size: 12px; }
.ns-ai-actions { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 10px 14px; margin-top: 12px; }
.ns-ai-target { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--ns-muted); font-size: 12px; }
.ns-ai-target .ns-select-wrap { width: 142px; }
.ns-ai-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-left: auto; }
.ns-version-list { display: flex; flex-direction: column; gap: 6px; }
.ns-version-card { position: relative; border: 1px solid transparent; border-radius: 10px; background: var(--ns-surface-2); padding: 0; }
.ns-version-card:hover { border-color: transparent; background: color-mix(in srgb, var(--ns-surface-2) 82%, var(--ns-text) 8%); }
.ns-version-card-current { border-color: var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 48%, var(--ns-surface)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ns-accent) 28%, transparent); }
.ns-version-card-current:hover { border-color: var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 58%, var(--ns-surface)); }
.ns-version-card-select { display: flex; flex-direction: column; width: 100%; padding: 8px 9px; border: 0; border-radius: inherit; background: transparent; color: inherit; font-family: inherit; text-align: left; cursor: pointer; }
.ns-version-card-select:disabled { cursor: not-allowed; opacity: 0.62; }
.ns-version-card-select-overlay { position: absolute; inset: 0; z-index: 1; width: auto; padding: 0; }
.ns-version-card-select-overlay:focus-visible { outline: 2px solid var(--ns-accent); outline-offset: -2px; }
.ns-version-card-select-overlay:disabled { opacity: 1; }
.ns-version-card-select-overlay:disabled + .ns-version-card-content { opacity: 0.62; }
.ns-version-card-content { position: relative; z-index: 2; display: flex; flex-direction: column; width: 100%; padding: 8px 9px; pointer-events: none; }
.ns-version-card-top { display: flex; align-items: center; gap: 6px; min-width: 0; padding-right: 104px; }
.ns-version-card-prose .ns-version-card-top { padding-right: 36px; }
.ns-version-name { margin: 0; min-width: 0; flex: 1; font-size: 13px; line-height: 1.5; font-weight: 600; color: var(--ns-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ns-version-title-group { display: flex; align-items: center; gap: 4px; flex: 0 1 auto; min-width: 0; }
.ns-version-title-group .ns-version-name { flex: 0 1 auto; }
.ns-version-title-edit { flex: none; pointer-events: auto; width: 24px; height: 24px; min-height: 24px; }
.ns-version-actions { position: absolute; top: 8px; right: 9px; z-index: 3; display: flex; flex: none; align-items: center; gap: 7px; }
.ns-version-actions .ns-btn.ns-btn-icon.ns-btn-sm { width: 24px; height: 24px; min-height: 24px; }
.ns-version-meta-row { display: flex; align-items: baseline; gap: 6px; min-width: 0; margin-top: 7px; }
.ns-version-modified { min-width: 0; flex: 1; color: var(--ns-muted); font-size: 11px; line-height: 1.5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.ns-version-words { flex: none; color: var(--ns-muted); font-size: 11px; font-weight: 500; line-height: 1.5; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ns-version-match { display: inline-flex; align-self: flex-start; align-items: center; margin-top: 6px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--ns-accent-soft) 78%, var(--ns-surface)); color: var(--ns-accent); font-size: 11px; line-height: 1.6; font-weight: 600; }
.ns-chapter-versions { grid-area: rail; position: sticky; top: 14px; height: var(--ns-chapter-pane-height); min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 12px; }
.ns-version-pane { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; padding: 14px; border: 0; border-radius: 16px; background: var(--ns-surface); }
.ns-version-tabs { flex: none; display: flex; align-items: center; gap: 2px; margin-bottom: 10px; padding: 2px; border-radius: 10px; background: color-mix(in srgb, var(--ns-surface-2) 66%, var(--ns-border) 34%); }
.ns-version-tab { flex: 1 1 0; min-width: 0; height: 32px; border: 0; border-radius: 8px; background: transparent; color: var(--ns-muted); font-family: inherit; font-size: 13px; line-height: 1; font-weight: 500; cursor: pointer; transition: background-color 170ms ease, color 170ms ease, box-shadow 170ms ease; }
.ns-version-tab:hover { color: var(--ns-text); }
.ns-version-tab[aria-selected="true"] { color: var(--ns-text); background: var(--ns-segment-thumb); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--ns-text) 22%, transparent); }
.ns-version-pane-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; margin: 0 -4px; padding: 0 4px 2px; }
.ns-outline-panel { position: relative; flex: 1 1 auto; min-height: 220px; display: flex; }
.ns-outline-panel .ns-outline-editor { width: 100%; flex: 1 1 auto; min-height: 220px; resize: none; padding: 12px; border: 1px solid var(--ns-border-control); border-radius: 12px; background: color-mix(in srgb, var(--ns-surface-2) 44%, var(--ns-surface)); color: var(--ns-text); font-family: inherit; font-size: 13px; line-height: 1.75; }
.ns-outline-panel .ns-outline-editor:hover:not(:disabled) { border-color: var(--ns-border-strong); }
.ns-outline-panel .ns-outline-editor:focus { border-color: var(--ns-accent); outline: 2px solid color-mix(in srgb, var(--ns-accent) 32%, transparent); outline-offset: 1px; }
.ns-outline-panel .ns-outline-editor::placeholder { color: var(--ns-muted); opacity: 0.74; }
.ns-outline-panel .ns-outline-editor:disabled { opacity: 0.62; cursor: not-allowed; }
.ns-outline-status { position: absolute; right: 10px; bottom: 10px; display: inline-flex; align-items: center; gap: 7px; padding: 4px 8px; border-radius: 8px; background: color-mix(in srgb, var(--ns-surface) 92%, transparent); color: var(--ns-muted); font-size: 11px; line-height: 1.5; box-shadow: 0 2px 8px color-mix(in srgb, var(--ns-text) 10%, transparent); }
.ns-outline-status:not(.ns-outline-status-error) { pointer-events: none; }
.ns-outline-status-error { color: var(--ns-danger); }
.ns-chapter-versions .ns-ai-panel { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; overflow-y: auto; width: 100%; max-width: none; margin: 0; padding: 14px; border-radius: 16px; }
.ns-chapter-versions .ns-ai-prompt { flex: 1 1 0; min-height: 226px; }
.ns-chapter-versions .ns-ai-actions { flex: none; align-items: center; flex-wrap: nowrap; gap: 9px; margin-top: 12px; }
.ns-chapter-versions .ns-ai-target { width: auto; min-width: 0; flex: 0 0 auto; flex-wrap: nowrap; justify-content: flex-start; gap: 6px; }
.ns-chapter-versions .ns-ai-target .ns-select-wrap { width: auto; min-width: 72px; max-width: 88px; flex: 1 1 80px; }
.ns-chapter-versions .ns-ai-controls { width: auto; flex: 1 1 0; min-width: 0; margin-left: 0; flex-wrap: nowrap; gap: 8px; }
.ns-chapter-versions .ns-ai-model { flex: 1 1 96px; min-width: 0; }
.ns-chapter-versions .ns-ai-model .ns-select-wrap { width: 100%; min-width: 0; }
.ns-chapter-versions .ns-ai-model .ns-select { min-height: 32px; padding-top: 4px; padding-bottom: 4px; font-size: 12px; }
.ns-chapter-versions .ns-ai-controls .ns-btn.ns-ai-generate { width: auto; flex: 0 0 auto; min-width: 76px; padding-left: 12px; padding-right: 12px; background: var(--ns-accent); color: var(--ns-surface); }
.ns-chapter-versions .ns-ai-controls .ns-btn.ns-ai-generate:hover:not(:disabled) { background: color-mix(in srgb, var(--ns-accent) 86%, var(--ns-text)); color: var(--ns-surface); }
.ns-chapter-versions .ns-empty { padding: 24px 12px; border-radius: 14px; }
.ns-chapter-versions .ns-version-pane-body-empty { display: flex; flex-direction: column; }
.ns-chapter-versions .ns-version-pane-body-empty .ns-version-list { flex: none; }
.ns-chapter-versions .ns-empty.ns-version-empty { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; margin-top: 20px; padding: 24px 12px; border: 0; border-radius: 14px; background: transparent; text-align: center; }
.ns-version-empty-content { display: flex; flex-direction: column; align-items: center; max-width: 260px; animation: ns-version-empty-in 520ms ease-out 180ms both; }
.ns-version-empty-text { margin: 0; color: var(--ns-muted); font-size: 12px; line-height: 1.8; }
.ns-chapter-versions .ns-empty-icon { width: 40px; height: 40px; border-radius: 12px; margin-bottom: 10px; }
.ns-chapter-versions .ns-empty-title { font-size: 16px; }
.ns-chapter-versions .ns-empty-desc { margin: 6px 0 14px; font-size: 12px; }
.ns-modal-backdrop { position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--ns-scrim); -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); animation: ns-fade-in 190ms ease-out both; }
.ns-modal { width: min(760px, 100%); max-height: min(90vh, 940px); display: flex; flex-direction: column; overflow: hidden; border-radius: 22px; border: 1px solid var(--ns-border-strong); background: var(--ns-overlay); color: var(--ns-text); box-shadow: var(--ns-shadow); animation: ns-modal-in 250ms cubic-bezier(0.22, 0.9, 0.28, 1) both; }
.ns-modal-narrow { width: min(460px, 100%); }
.ns-modal-head { flex: none; position: relative; display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 20px 22px 17px; background: transparent; }
.ns-modal-heading { flex: 1; min-width: 0; display: flex; align-items: center; gap: 11px; }
.ns-modal-icon { flex: none; width: 39px; height: 39px; display: inline-flex; align-items: center; justify-content: center; border-radius: 11px; border: 1px solid var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 78%, var(--ns-surface)); color: var(--ns-accent); }
.ns-modal-title { margin: 0; min-width: 0; font-family: inherit; font-size: 20px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.ns-modal-close { flex: none; }
.ns-modal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 19px 22px 0; background: var(--ns-overlay); overscroll-behavior: contain; }
.ns-modal-body-copy { margin: 0; color: var(--ns-muted); font-size: 13px; line-height: 1.8; }
.ns-modal-actions { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 14px 22px 18px; }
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
.ns-chip { border: 1px solid transparent; background: var(--ns-surface-2); color: var(--ns-muted); border-radius: 999px; padding: 3px 9px; font-size: 12px; line-height: 1.55; cursor: pointer; }
.ns-chip:hover { color: var(--ns-text); border-color: transparent; background: color-mix(in srgb, var(--ns-surface-2) 82%, var(--ns-text) 8%); }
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
.ns-format-card { display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 14px; border: 1px solid transparent; border-radius: 13px; background: var(--ns-surface-2); color: var(--ns-text); font-family: inherit; text-align: left; cursor: pointer; transition: background-color 170ms ease, border-color 170ms ease, box-shadow 170ms ease; }
.ns-format-card:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--ns-surface-2) 82%, var(--ns-text) 8%); }
.ns-format-card[aria-pressed="true"] { border-color: var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 42%, var(--ns-surface)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ns-accent) 26%, transparent); }
.ns-format-card[aria-pressed="true"]:hover:not(:disabled) { border-color: var(--ns-accent-line); background: color-mix(in srgb, var(--ns-accent-soft) 52%, var(--ns-surface)); }
.ns-format-card:disabled { opacity: 0.62; cursor: not-allowed; }
.ns-format-icon { flex: none; width: 37px; height: 37px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; background: var(--ns-accent-soft); color: var(--ns-accent); border: 1px solid var(--ns-accent-line); }
.ns-format-copy { min-width: 0; flex: 1; }
.ns-format-title { margin: 0; font-family: inherit; font-size: 15px; font-weight: 600; line-height: 1.5; }
.ns-format-desc { margin: 2px 0 0; color: var(--ns-muted); font-size: 12px; line-height: 1.7; }
.ns-export-actions { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--ns-border); }
.ns-export-action-block { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 14px; padding: 12px; border: 1px solid var(--ns-border); border-radius: 13px; background: color-mix(in srgb, var(--ns-surface-2) 45%, transparent); }
.ns-export-action-copy { min-width: 0; flex: 1 1 220px; }
.ns-export-action-block .ns-btn { flex: 0 0 190px; width: 190px; }
.ns-export-note { display: flex; align-items: flex-start; gap: 7px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--ns-border); color: var(--ns-muted); font-size: 11px; line-height: 1.7; }
.ns-toast { position: fixed; right: 26px; bottom: 26px; z-index: 1400; display: flex; align-items: flex-start; gap: 9px; max-width: min(440px, calc(100vw - 36px)); padding: 12px 15px; border-radius: 13px; border: 1px solid var(--ns-border-strong); background: var(--ns-overlay); color: var(--ns-text); box-shadow: var(--ns-shadow); font-size: 13px; line-height: 1.65; animation: ns-toast-in 180ms ease-out; }
.ns-toast-error { border-color: color-mix(in srgb, var(--ns-danger) 48%, var(--ns-border)); color: var(--ns-danger); }
.ns-toast-dot { flex: none; width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: var(--ns-success); }
.ns-toast-error .ns-toast-dot { background: var(--ns-danger); }
.ns-toast-message { min-width: 0; overflow-wrap: anywhere; }
.ns-modal [role="button"], .ns-root summary { -webkit-tap-highlight-color: transparent; }
.ns-page-transition { width: 100%; padding: 16px var(--ns-page-gutter) 48px; animation: ns-page-in 290ms cubic-bezier(0.22, 0.8, 0.24, 1) both; }
.ns-breadcrumb { display: flex; flex: 1 1 300px; flex-wrap: wrap; align-items: center; gap: 8px 12px; min-width: 0; color: var(--ns-muted); font-size: 24px; line-height: 1.4; }
.ns-crumb-link { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; padding: 4px 8px; border: 0; border-radius: 10px; background: transparent; color: var(--ns-muted); font-size: 24px; line-height: 1.3; cursor: pointer; overflow-wrap: anywhere; transition: color 160ms ease, background-color 160ms ease; }
.ns-crumb-link:hover { color: var(--ns-text); background: var(--ns-surface-2); }
.ns-crumb-sep { color: var(--ns-border-strong); font-size: 24px; }
.ns-crumb-current { display: inline-flex; align-items: center; gap: 8px; min-width: 0; padding: 4px 8px; color: var(--ns-text); font-size: 24px; line-height: 1.3; font-weight: 600; overflow-wrap: anywhere; }
.ns-breadcrumb-compact { gap: 6px 9px; font-size: 20px; }
.ns-breadcrumb-compact .ns-crumb-link, .ns-breadcrumb-compact .ns-crumb-current { gap: 6px; padding: 2px 6px; font-size: 20px; line-height: 1.3; }
.ns-breadcrumb-compact .ns-crumb-sep { font-size: 20px; }
.ns-card, .ns-panel, .ns-hero, .ns-stat, .ns-chapter-side, .ns-modal, .ns-modal-head, .ns-modal-actions, .ns-gen-panel, .ns-version-card { transition: background-color 260ms ease, border-color 260ms ease, color 260ms ease, box-shadow 260ms ease; }
.ns-chip, .ns-filter-pill, .ns-theme-option, .ns-theme-switch { transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease, box-shadow 180ms ease; }
.ns-select-caret { transition: color 240ms ease, opacity 160ms ease; }
.ns-modal-icon { transition: background-color 260ms ease, border-color 260ms ease, color 260ms ease; }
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
@keyframes ns-version-empty-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ns-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes ns-modal-in { from { opacity: 0; transform: translateY(12px) scale(0.975); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes ns-modal-out { from { opacity: 1; transform: translateY(0) scale(1); } to { opacity: 0; transform: translateY(7px) scale(0.985); } }
@keyframes ns-page-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-panel-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-field-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-notice-in { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ns-breathe { 0%, 100% { transform: translateY(0); opacity: 0.8; } 50% { transform: translateY(-3px); opacity: 1; } }
@keyframes ns-toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 1260px) {
  .ns-chapter-layout { grid-template-columns: 270px minmax(0, 1fr) minmax(310px, 350px); }
}
@media (max-width: 1020px) {
  .ns-portal-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ns-export-grid { grid-template-columns: minmax(0, 1fr); }
  .ns-scroll-chapter { overflow-y: auto; }
  .ns-compare-overlay { position: fixed; inset: 12px; z-index: 100; }
  .ns-chapter-layout { grid-template-columns: 290px minmax(0, 1fr); grid-template-areas: "side work" "rail rail"; }
  .ns-chapter-versions { position: static; height: auto; max-height: none; }
  .ns-chapter-versions .ns-version-pane { flex: none; max-height: 360px; }
  .ns-chapter-versions .ns-ai-panel { flex: none; }
  .ns-brand-tagline { max-width: 250px; }
}
@media (max-width: 820px) {
  .ns-chapter-layout { --ns-chapter-pane-height: auto; grid-template-columns: minmax(0, 1fr); grid-template-areas: "side" "work" "rail"; }
  .ns-chapter-side { position: static; height: 270px; max-height: none; }
  .ns-chapter-work { height: auto; overflow: visible; }
  .ns-editor-wrap { flex: none; }
  .ns-prose-paper { height: 480px; }
  .ns-chapter-list { max-height: 160px; }
  .ns-brand-tagline { display: none; }
  .ns-topline { align-items: flex-start; }
  .ns-top-controls { width: 100%; justify-content: flex-start; }
}
@media (max-width: 620px) {
  .ns-chrome { padding-inline: var(--ns-page-gutter); }
  .ns-page-transition { padding: 16px var(--ns-page-gutter) 36px; }
  .ns-portal-grid { grid-template-columns: minmax(0, 1fr); }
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
  .ns-theme-switch { width: fit-content; }
  .ns-toast { right: 16px; left: 16px; bottom: 16px; max-width: none; }
  .ns-panel, .ns-export-section { padding: 16px; }
  .ns-toolbar { align-items: flex-start; }
  .ns-search { max-width: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ns-root *, .ns-root *::before, .ns-root *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
}
@media (prefers-reduced-motion: reduce) {
  .ns-version-empty-content { animation: none; }
}
`;

    function Button({ tone = "default", size = "md", icon, className = "", children, ...rest }) {
      const classes = [
        "ns-btn",
        tone === "primary" ? "ns-btn-primary" : "",
        tone === "danger" ? "ns-btn-danger" : "",
        tone === "ghost" ? "ns-btn-ghost" : "",
        size === "sm" ? "ns-btn-sm" : "",
        className,
      ].filter(Boolean).join(" ");
      return h("button", { type: "button", ...rest, className: classes },
        icon ? h(Icon, { name: icon, size: size === "sm" ? 13 : 15 }) : null,
        children === undefined || children === null || children === false ? null : children);
    }

    function IconButton({ label, icon, size = "md", title, ...rest }) {
      return h(Button, {
        ...rest, icon, size, "aria-label": label, title: title || label,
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

    function BookBreadcrumb({ t, book, page, onShelf, onOverview }) {
      const showBook = page !== "overview";
      return h("nav", { className: "ns-breadcrumb ns-breadcrumb-compact", "aria-label": t("app.navAria") },
        h("button", {
          type: "button", className: "ns-crumb-link", onClick: onShelf, title: t("nav.backToShelf"),
        }, h(Icon, { name: "arrowLeft", size: 22 }), t("tabs.books")),
        h("span", { className: "ns-crumb-sep", "aria-hidden": "true" }, "/"),
        showBook ? h("button", {
          type: "button", className: "ns-crumb-link", onClick: onOverview, title: t("nav.backToOverview"),
        }, h(Icon, { name: "overview", size: 22 }), book.title) : null,
        showBook ? h("span", { className: "ns-crumb-sep", "aria-hidden": "true" }, "/") : null,
        h("span", { className: "ns-crumb-current", "aria-current": "page" },
          h(Icon, { name: page, size: 22 }), t("tabs." + page)));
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
          h(Button, { className: "ns-modal-close", tone: "ghost", size: "sm", onClick: onClose, disabled: busy }, t("common.close"))),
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
      const [values, setValues] = useState(() => initialValues(fields, record, modal.defaults));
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
          h(Button, { key: "save", tone: "primary", onClick: submit, disabled: saving || closing }, saving ? t("common.saving") : t("common.save")),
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
          h(Button, { key: "discard", tone: "primary", onClick: onClose, disabled: closing }, t("modal.unsavedConfirm")),
        ],
      }, h("p", { className: "ns-modal-body-copy" }, t("modal.unsavedDesc"))) : null;
      return h(React.Fragment, null, formModal, discardModal);
    }

    function ChapterModal({ t, modal, data, book, closing = false, onClose, onSaved }) {
      const record = modal.record || null;
      const isNew = !record;
      const groups = useMemo(() => chapterGroupsForBook(data, book.id), [data, book.id]);
      const [draft, setDraft] = useState(() => {
        if (record) {
          const group = groups.find(item => item.volume.id === record.volumeId) || groups[0] || null;
          const index = group ? group.chapters.findIndex(item => item.id === record.id) : -1;
          const previous = index > 0 ? group.chapters[index - 1] : null;
          return {
            title: record.title || "",
            volumeId: group ? group.volume.id : (record.volumeId || ""),
            insertAfterId: previous ? previous.id : "",
            archived: !!record.archived,
          };
        }
        const preferred = modal.defaults ? modal.defaults.volumeId : "";
        const group = groups.find(item => item.volume.id === preferred) || groups[0] || null;
        const last = group && group.chapters.length > 0 ? group.chapters[group.chapters.length - 1] : null;
        return { title: "", volumeId: group ? group.volume.id : "", insertAfterId: last ? last.id : "", archived: false };
      });
      const [saving, setSaving] = useState(false);
      const [formError, setFormError] = useState("");
      const [confirmClose, setConfirmClose] = useState(false);
      const baselineRef = useRef(JSON.stringify(draft));
      const dirty = JSON.stringify(draft) !== baselineRef.current;
      const selectedGroup = groups.find(group => group.volume.id === draft.volumeId) || null;
      const targetOptions = selectedGroup ? selectedGroup.chapters.filter(chapter => !record || chapter.id !== record.id) : [];
      const previewOrder = isNew
        ? chapterInsertOrder(groups, draft.volumeId, draft.insertAfterId)
        : chapterMoveOrder(groups, record.id, draft.volumeId, draft.insertAfterId);

      function updateDraft(patch) {
        setDraft(previous => ({ ...previous, ...patch }));
        setFormError("");
      }

      function changeVolume(nextVolumeId) {
        const group = groups.find(item => item.volume.id === nextVolumeId) || null;
        const candidates = group ? group.chapters.filter(chapter => !record || chapter.id !== record.id) : [];
        const last = candidates.length > 0 ? candidates[candidates.length - 1] : null;
        updateDraft({ volumeId: nextVolumeId, insertAfterId: last ? last.id : "" });
      }

      function requestClose() {
        if (saving || closing) return;
        if (dirty) setConfirmClose(true);
        else onClose();
      }

      async function submit() {
        if (saving || closing) return;
        if (!draft.title.trim()) {
          setFormError(t("modal.required", { label: t("field.chapterTitle") }));
          return;
        }
        if (!selectedGroup) {
          setFormError(t("chapters.insertTargetInvalid"));
          return;
        }
        if (draft.insertAfterId && !targetOptions.some(chapter => chapter.id === draft.insertAfterId)) {
          setFormError(t("chapters.insertTargetInvalid"));
          return;
        }
        if (isNew && targetOptions.length > 0 && !draft.insertAfterId) {
          setFormError(t("chapters.insertTargetRequired"));
          return;
        }
        setSaving(true);
        setFormError("");
        try {
          const payload = { title: draft.title.trim(), volumeId: draft.volumeId };
          if (isNew) {
            payload.bookId = book.id;
            if (draft.insertAfterId) payload.insertAfterChapterId = draft.insertAfterId;
          } else {
            payload.archived = !!draft.archived;
            payload.insertAfterChapterId = draft.insertAfterId || null;
          }
          const result = await apiRequest(isNew ? "/chapters" : "/chapters/" + encodeURIComponent(record.id), { method: "POST", body: payload });
          onSaved("chapter", result, isNew, {
            insertAfterChapterId: draft.insertAfterId || null,
            volumeId: draft.volumeId,
          });
        } catch (error) {
          setFormError(errorText(t, error));
          setSaving(false);
        }
      }

      const formModal = h(Modal, {
        title: t(isNew ? "modal.chapter.new" : "modal.chapter.edit"), icon: "chapters", t, onClose: requestClose, busy: saving || closing, closing,
        footer: [
          h(Button, { key: "cancel", tone: "ghost", onClick: requestClose, disabled: saving || closing }, t("common.cancel")),
          h(Button, { key: "save", tone: "primary", onClick: submit, disabled: saving || closing }, saving ? t("common.saving") : t("common.save")),
        ],
      },
        h("div", { className: "ns-form-grid" },
          h("div", { className: "ns-field ns-field-full" },
            h("label", { className: "ns-field-label", htmlFor: "ns-field-title" },
              t("field.chapterTitle"), h("span", { className: "ns-required-mark", "aria-hidden": true }, "*")),
            h("input", {
              id: "ns-field-title", className: "ns-input", type: "text", value: draft.title,
              placeholder: t("field.chapterTitlePlaceholder"), required: true, "aria-required": "true",
              "data-autofocus": "true", disabled: saving || closing,
              onChange: event => updateDraft({ title: event.target.value }),
            })),
          h("div", { className: "ns-field ns-field-full" },
            h("label", { className: "ns-field-label", htmlFor: "ns-field-volumeId" }, t("field.volume")),
            h(NsSelect, {
              id: "ns-field-volumeId", value: draft.volumeId, disabled: saving || closing,
              onChange: event => changeVolume(event.target.value),
            }, groups.map(group => h("option", { key: group.volume.id, value: group.volume.id }, volumeDisplayTitle(group.volume, t))))),
          h("div", { className: "ns-field ns-field-full" },
            h("label", { className: "ns-field-label", htmlFor: "ns-field-insertAfterId" }, t("field.insertPosition")),
            h(NsSelect, {
              id: "ns-field-insertAfterId", value: draft.insertAfterId,
              disabled: saving || closing || (isNew && targetOptions.length === 0),
              "aria-describedby": "ns-insert-position-hint",
              onChange: event => updateDraft({ insertAfterId: event.target.value }),
            },
              !isNew ? h("option", { value: "" }, t("chapters.insertAtVolumeStartOption")) : null,
              targetOptions.length > 0
                ? targetOptions.map(chapter => h("option", { key: chapter.id, value: chapter.id },
                    t("chapters.chapterNo", { n: chapter.order }) + " " + chapter.title + (chapter.archived ? " · " + t("common.archived") : "")))
                : (!isNew ? null : h("option", { value: "" }, t("chapters.insertAtVolumeStart")))),
            h("span", { id: "ns-insert-position-hint", className: "ns-field-hint" },
              isNew
                ? (targetOptions.length > 0 ? t("field.insertPositionHint") : t("field.insertPositionEmpty"))
                : t("field.chapterEditInsertHint"))),
          h("div", { className: "ns-field ns-field-full" },
            h("label", { className: "ns-field-label", htmlFor: "ns-field-order" }, t("field.chapterOrder")),
            h("input", {
              id: "ns-field-order", className: "ns-input", type: "number", value: previewOrder === null ? "" : previewOrder,
              readOnly: true, "aria-readonly": "true", "aria-describedby": "ns-chapter-order-hint",
              disabled: saving || closing,
            }),
            h("span", { id: "ns-chapter-order-hint", className: "ns-field-hint" }, t("field.chapterOrderHint"))),
          !isNew ? h("div", { className: "ns-field ns-field-full" },
            h(CheckRow, {
              checked: !!draft.archived, onChange: next => updateDraft({ archived: next }),
              label: t("field.archived"), disabled: saving || closing,
            })) : null),
        formError ? h("p", { id: "ns-form-error", className: "ns-form-error", role: "alert" }, formError) : null,
        !isNew ? h("p", { className: "ns-form-note" }, t("common.archiveHint")) : null);
      const discardModal = confirmClose ? h(Modal, {
        title: t("modal.unsavedTitle"), icon: "edit", t, narrow: true, onClose: () => setConfirmClose(false), busy: closing, closing,
        footer: [
          h(Button, { key: "keep", tone: "ghost", onClick: () => setConfirmClose(false), disabled: closing, "data-autofocus": "true" }, t("common.cancel")),
          h(Button, { key: "discard", tone: "primary", onClick: onClose, disabled: closing }, t("modal.unsavedConfirm")),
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
          { key: "details", labelKey: "field.details", type: "textarea", rows: 5, full: true, placeholderKey: "field.detailsPlaceholder" },
          { key: "constraints", labelKey: "field.constraints", type: "textarea", rows: 4, full: true, placeholderKey: "field.constraintsPlaceholder" },
          { key: "keywords", labelKey: "field.keywords", type: "tags", full: true, placeholderKey: "field.keywordsPlaceholder" },
          ...(!isNew ? [archived] : []),
        ];
      }
      const volumes = (data ? data.volumes : []).filter(item => item.bookId === bookId)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      return [
        { key: "title", labelKey: "field.chapterTitle", type: "text", required: true, full: true, placeholderKey: "field.chapterTitlePlaceholder" },
        { key: "volumeId", labelKey: "field.volume", type: "select", required: true, full: true, defaultValue: volumes[0] ? volumes[0].id : "", options: volumes.map(item => ({ value: item.id, label: volumeDisplayTitle(item, t) })), hintKey: "field.volumeMoveHint" },
        ...(!isNew ? [archived] : []),
      ];
    }

    function initialValues(fields, record, defaults = null) {
      const values = {};
      for (const field of fields) {
        let value = record && record[field.key] !== undefined
          ? record[field.key]
          : defaults && defaults[field.key] !== undefined ? defaults[field.key] : field.defaultValue;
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
      let selectedWords = 0;
      for (const chapter of activeChapters) {
        selectedWords += countChars(chapter.proseContent || "");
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
        contentVersions: chapterVersions.length,
        selectedWords,
      };
    }

    function BookShelf({ t, data, onSelect, onNewBook, onEdit, onDelete }) {
      const books = data.books;
      return h("div", null,
        h(PageHead, {
          title: t("books.title"),
          actions: books.length > 0 ? h(Button, { tone: "primary", icon: "plus", onClick: onNewBook }, t("books.new")) : null,
        }),
        books.length === 0
          ? h(EmptyState, {
              icon: "books", title: t("books.noBooksTitle"), desc: t("books.noBooksDesc"), large: true,
              action: h(Button, { tone: "primary", icon: "plus", onClick: onNewBook }, t("app.newBook")),
            })
          : h("div", { className: "ns-shelf-grid" },
              books.map(book => {
                const metrics = bookMetrics(data, book.id);
                const glyph = Array.from(String(book.title || "").trim())[0] || "·";
                return h("article", { key: book.id, className: "ns-book-card" },
                  h("button", {
                    type: "button", className: "ns-book-open",
                    "aria-label": t("books.openNamed", { title: book.title }),
                    onClick: () => onSelect(book.id),
                  }),
                  h("div", { className: "ns-book-top" },
                    h("div", { className: "ns-book-cover", "aria-hidden": "true" },
                      h("span", { className: "ns-book-cover-glyph" }, glyph),
                      h("span", { className: "ns-book-cover-rule" })),
                    h("div", { className: "ns-book-info" },
                      h("h3", { className: "ns-book-title" }, book.title),
                      book.genre ? h("span", { className: "ns-book-author" }, book.genre) : null,
                      h("div", { className: "ns-book-badges" },
                        h(Badge, { tone: "accent" }, bookStatusLabel(t, book.status)))),
                    h(IconButton, {
                      label: t("books.delete"), icon: "trash", size: "sm", tone: "ghost",
                      className: "ns-book-delete ns-btn-danger-text", onClick: () => onDelete(book),
                    })),
                  h("div", { className: "ns-book-stats" },
                    h("span", null, t("books.statsChapters", { count: metrics.chapters })),
                    h("span", null, t("books.statsWords", { count: metrics.selectedWords }))),
                  h("div", { className: "ns-book-actions" },
                    h(Button, { size: "sm", tone: "ghost", icon: "edit", onClick: () => onEdit(book) }, t("books.edit")),
                    h(Button, { size: "sm", tone: "primary", icon: "arrowRight", onClick: () => onSelect(book.id) }, t("books.enter"))));
              })));
    }

    function Dashboard({ t, data, book, locale, onNavigate, onEditBook, onOpenChapter }) {
      const metrics = bookMetrics(data, book.id);
      const metricsRows = [
        { label: t("dash.words"), value: metrics.selectedWords.toLocaleString(locale === "zh" ? "zh-CN" : "en-US") },
        { label: t("dash.chapters"), value: metrics.chapters },
        { label: t("dash.worldEntries"), value: metrics.worldEntries },
        { label: t("dash.characters"), value: metrics.characters },
        { label: t("dash.relationships"), value: metrics.relationships },
        { label: t("dash.storylines"), value: metrics.storylines },
      ];
      const latestChapter = data.chapters
        .filter(item => item.bookId === book.id && !item.archived)
        .slice().sort((a, b) => b.order - a.order || b.createdAt.localeCompare(a.createdAt))[0] || null;
      const latestChapterVersionCount = latestChapter
        ? data.chapterVersions.filter(version => version.chapterId === latestChapter.id).length
        : 0;
      const portals = [
        { key: "world", label: t("tabs.world"), desc: t("dash.portalWorld"), count: metrics.worldEntries, action: () => onNavigate("world") },
        { key: "storylines", label: t("tabs.storylines"), desc: t("dash.portalStorylines"), count: metrics.storylines, action: () => onNavigate("storylines") },
        { key: "characters", label: t("dash.portalCharactersTitle"), desc: t("dash.portalCharacters"), count: metrics.characters, detail: t("dash.portalCharactersCount", { characters: metrics.characters, relations: metrics.relationships }), action: () => onNavigate("characters") },
        {
          key: "chapters", label: t("dash.latestChapter"),
          desc: latestChapter ? t("chapters.numberTitle", { n: latestChapter.order, title: latestChapter.title }) : t("dash.latestChapterEmpty"),
          count: null, detail: latestChapter ? t("chapters.versionCount", { count: latestChapterVersionCount }) : null,
          action: () => latestChapter ? onOpenChapter(latestChapter.id) : onNavigate("chapters"),
        },
      ];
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
                h(Button, {
                  tone: "primary", icon: "sparkles",
                  onClick: () => latestChapter ? onOpenChapter(latestChapter.id) : onNavigate("chapters"),
                }, t("dash.continue")),
                h(Button, { icon: "edit", onClick: onEditBook }, t("dash.editBook")),
                h(Button, { icon: "export", onClick: () => onNavigate("export") }, t("dash.exportBook")))),
            h("div", { className: "ns-hero-seal", "aria-hidden": "true" }, h(Icon, { name: "mark", size: 34 })))),
        h("div", { className: "ns-stats" },
          metricsRows.map(item => h("div", { key: item.label, className: "ns-stat" },
            h("span", { className: "ns-stat-value" }, item.value),
            h("span", { className: "ns-stat-label" }, item.label)))),
        h("section", { className: "ns-portal-section" },
          h("div", { className: "ns-portal-grid" },
            portals.map(portal => h("button", {
              key: portal.key, type: "button", className: "ns-portal", onClick: portal.action,
            },
              h("span", { className: "ns-portal-icon" }, h(Icon, { name: portal.key, size: 20 })),
              h("span", { className: "ns-portal-title" }, portal.label),
              portal.detail || portal.count !== null ? h("span", { className: "ns-portal-count" }, portal.detail || t("dash.stepCount", { count: portal.count })) : null,
              h("span", { className: "ns-portal-desc" }, portal.desc),
              h("span", { className: "ns-portal-arrow" }, h(Icon, { name: "arrowRight", size: 15 })))))));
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
          actions: all.length > 0 ? h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("characters.add")) : null,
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
            : h("div", { className: "ns-grid-cards ns-person-grid" },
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
      return h("div", null,
        h(PageHead, {
          title: t("rels.title"), subtitle: t("rels.subtitle"),
          actions: all.length > 0 ? h(Button, { tone: "primary", icon: "plus", onClick: onAdd, disabled: !canCreate, title: canCreate ? undefined : t("rels.needTwo") }, t("rels.add")) : null,
        }),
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

    function People({ t, data, book, onAddCharacter, onEditCharacter, onAddRelationship, onEditRelationship }) {
      return h("div", { className: "ns-people-page" },
        h("div", { className: "ns-people-section" },
          h(Characters, {
            t, data, book, onAdd: onAddCharacter, onEdit: onEditCharacter,
          })),
        h("div", { className: "ns-people-section" },
          h(Relationships, {
            t, data, book, onAdd: onAddRelationship, onEdit: onEditRelationship,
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
          actions: all.length > 0 ? h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("lines.add")) : null,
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
      const base = all.filter(item => showArchived || !item.archived);
      const presentCategories = Array.from(new Set(base.map(item => item.category)));
      const effectiveFilter = filter !== "all" && presentCategories.includes(filter) ? filter : "all";
      const visible = base.filter(item => effectiveFilter === "all" || item.category === effectiveFilter)
        .slice().sort((a, b) => Number(a.archived) - Number(b.archived) || a.category.localeCompare(b.category) || a.createdAt.localeCompare(b.createdAt));
      const categoryCount = category => base.filter(item => item.category === category).length;
      return h("div", null,
        h(PageHead, {
          title: t("world.title"), subtitle: t("world.subtitle"),
          actions: all.length > 0 ? h(Button, { tone: "primary", icon: "plus", onClick: onAdd }, t("world.add")) : null,
        }),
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

    function Chapters({ t, data, book, locale, models, modelsLoading, chosenModel, onChooseModel, onAddChapter, onEditChapter, refresh, notify, downloadExport, jump, onJumpConsumed, generationJobs, onGenerate, onDismissGenerationError }) {
      const chaptersAll = data.chapters.filter(item => item.bookId === book.id)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      const archivedCount = chaptersAll.filter(item => item.archived).length;
      const jumpNonce = jump ? jump.nonce : null;
      const chapterIdsKey = chaptersAll.map(item => item.id).join("|");
      const volumesForBook = (data.volumes || []).filter(item => item.bookId === book.id)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      const [selectedId, setSelectedId] = useState(() => {
        const jumped = jump && chaptersAll.find(item => item.id === jump.chapterId);
        const initial = jumped || chaptersAll.find(item => !item.archived) || chaptersAll[0];
        return initial ? initial.id : null;
      });
      const [showArchived, setShowArchived] = useState(false);
      const [chapterMenuOpen, setChapterMenuOpen] = useState(false);
      const [chapterMenuPosition, setChapterMenuPosition] = useState(null);
      const [focus, setFocus] = useState("");
      const [targetWords, setTargetWords] = useState(2500);
      const [referenceVersionId, setReferenceVersionId] = useState("");
      const [taskMode, setTaskMode] = useState("generate");
      const [pending, setPending] = useState(null);
      const [saveIndicatorVisible, setSaveIndicatorVisible] = useState(false);
      const [autoSaveStatus, setAutoSaveStatus] = useState({ chapterId: null, status: "idle", savedText: "", failedText: "", error: "" });
      const [savingVersion, setSavingVersion] = useState(false);
      const [versionBusy, setVersionBusy] = useState(false);
      const [versionDialog, setVersionDialog] = useState(null);
      const [selectedVersionId, setSelectedVersionId] = useState(null);
      const [cardTab, setCardTab] = useState("versions");
      const [outlinePending, setOutlinePending] = useState(null);
      const [outlineStatus, setOutlineStatus] = useState({ chapterId: null, status: "idle", savedText: "", failedText: "", error: "" });
      const [compareVersionId, setCompareVersionId] = useState(null);
      const [compareWorkingText, setCompareWorkingText] = useState("");
      const [compareHistory, setCompareHistory] = useState([]);
      const [compareExpanded, setCompareExpanded] = useState(() => new Set());
      const [compareIgnoreTrailing, setCompareIgnoreTrailing] = useState(false);
      const [compareTabsAsSpaces, setCompareTabsAsSpaces] = useState(false);
      const [volumeDialog, setVolumeDialog] = useState(null);
      const [volumeBusy, setVolumeBusy] = useState(false);
      const [volumeName, setVolumeName] = useState("");
      const [collapsedVolumes, setCollapsedVolumes] = useState(() => new Set());
      const [renameValue, setRenameValue] = useState("");
      const [exporting, setExporting] = useState(null);
      const [clock, setClock] = useState(Date.now());

      const autoSaveTimerRef = useRef(null);
      const autoSavePromiseRef = useRef(null);
      const outlineTimerRef = useRef(null);
      const outlinePromiseRef = useRef(null);
      const saveIndicatorTimerRef = useRef(null);
      const mountedRef = useRef(true);
      const selectedIdRef = useRef(null);
      const selectedVersionIdRef = useRef(null);
      const chapterMenuRef = useRef(null);
      const chapterMenuTriggerRef = useRef(null);
      const chapterSideRef = useRef(null);
      const compareWorkingRef = useRef("");
      const compareHistoryRef = useRef([]);
      const latestEditorRef = useRef({ chapterId: null, archived: false, kind: "content", versionId: null });
      const latestOutlineRef = useRef({ chapterId: null, archived: false });

      const selectedChapter = selectedId ? chaptersAll.find(item => item.id === selectedId) || null : null;
      const selected = selectedChapter || null;
      const selectedKey = selected ? selected.id : null;
      const defaultVolumeId = volumesForBook[0]?.id || null;
      const selectedVolumeId = selected ? (selected.volumeId || defaultVolumeId) : defaultVolumeId;
      const nextVolumeOrder = Math.max(0, ...volumesForBook.map(volume => Number(volume.order) || 0)) + 1;
      const job = selected && generationJobs ? generationJobs[selected.id] || null : null;
      const runningJob = job && job.running ? job : null;
      const jobError = job && !job.running && job.error ? job.error : "";
      const rawPreview = job && !job.running && job.rawContent ? String(job.rawContent) : "";
      const runningJobStart = runningJob ? runningJob.startedAt : null;

      useEffect(() => {
        if (!jump || !jump.chapterId) return;
        const jumped = chaptersAll.find(item => item.id === jump.chapterId);
        if (jumped) void selectChapter(jumped.id);
        if (typeof onJumpConsumed === "function") onJumpConsumed();
      }, [jumpNonce]);

      useEffect(() => {
        if (!chapterMenuOpen) return undefined;
        const closeOnOutside = event => {
          const target = event.target;
          if (chapterMenuRef.current && chapterMenuRef.current.contains(target)) return;
          if (chapterMenuTriggerRef.current && chapterMenuTriggerRef.current.contains(target)) return;
          setChapterMenuOpen(false);
        };
        const closeOnEscape = event => {
          if (event.key === "Escape") setChapterMenuOpen(false);
        };
        const closeOnScroll = () => setChapterMenuOpen(false);
        window.document.addEventListener("pointerdown", closeOnOutside);
        window.document.addEventListener("keydown", closeOnEscape);
        window.addEventListener("scroll", closeOnScroll, true);
        return () => {
          window.document.removeEventListener("pointerdown", closeOnOutside);
          window.document.removeEventListener("keydown", closeOnEscape);
          window.removeEventListener("scroll", closeOnScroll, true);
        };
      }, [chapterMenuOpen]);

      useEffect(() => {
        if (selectedId && chaptersAll.some(item => item.id === selectedId)) return;
        const next = chaptersAll.find(item => !item.archived) || chaptersAll[0];
        setSelectedId(next ? next.id : null);
      }, [chapterIdsKey]);

      useEffect(() => {
        if (!selectedKey) return;
        const saved = readDraft(selectedKey, "content");
        const serverText = selected ? String(selected.proseContent || "") : "";
        const restored = saved && saved.text !== serverText ? saved : null;
        setPending(restored ? { ...restored, targetKey: "content" } : null);
        if (saved && !restored) writeDraft(selectedKey, "content", null);
        const savedOutline = readDraft(selectedKey, "outline");
        const outlineServerText = selected ? String(selected.outline || "") : "";
        const restoredOutline = savedOutline && savedOutline.text !== outlineServerText ? savedOutline : null;
        setOutlinePending(restoredOutline);
        if (savedOutline && !restoredOutline) writeDraft(selectedKey, "outline", null);
        setOutlineStatus({ chapterId: selectedKey, status: "idle", savedText: "", failedText: "", error: "" });
        setCardTab("versions");
        resetCompareSession();
        setFocus("");
        setTargetWords(2500);
        setReferenceVersionId("");
        setAutoSaveStatus({ chapterId: selectedKey, targetKey: "content", status: "idle", savedText: "", failedText: "", error: "" });
        setSavingVersion(false);
        setVersionBusy(false);
        setVersionDialog(null);
        setChapterMenuOpen(false);
        if (saveIndicatorTimerRef.current) {
          window.clearTimeout(saveIndicatorTimerRef.current);
          saveIndicatorTimerRef.current = null;
        }
        if (outlineTimerRef.current) {
          window.clearTimeout(outlineTimerRef.current);
          outlineTimerRef.current = null;
        }
        setSaveIndicatorVisible(false);
      }, [selectedKey]);

      useEffect(() => {
        if (!selectedVolumeId) return;
        setCollapsedVolumes(previous => {
          if (!previous.has(selectedVolumeId)) return previous;
          const next = new Set(previous);
          next.delete(selectedVolumeId);
          return next;
        });
      }, [selectedKey, selectedVolumeId]);

      useEffect(() => {
        if (!runningJobStart) return undefined;
        setClock(Date.now());
        const timer = window.setInterval(() => setClock(Date.now()), 1000);
        return () => window.clearInterval(timer);
      }, [runningJobStart]);

      useEffect(() => {
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          if (autoSaveTimerRef.current) {
            window.clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = null;
          }
          if (saveIndicatorTimerRef.current) {
            window.clearTimeout(saveIndicatorTimerRef.current);
            saveIndicatorTimerRef.current = null;
          }
          if (outlineTimerRef.current) {
            window.clearTimeout(outlineTimerRef.current);
            outlineTimerRef.current = null;
          }
          const pendingJob = autoSavePromiseRef.current;
          const chapterId = selectedIdRef.current;
          const latest = latestEditorRef.current;
          const outlinePendingJob = outlinePromiseRef.current;
          const outlineLatest = latestOutlineRef.current;
          void (async () => {
            if (pendingJob) {
              const result = await pendingJob.promise;
              if (result === null) return;
            }
            if (!chapterId || latest.chapterId !== chapterId || latest.archived) return;
            const kind = latest.kind || editorDraftKind(latest.versionId);
            const draft = readDraft(chapterId, kind);
            if (!draft) return;
            const text = cleanEditorTextForSave(chapterId, kind, draft.text);
            try {
              const target = latest.versionId
                ? "/versions/" + encodeURIComponent(latest.versionId) + "/autosave"
                : "/prose";
              await apiRequest("/chapters/" + encodeURIComponent(chapterId) + target, {
                method: "POST", body: { content: text },
              });
              const current = readDraft(chapterId, kind);
              if (!current || current.text === text) writeDraft(chapterId, kind, null);
              notifyDataChanged();
            } catch (_error) {
              // Keep the local recovery copy; the next mount will retry.
            }
          })();
          void (async () => {
            if (outlinePendingJob) {
              const result = await outlinePendingJob.promise;
              if (result === null) return;
            }
            if (!chapterId || outlineLatest.chapterId !== chapterId || outlineLatest.archived) return;
            const draft = readDraft(chapterId, "outline");
            if (!draft) return;
            try {
              await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/chapter-outline", {
                method: "POST", body: { content: draft.text },
              });
              const current = readDraft(chapterId, "outline");
              if (!current || current.text === draft.text) writeDraft(chapterId, "outline", null);
              notifyDataChanged();
            } catch (_error) {
              // Keep the local recovery copy; the next mount will retry.
            }
          })();
        };
      }, []);

      const legacyVersion = selected && selected.selectedContentVersionId
        ? data.chapterVersions.find(item => item.id === selected.selectedContentVersionId) || null
        : null;
      const proseText = selected ? (typeof selected.proseContent === "string" ? selected.proseContent : (legacyVersion ? legacyVersion.content : "")) : "";
      const versions = selected
        ? data.chapterVersions.filter(item => item.chapterId === selected.id).slice().sort((a, b) => b.versionNo - a.versionNo)
        : [];
      const selectedVersion = selectedVersionId ? versions.find(item => item.id === selectedVersionId) || null : null;
      const latestVersion = versions[0] || null;
      const compareVersion = compareVersionId ? versions.find(item => item.id === compareVersionId) || null : null;
      const compareVersionName = compareVersion
        ? (compareVersion.name || t("chapters.defaultVersionName", { n: compareVersion.versionNo }))
        : "";
      const compareMode = !!(selected && compareVersion);
      const draftKind = editorDraftKind(selectedVersion ? selectedVersion.id : null);
      const pendingDraft = pending && pending.targetKey === draftKind ? pending : null;
      const editorServerText = selectedVersion ? String(selectedVersion.content || "") : proseText;
      const proseValue = !selectedVersion && pendingDraft ? pendingDraft.text : proseText;
      const displayText = pendingDraft ? pendingDraft.text : editorServerText;
      const dirtyEditor = !!pendingDraft && pendingDraft.text !== editorServerText;
      const archived = !!(selected && selected.archived);
      const outlineText = selected ? String(selected.outline || "") : "";
      const outlineValue = outlinePending ? outlinePending.text : outlineText;
      const outlineDirty = !!outlinePending && outlinePending.text !== outlineText;
      const outlineForSelected = selectedKey && outlineStatus.chapterId === selectedKey ? outlineStatus : null;
      const outlineSaving = !!outlineForSelected && outlineForSelected.status === "saving";
      const outlineFailedForPending = !!(outlinePending && outlineForSelected && outlineForSelected.status === "error" && outlineForSelected.failedText === outlinePending.text);
      const proseUpdatedAt = selected ? String(selected.proseUpdatedAt || selected.updatedAt || selected.createdAt || "") : "";
      const modifiedTimeLabel = value => {
        const formatted = formatModifiedTime(value, locale);
        return formatted ? t("chapters.modifiedAt", { time: formatted }) : "—";
      };
      const referenceOptionLabel = version => {
        const defaultName = t("chapters.defaultVersionName", { n: version.versionNo });
        return version.name && version.name !== defaultName
          ? t("chapters.referenceOption", { n: version.versionNo, name: version.name })
          : defaultName;
      };
      const compareData = useMemo(() => {
        if (!compareVersion || !selected) return { rows: [], leftCount: 0, rightCount: 0 };
        return buildCompareRows(compareWorkingText, compareVersion.content, {
          ignoreTrailingWhitespace: compareIgnoreTrailing,
          tabsAsSpaces: compareTabsAsSpaces,
        });
      }, [compareVersion, compareWorkingText, selected, compareIgnoreTrailing, compareTabsAsSpaces]);
      const compareVisibleRows = useMemo(
        () => foldCompareRows(compareData.rows, compareExpanded),
        [compareData.rows, compareExpanded],
      );
      const compareDirty = compareMode && compareWorkingText !== normalizeLineEndings(proseText);
      const modelOptions = (models && models.models) || [];
      const selectedModelToken = chosenModel ? modelToken(chosenModel) : "";
      const modelSelectValue = modelOptions.some(item => modelToken(item) === selectedModelToken) ? selectedModelToken : "";
      const referenceVersion = referenceVersionId ? versions.find(item => item.id === referenceVersionId) || null : null;
      const selectedReferenceVersionId = referenceVersion ? referenceVersion.id : "";
      const polishUnavailable = taskMode === "polish" && !proseText.trim();
      const autoForSelected = selectedKey && autoSaveStatus.chapterId === selectedKey && autoSaveStatus.targetKey === draftKind ? autoSaveStatus : null;
      const autoSaving = !!autoForSelected && autoForSelected.status === "saving";
      const autoFailedForPending = !!(pendingDraft && autoForSelected && autoForSelected.status === "error" && autoForSelected.failedText === pendingDraft.text);
      const autoBlockText = autoFailedForPending ? t("chapters.autoSaveFailed") : t("chapters.autoSaveBlock");
      const editorBusy = savingVersion || versionBusy || volumeBusy || exporting !== null || !!runningJob || !!versionDialog || !!volumeDialog || compareMode;
      const actionsBusy = editorBusy || autoSaving;
      const listLocked = autoSaving || savingVersion || versionBusy || volumeBusy || exporting !== null || !!versionDialog || !!volumeDialog || compareMode;
      const versionActionsDisabled = archived || autoSaving || dirtyEditor || savingVersion || versionBusy || volumeBusy || exporting !== null || !!runningJob || !!versionDialog || !!volumeDialog || compareMode;
      const compareEntryDisabled = compareMode || autoSaving || dirtyEditor || savingVersion || versionBusy || volumeBusy || exporting !== null || !!runningJob || !!versionDialog || !!volumeDialog;
      const compareEntryTitle = dirtyEditor || autoSaving ? t("chapters.compareWaitSave") : t("chapters.compare");
      const versionBlockNote = archived
        ? ""
        : runningJob ? t("chapters.generatingContent") : "";
      const canSaveProseVersion = !archived && !compareMode && !autoSaving && !savingVersion && !versionBusy && !volumeBusy && exporting === null && !runningJob && !selectedVersion
        && !!proseValue.trim() && !(latestVersion && latestVersion.content === proseValue);
      const canSaveVersion = canSaveProseVersion && !versionDialog && !volumeDialog;
      const canGenerate = !!(models && models.available && chosenModel && !archived && !compareMode && !editorBusy && !autoSaving && !dirtyEditor && !polishUnavailable);
      const generationTitle = archived
        ? t("chapters.archivedBanner")
        : (dirtyEditor || autoSaving) ? autoBlockText
          : runningJob ? t("chapters.generatingContent")
            : !models || !models.available || !chosenModel ? t("chapters.noModel")
              : polishUnavailable ? t("chapters.polishEmpty") : undefined;
      const canExport = !!proseValue.trim() && !compareMode && !dirtyEditor && !autoSaving && !editorBusy;
      const exportTitle = !proseValue.trim() ? t("chapters.noProseExport") : (dirtyEditor || autoSaving || editorBusy) ? autoBlockText : undefined;
      const saveVersionTitle = archived
        ? t("chapters.archivedBanner")
        : selectedVersion ? t("chapters.saveVersionSelectProse")
          : !proseValue.trim() ? t("chapters.saveVersionEmpty")
            : latestVersion && latestVersion.content === proseValue ? t("chapters.saveVersionSame")
              : autoSaving ? autoBlockText : undefined;
      const saveState = autoFailedForPending
        ? "error"
        : (autoSaving || dirtyEditor) ? "saving"
          : displayText.trim() ? "saved" : "idle";
      const saveStateLabel = saveState === "error"
        ? t("chapters.autoSaveFailed")
        : saveState === "saving"
          ? (autoSaving ? t("chapters.autoSaveSaving") : t("chapters.autoSaveWaiting"))
          : saveState === "saved" ? t("chapters.saveStatusSaved") : t("chapters.noProse");
      const saveStateIcon = h("span", {
        className: "ns-save-state ns-save-state-" + saveState,
        role: "status", "aria-live": "polite", "aria-label": saveStateLabel,
      }, h(Icon, { name: "save", size: 14 }));
      const visibleChapters = chaptersAll.filter(item => showArchived || !item.archived || item.id === selectedId);
      const volumeGroups = volumesForBook.map(volume => ({
        ...volume,
        chapters: visibleChapters.filter(chapter => (chapter.volumeId || defaultVolumeId) === volume.id),
      }));
      const elapsedSeconds = runningJob ? Math.max(0, Math.floor((clock - runningJob.startedAt) / 1000)) : 0;
      const metrics = bookMetrics(data, book.id);
      const versionDialogVersion = versionDialog ? versionDialog.version : null;
      const versionDialogName = versionDialogVersion
        ? (versionDialogVersion.name || t("chapters.defaultVersionName", { n: versionDialogVersion.versionNo }))
        : "";
      const versionDialogBusy = versionBusy || (versionDialog && versionDialog.kind === "save" && savingVersion);

      useEffect(() => {
        selectedIdRef.current = selectedKey;
        selectedVersionIdRef.current = selectedVersionId;
        latestEditorRef.current = {
          chapterId: selectedKey, archived, kind: draftKind,
          versionId: selectedVersion ? selectedVersion.id : null,
        };
      }, [selectedKey, archived, draftKind, selectedVersionId]);

      useEffect(() => {
        latestOutlineRef.current = { chapterId: selectedKey, archived };
      }, [selectedKey, archived]);

      useEffect(() => {
        selectedVersionIdRef.current = null;
        setSelectedVersionId(null);
      }, [selectedKey]);

      useEffect(() => {
        if (!compareVersionId) return;
        if (selected && compareVersion) return;
        resetCompareSession();
      }, [compareVersionId, compareVersion, selected]);

      useEffect(() => {
        if (!referenceVersionId) return;
        if (versions.some(item => item.id === referenceVersionId)) return;
        setReferenceVersionId("");
      }, [referenceVersionId, selectedKey, versions]);

      useEffect(() => {
        if (!saveIndicatorVisible || dirtyEditor || autoSaving) return undefined;
        const timer = window.setTimeout(() => {
          saveIndicatorTimerRef.current = null;
          if (mountedRef.current) setSaveIndicatorVisible(false);
        }, SAVE_INDICATOR_HIDE_DELAY);
        saveIndicatorTimerRef.current = timer;
        return () => {
          window.clearTimeout(timer);
          if (saveIndicatorTimerRef.current === timer) saveIndicatorTimerRef.current = null;
        };
      }, [saveIndicatorVisible, dirtyEditor, autoSaving]);

      useEffect(() => {
        if (!selected) return;
        // A request may still be writing older text. Never discard the local
        // buffer just because it matches the server value that is about to be
        // replaced; the auto-save completion will reconcile it with fresh data.
        if (autoSavePromiseRef.current) return;
        if (pendingDraft && pendingDraft.text === editorServerText) {
          writeDraft(selected.id, draftKind, null);
          setPending(null);
        }
      }, [pendingDraft, editorServerText, selectedKey, draftKind, autoSaveStatus]);

      useEffect(() => {
        if (!selected || archived || editorBusy) return undefined;
        if (!pendingDraft || !dirtyEditor) return undefined;
        if (autoSaving) return undefined;
        if (autoForSelected && autoForSelected.status === "error" && autoForSelected.failedText === pendingDraft.text) return undefined;
        if (autoForSelected && autoForSelected.status === "saved" && autoForSelected.savedText === pendingDraft.text) return undefined;
        const text = pendingDraft.text;
        const timer = window.setTimeout(() => {
          autoSaveTimerRef.current = null;
          void autoSaveEditor(selected.id, text, selectedVersion ? selectedVersion.id : null);
        }, AUTOSAVE_DELAY);
        autoSaveTimerRef.current = timer;
        return () => {
          window.clearTimeout(timer);
          if (autoSaveTimerRef.current === timer) autoSaveTimerRef.current = null;
        };
      }, [
        selectedKey, pendingDraft, editorServerText, editorBusy, archived, selectedVersionId,
        autoForSelected && autoForSelected.status, autoForSelected && autoForSelected.failedText,
        autoForSelected && autoForSelected.savedText,
      ]);

      useEffect(() => {
        if (!selected) return;
        if (outlinePromiseRef.current) return;
        if (outlinePending && outlinePending.text === outlineText) {
          writeDraft(selected.id, "outline", null);
          setOutlinePending(null);
        }
      }, [outlinePending, outlineText, selectedKey, outlineStatus]);

      useEffect(() => {
        if (!selected || archived) return undefined;
        if (!outlinePending || !outlineDirty) return undefined;
        if (outlineSaving) return undefined;
        if (outlineForSelected && outlineForSelected.status === "error" && outlineForSelected.failedText === outlinePending.text) return undefined;
        if (outlineForSelected && outlineForSelected.status === "saved" && outlineForSelected.savedText === outlinePending.text) return undefined;
        const text = outlinePending.text;
        const timer = window.setTimeout(() => {
          outlineTimerRef.current = null;
          void autoSaveOutline(selected.id, text);
        }, AUTOSAVE_DELAY);
        outlineTimerRef.current = timer;
        return () => {
          window.clearTimeout(timer);
          if (outlineTimerRef.current === timer) outlineTimerRef.current = null;
        };
      }, [
        selectedKey, outlinePending, outlineText, outlineDirty, archived, outlineSaving,
        outlineForSelected && outlineForSelected.status, outlineForSelected && outlineForSelected.failedText,
        outlineForSelected && outlineForSelected.savedText,
      ]);

      useEffect(() => {
        if (!dirtyEditor && !outlineDirty) return undefined;
        const onBeforeUnload = event => {
          event.preventDefault();
          event.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
      }, [dirtyEditor, outlineDirty]);

      function editOutline(text) {
        if (!selected || archived || compareMode) return;
        const saveInFlight = !!outlinePromiseRef.current;
        const next = text === outlineText && !saveInFlight ? null : { text, savedAt: Date.now() };
        setOutlinePending(next);
        writeDraft(selected.id, "outline", next);
        if (outlineForSelected && outlineForSelected.status === "error") {
          setOutlineStatus({ chapterId: selected.id, status: "idle", savedText: "", failedText: "", error: "" });
        }
      }

      async function autoSaveOutline(chapterId, text) {
        if (outlinePromiseRef.current) return outlinePromiseRef.current.promise;
        if (!chapterId || selectedIdRef.current !== chapterId) return null;
        if (outlineTimerRef.current) {
          window.clearTimeout(outlineTimerRef.current);
          outlineTimerRef.current = null;
        }
        if (mountedRef.current && selectedIdRef.current === chapterId) {
          setOutlineStatus({ chapterId, status: "saving", savedText: "", failedText: "", error: "" });
        }
        let job;
        job = (async () => {
          try {
            const result = await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/chapter-outline", {
              method: "POST", body: { content: text },
            });
            const currentDraft = readDraft(chapterId, "outline");
            if (!currentDraft || currentDraft.text === text) writeDraft(chapterId, "outline", null);
            notifyDataChanged();
            await refresh(true);
            if (mountedRef.current && selectedIdRef.current === chapterId) {
              setOutlineStatus({ chapterId, status: "saved", savedText: text, failedText: "", error: "" });
            }
            return result;
          } catch (error) {
            const message = errorText(t, error);
            if (mountedRef.current && selectedIdRef.current === chapterId) {
              setOutlineStatus({ chapterId, status: "error", savedText: "", failedText: text, error: message });
              notify(message, "error");
            }
            return null;
          } finally {
            if (outlinePromiseRef.current && outlinePromiseRef.current.promise === job) outlinePromiseRef.current = null;
          }
        })();
        outlinePromiseRef.current = { promise: job, chapterId, text };
        return job;
      }

      function editProse(text) {
        if (!selected || archived || editorBusy) return;
        const saveInFlight = !!autoSavePromiseRef.current;
        // While an older request is still saving, text that equals the stale
        // server value is still a deliberate local edit and must survive the
        // response; it will be compared with fresh prose after the save lands.
        const next = text === editorServerText && !saveInFlight ? null : { text, targetKey: draftKind, savedAt: Date.now() };
        setPending(next);
        writeDraft(selected.id, draftKind, next);
        if (autoForSelected && autoForSelected.status === "error") {
          setAutoSaveStatus({ chapterId: selected.id, targetKey: draftKind, status: "idle", savedText: "", failedText: "", error: "" });
        }
      }

      async function autoSaveEditor(chapterId, text, versionId = null) {
        if (autoSavePromiseRef.current) return autoSavePromiseRef.current.promise;
        if (!chapterId || selectedIdRef.current !== chapterId) return null;
        const targetKey = editorDraftKind(versionId);
        const rawText = text;
        text = cleanEditorTextForSave(chapterId, targetKey, text);
        if (text !== rawText && mountedRef.current && selectedIdRef.current === chapterId && selectedVersionIdRef.current === versionId) {
          setPending(current => current && current.targetKey === targetKey && current.text === rawText
            ? { ...current, text, savedAt: Date.now() }
            : current);
        }
        if (autoSaveTimerRef.current) {
          window.clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = null;
        }
        if (mountedRef.current && selectedIdRef.current === chapterId) {
          setAutoSaveStatus({ chapterId, targetKey, status: "saving", savedText: "", failedText: "", error: "" });
          setSaveIndicatorVisible(true);
        }
        let job;
        job = (async () => {
          try {
            const target = versionId
              ? "/versions/" + encodeURIComponent(versionId) + "/autosave"
              : "/prose";
            const result = await apiRequest("/chapters/" + encodeURIComponent(chapterId) + target, {
              method: "POST", body: { content: text },
            });
            const currentDraft = readDraft(chapterId, targetKey);
            if (!currentDraft || currentDraft.text === text) writeDraft(chapterId, targetKey, null);
            notifyDataChanged();
            await refresh(true);
            if (mountedRef.current && selectedIdRef.current === chapterId && selectedVersionIdRef.current === versionId) {
              setAutoSaveStatus({ chapterId, targetKey, status: "saved", savedText: text, failedText: "", error: "" });
            }
            return result;
          } catch (error) {
            const message = errorText(t, error);
            if (mountedRef.current && selectedIdRef.current === chapterId && selectedVersionIdRef.current === versionId) {
              setAutoSaveStatus({ chapterId, targetKey, status: "error", savedText: "", failedText: text, error: message });
              notify(message, "error");
            }
            return null;
          } finally {
            if (autoSavePromiseRef.current && autoSavePromiseRef.current.promise === job) autoSavePromiseRef.current = null;
          }
        })();
        autoSavePromiseRef.current = { promise: job, chapterId, text, versionId, targetKey };
        return job;
      }

      async function selectChapter(nextId) {
        if (!nextId || nextId === selectedIdRef.current) return;
        if (!mountedRef.current || savingVersion || versionBusy || exporting !== null || versionDialog) return;
        const leaving = selectedIdRef.current;
        if (leaving) {
          if (autoSavePromiseRef.current) await autoSavePromiseRef.current.promise;
          const leavingVersionId = selectedVersionIdRef.current;
          const draft = readDraft(leaving, editorDraftKind(leavingVersionId));
          if (draft) {
            await autoSaveEditor(leaving, draft.text, leavingVersionId);
          }
          if (outlinePromiseRef.current) await outlinePromiseRef.current.promise;
          const outlineDraft = readDraft(leaving, "outline");
          if (outlineDraft) {
            await autoSaveOutline(leaving, outlineDraft.text);
          }
        }
        if (mountedRef.current) setSelectedId(nextId);
      }

      async function saveProseVersion() {
        if (!selected || !canSaveProseVersion) return;
        const chapterId = selected.id;
        const content = proseValue;
        setSavingVersion(true);
        if (autoSaveTimerRef.current) {
          window.clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = null;
        }
        try {
          if (autoSavePromiseRef.current) await autoSavePromiseRef.current.promise;
          const result = await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/content", {
            method: "POST", body: { content },
          });
          const currentDraft = readDraft(chapterId, "content");
          if (!currentDraft || currentDraft.text === content) writeDraft(chapterId, "content", null);
          if (mountedRef.current && selectedIdRef.current === chapterId) {
            setAutoSaveStatus({ chapterId, targetKey: "content", status: "saved", savedText: content, failedText: "", error: "" });
          }
          notifyDataChanged();
          await refresh(true);
          if (mountedRef.current) {
            setVersionDialog(current => current && current.kind === "save" ? null : current);
          }
          notify(t("toast.versionSaved", { v: result.version.versionNo }), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setSavingVersion(false);
        }
      }

      function requestSaveVersion() {
        if (!canSaveVersion) return;
        setVersionDialog({ kind: "save" });
      }

      async function applyUseVersion(version) {
        if (!selected || versionBusy) return;
        const chapterId = version.chapterId;
        setVersionBusy(true);
        try {
          if (autoSaveTimerRef.current) {
            window.clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = null;
          }
          if (autoSavePromiseRef.current) await autoSavePromiseRef.current.promise;
          await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/select-content", {
            method: "POST", body: { versionId: version.id },
          });
          writeDraft(chapterId, "content", null);
          if (mountedRef.current && selectedIdRef.current === chapterId) {
            setSelectedVersionId(null);
            selectedVersionIdRef.current = null;
            setPending({ text: version.content, targetKey: "content", savedAt: Date.now() });
            setAutoSaveStatus({ chapterId, targetKey: "content", status: "saved", savedText: version.content, failedText: "", error: "" });
          }
          setVersionDialog(null);
          notifyDataChanged();
          await refresh(true);
          notify(t("toast.versionUsed"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setVersionBusy(false);
        }
      }

      function requestUseVersion(version) {
        if (versionActionsDisabled) return;
        if (version.content === proseValue) {
          notify(t("chapters.versionMatchesProseToast"), "success");
          return;
        }
        setVersionDialog({ kind: "use", version });
      }

      function resetCompareSession() {
        compareWorkingRef.current = "";
        compareHistoryRef.current = [];
        setCompareVersionId(null);
        setCompareWorkingText("");
        setCompareHistory([]);
        setCompareExpanded(new Set());
        setCompareIgnoreTrailing(false);
        setCompareTabsAsSpaces(false);
      }

      function enterCompare(version) {
        if (!selected || !version || compareEntryDisabled) return;
        if (version.chapterId !== selected.id || !versions.some(item => item.id === version.id)) return;
        compareWorkingRef.current = normalizeLineEndings(proseText);
        compareHistoryRef.current = [];
        setCompareWorkingText(compareWorkingRef.current);
        setCompareHistory([]);
        setCompareExpanded(new Set());
        setCompareVersionId(version.id);
        setChapterMenuOpen(false);
      }

      function exitCompare() {
        resetCompareSession();
      }

      function applyCompareWorkingText(nextText) {
        if (!compareMode || archived || nextText === compareWorkingRef.current) return;
        compareHistoryRef.current = [...compareHistoryRef.current, compareWorkingRef.current];
        compareWorkingRef.current = nextText;
        setCompareWorkingText(nextText);
        setCompareHistory(compareHistoryRef.current);
      }

      function deleteCompareLeftLine(row) {
        if (!compareMode || archived || !row) return;
        if (row.kind !== "delete" && row.kind !== "modified") return;
        const lines = compareWorkingRef.current.split("\n");
        if (!Number.isInteger(row.leftIndex) || lines[row.leftIndex] !== row.leftText) return;
        const next = lines.slice();
        next.splice(row.leftIndex, 1);
        applyCompareWorkingText(next.join("\n"));
      }

      function moveCompareRightLine(row) {
        if (!compareMode || archived || !row || row.rightText === null) return;
        if (row.kind !== "insert" && row.kind !== "modified") return;
        const lines = compareWorkingRef.current.split("\n");
        const next = lines.slice();
        if (row.kind === "modified") {
          if (!Number.isInteger(row.leftIndex) || lines[row.leftIndex] !== row.leftText) return;
          next[row.leftIndex] = row.rightText;
        } else {
          if (!Number.isInteger(row.leftIndex) || row.leftIndex < 0 || row.leftIndex > lines.length) return;
          next.splice(row.leftIndex, 0, row.rightText);
        }
        applyCompareWorkingText(next.join("\n"));
      }

      function undoCompareChange() {
        if (!compareMode || archived || !compareHistoryRef.current.length) return;
        const history = compareHistoryRef.current;
        const previous = history[history.length - 1];
        compareHistoryRef.current = history.slice(0, -1);
        compareWorkingRef.current = previous;
        setCompareHistory(compareHistoryRef.current);
        setCompareWorkingText(previous);
      }

      function expandCompareRun(runKey) {
        if (!compareMode || !runKey) return;
        setCompareExpanded(previous => {
          if (previous.has(runKey)) return previous;
          const next = new Set(previous);
          next.add(runKey);
          return next;
        });
      }

      function saveCompareChanges() {
        if (!selected || !compareMode || archived) return;
        const chapterId = selected.id;
        const nextText = compareWorkingRef.current;
        const changed = nextText !== normalizeLineEndings(proseText);
        resetCompareSession();
        if (!changed) return;
        if (selectedVersionIdRef.current !== null) {
          selectedVersionIdRef.current = null;
          setSelectedVersionId(null);
        }
        const next = { text: nextText, targetKey: "content", savedAt: Date.now() };
        setPending(next);
        writeDraft(chapterId, "content", next);
        setAutoSaveStatus({ chapterId, targetKey: "content", status: "idle", savedText: "", failedText: "", error: "" });
        void autoSaveEditor(chapterId, nextText, null);
      }

      function selectVersionForEditing(versionId) {
        if (versionActionsDisabled) return;
        if (versionId === selectedVersionId) return;
        if (!selected) return;
        const kind = editorDraftKind(versionId);
        const nextVersion = versionId ? versions.find(item => item.id === versionId) || null : null;
        if (versionId && !nextVersion) return;
        const serverText = nextVersion ? String(nextVersion.content || "") : proseText;
        const saved = readDraft(selected.id, kind);
        const restored = saved && saved.text !== serverText ? saved : null;
        if (saved && !restored) writeDraft(selected.id, kind, null);
        selectedVersionIdRef.current = versionId || null;
        setSelectedVersionId(versionId || null);
        setPending(restored ? { ...restored, targetKey: kind } : null);
        setAutoSaveStatus({ chapterId: selected.id, targetKey: kind, status: "idle", savedText: "", failedText: "", error: "" });
        if (saveIndicatorTimerRef.current) {
          window.clearTimeout(saveIndicatorTimerRef.current);
          saveIndicatorTimerRef.current = null;
        }
        setSaveIndicatorVisible(false);
      }

      function openVersionDialog(kind, version) {
        if (versionActionsDisabled) return;
        if (kind === "rename") setRenameValue(version.name || t("chapters.defaultVersionName", { n: version.versionNo }));
        setVersionDialog({ kind, version });
      }

      async function renameVersion() {
        if (!versionDialog || versionDialog.kind !== "rename" || versionBusy) return;
        const name = renameValue.trim();
        if (!name) return;
        const version = versionDialog.version;
        setVersionBusy(true);
        try {
          await apiRequest("/chapters/" + encodeURIComponent(version.chapterId) + "/versions/" + encodeURIComponent(version.id) + "/rename", {
            method: "POST", body: { name },
          });
          notifyDataChanged();
          await refresh(true);
          setVersionDialog(null);
          notify(t("toast.versionRenamed"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setVersionBusy(false);
        }
      }

      async function deleteVersion() {
        if (!versionDialog || versionDialog.kind !== "delete" || versionBusy) return;
        const version = versionDialog.version;
        setVersionBusy(true);
        try {
          await apiRequest("/chapters/" + encodeURIComponent(version.chapterId) + "/versions/" + encodeURIComponent(version.id) + "/delete", {
            method: "POST", body: {},
          });
          if (mountedRef.current && selectedVersionId === version.id) {
            selectedVersionIdRef.current = null;
            setSelectedVersionId(null);
            setPending(null);
            setAutoSaveStatus({ chapterId: version.chapterId, targetKey: "content", status: "idle", savedText: "", failedText: "", error: "" });
          }
          notifyDataChanged();
          await refresh(true);
          setVersionDialog(null);
          notify(t("toast.versionDeleted"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setVersionBusy(false);
        }
      }

      function openVolumeDialog(kind, volume = null) {
        if (actionsBusy) return;
        setVolumeName(kind === "rename" ? volumeNamePart(volume) : "");
        setVolumeDialog({ kind, volume });
      }

      async function submitVolume() {
        if (!volumeDialog || volumeBusy) return;
        const title = volumeName.trim();
        if (!title) return;
        setVolumeBusy(true);
        try {
          const result = volumeDialog.kind === "create"
            ? await apiRequest("/volumes", { method: "POST", body: { bookId: book.id, title } })
            : await apiRequest("/volumes/" + encodeURIComponent(volumeDialog.volume.id), { method: "POST", body: { title } });
          if (volumeDialog.kind === "create" && result && result.id) {
            setCollapsedVolumes(previous => {
              if (!previous.has(result.id)) return previous;
              const next = new Set(previous);
              next.delete(result.id);
              return next;
            });
          }
          notifyDataChanged();
          await refresh(true);
          setVolumeDialog(null);
          notify(t(volumeDialog.kind === "create" ? "toast.volumeCreated" : "toast.volumeRenamed"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setVolumeBusy(false);
        }
      }

      async function launchGeneration() {
        if (!selected || archived || !chosenModel) return;
        const chapterId = selected.id;
        const result = await onGenerate(chapterId, {
          focus,
          targetWords,
          referenceVersionId: selectedReferenceVersionId || null,
          taskMode,
          provider: chosenModel.provider,
          model: chosenModel.model,
        });
        if (result && result.version && mountedRef.current && selectedIdRef.current === chapterId) {
          const kind = editorDraftKind(result.version.id);
          selectedVersionIdRef.current = result.version.id;
          setSelectedVersionId(result.version.id);
          setPending(null);
          setAutoSaveStatus({ chapterId, targetKey: kind, status: "idle", savedText: "", failedText: "", error: "" });
        }
      }

      function requestGeneration() {
        if (!selected || !canGenerate) {
          if (selected && (dirtyEditor || autoSaving)) notify(autoBlockText, "error");
          else if (selected && !archived && (!models || !models.available || !chosenModel)) notify(t("chapters.noModel"), "error");
          else if (selected && !archived && polishUnavailable) notify(t("chapters.polishEmpty"), "error");
          return;
        }
        void launchGeneration();
      }

      async function saveRawGeneration() {
        if (!selected || !job || !rawPreview || versionBusy || compareMode) return;
        const chapterId = selected.id;
        const request = job.request || {};
        setVersionBusy(true);
        try {
          const result = await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/ai-raw-content", {
            method: "POST",
            body: {
              content: rawPreview,
              focus: request.focus || "",
              provider: request.provider || "",
              model: request.model || "",
            },
          });
          notifyDataChanged();
          await refresh(true);
          if (mountedRef.current && selectedIdRef.current === chapterId && result && result.version) {
            const kind = editorDraftKind(result.version.id);
            selectedVersionIdRef.current = result.version.id;
            setSelectedVersionId(result.version.id);
            setPending(null);
            setAutoSaveStatus({ chapterId, targetKey: kind, status: "idle", savedText: "", failedText: "", error: "" });
          }
          if (mountedRef.current && selectedIdRef.current === chapterId && typeof onDismissGenerationError === "function") {
            onDismissGenerationError(chapterId);
          }
          notify(t("toast.rawAiVersionSaved"), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          if (mountedRef.current) setVersionBusy(false);
        }
      }

      async function exportChapter(format) {
        if (!selected || !canExport) return;
        setExporting(format);
        try {
          const result = await downloadExport([selected.id], format);
          if (result.skipped > 0) notify(t("toast.exportPartial", { count: result.count, skipped: result.skipped }), "success");
          else notify(t("toast.exported", { count: result.count, format: exportFormatName(format) }), "success");
        } catch (error) {
          notify(errorText(t, error), "error");
        } finally {
          setExporting(null);
        }
      }

      function proseCard() {
        const isActive = !selectedVersion;
        return h("article", {
          key: "prose", className: "ns-version-card ns-version-card-prose" + (isActive ? " ns-version-card-current" : ""),
          "aria-current": isActive ? "true" : undefined,
        },
          h("button", {
            type: "button", className: "ns-version-card-select",
            disabled: versionActionsDisabled,
            "aria-label": t("chapters.prose"),
            onClick: () => selectVersionForEditing(null),
          },
            h("span", { className: "ns-version-card-top" },
              h("span", { className: "ns-version-name" }, t("chapters.prose"))),
            h("span", { className: "ns-version-meta-row" },
              h("span", { className: "ns-version-modified" }, modifiedTimeLabel(proseUpdatedAt)),
              h("span", { className: "ns-version-words" }, t("common.words", { count: countChars(proseValue) })))),
          h("div", { className: "ns-version-actions ns-version-prose-actions" },
            h(IconButton, {
              label: t("chapters.saveVersion"), icon: "save", size: "sm", tone: "primary",
              disabled: !canSaveVersion, title: saveVersionTitle || t("chapters.saveVersion"),
              onClick: requestSaveVersion,
            })));
      }

      function versionCard(version) {
        const displayName = version.name || t("chapters.defaultVersionName", { n: version.versionNo });
        const isActive = version.id === selectedVersionId;
        const versionContent = isActive && pendingDraft ? pendingDraft.text : version.content;
        const matchesProse = versionContent === proseValue;
        return h("article", {
          key: version.id, className: "ns-version-card" + (isActive ? " ns-version-card-current" : ""),
          "aria-current": isActive ? "true" : undefined,
        },
          h("button", {
            type: "button", className: "ns-version-card-select ns-version-card-select-overlay",
            disabled: versionActionsDisabled,
            "aria-label": t("chapters.editVersionContent") + " · " + displayName,
            onClick: () => selectVersionForEditing(version.id),
          }),
          h("div", { className: "ns-version-card-content" },
            h("span", { className: "ns-version-card-top" },
              h("span", { className: "ns-version-title-group" },
                h("span", { className: "ns-version-name", title: displayName }, displayName),
                h(IconButton, {
                  label: t("chapters.renameVersion"), icon: "edit", size: "sm",
                  className: "ns-version-title-edit", disabled: versionActionsDisabled,
                  onClick: () => openVersionDialog("rename", version),
                }))),
            h("span", { className: "ns-version-meta-row" },
              h("span", { className: "ns-version-modified" }, modifiedTimeLabel(version.updatedAt || version.createdAt)),
              h("span", { className: "ns-version-words" }, t("common.words", { count: countChars(versionContent) }))),
            matchesProse ? h("span", { className: "ns-version-match" }, t("chapters.versionMatchesProse")) : null),
          h("div", { className: "ns-version-actions" },
            h(IconButton, {
              label: t("chapters.compare"), icon: "compare", size: "sm",
              disabled: compareEntryDisabled, title: compareEntryTitle,
              onClick: () => enterCompare(version),
            }),
            h(IconButton, {
              label: t("chapters.useVersion"), icon: "check", size: "sm", tone: "primary",
              disabled: versionActionsDisabled,
              onClick: () => requestUseVersion(version),
            }),
            h(IconButton, {
              label: t("chapters.deleteVersion"), icon: "trash", size: "sm",
              className: "ns-btn-danger-text", disabled: versionActionsDisabled,
              onClick: () => openVersionDialog("delete", version),
            })));
      }

      function compareOverlay() {
        if (!compareMode) return null;
        const renderContent = (segments, text) => {
          if (text === null) return h("span", { className: "ns-compare-empty-text" }, t("chapters.compareMissingLine"));
          if (text === "") return h("span", { className: "ns-compare-empty-text" }, t("chapters.compareEmptyLine"));
          if (!segments) return text;
          return segments.map((segment, index) => h(segment.changed ? "mark" : "span", {
            key: index,
            className: segment.changed ? "ns-compare-inline ns-compare-inline-changed" : "ns-compare-inline",
          }, segment.text));
        };
        const rangeLabel = (start, end) => start === end ? String(start) : start + "–" + end;
        const renderCell = (row, side) => {
          const isLeft = side === "left";
          const text = isLeft ? row.leftDisplay : row.rightDisplay;
          const segments = row.kind === "modified" ? (isLeft ? row.leftSegments : row.rightSegments) : null;
          const lineNumber = isLeft ? row.leftNumber : row.rightNumber;
          const missing = text === null;
          const canDelete = isLeft && (row.kind === "delete" || row.kind === "modified");
          const canMove = !isLeft && (row.kind === "insert" || row.kind === "modified");
          let action = h("span", { className: "ns-compare-action-slot", "aria-hidden": "true" });
          if (canDelete) {
            action = h(IconButton, {
              label: t("chapters.compareDeleteLeftLine", { n: row.leftNumber }),
              icon: "trash", size: "sm", className: "ns-compare-action ns-compare-action-delete",
              disabled: archived, onClick: () => deleteCompareLeftLine(row),
            });
          } else if (canMove) {
            action = h(IconButton, {
              label: t("chapters.compareMoveRightLine", { n: row.rightNumber }),
              icon: "arrowLeft", size: "sm", className: "ns-compare-action ns-compare-action-move",
              title: t(row.kind === "modified" ? "chapters.compareMoveReplaceHint" : "chapters.compareMoveInsertHint"),
              disabled: archived, onClick: () => moveCompareRightLine(row),
            });
          }
          const numbered = h("span", { className: "ns-compare-line-number" }, lineNumber === null ? "" : String(lineNumber));
          const content = h("div", { className: "ns-compare-text" + (missing ? " ns-compare-text-missing" : "") },
            renderContent(segments, text));
          const cellClass = "ns-compare-cell ns-compare-cell-" + side + " ns-compare-cell-" + row.kind
            + (row.kind === "equal" ? " ns-compare-cell-same" : "");
          return h("div", {
            className: cellClass,
            "data-side": side,
            "data-line-number": lineNumber === null ? "" : String(lineNumber),
          },
            isLeft
              ? h(React.Fragment, null, numbered, content, action)
              : h(React.Fragment, null, action, numbered, content));
        };

        return h("div", {
          className: "ns-compare-overlay", role: "dialog", "aria-modal": "true",
          "aria-label": t("chapters.compareViewLabel"),
        },
          h("div", { className: "ns-compare-panel" },
            h("div", { className: "ns-compare-topbar" },
              h("div", { className: "ns-compare-heading" },
                h("h3", { className: "ns-compare-title" }, t("chapters.compareTitle", { version: compareVersionName })),
                h("p", { className: "ns-compare-meta" },
                  t("chapters.compareLineCounts", { prose: compareData.leftCount, version: compareData.rightCount })),
                h("p", { className: "ns-compare-hint" }, t("chapters.compareHint")),
                h("div", { className: "ns-compare-options", role: "group", "aria-label": t("chapters.compareOptions") },
                  h("label", { className: "ns-compare-option" },
                    h("input", {
                      type: "checkbox", checked: compareIgnoreTrailing,
                      onChange: event => setCompareIgnoreTrailing(event.target.checked),
                    }),
                    h("span", null, t("chapters.compareIgnoreTrailing"))),
                  h("label", { className: "ns-compare-option" },
                    h("input", {
                      type: "checkbox", checked: compareTabsAsSpaces,
                      onChange: event => setCompareTabsAsSpaces(event.target.checked),
                    }),
                    h("span", null, t("chapters.compareTabsAsSpaces")))),
                compareDirty ? h("span", { className: "ns-compare-dirty", role: "status" }, t("chapters.compareTemporary")) : null),
              h(Button, {
                size: "sm", icon: "history", className: "ns-compare-undo-btn",
                disabled: archived || compareHistory.length === 0,
                title: t("chapters.compareUndoTitle", { count: compareHistory.length }),
                onClick: undoCompareChange,
              }, t("chapters.compareUndo", { count: compareHistory.length }))),
            h("div", { className: "ns-compare-columns" },
              h("span", { className: "ns-compare-column-title" }, t("chapters.compareLeftTitle")),
              h("span", { className: "ns-compare-column-title", title: compareVersionName }, compareVersionName)),
            h("div", {
              className: "ns-compare-scroll", tabIndex: 0, "aria-label": t("chapters.compareViewLabel"),
            }, compareVisibleRows.map(row => {
              if (row.kind === "fold") {
                return h("div", { key: "fold:" + row.runKey, className: "ns-compare-fold-row" },
                  h("button", {
                    type: "button", className: "ns-compare-fold",
                    "aria-label": t("chapters.compareFold", { count: row.count }),
                    "aria-expanded": "false", "data-run-key": row.runKey,
                    onClick: () => expandCompareRun(row.runKey),
                  },
                    h(Icon, { name: "chevronDown", size: 14 }),
                    h("span", null, t("chapters.compareFold", { count: row.count })),
                    h("span", { className: "ns-compare-fold-ranges" },
                      t("chapters.compareFoldRanges", {
                        left: rangeLabel(row.leftStart, row.leftEnd),
                        right: rangeLabel(row.rightStart, row.rightEnd),
                      }))));
              }
              const rowKey = row.kind + ":" + row.leftIndex + ":" + row.rightIndex + ":" + (row.runKey || "");
              return h("div", {
                key: rowKey,
                className: "ns-compare-row ns-compare-row-" + row.kind,
                "data-compare-kind": row.kind,
                "data-left-number": row.leftNumber === null ? "" : String(row.leftNumber),
                "data-right-number": row.rightNumber === null ? "" : String(row.rightNumber),
              }, renderCell(row, "left"), renderCell(row, "right"));
            })),
            h("div", { className: "ns-compare-footer" },
              h(Button, {
                size: "sm", icon: "arrowLeft", className: "ns-compare-exit", onClick: exitCompare,
              }, t("chapters.exitCompare")),
              h(Button, {
                size: "sm", tone: "primary", icon: "save", className: "ns-compare-save",
                disabled: archived, title: archived ? t("chapters.archivedBanner") : undefined,
                onClick: saveCompareChanges,
              }, t("chapters.saveCompareChanges")))));
      }

      function toggleVolume(volumeId) {
        if (compareMode) return;
        setCollapsedVolumes(previous => {
          const next = new Set(previous);
          if (next.has(volumeId)) next.delete(volumeId);
          else next.add(volumeId);
          return next;
        });
      }

      function toggleChapterMenu() {
        if (compareMode) return;
        if (chapterMenuOpen) {
          setChapterMenuOpen(false);
          return;
        }
        const trigger = chapterMenuTriggerRef.current;
        const side = chapterSideRef.current;
        if (!trigger || !side) return;
        const triggerRect = trigger.getBoundingClientRect();
        const sideRect = side.getBoundingClientRect();
        const panelWidth = 176;
        const panelHeight = 162;
        const gap = 6;
        const maxLeft = Math.max(8, sideRect.width - panelWidth - 8);
        const left = Math.max(8, Math.min(triggerRect.right - sideRect.left - panelWidth, maxLeft));
        let top = triggerRect.bottom - sideRect.top + gap;
        if (top + panelHeight > sideRect.height - 8) top = triggerRect.top - sideRect.top - panelHeight - gap;
        const maxTop = Math.max(8, sideRect.height - panelHeight - 8);
        top = Math.max(8, Math.min(top, maxTop));
        setChapterMenuPosition({ top, left });
        setChapterMenuOpen(true);
      }

      function chapterItem(chapter) {
        const isSelected = chapter.id === selectedId;
        const isRunning = !!(generationJobs && generationJobs[chapter.id] && generationJobs[chapter.id].running);
        return h("div", {
          key: chapter.id,
          className: "ns-chapter-item-wrap" + (isSelected ? " ns-chapter-item-wrap-selected" : ""),
        },
          h("button", {
            type: "button", disabled: compareMode || (listLocked && !isSelected),
            className: "ns-chapter-item" + (isSelected ? " ns-chapter-item-selected" : ""),
            "aria-current": isSelected ? "true" : undefined,
            onClick: () => void selectChapter(chapter.id),
          },
            h("span", { className: "ns-chapter-item-top" },
              h("span", { className: "ns-chapter-no" }, t("chapters.chapterNo", { n: chapter.order })),
              h("span", { className: "ns-chapter-name" }, chapter.title),
              isRunning ? h(Badge, { tone: "accent" }, t("chapters.runningBadge")) : null,
              chapter.archived ? h(Badge, { tone: "idle" }, t("common.archived")) : null)),
          isSelected ? h("span", { className: "ns-chapter-item-menu", ref: chapterMenuTriggerRef },
            h(IconButton, {
              label: t("chapters.moreActions"), icon: "more", size: "sm",
              "aria-haspopup": "menu", "aria-expanded": chapterMenuOpen,
              "aria-controls": "ns-chapter-actions-menu",
              disabled: compareMode,
              onClick: toggleChapterMenu,
            })) : null);
      }

      function chapterActionsMenu() {
        if (!chapterMenuOpen || !selected || !chapterMenuPosition) return null;
        return h("div", {
          id: "ns-chapter-actions-menu", className: "ns-chapter-menu-panel", role: "menu",
          "aria-label": t("chapters.moreActions"), ref: chapterMenuRef,
          style: { top: chapterMenuPosition.top, left: chapterMenuPosition.left, right: "auto" },
        },
          h("button", {
            type: "button", role: "menuitem", className: "ns-menu-item",
            disabled: actionsBusy,
            onClick: () => { setChapterMenuOpen(false); onEditChapter(selected); },
          }, h(Icon, { name: "edit", size: 15 }), t("chapters.edit")),
          h("button", {
            type: "button", role: "menuitem", className: "ns-menu-item",
            disabled: !canExport, title: exportTitle,
            onClick: () => { setChapterMenuOpen(false); void exportChapter("docx"); },
          }, h(Icon, { name: "download", size: 15 }), exporting === "docx" ? t("chapters.exporting") : t("chapters.exportWord")),
          h("button", {
            type: "button", role: "menuitem", className: "ns-menu-item",
            disabled: !canExport, title: exportTitle,
            onClick: () => { setChapterMenuOpen(false); void exportChapter("pdf"); },
          }, h(Icon, { name: "download", size: 15 }), exporting === "pdf" ? t("chapters.exporting") : t("chapters.exportPdf")),
          h("button", {
            type: "button", role: "menuitem", className: "ns-menu-item",
            disabled: !canExport, title: exportTitle,
            onClick: () => { setChapterMenuOpen(false); void exportChapter("md"); },
          }, h(Icon, { name: "download", size: 15 }), exporting === "md" ? t("chapters.exporting") : t("chapters.exportMarkdown")));
      }

      function aiPanel() {
        const promptHint = chapterPromptHint(t, metrics);
        return h("section", { className: "ns-ai-panel", "aria-label": t("chapters.focus") },
          h("div", { className: "ns-ai-settings" },
            h("div", { className: "ns-ai-setting" },
              h("label", { className: "ns-ai-setting-label", htmlFor: "ns-reference-version" }, t("chapters.referenceVersion")),
              h(NsSelect, {
                id: "ns-reference-version", value: selectedReferenceVersionId,
                disabled: archived || !!runningJob || compareMode || versions.length === 0,
                "aria-label": t("chapters.referenceVersion"),
                onChange: event => setReferenceVersionId(event.target.value),
              },
                h("option", { value: "" }, t("chapters.referenceNone")),
                versions.map(version => h("option", { key: version.id, value: version.id }, referenceOptionLabel(version))))),
            h("div", { className: "ns-ai-setting" },
              h("label", { className: "ns-ai-setting-label", htmlFor: "ns-task-mode" }, t("chapters.taskMode")),
              h(NsSelect, {
                id: "ns-task-mode", value: taskMode,
                disabled: archived || !!runningJob || compareMode,
                "aria-label": t("chapters.taskMode"),
                onChange: event => setTaskMode(event.target.value),
              },
                h("option", { value: "generate" }, t("chapters.taskGenerate")),
                h("option", { value: "polish" }, t("chapters.taskPolish"))))),
          h("textarea", {
            id: "ns-focus", className: "ns-textarea ns-ai-prompt", rows: 3, value: focus,
            "aria-label": t("chapters.focus"),
            placeholder: promptHint, disabled: archived || !!runningJob || compareMode,
            onChange: event => setFocus(event.target.value),
          }),
          dirtyEditor || autoSaving ? h("p", { className: "ns-gen-hint" }, autoBlockText) : null,
          modelsLoading ? h("p", { className: "ns-gen-hint" }, t("model.loading")) : (!models || !models.available || !chosenModel) ? h("p", { className: "ns-inline-warn" }, t("chapters.noModel")) : null,
          polishUnavailable ? h("p", { className: "ns-gen-hint", role: "status" }, t("chapters.polishEmpty")) : null,
          runningJob ? h("div", { className: "ns-gen-progress", role: "status", "aria-live": "polite" },
            h("div", { className: "ns-progress-head" },
              h("span", null, t("chapters.generatingContent")),
              h("span", { className: "ns-progress-time" }, t("chapters.elapsed", { seconds: elapsedSeconds }))),
            h("div", { className: "ns-progress-track", role: "progressbar", "aria-label": t("chapters.generatingContent") },
              h("div", { className: "ns-progress-bar" })),
            h("p", { className: "ns-progress-note" }, t("chapters.generationSlow"))) : null,
          jobError ? h("div", { className: "ns-error-row", role: "alert" },
            h("span", { className: "ns-error-text" }, jobError),
            h(IconButton, {
              label: t("common.close"), icon: "close", size: "sm",
              onClick: () => onDismissGenerationError && onDismissGenerationError(selected.id),
            })) : null,
          rawPreview ? h("div", {
            className: "ns-gen-format", role: "region", "aria-label": t("chapters.rawPreviewTitle"),
          },
            h("span", { className: "ns-gen-format-title" }, t("chapters.rawPreviewTitle")),
            h("p", { className: "ns-gen-format-hint" }, t("chapters.rawPreviewHint")),
            h("pre", {
              className: "ns-gen-raw-preview", tabIndex: 0, "aria-label": t("chapters.rawPreviewTitle"),
            }, rawPreview),
            h("div", { className: "ns-gen-format-actions" },
              h(Button, {
                size: "sm", icon: "sparkles", disabled: !canGenerate || versionBusy,
                onClick: requestGeneration,
              }, t("chapters.retryGeneration")),
              h(Button, {
                size: "sm", icon: "save", disabled: archived || versionBusy || compareMode,
                onClick: () => void saveRawGeneration(),
              }, t("chapters.useRawGeneration")))) : null,
          h("div", { className: "ns-ai-actions" },
            h("div", { className: "ns-ai-target" },
              h(NsSelect, {
                id: "ns-target", value: targetWords, disabled: archived || !!runningJob || compareMode,
                "aria-label": t("chapters.targetWords"),
                onChange: event => setTargetWords(Number(event.target.value)),
              }, LIQUID_WORDS.map(words => h("option", { key: words, value: words }, t("chapters.wordsOption", { count: words }))))),
            h("div", { className: "ns-ai-controls" },
              h("div", { className: "ns-ai-model" },
                h(NsSelect, {
                  id: "ns-model", value: modelSelectValue,
                  disabled: archived || !!runningJob || compareMode || modelsLoading || modelOptions.length === 0,
                  "aria-label": t("chapters.model"),
                  title: chosenModel ? modelOptionLabel(chosenModel) : t("chapters.model"),
                  onChange: event => {
                    const next = modelOptions.find(item => modelToken(item) === event.target.value);
                    if (next && typeof onChooseModel === "function") onChooseModel(next);
                  },
                },
                  modelOptions.length > 0
                    ? modelOptions.map(item => h("option", { key: modelToken(item), value: modelToken(item) }, modelOptionLabel(item)))
                    : h("option", { value: "" }, modelsLoading ? t("model.loading") : t("model.none")))),
              h(Button, {
                tone: "primary", icon: "sparkles", className: "ns-ai-generate",
                onClick: requestGeneration, disabled: !canGenerate, title: generationTitle,
              }, runningJob ? t("chapters.generatingContent") : t("chapters.generateContent")))));
      }

      return h(React.Fragment, null,
        h("div", null,
          h("div", { className: "ns-chapter-layout" },
                h("aside", {
                  className: "ns-chapter-side" + (compareMode ? " ns-compare-locked" : ""),
                  ref: chapterSideRef, inert: compareMode ? "" : undefined,
                  "aria-disabled": compareMode ? "true" : undefined,
                  title: compareMode ? t("chapters.compareLocked") : undefined,
                },
                  h("div", { className: "ns-chapter-side-head" },
                    h("h3", { className: "ns-chapter-side-title" }, t("chapters.list")),
                    h("div", { className: "ns-chapter-side-actions" },
                      h(Button, { size: "sm", tone: "primary", icon: "plus", onClick: () => onAddChapter(selectedVolumeId || defaultVolumeId), disabled: actionsBusy }, t("chapters.add")),
                      h(Button, { size: "sm", icon: "volume", onClick: () => openVolumeDialog("create"), disabled: actionsBusy }, t("chapters.addVolume")))),
                  h("div", { className: "ns-volume-list", "aria-label": t("chapters.list") },
                    volumeGroups.map(volume => {
                      const isCollapsed = collapsedVolumes.has(volume.id);
                      return h("section", { key: volume.id, className: "ns-volume-group" },
                        h("div", { className: "ns-volume-head" },
                          h("button", {
                            type: "button", className: "ns-volume-toggle", "aria-expanded": !isCollapsed,
                            "aria-controls": "ns-volume-panel-" + volume.id,
                            disabled: compareMode,
                            onClick: () => toggleVolume(volume.id),
                          },
                            h("span", { className: "ns-volume-caret" + (isCollapsed ? " ns-volume-caret-collapsed" : "") }, h(Icon, { name: "chevronDown", size: 14 })),
                            h("span", { className: "ns-volume-title" }, volumeDisplayTitle(volume, t)),
                            h("span", { className: "ns-volume-count" }, t("chapters.volumeChapterCount", { count: volume.chapters.length }))),
                          h(IconButton, {
                            label: t("chapters.renameVolume") + " · " + volumeDisplayTitle(volume, t), icon: "edit", size: "sm",
                            onClick: () => openVolumeDialog("rename", volume), disabled: listLocked,
                          })),
                        !isCollapsed ? h("div", { id: "ns-volume-panel-" + volume.id, className: "ns-volume-chapters" },
                          volume.chapters.length > 0
                            ? volume.chapters.map(chapterItem)
                            : h("p", { className: "ns-volume-empty" }, t("chapters.volumeEmpty"))) : null);
                    })),
                  archivedCount > 0 ? h("div", { className: "ns-chapter-list-foot" },
                    h(Button, { size: "sm", tone: "ghost", icon: "archive", "aria-pressed": showArchived, disabled: compareMode, onClick: () => setShowArchived(value => !value) },
                      showArchived ? t("common.hideArchived") : t("common.showArchived", { count: archivedCount }))) : null,
                  chapterActionsMenu()),
                selected ? h("section", {
                  className: "ns-chapter-work" + (compareMode ? " ns-compare-locked" : ""),
                  inert: compareMode ? "" : undefined,
                  "aria-disabled": compareMode ? "true" : undefined,
                  title: compareMode ? t("chapters.compareLocked") : undefined,
                },
                  archived ? h("div", { className: "ns-archived-banner" },
                    h(Icon, { name: "archive", size: 15 }), t("chapters.archivedBanner")) : null,
                  h("div", { className: "ns-editor-wrap" },
                    h("div", { className: "ns-prose-paper" },
                      h(React.Fragment, null,
                        saveIndicatorVisible ? saveStateIcon : null,
                        h("textarea", {
                          className: "ns-editor ns-editor-prose",
                          "aria-label": selectedVersion ? t("chapters.editVersionContent") : t("chapters.prose"),
                          value: displayText,
                          placeholder: t("chapters.prosePlaceholder"), disabled: archived || editorBusy,
                          onChange: event => editProse(event.target.value),
                        }))),
                    !compareMode && autoFailedForPending ? h("div", { className: "ns-error-row ns-prose-error", role: "alert" },
                      h("span", { className: "ns-error-text" },
                        autoForSelected.error
                          ? t("chapters.autoSaveError", { message: autoForSelected.error })
                          : t("chapters.autoSaveFailed")),
                      h(Button, {
                        size: "sm", icon: "save",
                        onClick: () => { if (selected && pendingDraft) void autoSaveEditor(selected.id, pendingDraft.text, selectedVersionId); },
                        disabled: actionsBusy,
                      }, t("chapters.autoSaveRetry"))) : null))
                  : chaptersAll.length === 0
                    ? h(EmptyState, { icon: "chapters", title: t("chapters.empty"), desc: t("chapters.emptyDesc") })
                    : h(EmptyState, { icon: "chapters", title: t("chapters.select"), desc: t("chapters.selectDesc") }),
                selected ? h("aside", {
                  className: "ns-chapter-versions" + (compareMode ? " ns-compare-locked" : ""),
                  "aria-label": t("chapters.versionsAndPrompt"),
                  inert: compareMode ? "" : undefined,
                  "aria-disabled": compareMode ? "true" : undefined,
                  title: compareMode ? t("chapters.compareLocked") : undefined,
                },
                  h("div", { className: "ns-version-pane" },
                    h("div", { className: "ns-version-tabs", role: "tablist", "aria-label": t("chapters.versionTabs") },
                      h("button", {
                        type: "button", role: "tab", id: "ns-version-tab-versions",
                        className: "ns-version-tab", "aria-selected": cardTab === "versions",
                        "aria-controls": "ns-version-panel-versions", tabIndex: cardTab === "versions" ? 0 : -1,
                        disabled: compareMode,
                        onClick: () => setCardTab("versions"),
                      }, t("chapters.versions")),
                      h("button", {
                        type: "button", role: "tab", id: "ns-version-tab-outline",
                        className: "ns-version-tab", "aria-selected": cardTab === "outline",
                        "aria-controls": "ns-version-panel-outline", tabIndex: cardTab === "outline" ? 0 : -1,
                        disabled: compareMode,
                        onClick: () => setCardTab("outline"),
                      }, t("chapters.chapterOutline"))),
                    cardTab === "versions"
                      ? h("div", {
                          id: "ns-version-panel-versions", role: "tabpanel", "aria-labelledby": "ns-version-tab-versions",
                          className: "ns-version-pane-body" + (versions.length === 0 ? " ns-version-pane-body-empty" : ""),
                        },
                          versionBlockNote ? h("p", { className: "ns-inline-warn", role: "status" }, versionBlockNote) : null,
                          h("div", { className: "ns-version-list" }, proseCard(), versions.map(versionCard)),
                          versions.length === 0
                            ? h("div", { className: "ns-empty ns-version-empty" },
                                h("div", { className: "ns-version-empty-content" },
                                  h("span", { className: "ns-empty-icon", "aria-hidden": "true" }, h(Icon, { name: "history", size: 25 })),
                                  h("p", { className: "ns-version-empty-text" }, t("chapters.emptyVersions"))))
                            : null)
                      : h("div", {
                          id: "ns-version-panel-outline", role: "tabpanel", "aria-labelledby": "ns-version-tab-outline",
                          className: "ns-outline-panel",
                        },
                          h("textarea", {
                            className: "ns-outline-editor", "aria-label": t("chapters.chapterOutline"),
                            value: outlineValue, placeholder: t("chapters.chapterOutlinePlaceholder"),
                            disabled: archived || compareMode, onChange: event => editOutline(event.target.value),
                          }),
                          outlineFailedForPending
                            ? h("div", { className: "ns-outline-status ns-outline-status-error", role: "alert", title: outlineForSelected.error },
                                h("span", null, t("chapters.autoSaveFailed")),
                                h(Button, {
                                  size: "sm",
                                  onClick: () => { if (selected && outlinePending) void autoSaveOutline(selected.id, outlinePending.text); },
                                  disabled: !outlinePending,
                                }, t("chapters.autoSaveRetry")))
                            : outlineSaving
                              ? h("span", { className: "ns-outline-status", role: "status" }, t("chapters.autoSaveSaving"))
                              : null)),
                  aiPanel()) : null,
                compareMode ? compareOverlay() : null),
          null),
        versionDialog ? h(Modal, {
          title: versionDialog.kind === "rename" ? t("chapters.renameVersion") : versionDialog.kind === "delete" ? t("chapters.deleteVersion") : versionDialog.kind === "save" ? t("chapters.saveVersion") : t("chapters.useVersion"),
          icon: versionDialog.kind === "rename" ? "edit" : versionDialog.kind === "delete" ? "trash" : versionDialog.kind === "save" ? "save" : "check",
          t, narrow: true, busy: versionDialogBusy,
          onClose: () => { if (!versionDialogBusy) setVersionDialog(null); },
          footer: versionDialog.kind === "rename" ? [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => { if (!versionDialogBusy) setVersionDialog(null); }, disabled: versionDialogBusy }, t("common.cancel")),
            h(Button, { key: "save", tone: "primary", onClick: () => void renameVersion(), disabled: versionBusy || !renameValue.trim() },
              versionBusy ? t("common.saving") : t("common.save")),
          ] : versionDialog.kind === "delete" ? [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => { if (!versionDialogBusy) setVersionDialog(null); }, disabled: versionDialogBusy }, t("common.cancel")),
            h(Button, { key: "delete", tone: "danger", onClick: () => void deleteVersion(), disabled: versionBusy },
              versionBusy ? t("common.saving") : t("chapters.deleteVersionConfirmAction")),
          ] : versionDialog.kind === "save" ? [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => { if (!versionDialogBusy) setVersionDialog(null); }, disabled: versionDialogBusy }, t("common.cancel")),
            h(Button, { key: "save", tone: "primary", onClick: () => void saveProseVersion(), disabled: versionDialogBusy },
              savingVersion ? t("common.saving") : t("chapters.saveVersion")),
          ] : [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => { if (!versionDialogBusy) setVersionDialog(null); }, disabled: versionDialogBusy, "data-autofocus": "true" }, t("common.cancel")),
            h(Button, { key: "use", tone: "primary", onClick: () => void applyUseVersion(versionDialog.version), disabled: versionBusy },
              versionBusy ? t("common.saving") : t("chapters.useVersionConfirmAction")),
          ],
        },
          versionDialog.kind === "rename"
            ? h(React.Fragment, null,
                h("p", { className: "ns-modal-body-copy" }, t("chapters.renameVersionHint")),
                h("div", { className: "ns-field", style: { marginTop: "12px" } },
                  h("label", { className: "ns-field-label", htmlFor: "ns-version-rename" }, t("chapters.versionNameLabel")),
                  h("input", {
                    id: "ns-version-rename", className: "ns-input", type: "text", maxLength: 120, value: renameValue,
                    placeholder: t("chapters.versionNamePlaceholder"), disabled: versionBusy, "data-autofocus": "true",
                    onChange: event => setRenameValue(event.target.value),
                    onKeyDown: event => { if (event.key === "Enter") { event.preventDefault(); void renameVersion(); } },
                  })))
            : versionDialog.kind === "save"
              ? h("p", { className: "ns-modal-body-copy" }, t("chapters.saveVersionConfirm"))
              : h("p", { className: "ns-modal-body-copy" },
                  t(versionDialog.kind === "delete" ? "chapters.deleteVersionConfirm" : "chapters.useVersionConfirm", { name: versionDialogName }))) : null,
        volumeDialog ? h(Modal, {
          title: t(volumeDialog.kind === "create" ? "chapters.addVolume" : "chapters.renameVolume"),
          icon: "volume", t, narrow: true, busy: volumeBusy,
          onClose: () => { if (!volumeBusy) setVolumeDialog(null); },
          footer: [
            h(Button, { key: "cancel", tone: "ghost", onClick: () => { if (!volumeBusy) setVolumeDialog(null); }, disabled: volumeBusy }, t("common.cancel")),
            h(Button, {
              key: "save", tone: "primary", onClick: () => void submitVolume(),
              disabled: volumeBusy || !volumeName.trim(),
            }, volumeBusy ? t("common.saving") : t(volumeDialog.kind === "create" ? "chapters.createVolumeAction" : "common.save")),
          ],
        }, h(React.Fragment, null,
          volumeDialog.kind === "create"
            ? h("div", { className: "ns-field" },
                h("label", { className: "ns-field-label", htmlFor: "ns-volume-order" }, t("field.volumeOrder")),
                h("input", {
                  id: "ns-volume-order", className: "ns-input", type: "number", value: nextVolumeOrder,
                  readOnly: true, "aria-readonly": "true",
                }),
                h("span", { className: "ns-field-hint" }, t("field.volumeOrderHint")))
            : null,
          h("div", { className: "ns-field", style: volumeDialog.kind === "create" ? { marginTop: "12px" } : null },
            h("label", { className: "ns-field-label", htmlFor: "ns-volume-name" }, t("chapters.volumeNameLabel")),
            h("input", {
              id: "ns-volume-name", className: "ns-input", type: "text", maxLength: 120, value: volumeName,
              placeholder: t("chapters.volumeNamePlaceholder"), disabled: volumeBusy, "data-autofocus": "true",
              onChange: event => setVolumeName(event.target.value),
              onKeyDown: event => { if (event.key === "Enter") { event.preventDefault(); void submitVolume(); } },
            })))) : null);
    }

    function ExportPage({ t, data, book, notify, downloadExport, downloadBookExport, onGoChapters }) {
      const chapters = data.chapters.filter(item => item.bookId === book.id && !item.archived)
        .slice().sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      const ready = chapters.map(chapter => {
        const content = String(chapter.proseContent || "");
        return content.trim() ? { chapter, content } : null;
      }).filter(Boolean);
      const readyIds = ready.map(item => item.chapter.id);
      const [selected, setSelected] = useState(() => new Set(readyIds));
      const [format, setFormat] = useState("docx");
      const [pending, setPending] = useState(null);
      const [error, setError] = useState("");
      const selectedReady = ready.filter(item => selected.has(item.chapter.id));
      const totalWords = selectedReady.reduce((sum, item) => sum + countChars(item.content), 0);
      const formatOptions = [
        { value: "pdf", icon: "export", titleKey: "export.pdfTitle", descKey: "export.pdfDesc" },
        { value: "docx", icon: "chapters", titleKey: "export.wordTitle", descKey: "export.wordDesc" },
        { value: "md", icon: "edit", titleKey: "export.markdownTitle", descKey: "export.markdownDesc" },
      ];

      function toggle(id) {
        setSelected(previous => {
          const next = new Set(previous);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      }

      async function exportChosen() {
        if (pending) return;
        if (selectedReady.length === 0) {
          setError(t("export.nothingSelected"));
          return;
        }
        const target = format;
        setPending("chapters:" + target);
        setError("");
        try {
          const result = await downloadExport(selectedReady.map(item => item.chapter.id), target);
          if (result.skipped > 0) notify(t("toast.exportPartial", { count: result.count, skipped: result.skipped }), "success");
          else notify(t("toast.exported", { count: result.count, format: exportFormatName(target) }), "success");
        } catch (failure) {
          setError(errorText(t, failure));
          notify(errorText(t, failure), "error");
        } finally {
          setPending(null);
        }
      }

      async function exportWholeBook() {
        if (pending) return;
        const target = format;
        setPending("book:" + target);
        setError("");
        try {
          const result = await downloadBookExport(target);
          notify(t("toast.bookExported", { count: result.count, format: exportFormatName(target) }), "success");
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
        h("div", { className: "ns-export-grid" },
          h("section", { className: "ns-card ns-export-section" },
            h("div", { className: "ns-section-head" },
              h("div", null, h("h3", { className: "ns-section-title" }, t("export.selectTitle")))),
            ready.length === 0
              ? h(EmptyState, {
                  icon: "export", title: t("export.noContentTitle"), desc: t("export.noContentDesc"),
                  action: h(Button, { tone: "primary", icon: "arrowRight", onClick: onGoChapters }, t("export.goChapters")),
                })
              : h(React.Fragment, null,
                  h("div", { className: "ns-export-toolbar" },
                    h("div", { className: "ns-toolbar-group" },
                      h(Button, { size: "sm", tone: "ghost", icon: "check", onClick: () => setSelected(new Set(readyIds)) }, t("export.selectAll")),
                      h(Button, { size: "sm", tone: "ghost", icon: "close", onClick: () => setSelected(new Set()) }, t("export.clear"))),
                    h("span", { className: "ns-export-total" }, t("export.ready", { count: selectedReady.length, words: totalWords.toLocaleString() }))),
                  h("div", { className: "ns-chapter-check-list" },
                    chapters.map(chapter => {
                      const content = String(chapter.proseContent || "");
                      const disabled = !content.trim();
                      const checked = !disabled && selected.has(chapter.id);
                      return h("label", { key: chapter.id, className: "ns-chapter-check" + (disabled ? " ns-chapter-check-disabled" : "") },
                        h("input", {
                          type: "checkbox", checked, disabled: !!disabled,
                          onChange: () => toggle(chapter.id),
                        }),
                        h("span", { className: "ns-chapter-check-body" },
                          h("span", { className: "ns-chapter-check-title" }, t("chapters.numberTitle", { n: chapter.order, title: chapter.title })),
                          h("span", { className: "ns-chapter-check-meta" },
                            content.trim() ? t("common.words", { count: countChars(content) }) : t("export.noProse"))));
                    })))),
          h("section", { className: "ns-card ns-export-section" },
            h("h3", { className: "ns-section-title" }, t("export.formatTitle")),
            h("div", { className: "ns-format-grid", role: "group", "aria-label": t("export.formatTitle") },
              formatOptions.map(option => h("button", {
                key: option.value, type: "button", className: "ns-format-card",
                "aria-pressed": format === option.value, disabled: !!pending,
                onClick: () => setFormat(option.value),
              },
                h("span", { className: "ns-format-icon" }, h(Icon, { name: option.icon, size: 19 })),
                h("div", { className: "ns-format-copy" },
                  h("h4", { className: "ns-format-title" }, t(option.titleKey)),
                  h("p", { className: "ns-format-desc" }, t(option.descKey)))))),
            h("div", { className: "ns-export-actions" },
              h("div", { className: "ns-export-action-block" },
                h("div", { className: "ns-export-action-copy" },
                  h("h4", { className: "ns-format-title" }, t("export.bookTitle")),
                  h("p", { className: "ns-format-desc" }, t("export.bookDesc"))),
                h(Button, {
                  tone: "primary", icon: "export", disabled: !!pending,
                  onClick: () => void exportWholeBook(),
                }, pending && pending.startsWith("book:") ? t("chapters.exporting") : t("export.bookAction"))),
              h("div", { className: "ns-export-action-block" },
                h("div", { className: "ns-export-action-copy" },
                  h("h4", { className: "ns-format-title" }, t("export.selectedAction")),
                  h("p", { className: "ns-format-desc" }, t("export.selectedDesc"))),
                h(Button, {
                  tone: "primary", icon: "download", disabled: !!pending || selectedReady.length === 0,
                  onClick: () => void exportChosen(),
                }, pending && pending.startsWith("chapters:") ? t("chapters.exporting") : t("export.selectedAction")))),
            error ? h("p", { className: "ns-inline-error", role: "alert" }, error) : null,
            h("p", { className: "ns-export-note" }, h(Icon, { name: "lock", size: 14 }), t("export.note")))));
    }

    function BookDeleteModal({ t, data, book, closing = false, onClose, onDeleted }) {
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState("");
      const chapterCount = data.chapters.filter(item => item.bookId === book.id).length;
      const blocked = chapterCount > 0;

      function close() {
        if (!busy) onClose();
      }

      async function confirmDelete() {
        if (busy || blocked) return;
        setBusy(true);
        setError("");
        try {
          await apiRequest("/books/" + encodeURIComponent(book.id) + "/delete", { method: "POST", body: {} });
          onDeleted(book);
        } catch (failure) {
          setBusy(false);
          setError(errorText(t, failure));
        }
      }

      return h(Modal, {
        title: blocked ? t("books.deleteBlockedTitle") : t("books.deleteTitle"),
        icon: "trash", t, narrow: true, busy, closing, onClose: close,
        footer: blocked ? [
          h(Button, { key: "close", tone: "primary", onClick: close, "data-autofocus": "true" }, t("books.deleteBlockedAction")),
        ] : [
          h(Button, { key: "cancel", tone: "ghost", onClick: close, disabled: busy, "data-autofocus": "true" }, t("common.cancel")),
          h(Button, {
            key: "delete", tone: "danger", onClick: () => void confirmDelete(), disabled: busy,
          }, busy ? t("common.saving") : t("books.deleteAction")),
        ],
      },
        h("p", { className: "ns-modal-body-copy" },
          t(blocked ? "books.deleteBlocked" : "books.deleteConfirm", { title: book.title, count: chapterCount })),
        error ? h("p", { className: "ns-inline-error", role: "alert" }, error) : null);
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
      const [bookId, setBookId] = useState("");
      const [page, setPage] = useState("books");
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
          if (bookId) setBookId("");
          if (page !== "books") setPage("books");
          return;
        }
        if (bookId && !data.books.some(book => book.id === bookId)) {
          setBookId("");
          if (page !== "books") setPage("books");
        }
      }, [data, bookId, page]);

      const currentBook = data ? data.books.find(book => book.id === bookId) || null : null;
      const modelList = models.models || [];
      const selectedModel = useMemo(() => {
        const parsed = parseModelToken(choiceToken);
        if (parsed && modelList.some(item => item.provider === parsed.provider && item.model === parsed.model)) return parsed;
        if (models.default && modelList.some(item => item.provider === models.default.provider && item.model === models.default.model)) return models.default;
        return null;
      }, [choiceToken, models, modelList]);

      const chooseModel = useCallback(model => {
        if (!model) return;
        const token = modelToken(model);
        setChoiceToken(token);
        storageSet(MODEL_KEY, token);
      }, []);

      useEffect(() => {
        if (!models.available || !selectedModel) return;
        const token = modelToken(selectedModel);
        if (token !== choiceToken) {
          setChoiceToken(token);
          storageSet(MODEL_KEY, token);
        }
      }, [models.available, selectedModel, choiceToken]);

      const activePage = currentBook ? page : "books";

      useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }, [activePage, currentBook ? currentBook.id : ""]);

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
        setPage("overview");
        setJump(null);
      }

      function goTo(next) {
        if (next === "books") {
          setBookId("");
          setPage("books");
          setJump(null);
          return;
        }
        if (!currentBook || !BOOK_ROUTES.has(next)) return;
        setPage(next);
        setJump(null);
      }

      function openChapter(chapterId) {
        if (!currentBook) return;
        setJump({ chapterId, nonce: Date.now() });
        setPage("chapters");
      }

      function openModal(type, record = null, defaults = null) {
        if (modalCloseTimerRef.current) {
          window.clearTimeout(modalCloseTimerRef.current);
          modalCloseTimerRef.current = null;
        }
        setModalClosing(false);
        setModal({ type, record, defaults });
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

      async function handleSaved(kind, record, isNew, context = null) {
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
          setPage("overview");
        } else if (kind === "chapter" && isNew) {
          setData(previous => previous ? withInsertedChapter(previous, record.bookId, record, context ? context.insertAfterChapterId : null) : previous);
          setJump({ chapterId: record.id, nonce: Date.now() });
          setPage("chapters");
        }
        notifyNotice(t(isNew ? "toast.created" : "toast.saved"), "success");
        await refresh();
      }

      function handleBookDeleted(book) {
        if (modalCloseTimerRef.current) {
          window.clearTimeout(modalCloseTimerRef.current);
          modalCloseTimerRef.current = null;
        }
        setModalClosing(false);
        setModal(null);
        dataSeqRef.current += 1;
        setData(previous => {
          if (!previous) return previous;
          const owned = list => (Array.isArray(list) ? list : []).filter(item => item.bookId !== book.id);
          return {
            ...previous,
            books: previous.books.filter(item => item.id !== book.id),
            chapters: owned(previous.chapters),
            chapterVersions: owned(previous.chapterVersions),
            outlineVersions: owned(previous.outlineVersions),
            volumes: owned(previous.volumes),
            characters: owned(previous.characters),
            relationships: owned(previous.relationships),
            storylines: owned(previous.storylines),
            worldEntries: owned(previous.worldEntries),
          };
        });
        if (bookId === book.id) {
          setBookId("");
          setPage("books");
          setJump(null);
        }
        notify(t("books.deleted", { title: book.title }), "success");
        void refresh(true);
      }

      async function startGeneration(chapterId, params) {
        const existing = GENERATION_JOBS.get(chapterId);
        if (existing && existing.running) return;
        const job = { chapterId, startedAt: Date.now(), running: true, error: "", request: { ...params } };
        GENERATION_JOBS.set(chapterId, job);
        notifyGenerationListeners();
        try {
          const body = {
            provider: params.provider, model: params.model, focus: params.focus, targetWords: params.targetWords,
            referenceVersionId: params.referenceVersionId || null, taskMode: params.taskMode || "generate",
          };
          const result = await apiRequest("/chapters/" + encodeURIComponent(chapterId) + "/generate-content", { method: "POST", body });
          if (result && result.formatError) {
            if (GENERATION_JOBS.get(chapterId) === job) {
              job.running = false;
              job.error = result.formatError.message;
              job.formatError = result.formatError;
              job.rawContent = result.rawContent;
              notifyGenerationListeners();
            }
            notify(result.formatError.message, "error");
            return result;
          }
          await refresh();
          notifyDataChanged();
          notifyNotice(t("toast.generatedProse"), "success");
          if (GENERATION_JOBS.get(chapterId) === job) {
            GENERATION_JOBS.delete(chapterId);
            notifyGenerationListeners();
          }
          return result;
        } catch (error) {
          const message = errorText(t, error);
          if (GENERATION_JOBS.get(chapterId) === job) {
            job.running = false;
            job.error = message;
            notifyGenerationListeners();
          }
          notify(message, "error");
          return null;
        }
      }

      function dismissGenerationError(chapterId) {
        const job = GENERATION_JOBS.get(chapterId);
        if (!job || job.running) return;
        GENERATION_JOBS.delete(chapterId);
        notifyGenerationListeners();
      }

      async function downloadExport(chapterIds, format) {
        if (!currentBook) throw Object.assign(new Error("No current book"), { code: "not_found" });
        return downloadFromApi("/export", {
          method: "POST",
          body: { bookId: currentBook.id, chapterIds, format },
        });
      }

      async function downloadBookExport(format) {
        if (!currentBook) throw Object.assign(new Error("No current book"), { code: "not_found" });
        return downloadFromApi("/export-book", {
          method: "POST",
          body: { bookId: currentBook.id, format },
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

      const generationJobs = {};
      for (const [chapterId, job] of GENERATION_JOBS) generationJobs[chapterId] = { ...job };
      const shelfChrome = activePage === "books" || !currentBook;

      let content = null;
      if (activePage === "books" || !currentBook) {
        content = h(BookShelf, {
          t, data,
          onSelect: selectBook, onNewBook: () => openModal("book"), onEdit: book => openModal("book", book),
          onDelete: book => openModal("book-delete", book),
        });
      } else if (activePage === "overview") {
        content = h(Dashboard, {
          t, data, book: currentBook, locale,
          onNavigate: goTo, onEditBook: () => openModal("book", currentBook),
          onOpenChapter: openChapter,
        });
      } else if (activePage === "characters") {
        content = h(People, {
          key: "characters-" + currentBook.id, t, data, book: currentBook,
          onAddCharacter: () => openModal("character"), onEditCharacter: person => openModal("character", person),
          onAddRelationship: () => openModal("relationship"), onEditRelationship: relation => openModal("relationship", relation),
        });
      } else if (activePage === "storylines") {
        content = h(Storylines, {
          key: "storylines-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("storyline"), onEdit: line => openModal("storyline", line),
        });
      } else if (activePage === "world") {
        content = h(WorldBible, {
          key: "world-" + currentBook.id, t, data, book: currentBook,
          onAdd: () => openModal("world"), onEdit: entry => openModal("world", entry),
        });
      } else if (activePage === "chapters") {
        content = h(Chapters, {
          key: "chapters-" + currentBook.id, t, data, book: currentBook, locale,
          models, modelsLoading, chosenModel: selectedModel, onChooseModel: chooseModel,
          onAddChapter: volumeId => openModal("chapter", null, volumeId ? { volumeId } : null), onEditChapter: chapter => openModal("chapter", chapter),
          refresh, notify, downloadExport, jump, onJumpConsumed: () => setJump(null),
          generationJobs, onGenerate: startGeneration, onDismissGenerationError: dismissGenerationError,
        });
      } else if (activePage === "export") {
        content = h(ExportPage, {
          key: "export-" + currentBook.id, t, data, book: currentBook,
          notify, downloadExport, downloadBookExport, onGoChapters: () => goTo("chapters"),
        });
      }

      return h("div", { className: rootClass, ...themeAttr },
        h("style", null, CSS),
        h("div", { className: "ns-app" },
          h("header", { className: "ns-chrome", "data-window-drag": "true" },
            h("div", { className: "ns-chrome-inner" },
              h("div", { className: "ns-topline" },
                !shelfChrome ? h(BookBreadcrumb, {
                  t, book: currentBook, page: activePage,
                  onShelf: () => goTo("books"), onOverview: () => goTo("overview"),
                }) : h("div", { className: "ns-brand" },
                    h("span", { className: "ns-brand-mark", "aria-hidden": "true" }, h(Icon, { name: "mark", size: 22 })),
                    h("div", { className: "ns-brand-text" },
                      h("h1", { className: "ns-brand-title" }, t("app.title")),
                      h("span", { className: "ns-brand-tagline" }, t("app.tagline")))),
                h("div", { className: "ns-top-controls ns-top-controls-compact" },
                  h("div", { className: "ns-theme-switch", role: "group", "aria-label": t("theme.aria") },
                    themeButtons.map(option => h("button", {
                      key: option.value, type: "button", className: "ns-theme-option", "aria-pressed": theme === option.value,
                      onClick: () => changeTheme(option.value),
                    }, t(option.key)))),
                  h(Button, {
                    size: "sm", icon: "history", className: "ns-refresh-compact",
                    onClick: () => refresh(), title: t("common.refreshHint"),
                  }, t("common.refresh")))))),
          h("div", { className: "ns-scroll" + (currentBook && activePage === "chapters" ? " ns-scroll-chapter" : ""), ref: scrollRef },
            h("main", { className: "ns-content" },
              h("div", { key: (currentBook ? currentBook.id : "shelf") + ":" + activePage, className: "ns-page-transition" },
                content)))),
        modal && modal.type === "book-delete"
          ? h(BookDeleteModal, {
              key: "book-delete-" + modal.record.id,
              t, data, book: modal.record, closing: modalClosing, onClose: closeModalAnimated, onDeleted: handleBookDeleted,
            })
          : modal && modal.type === "chapter"
            ? h(ChapterModal, {
                key: "chapter:" + (modal.record ? modal.record.id : "new:" + JSON.stringify(modal.defaults || {})),
                t, modal, data, book: currentBook, closing: modalClosing, onClose: closeModalAnimated, onSaved: handleSaved,
              })
          : modal
            ? h(EntityModal, {
                key: modal.type + "-" + (modal.record ? modal.record.id : "new:" + JSON.stringify(modal.defaults || {})),
                t, modal, data, book: currentBook, closing: modalClosing, onClose: closeModalAnimated, onSaved: handleSaved,
              })
            : null,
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
