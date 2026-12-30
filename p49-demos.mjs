import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const rows=[],errors=[]
try{
 for(const [slug,zone] of Object.entries({'son-mon':'mountain','u-minh-coc':'grove','thien-tien-dai':'heaven','ma-vuc':'abyss','hai-long-quan':'coast'})){
  const p=await b.newPage({viewport:{width:1120,height:630}})
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  await p.routeWebSocket('**/*',()=>{})
  await p.goto('http://127.0.0.1:5173/?pass='+slug+'&preview=guardians')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.command.open,null,{timeout:16000})
  const start=await p.evaluate(()=>[window.__THREE_GAME_DIAGNOSTICS__.region,document.querySelectorAll('.spirits button').length])
  assert.deepEqual(start,[zone,5])
  await p.keyboard.press('1')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active?.strikes>0,null,{timeout:14000})
  const state=await p.evaluate(()=>{const d=window.__THREE_GAME_DIAGNOSTICS__;return {zone:d.region,phase:d.phase,id:d.command.active.id,target:d.command.active.target}})
  console.log(state)
  assert.equal(state.id,'dragon')
  rows.push(state)
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync('artifacts/p49/demos.json',JSON.stringify({rows,errors},null,2))
 await b.close()
}
