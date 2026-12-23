// Build in a disposable home with separate publisher and receiver configs.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out = resolve(process.argv[2] || 'recapture')
mkdirSync(out)
const tmp = mkdtempSync(resolve('.capture-'))
const json = file => JSON.parse(readFileSync(file,'utf8'))
const put = (name,x) => writeFileSync(join(out,name),JSON.stringify(x,null,2)+'\n',{flag:'wx'})
const env = {HOME:tmp, USERPROFILE:tmp, PATH:process.env.PATH, SystemRoot:process.env.SystemRoot,
  APPDATA:tmp, LOCALAPPDATA:tmp, TMP:tmp,TEMP:tmp,LANG:'en_US.UTF-8'}
const mod = name => resolve('node_modules/@knolo',name,'bin',name==='cli'?'knolo.mjs':'knolo-'+name+'.mjs')
const run = (tool,...args) => execFileSync(process.execPath,[mod(tool),...args],{env,cwd:tmp,encoding:'utf8',timeout:20000,stdio:['ignore','pipe','inherit']}).trim()
const cli = (...args) => run('cli',...args)
const box = join(tmp,'box.config.json'), cfg=join(tmp,'read.json')
const image = join(out,'skills.v5'), policy=join(out,'policy.json')
async function queryBoth(){
  const server = spawn(process.execPath,[mod('mcp'),'--config',cfg],{cwd:tmp,env,stdio:['pipe','pipe','inherit']})
  const closed=once(server,'close')
  const lines=createInterface({input:server.stdout})[Symbol.asyncIterator]()
  const timeout=setTimeout(()=>server.kill(),30000)
  let seq=0
  const send = data=>server.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n')
  async function ask(method,params){
    send({id:++seq,method,params})
    while(true){
      const {value,done}=await lines.next()
      if(done) throw Error('MCP exited before reply')
      const msg=JSON.parse(value)
      if(msg.id!==seq) continue
      if(msg.error || msg.result?.isError) throw Error(value)
      return msg.result
    }
  }
  try{
    await ask('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'rill',version:'1.0.0'}})
    send({method:'notifications/initialized'})
    for(const mode of ['drainage','scenery']){
      const query=mode==='drainage'?'headwater drainage':'stillwater scenery'
      const result=await ask('tools/call',{name:'knolo_search',arguments:{query,imageIds:['skills']}})
      const {hits,receipts}=result.structuredContent
      assert(hits[0]?.excerpt.includes('RILL1 '+mode+' '),JSON.stringify(hits[0]))
      const receipt=join(out,mode+'.json')
      cli('receipt','export',receipts[0].receiptId,'--config',cfg,'--redact','--out',receipt)
      const verify=cli('receipt','verify',receipt,'--pack',image)
      const cite=cli('receipt','cite',receipt,'--pack',image)
      console.log(mode,verify.slice(0,240),cite.slice(0,130))
      writeFileSync(join(out,mode+'.verify.txt'),verify+'\n')
      writeFileSync(join(out,mode+'.cite.json'),cite+'\n')
    }
  } finally { server.stdin.end(); await closed; clearTimeout(timeout) }
}
try {
  mkdirSync(join(tmp,'empty'))
  cpSync('rules',join(tmp,'rules'),{recursive:true})
  run('box','init','--config',box,'--skills',join(tmp,'rules'),'--managed-skills',join(tmp,'empty'),'--agent','rill')
  run('box','build','--config',box)
  const built=join(tmp,'.knolo','box')
  const {sha256,stateRoot}=json(join(built,'pins.json')).scopes.skills
  const staged=join(tmp,'export')
  mkdirSync(staged)
  run('box','export','--config',box,'--out',staged,'--license','Apache-2.0')
  cpSync(join(staged,'skills.v5'), image)
  assert.equal(createHash('sha256').update(readFileSync(image)).digest('hex'),sha256)
  cpSync(join(built,'policy.json'),policy)
  put('pin.json',{sha256,stateRoot})
  cli('verify',image)
  mkdirSync(join(tmp,'audit'))
  cli('mount','add','sha256:'+sha256,'--path',image,'--policy',policy,'--config',cfg,'--id','skills','--agent','rill','--audit-dir',join(tmp,'audit'))
  await queryBoth()
} finally {rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:120})}
