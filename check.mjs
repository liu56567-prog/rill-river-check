import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { rule } from './proof.mjs'
import { trace } from './river.mjs'
try {
  const [mode,file,folder]=process.argv.slice(2)
  if(!file) throw Error('node check.mjs drainage|scenery board.txt [evidence-dir]')
  const policy=rule(mode,folder)
  const board=readFileSync(file)
  const boardSha256=createHash('sha256').update(board).digest('hex')
  const result=trace(board.toString('utf8'),policy.coverage)
  console.log(JSON.stringify({policy,boardSha256,result},null,2))
  if(!result.pass) process.exitCode=1
} catch (error) {
  console.error(error.message)
  process.exitCode=2
}
