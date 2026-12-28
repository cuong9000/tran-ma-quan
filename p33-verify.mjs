// Verify the built game without dev hooks, then play back five recorded clips.
import {preview} from 'vite'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p37',errors=[]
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
 await p.waitForTimeout(700)
 await p.screenshot({path:dir+'/production.png'})
 await p.setViewportSize({width:568,height:320})
 await p.waitForTimeout(350)
 await p.screenshot({path:dir+'/production-compact.png'})
 assert.ok(await p.locator('main section').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
 await click('command-close')
 await p.locator('#hud .command-toggle').waitFor({state:'visible'})
 await p.setViewportSize({width:1280,height:720})
 console.log('Build, open, inspect, close OK')
 await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+dir+'/index.html')
 await p.screenshot({path:dir+'/check.png'})
 const count=await p.locator('video').count()
 assert.equal(count,5)
 for(const section of await p.locator('main section').all()){
  const id=await section.getAttribute('id')
  for(const mode of [0,2,1]){
   const button=section.locator('button').nth(mode)
   await button.click()
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   const file=(mode===0?'../p36/':'')+'desktop-'+id+(mode===2?'-skill.png':'-view.png')
   assert.equal(await section.locator('img').getAttribute('src'),file)
   await section.locator('img').evaluate(img=>img.decode())
  }
 }
 await p.evaluate(()=>scrollTo(0,0))
 await p.setViewportSize({width:390,height:844})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1050,height:1000})
 // Show three actual playback samples per clip for visual inspection.
 const timings=JSON.parse(readFileSync(dir+'/motion/qa.json','utf8')).results
 const durations=await p.evaluate(async timings=>{
  const original=[...document.querySelectorAll('video')]
  for(const element of document.body.children)element.style.display='none'
  document.body.style='padding:0;display:grid;grid-template-columns:repeat(3,350px);gap:2px 0'
  const durations=[]
  for(const v of original){
   const shots=[.23,.45,.90].map(()=>{const canvas=document.createElement('canvas')
    canvas.width=350;canvas.height=197;document.body.append(canvas);return canvas})
   v.loop=false;v.controls=false;v.preload='auto'
   const ending=()=>new Promise((resolve,reject)=>{v.onended=resolve;v.onerror=reject})
   let captured=0
   const id=v.src.split('/').at(-1).split('.')[0]
   const {states}=timings.find(row=>row.id===id)
   // MediaRecorder WebM has no declared duration. Decode to the end to
   // measure the pre-roll before mapping simulation times to frame times.
   const measured=ending()
   v.playbackRate=3
   await v.play()
   await measured
   // The capture loop continues for 1080 ms after a defeated summon
   // leaves the simulation. Those frames belong to the exit animation.
   const tail=states.at(-1).age<(id==='phoenix'?18:4.4)?1.08:0
   const offset=Math.max(0,v.currentTime-tail-states.at(-1).ms/1000)
   v.playbackRate=1
   v.currentTime=0
   const finished=ending()
   const times=(id==='phoenix'?[3.4,states.find(s=>s.skillAt>=0).age+.12,states.at(-1).age+(tail?.36:-.5)]:[.32,.69,2.6])
    .map(age=>offset+(states.find(s=>s.age>=age)?.ms??states.at(-1).ms+360)/1000)
   const sample=()=>{
    if(captured<3&&v.currentTime>=times[captured]){
     shots[captured++].getContext('2d').drawImage(v,0,0,350,197)
    }
    if(captured<3&&!v.ended)v.requestVideoFrameCallback(sample)
   }
   v.requestVideoFrameCallback(sample)
   await v.play()
   await finished
   durations.push([v.src.split('/').at(-1),v.currentTime,captured])
  }
  return durations
 },timings)
 await p.screenshot({path:dir+'/motion/contact.png'})
 console.log(durations,errors)
 writeFileSync(dir+'/production.json',JSON.stringify({hooks:false,durations,errors},null,2))
 assert.ok(durations.every(row=>row[2]===3))
 assert.deepEqual(errors,[])
}finally{await browser.close();await site.close()}
