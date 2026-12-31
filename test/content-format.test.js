import test from 'node:test'
import assert from 'node:assert/strict'
import { extractNovelBody } from '../lib/content-format.js'

test('extracts only the single novel_body block and ignores surrounding text', () => {
  const raw = [
    '以下是正文，请查收：',
    '```text',
    '<novel_body>',
    '第一段。',
    '',
    '第二段，保留  间距。',
    '</novel_body>',
    '```',
    '写作说明：这一段不应该进入正文。',
  ].join('\n')
  assert.deepEqual(extractNovelBody(raw), {
    ok: true,
    content: '第一段。\n\n第二段，保留  间距。',
  })
})

test('reports missing, multiple, unclosed, malformed, empty, and JSON-wrapped body blocks', () => {
  assert.deepEqual(extractNovelBody('只有正文，没有标签。'), {
    ok: false,
    reason: 'missing',
    message: '生成结果格式异常：未找到 <novel_body> 正文区块。',
  })
  assert.equal(extractNovelBody('<novel_body>一</novel_body><novel_body>二</novel_body>').reason, 'multiple')
  assert.equal(extractNovelBody('前言<novel_body>没有闭合').reason, 'unclosed')
  assert.equal(extractNovelBody('前言</novel_body>').reason, 'malformed')
  assert.equal(extractNovelBody('</novel_body>正文<novel_body>').reason, 'malformed')
  assert.equal(extractNovelBody('<novel_body>   \n </novel_body>').reason, 'empty')
  assert.equal(extractNovelBody(JSON.stringify({ content: '<novel_body>\n正文\n</novel_body>' })).reason, 'json')
  assert.equal(extractNovelBody('```json\n' + JSON.stringify({ content: '<novel_body>\n正文\n</novel_body>' }) + '\n```').reason, 'json')
  assert.equal(extractNovelBody(JSON.stringify('<novel_body>\n正文\n</novel_body>')).reason, 'json')
  assert.equal(extractNovelBody('<NOVEL_BODY>\n大小写标签\n</NOVEL_BODY>').content, '大小写标签')
})
