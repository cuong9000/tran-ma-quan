import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p31/motion'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const audit={errors:[],seed:1,zone:'mountain',wave:7,progress:[]}
try{
 const page=await browser.newPage({viewport:{width:960,height:540}})
 page.on('pageerror',e=>audit.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')audit.errors.push(m.text())})
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1,shake:false})))
 await page.goto(process.env.TMQ_URL??'http://127.0.0.1:5190/')
 await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
 const clip=await page.evaluate(async()=>{
  const h=window.__THREE_GAME_TEST_HOOKS__
  h.setPausedForScreenshot(true)
  const event=await h.p31Scene('mountain',7,1)
  if(event.effect!=='evolve')throw Error('Expected evolution')
  h.advanceForScreenshot(2.6)
  const stream=document.querySelector('canvas.battle-view').captureStream(30),parts=[],progress=[]
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4800000})
  recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  const done=new Promise(resolve=>recorder.onstop=()=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.readAsDataURL(new Blob(parts));stream.getTracks().forEach(t=>t.stop())
  })
  recorder.start()
  const start=performance.now()
  const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  h.setPausedForScreenshot(false)
  for(const [age,count] of [[3.12,5],[3.6,10],[4.1,15],[4.9,0]]){
   while((window.__THREE_GAME_DIAGNOSTICS__?.omen?.event?.age??0)<age){
    if(performance.now()-start>45000)throw Error('No live progress')
    await wait()
   }
   if(count){
    h.setPausedForScreenshot(true)
    h.p31Feed(count)
    h.setPausedForScreenshot(false)
   }
   await wait()
   const d=window.__THREE_GAME_DIAGNOSTICS__
   progress.push({seconds:d.run.seconds,souls:d.omen.souls,tier:d.omen.tier})
  }
  recorder.stop()
  return {progress,clip:await done,seconds:(performance.now()-start)/1000}
 })
 audit.progress=clip.progress;audit.seconds=clip.seconds
 writeFileSync(dir+'/souls.webm',Buffer.from(clip.clip,'base64'))
 assert.deepEqual(clip.progress.slice(0,3).map(d=>d.tier),[1,2,3])
 assert.deepEqual(audit.errors,[])
 console.log(audit)
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(audit,null,2)+'\n')
 await browser.close()
}
