import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { rule } from './proof.mjs'
import { trace } from './river.mjs'
import { render } from './sheet.mjs'

// Run both receipt checks before reading a single board. A failed replay
// invalidates the comparison, even when only one mode gates the build.
export function review(paths, gate, folder) {
  if (!paths.length || !['drainage', 'scenery'].includes(gate)) {
    throw Error('Usage: node review.mjs [--html] drainage|scenery board.txt [more.txt ...]')
  }
  const policies = ['drainage', 'scenery'].map(mode => rule(mode, folder))
  const boards = paths.map((file, i) => {
    const id = i + 1
    const name = basename(file)
    let sha256
    try {
      const bytes = readFileSync(file)
      sha256 = createHash('sha256').update(bytes).digest('hex')
      const text = new TextDecoder('utf-8', { fatal:true }).decode(bytes)
      const results = policies.map(p => trace(text, p.coverage))
      const decisions = Object.fromEntries(policies.map((p, k) => [p.mode, results[k].pass]))
      const { wet, path, loops } = results[0]
      return { id, name, sha256, decisions, wet, path, loops }
    } catch (e) {
      const error = e.code === 'ERR_ENCODING_INVALID_ENCODED_DATA' ? 'Invalid UTF-8'
        : e.code ? 'Cannot read board (' + e.code + ')' : e.message
      return { id, name, sha256, error }
    }
  })
  const invalid = boards.filter(b => b.error).length
  const failed = boards.filter(b => b.decisions?.[gate] === false).length
  const changed = boards.filter(b => b.decisions && b.decisions.drainage !== b.decisions.scenery).length
  return {
    version:'rill-review-v1', gate, policies, boards,
    summary:{ total:boards.length, invalid, failed, changed, passed:boards.length-invalid-failed },
    exitCode:invalid ? 2 : failed ? 1 : 0
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2)
    const html = args[0] === '--html'
    if (html) args.shift()
    const [gate, ...paths] = args
    const report = review(paths, gate)
    process.stdout.write((html ? render(report) : JSON.stringify(report, null, 2)) + '\n')
    process.exitCode = report.exitCode
  } catch (error) {
    console.error('Review aborted:', error.message)
    process.exitCode = 2
  }
}
