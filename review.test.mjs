import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { review } from './review.mjs'
import { render } from './sheet.mjs'
import { trace } from './river.mjs'

const board = name => fileURLToPath(new URL('./boards/'+name+'.txt',import.meta.url))
const files = ['eddy','run','islands'].map(board)
test('map crops dry margins while preserving source coordinates', () => {
  const level = '.. .. .. .. ..\n.. .. +E W- ..\n.. .. .. .. ..'
  const report = {gate:'scenery',policies:[],summary:{total:1,changed:0,passed:1,failed:0,invalid:0},
    boards:[{id:1,name:'inset.txt',sha256:'test',decisions:{scenery:true,drainage:true},...trace(level,'source')}]}
  const html=render(report)
  assert(html.includes('viewBox="90 42 108 60"'))
  assert(html.includes('r2c3 → r2c4'))
  assert(html.includes('1</b> board</span>'))
})
const exec = (...args) => spawnSync(process.execPath, [
  fileURLToPath(new URL('./review.mjs', import.meta.url)), ...args
], {encoding:'utf8',timeout:30000})

test('two boards change verdict without changing any board or receipt', () => {
  const a = review(files,'drainage')
  const b = review(files,'scenery')
  assert.deepEqual(a.boards,b.boards)
  assert.deepEqual(a.policies,b.policies)
  assert.deepEqual(a.summary,{total:3,invalid:0,failed:2,changed:2,passed:1})
  assert.deepEqual(b.summary,{total:3,invalid:0,failed:0,changed:2,passed:3})
  assert.equal(a.exitCode,1)
  assert.equal(b.exitCode,0)
  assert.deepEqual(a.boards[2].loops,[['r2c1','r2c2','r3c2','r3c1'],['r2c4','r2c5','r3c5','r3c4']])
  assert.equal(a.boards[2].path.length,5)
  assert.equal(a.boards[2].wet,13)
  const html = render(a)
  assert.equal(html,readFileSync(new URL('./sample.html',import.meta.url),'utf8').trimEnd())
  assert.equal(html.split('<polyline ').length-1,6)
  assert(!html.includes('<script'))
  assert(!html.includes(files[0]))
  for(const p of a.policies) assert(html.includes(p.bundle))
  a.boards[0].name='<img src=x onerror="bad">'
  assert(render(a).includes('&lt;img src=x onerror=&quot;bad&quot;&gt;'))
})

test('errors do not erase valid rows or leak local directories', () => {
  const missing = board('not-present')
  const wrong = fileURLToPath(new URL('./package.json',import.meta.url))
  const result = exec('drainage',files[0],missing,wrong,files[1])
  assert.equal(result.status,2)
  const data = JSON.parse(result.stdout)
  assert.deepEqual(data.summary,{total:4,invalid:2,failed:1,changed:1,passed:1})
  assert.equal(data.boards[1].error,'Cannot read board (ENOENT)')
  assert.match(data.boards[2].error,/Invalid tile/)
  assert.equal(data.boards[3].decisions.drainage,true)
  assert(!JSON.stringify(data).includes('node_modules'))
  assert(!data.boards[1].error.includes(missing))
})

test('CLI emits a full report on a failed gate, no report on missing inputs', () => {
  const failed=exec('--html','drainage',files[0])
  assert.equal(failed.status,1)
  assert.match(failed.stdout,/1 board changes verdict/)
  const passed=exec('scenery',files[0])
  assert.equal(passed.status,0)
  assert.equal(JSON.parse(passed.stdout).summary.changed,1)
  const empty=exec('drainage')
  assert.equal(empty.status,2)
  assert.equal(empty.stdout,'')
  assert.match(empty.stderr,/Usage:/)
  assert.throws(()=>review(files,'scenery',board('missing-folder')),/ENOENT/)
})
