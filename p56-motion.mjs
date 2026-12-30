import {chromium} from 'playwright'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const dir='artifacts/p56/',size={width:1280,height:720}
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const events=[],errors=[],path=dir+'hanh-trinh.webm'
let frames=0
try{
 const p=await browser.newPage({viewport:size})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
 await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 const press=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 const wait=ms=>p.waitForTimeout(ms)
 const mark=async name=>{
  const detail=await p.evaluate(()=>{
   const {phase,renderer}=window.__THREE_GAME_DIAGNOSTICS__
   return {time:Math.round(performance.now()),phase,...renderer}
  })
  const data=await p.screenshot({path:dir+name+'.jpg',quality:94})
  const sample=await sharp(data).extract({left:60,top:96,width:795,height:490}).png().toBuffer()
  const {channels}=await sharp(sample).stats()
  const contrast=channels.map(c=>Math.round(c.stdev))
  assert(Math.max(...contrast)>20)
  assert.equal(detail.phase,'menu')
  events.push({name,frames,...detail,contrast})
  return detail
 }
 // Begin on the actual title scene. renderer.info.memory includes the
 // portal's retained harbour assets, even while the map is on screen.
 await p.goto(process.env.TMQ_URL||'http://127.0.0.1:5186/')
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.renderer.calls>5)
 await press('map')
 await p.locator('.map-pin').first().waitFor()
 await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.renderer.calls>5)
 // The short lightning strike at t=2.4 is drawn on demand. Let Three
 // upload it once before comparing the GPU counts of two round trips.
 const baseline=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer)
 await wait(5200)
 const warm=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer)
 console.log({baseline,warm})
 await p.screencast.start({path,size,onFrame:()=>frames++})
 const initial=await mark('overview')
 await wait(720)
 for(const [i,name] of ['mountain','coast','grove','heaven','abyss'].entries()){
  await press('region-'+i)
  await p.mouse.move(1180,93)
  await wait(1670)
  await mark(name)
  await wait(530)
 }
 await press('atlas-wide')
 await wait(1610)
 const end=await mark('returned')
 await p.screencast.stop()
 assert.equal(end.textures,initial.textures)
 assert.equal(end.geometries,initial.geometries)
 await p.locator('[data-a=region-0] .landmark').click()
 await wait(310)
 await press('region-4')
 await wait(340)
 await press('region-2')
 await wait(1440)
 assert.equal(await p.locator('.map-info h3').innerText(),'U Minh Cốc')
 await press('home')
 await press('map')
 assert.equal(await p.locator('.atlas-close').count(),0)
 await wait(650)
 const after=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer)
 console.log({initial,end,after})
 assert(after.calls<=initial.calls+1)
 assert.equal(after.geometries,initial.geometries)
 assert.equal(after.textures,initial.textures)
}finally{await browser.close()}
const bytes=statSync(path).size
writeFileSync(dir+'motion.json',JSON.stringify({size,frames,bytes,events,errors},null,2))
assert.deepEqual(errors,[])
assert(frames>48&&bytes>20000)
console.log({frames,bytes,elapsed:(events.at(-1).time-events[0].time)/1000})
