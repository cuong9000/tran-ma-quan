import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const dir='artifacts/p57/',size={width:1152,height:648}
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const events=[],errors=[],path=dir+'vuot-may.webm'
let frames=0
try{
 const p=await b.newPage({viewport:size})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1})))
 const press=k=>p.locator('[data-a="'+k+'"]:visible').first().click()
 const wait=ms=>p.waitForTimeout(ms)
 const state=()=>p.evaluate(()=>{
  const {phase,passage,run,simTime,renderer,wave}=window.__THREE_GAME_DIAGNOSTICS__
  return {phase,passage,run,simTime,wave,...renderer}
 })
 const sample=async name=>{
  const {phase,passage,run,simTime,calls,triangles,textures,geometries}=await state()
  const image=await p.screenshot({path:dir+name+'.jpg',quality:94})
  const pixels=await sharp(image).extract({left:100,top:95,width:950,height:365}).png().toBuffer()
  const {channels}=await sharp(pixels).stats()
  const contrast=channels.map(c=>Math.round(c.stdev))
  events.push({name,frames,phase,passage,seconds:run.seconds,simTime,calls,triangles,textures,geometries,contrast})
  assert(Math.max(...contrast)>16)
  return passage
 }
 const until=fn=>p.waitForFunction(fn)
 await p.goto((process.env.TMQ_URL||'http://127.0.0.1:5186/')+'?preview=map')
 await p.locator('.map-pin').first().waitFor()
 await until(()=>window.__THREE_GAME_DIAGNOSTICS__?.renderer.calls>5)
 // Record each sweep, with the selected gate, cloud cover and destination.
 await p.screencast.start({path,size,onFrame:()=>frames++})
 await wait(450)
 for(const [i,name] of [[1,'coast'],[0,'mountain'],[2,'grove'],[3,'heaven'],[4,'abyss']]){
  if(i!==1){
   await press('region-'+i)
   await wait(1090)
  }
  const before=await state()
  assert.equal(before.phase,'menu')
  await press('start')
  await p.mouse.move(8,330)
  await until(()=>window.__THREE_GAME_DIAGNOSTICS__.passage?.dolly>.45)
  if(i===1)await sample('approach')
  await until(()=>window.__THREE_GAME_DIAGNOSTICS__.passage?.veil>.28)
  if(i===1||i===2)await sample('clouds-'+name)
  await until(()=>window.__THREE_GAME_DIAGNOSTICS__.passage?.landing>.34)
  const field=await sample('arrival-'+name)
  assert.equal(field.zone,name)
  assert.equal(field.field,true)
  const during=await state()
  assert.equal(during.phase,'menu')
  assert.deepEqual(during.run,before.run)
  assert.equal(during.simTime,before.simTime)
  assert.equal(during.wave,before.wave)
  await p.locator('.preparation .cel-title').waitFor()
  assert.equal(await p.locator('canvas').first().getAttribute('data-region'),name)
  await wait(560)
  if(i===4){
   await press('next')
   await p.locator('#hud [data-a=pause]:visible').waitFor()
   await wait(890)
   await sample('battle')
   await wait(480)
  }else{
   await press('menu')
   await press('map')
  }
 }
 await p.screencast.stop()
}finally{await b.close()}
const bytes=statSync(path).size
writeFileSync(dir+'motion.json',JSON.stringify({size,frames,bytes,events,errors},null,2))
assert.deepEqual(errors,[])
assert(frames>80&&bytes>50000)
console.log({frames,bytes,events:events.length})
