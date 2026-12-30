/** Stable, transport-safe failures for Novel Studio. */
export class NovelStudioError extends Error {
  /**
   * @param {string} code machine-readable failure code
   * @param {string} message human-readable diagnostic
   * @param {number} [status] HTTP status for the browser API
   */
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'NovelStudioError'
    this.code = code
    this.status = status
  }
}

export const notFound = (what) => new NovelStudioError('not_found', `${what}不存在。`, 404)
export const invalid = (message) => new NovelStudioError('validation', message, 400)
export const conflict = (message) => new NovelStudioError('conflict', message, 409)
