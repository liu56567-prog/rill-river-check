import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { openKnowledgeImageV5 } from '@knolo/core'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('.',import.meta.url))
const json=file=>JSON.parse(readFileSync(file,'utf8'))
const cli=join(root,'node_modules/@knolo/cli/bin/knolo.mjs')
export function rule(mode,folder=join(root,'evidence')){
  assert(['drainage','scenery'].includes(mode),'Choose drainage or scenery')
  const bundle=join(folder,mode+'.json'), image=join(folder,'skills.v5')
  const pin=json(join(folder,'pin.json'))
  const bytes=readFileSync(image)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),pin.sha256,'Unexpected pack')
  const replay=op=>JSON.parse(execFileSync(process.execPath,[cli,'receipt',op,bundle,'--pack',image],{encoding:'utf8',timeout:20000,stdio:['ignore','pipe','pipe']}))
  const verified=replay('verify'), citation=replay('cite')
  assert.equal(verified.ok,true)
  assert.equal(verified.decision,'allow')
  assert.equal(verified.stateRoot,pin.stateRoot)
  assert.equal(verified.byteSha256,pin.sha256)
  assert.deepEqual(verified,json(join(folder,mode+'.verify.txt')))
  assert.deepEqual(citation,json(join(folder,mode+'.cite.json')))
  const {receipt}=json(bundle)
  assert.deepEqual(json(bundle).policy,json(join(folder,'policy.json')),'Policy mismatch')
  const hits=receipt.queryResult.hits
  assert.equal(hits.length,1)
  const hit=hits[0]
  assert.equal(hit.kind,'chunk')
  assert.deepEqual(receipt.authorization.allowedHits,hits)
  const obj=openKnowledgeImageV5(bytes).getObject(hit.objectId)
  assert.equal(obj.meta.path,'rules/'+mode+'/SKILL.md','Wrong rule for this mode')
  assert.deepEqual(receipt.returned,[{objectId:hit.objectId,start:0,end:obj.bytes.length}])
  const chunk=new TextDecoder('utf-8',{fatal:true}).decode(obj.bytes)
  const source=readFileSync(join(root,obj.meta.path),'utf8').replaceAll('\r\n','\n').trimEnd()
  assert.equal(chunk.split('\n').slice(3).join('\n').trimEnd(),source,'Edited rule source')
  const rows=chunk.split('\n').filter(line=>line.startsWith('RILL1 '))
  assert.equal(rows.length,1)
  const spec=/^RILL1 (drainage|scenery) coverage=(all|source)$/.exec(rows[0])
  assert.equal(spec?.[1],mode)
  return {mode,coverage:spec[2],ruleObject:hit.objectId,bundle:citation.bundleSha256}
}
