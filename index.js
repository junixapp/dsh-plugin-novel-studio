/** Novel Studio Host entry: opens the data domain and mounts its API and agent tool. */
import { studioSpec } from './lib/schema.js'
import { NovelStudioService } from './lib/service.js'
import { createNovelStudioHandler, NOVEL_STUDIO_PREFIX } from './lib/http.js'
import { registerNovelStudioTool } from './lib/tool.js'

export const name = 'novel-studio'
export const inject = ['storageDomain', 'webServer', 'tools']

/**
 * @param {any} ctx Cordis context
 * @param {{provider?: string, model?: string, generationTimeoutMs?: number}} [config]
 */
export async function apply(ctx, config = {}) {
  const domain = await ctx.storageDomain.open(studioSpec)
  let service
  let closed = false
  const cleanup = async () => {
    if (closed) return
    closed = true
    try {
      await service?.queue.drain()
    } finally {
      await domain.close()
    }
  }
  try {
    service = new NovelStudioService({
      domain,
      config,
      getLlm: () => ctx.get('llm'),
      getOfficeKit: () => ctx.get('officeKit'),
      getLogger: () => ctx.logger,
    })
    ctx.effect(() => cleanup, 'novel-studio: close storage domain')
    const handler = createNovelStudioHandler(service, { logger: ctx.logger })
    ctx.effect(() => ctx.webServer.register({
      kind: 'prefix',
      path: NOVEL_STUDIO_PREFIX,
      auth: 'required',
      handler,
    }), 'novel-studio: HTTP API')
    ctx.effect(() => registerNovelStudioTool(ctx, service), 'novel-studio: agent tool')
  } catch (error) {
    await cleanup()
    throw error
  }
}
