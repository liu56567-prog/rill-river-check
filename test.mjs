import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rule } from './proof.mjs'
import { trace } from './river.mjs'

const board=name=>readFileSync(new URL('./boards/'+name+'.txt',import.meta.url),'utf8')
test('replay two receipts, then vary exactly one input per comparison',()=>{
  const a=rule('drainage'), b=rule('scenery')
  assert.notEqual(a.ruleObject,b.ruleObject)
  const eddy=trace(board('eddy'),a.coverage)
  assert.deepEqual(eddy,{pass:false,wet:6,path:['r1c1','r1c2'],loops:[['r2c1','r2c2','r3c2','r3c1']]})
  assert.deepEqual(trace(board('eddy'),b.coverage),{...eddy,pass:true})
  for(const p of [a,b]){
    const run=trace(board('run'),p.coverage)
    assert(run.pass)
    assert.equal(run.path.length,6)
    assert.deepEqual(run.loops,[])
  }
})
test('dry cells and multiple cycles',()=>{
  const route=trace('+E W- .. .. ..\nSE WS .. SE WS\nEN NW .. EN NW','all')
  assert.equal(route.wet,10)
  assert.deepEqual(route.loops.map(x=>x.length),[4,4])
  assert(!route.pass)
  assert(trace('.. +E W- ..','all').pass)
})
test('broken seams are invalid in either mode',()=>{
  for(const input of ['+E E-','+N W-','+E W- ..\n.. .. N-','+E W-\n+E W-','+E W-\n..','..','+-','+E WW W-','.. +E W- ..\n.. .. .. NS']){
    for(const coverage of ['source','all']) assert.throws(()=>trace(input,coverage),Error,input)
  }
})
test('independent enumeration of every fully wet 2 by 3 directed board',()=>{
  // For each directed spring/mouth pair, generate every bijection from the
  // five outgoing tiles to the five incoming ones. Filter by geometry alone.
  const cells=[0,1,2,3,4,5]
  const dir=(a,b)=>({1:'E','-1':'W',2:'S','-2':'N'})[b-a]
  const adjacent=(a,b)=>Math.abs((a>>1)-(b>>1))+Math.abs(a%2-b%2)===1
  let candidates=0,legal=0,connected=0
  for(const start of cells) for(const end of cells){
    if(start===end) continue
    const origins=cells.filter(x=>x!==end)
    const targets=cells.filter(x=>x!==start)
    function permute(i){
      if(i<5){
        for(let j=i;j<5;j++){
          ;[targets[i],targets[j]]=[targets[j],targets[i]]
          permute(i+1)
          ;[targets[i],targets[j]]=[targets[j],targets[i]]
        }
        return
      }
      candidates++
      if(!origins.every((v,k)=>adjacent(v,targets[k]))) return
      const next=new Map(origins.map((v,k)=>[v,targets[k]]))
      if(origins.some(v=>next.get(next.get(v))===v)) return
      legal++
      const prev=new Map(targets.map((v,k)=>[v,origins[k]]))
      const tiles=cells.map(v=>(v===start?'+':dir(v,prev.get(v)))+(v===end?'-':dir(v,next.get(v))))
      // Independent oracle: join endpoints as undirected sets.
      const labels=cells.slice()
      for(const [a,b] of next){
        const from=labels[b],to=labels[a]
        for(const v of cells) if(labels[v]===from) labels[v]=to
      }
      const all=new Set(labels).size===1
      if(all) connected++
      const text=[0,2,4].map(k=>tiles.slice(k,k+2).join(' ')).join('\n')
      assert.equal(trace(text,'all').pass,all,text)
      assert.equal(trace(text,'source').pass,true,text)
    }
    permute(0)
  }
  assert.deepEqual({candidates,legal,connected},{candidates:3600,legal:24,connected:16})
})
test('a complete and valid scenery receipt cannot stand in for drainage',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'rill-test-'))
  try {
    cpSync('evidence',tmp,{recursive:true})
    for(const suffix of ['.json','.cite.json','.verify.txt'])
      cpSync(join(tmp,'scenery'+suffix),join(tmp,'drainage'+suffix))
    assert.throws(()=>rule('drainage',tmp),/Wrong rule/)
    writeFileSync(join(tmp,'skills.v5'),'wrong pack')
    assert.throws(()=>rule('scenery',tmp),/Unexpected pack/)
  } finally {rmSync(tmp,{recursive:true,force:true})}
})
