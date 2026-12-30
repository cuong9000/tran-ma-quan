// Run against Vite. Capture the actual battle at fixed simulation intervals.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p48/',out=dir+'checks/casts/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],rows=[]

try{
 for(const [name,query] of [['tower','preview=volleys'],['ward','pass=son-mon&preview=flanks-right']]){
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(()=>{
   localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true}))
   const pause=()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    if(h&&window.__THREE_GAME_DIAGNOSTICS__)h.setPausedForScreenshot(true)
    else requestAnimationFrame(pause)
   }
   requestAnimationFrame(pause)
  })
  await p.goto('http://127.0.0.1:5173/?'+query)
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const view=(dt,yaw,pitch=-3)=>p.evaluate(({dt,yaw,pitch})=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   h.advanceForScreenshot(dt)
   const {effects,shots,seconds}=h.p42View({yaw,pitch})
   const d=window.__THREE_GAME_DIAGNOSTICS__
   return {t:seconds,region:d.region,site:d.defence.sites.map(s=>s?.art),effects,shots,renderer:d.renderer}
  },{dt,yaw,pitch})
  const first=await view(0,84)
  console.log(name,first.region,first.t,first.site)
  assert.equal(first.region,'mountain')
  const frames=[]
  const tower=name==='tower',aim=tower?78:-61
  const peak={}
  for(const dt of tower?[2.78]:[5,5,3.89])await view(dt,aim)
  for(let i=0;i<(tower?51:32);i++){
   const result=await view(1/30,aim)
   const {effects:e}=result
   rows.push({name,...result})
   for(const [id,n] of Object.entries(e))peak[id]=Math.max(peak[id]??0,n)
   const tiles=[]
   for(const yaw of tower?[aim,-aim]:[aim]){
    if(yaw!==aim)await view(0,yaw)
    const id=(yaw>0?'west':'east')+'-'+name+'-'+i
    const jpg=await p.screenshot({type:'jpeg',quality:94,path:out+id+'.jpg'})
    await sharp(jpg).resize(760).toFile(out+id+'-small.jpg')
    tiles.push(await sharp(jpg).resize(800,450).raw().toBuffer())
   }
   frames.push(Buffer.concat(tiles))
  }
  console.log(name,peak)
  if(tower)for(const art of ['arrow','thunder','flame','ice'])assert(peak['shot-'+art]>0,art)
  else assert.equal(peak['shot-blades'],6)
  assert(peak['plinth-sigils']>0&&peak['casting-glints']>0&&peak['casting-shards']>0)
  const height=name==='tower'?900:450
  await sharp(Buffer.concat(frames),{raw:{width:800,height:height*frames.length,channels:3,pageHeight:height}})
   .webp({quality:86,delay:88,loop:0}).toFile(dir+name+'-fire.webp')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'casts.json',JSON.stringify({rows,errors},null,2))
 console.log(errors)
 await browser.close()
}
