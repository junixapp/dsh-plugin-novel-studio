/** Build a standards-based .docx without external document libraries. */
import { createZip } from './zip.js'

export function xmlEscape(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/gu, '')
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&apos;')
}

function paragraph(text, style, options = {}) {
  const pPr = [`<w:pStyle w:val="${style}"/>`]
  if (options.pageBreakBefore) pPr.push('<w:pageBreakBefore/>')
  if (options.keepNext) pPr.push('<w:keepNext/>')
  if (options.alignment) pPr.push(`<w:jc w:val="${options.alignment}"/>`)
  const content = text === '' ? '' : `<w:r><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${content}</w:p>`
}

function documentXml(book, chapters, when) {
  const parts = []
  parts.push(paragraph(book.title, 'Title', { alignment: 'center' }))
  if (book.author) parts.push(paragraph(book.author, 'Subtitle', { alignment: 'center' }))
  const totalWords = chapters.reduce((sum, item) => sum + item.wordCount, 0)
  parts.push(paragraph(`共 ${chapters.length} 章 · ${totalWords.toLocaleString('zh-CN')} 字`, 'Subtitle', { alignment: 'center' }))
  parts.push(paragraph(`由小说工坊导出 · ${when.toISOString().slice(0, 10)}`, 'Meta', { alignment: 'center' }))
  parts.push('<w:p><w:pPr><w:pStyle w:val="Normal"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>')
  chapters.forEach((item, index) => {
    const heading = item.order > 0 ? `第 ${item.order} 章　${item.title}` : item.title
    parts.push(paragraph(heading, 'Heading1', {
      keepNext: true,
      pageBreakBefore: index > 0 && !parts.at(-1)?.includes('w:type="page"'),
    }))
    const lines = String(item.content).replace(/\r\n?/gu, '\n').split('\n')
    for (const rawLine of lines) {
      const line = rawLine.replace(/\t/gu, '  ').replace(/ +$/u, '')
      parts.push(paragraph(line, 'BodyText'))
    }
  })
  const sectPr = [
    '<w:sectPr>',
    '<w:pgSz w:w="11906" w:h="16838"/>',
    '<w:pgMar w:top="1440" w:right="1701" w:bottom="1440" w:left="1701" w:header="851" w:footer="992" w:gutter="0"/>',
    '<w:cols w:space="720"/>',
    '<w:docGrid w:linePitch="312"/>',
    '</w:sectPr>',
  ].join('')
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    `<w:body>${parts.join('')}${sectPr}</w:body>`,
    '</w:document>',
  ].join('')
}

function sectionsXml(book, sections) {
  const parts = [paragraph(book.title, 'Heading1', { keepNext: true })]
  if (book.author) parts.push(paragraph(book.author, 'Subtitle'))
  for (const section of sections) {
    if (section.heading) {
      const style = section.level === 3 ? 'Heading3' : section.level === 2 ? 'Heading2' : 'Heading1'
      parts.push(paragraph(section.heading, style, { keepNext: true }))
    }
    const content = String(section.content ?? '').replace(/\r\n?/gu, '\n')
    if (!content) continue
    for (const rawLine of content.split('\n')) {
      const line = rawLine.replace(/\t/gu, '  ').replace(/ +$/u, '')
      parts.push(paragraph(line, 'BodyText'))
    }
  }
  const sectPr = [
    '<w:sectPr>',
    '<w:pgSz w:w="11906" w:h="16838"/>',
    '<w:pgMar w:top="1440" w:right="1701" w:bottom="1440" w:left="1701" w:header="851" w:footer="992" w:gutter="0"/>',
    '<w:cols w:space="720"/>',
    '<w:docGrid w:linePitch="312"/>',
    '</w:sectPr>',
  ].join('')
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    `<w:body>${parts.join('')}${sectPr}</w:body>`,
    '</w:document>',
  ].join('')
}

function stylesXml() {
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
    '<w:docDefaults><w:rPrDefault><w:rPr>',
    '<w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="SimSun" w:cs="SimSun"/>',
    '<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:eastAsia="zh-CN"/>',
    '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>',
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>',
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>',
    '<w:pPr><w:jc w:val="center"/><w:spacing w:before="2400" w:after="360" w:line="276" w:lineRule="auto"/></w:pPr>',
    '<w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="Songti SC" w:cs="Songti SC"/><w:b/><w:sz w:val="52"/><w:szCs w:val="52"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>',
    '<w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="120" w:line="300" w:lineRule="auto"/></w:pPr>',
    '<w:rPr><w:color w:val="595959"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Meta"><w:name w:val="Meta"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>',
    '<w:pPr><w:jc w:val="center"/><w:spacing w:before="480" w:after="120" w:line="240" w:lineRule="auto"/></w:pPr>',
    '<w:rPr><w:color w:val="7F7F7F"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="BodyText"/><w:qFormat/>',
    '<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="240" w:after="360" w:line="300" w:lineRule="auto"/><w:outlineLvl w:val="0"/></w:pPr>',
    '<w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="Songti SC" w:cs="Songti SC"/><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="BodyText"/><w:qFormat/>',
    '<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="220" w:after="160" w:line="300" w:lineRule="auto"/><w:outlineLvl w:val="1"/></w:pPr>',
    '<w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="Songti SC" w:cs="Songti SC"/><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="BodyText"/><w:qFormat/>',
    '<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="180" w:after="120" w:line="296" w:lineRule="auto"/><w:outlineLvl w:val="2"/></w:pPr>',
    '<w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="Songti SC" w:cs="Songti SC"/><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="BodyText"><w:name w:val="Body Text"/><w:basedOn w:val="Normal"/><w:next w:val="BodyText"/><w:qFormat/>',
    '<w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:ind w:firstLine="480" w:firstLineChars="200"/><w:widowControl/></w:pPr>',
    '<w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:eastAsia="SimSun" w:cs="SimSun"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>',
    '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style>',
    '</w:styles>',
  ].join('')
}

/**
 * Create a Word document from ordered chapters.
 * @param {{title: string, author?: string, chapters: readonly {title: string, order: number, content: string, wordCount: number}[], when?: Date}} input
 * @returns {Buffer}
 */
export function createDocx(input) {
  const when = input.when instanceof Date ? input.when : new Date()
  const book = { title: input.title || '未命名作品', author: input.author || '' }
  const chapters = input.chapters.map(item => ({
    title: item.title,
    order: item.order,
    content: item.content,
    wordCount: item.wordCount ?? String(item.content).replace(/\s+/gu, '').length,
  }))
  const timestamp = `${when.toISOString().slice(0, 19)}Z`
  const contentTypes = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    '</Types>',
  ].join('')
  const rootRels = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>',
    '</Relationships>',
  ].join('')
  const documentRels = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    '</Relationships>',
  ].join('')
  const core = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    `<dc:title>${xmlEscape(book.title)}</dc:title>`,
    `<dc:creator>${xmlEscape(book.author || '小说工坊')}</dc:creator>`,
    '<cp:lastModifiedBy>Novel Studio</cp:lastModifiedBy>',
    `<dcterms:created xsi:type="dcterms:W3CDTF">${timestamp}</dcterms:created>`,
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${timestamp}</dcterms:modified>`,
    '</cp:coreProperties>',
  ].join('')
  const app = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">',
    '<Application>Novel Studio</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><Company></Company>',
    '<LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>1.0</AppVersion>',
    '</Properties>',
  ].join('')
  const settings = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
    '<w:zoom w:percent="100"/><w:defaultTabStop w:val="420"/><w:characterSpacingControl w:val="compressPunctuation"/>',
    '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>',
    '</w:settings>',
  ].join('')
  const contentTypesWithSettings = contentTypes.replace(
    '</Types>',
    '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>',
  )
  const documentRelsWithSettings = documentRels.replace(
    '</Relationships>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>',
  )
  const entries = [
    { name: '[Content_Types].xml', data: contentTypesWithSettings },
    { name: '_rels/.rels', data: rootRels },
    { name: 'docProps/core.xml', data: core },
    { name: 'docProps/app.xml', data: app },
    { name: 'word/document.xml', data: input.documentXml ?? documentXml(book, chapters, when) },
    { name: 'word/styles.xml', data: stylesXml() },
    { name: 'word/settings.xml', data: settings },
    { name: 'word/_rels/document.xml.rels', data: documentRelsWithSettings },
  ]
  return createZip(entries, when)
}

/**
 * Create a standalone Word document from heading/body sections.
 * @param {{title: string, author?: string, sections: readonly {heading?: string, level?: number, content?: string}[], when?: Date}} input
 * @returns {Buffer}
 */
export function createDocxDocument(input) {
  const when = input.when instanceof Date ? input.when : new Date()
  const book = { title: input.title || '未命名文档', author: input.author || '' }
  const sections = Array.isArray(input.sections) ? input.sections : []
  return createDocx({
    title: book.title,
    author: book.author,
    chapters: [],
    when,
    documentXml: sectionsXml(book, sections),
  })
}

export const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
