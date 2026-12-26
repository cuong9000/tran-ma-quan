import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/spirit'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const url='http://127.0.0.1:5190/'
const report={shots:[],motion:[],reduced:[],errors:[]}
let server
function observe(p){
 p.on('pageerror',err=>report.errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url()+' '+r.status())})
}
async function state(p,name){
 await p.evaluate(name=>{
  const hooks=window.__THREE_GAME_TEST_HOOKS__
  hooks.setPausedForScreenshot(true)
  return hooks.setState(name)
 },name)
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
async function motion(p,name){
 await state(p,name)
 // Record the live WebGL layer. The HUD and particle count are checked separately.
 await p.evaluate(seconds=>{
  const stream=document.querySelector('canvas').captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5200000})
  const parts=[]
  rec.ondataavailable=e=>parts.push(e.data)
  const diag=()=>window.__THREE_GAME_DIAGNOSTICS__
  const samples=[]
  const initial=diag().simTime
  window.done=new Promise(resolve=>{
   rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    const reader=new FileReader()
    reader.onload=()=>resolve({data:reader.result.split(',')[1],samples})
    reader.readAsDataURL(new Blob(parts,{type:'video/webm'}))
   }
  })
  function sample(){
   const {simTime,fortress,spiritBatches,renderer}=diag()
   samples.push([+(simTime-initial).toFixed(3),fortress,spiritBatches,renderer.calls,renderer.triangles])
   if(simTime-initial<seconds)requestAnimationFrame(sample)
   else rec.stop()
  }
  rec.start()
  window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false)
  requestAnimationFrame(sample)
 },name==='charge'?5.4:3.5)
 const {data,samples}=await p.evaluate(()=>window.done)
 const video=Buffer.from(data,'base64')
 assert.ok(video.length>8000)
 writeFileSync(dir+'/'+name+'.webm',video)
 assert.ok(samples.length>32)
 const entry={name,frames:samples.length,bytes:video.length,hp:[samples[0][1],samples.at(-1)[1]],peakBatches:Math.max(...samples.map(v=>v[2])),peakCalls:Math.max(...samples.map(v=>v[3])),samples}
 report.motion.push(entry)
 if(name==='emperor'){
  assert.ok(entry.hp[0]>entry.hp[1])
  assert.ok(samples.some(v=>v[2]===3)&&samples.some(v=>v[2]<3))
 }
 console.log('motion',name,entry.frames,entry.hp,entry.peakBatches,entry.peakCalls)
}
try{
 for(const touch of [false,true]){
  const mode=touch?'mobile':'desktop'
  const width=touch?844:1280,height=touch?390:720
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:{width,height}})
  observe(p)
  p.setDefaultTimeout(14000)
  await p.goto(url)
  await p.waitForFunction(()=>!!window.__THREE_GAME_TEST_HOOKS__)
  if(!touch)await p.mouse.move(width/2,height/2)
  for(const name of ['guard','ward','marshal','emperor','lord','phoenix','sky-armor','infantry','wolf']){
   await state(p,name)
   const critical=!['guard','wolf','infantry'].includes(name)
   const before=await p.evaluate(()=>({
    text:document.querySelector('#cross').classList.contains('weak'),
    ...window.__THREE_GAME_DIAGNOSTICS__
   }))
   assert.equal(before.text,critical,mode+' '+name+' core')
   if(touch)await p.locator('[data-a="fire"]:visible').first().tap()
   else await p.mouse.click(width/2,height/2)
   await p.waitForSelector(critical?'#hit.critical:visible':'#hit:visible')
   const hit=await p.locator('#hit').innerText()
   report.shots.push({mode,name,critical,hit,render:before.renderer})
   if(name==='emperor')await p.waitForFunction(()=>document.querySelector('#bossBar .phase').textContent.includes('lõi ×1'))
   console.log('shot',mode,name,hit.replace(/\s+/g,' '))
  }
  if(!touch){
   await motion(p,'emperor')
   await motion(p,'charge')
  }
  await p.evaluate(()=>localStorage.setItem('tmqSettings',JSON.stringify({reduced:true})))
  await p.reload()
  await p.waitForFunction(()=>!!window.__THREE_GAME_TEST_HOOKS__)
  await state(p,'emperor')
  const reduced=await p.evaluate(()=>({batches:window.__THREE_GAME_DIAGNOSTICS__.spiritBatches,core:document.querySelector('#cross').classList.contains('weak')}))
  assert.deepEqual(reduced,{batches:0,core:true})
  report.reduced.push({mode,...reduced})
  await p.close()
 }

 server=await preview({preview:{host:'127.0.0.1',port:5199,strictPort:true}})
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 observe(p)
 await p.goto('http://127.0.0.1:5199/')
 const use=a=>p.locator('[data-a="'+a+'"]:visible').first().click()
 await use('map');await use('region-4');await use('start');await use('next')
 await p.waitForSelector('#hud:visible')
 await p.waitForTimeout(1000)
 assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__),false)
 await p.keyboard.press('Escape')
 await use('resume')
 await p.waitForSelector('#hud:visible')
 report.production='Ma Vực · play / pause / resume'
 assert.deepEqual(report.errors,[])
 console.log(report.production,'OK')
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
