// Exercise the production bundle via normal UI, then decode the recorded gallery.
import {preview} from 'vite'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p39',errors=[],buttons=[]
const site=await preview({build:{outDir:dir+'/dist'},preview:{host:'127.0.0.1',port:4273,open:false}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+' '+m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await p.goto(site.resolvedUrls.local[0])
 const click=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 await click('start')
 await click('next')
 await p.locator('#hud .command-toggle').waitFor({state:'visible'})
 await p.keyboard.press('c')
 await click('inspect-phoenix')
 assert.ok(await p.locator('[data-a="summon-phoenix"]').isDisabled())
 assert.equal(await p.evaluate(()=>typeof window.__THREE_GAME_TEST_HOOKS__),'undefined')
 await click('guardian-art')
 await p.waitForTimeout(690)
 const trigger=p.locator('.survival-trait')
 assert.equal(await trigger.getAttribute('aria-pressed'),'true')
 await p.screenshot({path:dir+'/production.png'})
 await p.locator('.survival-trait[aria-pressed="false"]').waitFor({timeout:8000})
 await p.setViewportSize({width:568,height:320})
 await p.emulateMedia({reducedMotion:'reduce'})
 for(const id of ['dragon','tiger','phoenix','turtle','immortal']){
  await click('inspect-'+id)
  await click('guardian-art')
  await p.waitForTimeout(260)
  const info=await trigger.evaluate(a=>{
   const r=a.getBoundingClientRect(),b=document.querySelector('.guardian-tools').getBoundingClientRect()
   return {height:r.height,width:r.width,overflow:a.scrollWidth-a.clientWidth,overlap:Math.max(0,r.bottom-b.y)*Math.max(0,r.right-b.x)}
  })
  buttons.push({id,...info})
  assert.equal(await trigger.getAttribute('aria-pressed'),'true')
  if(id==='immortal')await p.screenshot({path:dir+'/production-compact.png'})
  await click('guardian-art')
  assert.equal(await trigger.getAttribute('aria-pressed'),'false')
 }
 await click('command-close')
 await p.locator('#hud .command-toggle').waitFor({state:'visible'})
 console.log('Production',buttons)
 await p.setViewportSize({width:1280,height:720})
 await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+dir+'/index.html')
 await p.screenshot({path:dir+'/check.png'})
 assert.equal(await p.locator('video').count(),5)
 for(const section of await p.locator('main section').all()){
  const id=await section.getAttribute('id')
  for(const mode of [1,2,3,0]){
   const button=section.locator('button').nth(mode)
   await button.click()
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   const file=(mode%2?'mobile':'desktop')+'-'+id+(mode>=2?'-battle.png':'-art.png')
   assert.equal(await section.locator('img').getAttribute('src'),file)
   await section.locator('img').evaluate(img=>img.decode())
  }
 }
 await p.evaluate(()=>scrollTo(0,0))
 await p.setViewportSize({width:390,height:844})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1050,height:1000})
 const timings=JSON.parse(readFileSync(dir+'/motion/qa.json','utf8')).videos
 const durations=await p.evaluate(async timings=>{
  const original=[...document.querySelectorAll('video')]
  for(const element of document.body.children)element.style.display='none'
  document.body.style='padding:0;display:grid;grid-template-columns:repeat(3,350px);gap:2px 0;margin:0;width:1050px'
  const durations=[]
  for(const v of original){
   const shots=Array.from({length:3},()=>{
    const canvas=document.createElement('canvas')
    canvas.width=350;canvas.height=197;document.body.append(canvas);return canvas
   })
   v.loop=false;v.controls=false;v.preload='auto'
   const ending=()=>new Promise((resolve,reject)=>{v.onended=resolve;v.onerror=reject})
   let captured=0
   const id=v.src.split('/').at(-1).split('.')[0]
   const {states}=timings.find(row=>row.id===id)
   const first=states.find(s=>s.skillAt>=0)
   // MediaRecorder encodes a variable preroll before the first game tick.
   // Measure it from playback instead of assuming a fixed encoder latency.
   const measuring=ending()
   v.playbackRate=6
   await v.play()
   await measuring
   const offset=Math.max(0,v.currentTime-states.at(-1).ms/1000)
   v.currentTime=0
   v.playbackRate=1
   const times=[.58,first.ms/1000+(id==='phoenix'?.74:.56),states.at(-1).ms/1000-.26].map(t=>t+offset)
   const finished=ending()
   const sample=()=>{
    if(captured<3&&v.currentTime>=times[captured]){
     shots[captured++].getContext('2d').drawImage(v,0,0,350,197)
    }
    if(captured<3&&!v.ended)v.requestVideoFrameCallback(sample)
   }
   v.requestVideoFrameCallback(sample)
   await v.play()
   await finished
   durations.push([id,v.currentTime,captured])
  }
  return durations
 },timings)
 await p.screenshot({path:dir+'/motion/contact.png'})
 console.log(durations,errors)
 writeFileSync(dir+'/production.json',JSON.stringify({hooks:false,buttons,durations,errors},null,2)+'\n')
 assert.ok(durations.every(row=>row[2]===3))
 assert.deepEqual(errors,[])
 assert.ok(buttons.every(b=>b.height>=44&&b.overflow<=1&&b.overlap===0))
}finally{await browser.close();await site.close()}
