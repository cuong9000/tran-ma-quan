import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const extended=process.argv.includes('--reserves')
const dir=extended?'artifacts/reinforcements':'artifacts/p17'
const sectors=['coast','grove','heaven','abyss']
const stateFor=n=>extended?n:'p17-'+n
mkdirSync(dir,{recursive:true})
const motion=process.argv.includes('--motion')
const manifest={version:1,runId:'p17-'+Date.now(),captures:[],artifacts:[dir+'/qa.json'],motion:[]}
if(motion){
 manifest.motion.push({mode:'desktop',state:extended?'regional-reinforcements':'p17-raid',path:dir+'/raid.webm'})
 manifest.artifacts.push(dir+'/raid.webm')
}
const views=sectors.flatMap(id=>['rush-'+id,'reserve-'+id])
const plans=extended?{desktop:views,mobile:views}:{desktop:['ranks','gate','swarm','guards','banner','jump','wall','scars','boss','defeat'],mobile:['gate','banner','jump','wall','scars','boss']}
for(const [mode,names] of Object.entries(plans)){
 for(const n of names)manifest.captures.push({mode,state:stateFor(n),report:dir+'/'+mode+'-'+n+'.json'})
}
writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],report={errors,shots:[]}
const diag=p=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
async function set(p,requestedState){
 const appliedState=await p.evaluate(async state=>{
  const h=window.__THREE_GAME_TEST_HOOKS__
  h.setPausedForScreenshot(true)
  return (await h.setState(state))?.state
 },requestedState)
 assert.equal(appliedState,requestedState)
 // Inspect the live canvas before the browser discards its WebGL buffer.
 // A visible HUD alone must not make a blank battlefield pass the check.
 const sample=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=160;canvas.height=90
  canvas.getContext('2d').drawImage(document.querySelector('canvas'),0,0,160,90)
  resolve(canvas.toDataURL().split(',')[1])
 }))))
 const stats=await sharp(Buffer.from(sample,'base64')).stats()
 const metrics={entropy:stats.entropy,deviation:stats.channels[0].stdev}
 const result={ok:metrics.entropy>2&&metrics.deviation>15,metrics}
 assert.ok(result.ok,requestedState+' blank canvas '+JSON.stringify(metrics))
 return {requestedState,appliedState,result}
}
async function record(p){
 const data=await p.evaluate(async regions=>{
  const stream=document.querySelector('canvas').captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5300000})
  const chunks=[],frames=[]
  const done=new Promise(resolve=>{
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.onstop=()=>{
    for(const t of stream.getTracks())t.stop()
    const reader=new FileReader()
    reader.onload=()=>resolve({data:reader.result.split(',')[1],frames})
    reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
   }
  })
  rec.start()
  const h=window.__THREE_GAME_TEST_HOOKS__
  h.setPausedForScreenshot(false)
  if(regions){
   for(const id of regions){
    await h.setState('rush-'+id)
    const start=performance.now()
    while(performance.now()-start<3300){
     await new Promise(resolve=>requestAnimationFrame(resolve))
     const d=window.__THREE_GAME_DIAGNOSTICS__
     if(!frames.length||d.simTime-frames.at(-1)[1]>.2||frames.at(-1)[0]!==d.region)
      frames.push([d.region,d.simTime,d.living,d.reserves,d.renderer.calls,d.renderer.triangles])
    }
   }
   // Finish the four panoramic views with an actual long-range bow shot.
   await h.setState('reserve-abyss')
   const canvas=document.querySelector('canvas')
   const t=performance.now()
   let fired=false
   while(performance.now()-t<2300){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(!fired&&performance.now()-t>.35*1000){
     fired=true
     for(const type of ['pointerdown','pointerup']){
      canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'mouse',button:0}))
     }
    }
   }
   rec.stop()
   return {...await done,finalKills:window.__THREE_GAME_DIAGNOSTICS__.kills}
  }
  await h.setState('p17-raid')
  let last=0
  function measure(){
   const d=window.__THREE_GAME_DIAGNOSTICS__
   if(d.simTime-last>.14){
    last=d.simTime
    frames.push([+last.toFixed(3),d.living,d.gate?.age??null,d.jumping,d.fortress,d.renderer.calls,d.renderer.triangles])
   }
   if(d.simTime<17.6)requestAnimationFrame(measure)
   else rec.stop()
  }
  requestAnimationFrame(measure)
  return done
 },extended?sectors:null)
 const bytes=Buffer.from(data.data,'base64')
 assert.ok(bytes.length>30000)
 writeFileSync(dir+'/raid.webm',bytes)
 if(extended){
  for(const id of sectors)assert.ok(data.frames.filter(f=>f[0]===id&&f[3]>0).length>5)
  assert.ok(data.finalKills>0,'the final arrow missed')
 }else{
  assert.ok(data.frames.some(f=>f[2]>1.9)&&data.frames.some(f=>f[3]>0))
  assert.ok(data.frames.at(-1)[4]<1000)
 }
 report.raid={bytes:bytes.length,frames:data.frames,finalKills:data.finalKills}
}
try{
 for(const [mode,names] of Object.entries(plans)){
  const mobile=mode==='mobile',width=mobile?844:1280,height=mobile?390:720
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height}})
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);pageErrors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,700));errors.push(m.text());consoleErrors.push(m.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(14000)
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true})),mobile?0:2)
  await p.goto('http://127.0.0.1:5190/?assault=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  if(!mobile)await p.mouse.move(width/2,height/2)
  const use=a=>p.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
  for(const n of names){
   const state=stateFor(n)
   const capture=await set(p,state)
   const d=await diag(p)
   const path=dir+'/'+mode+'-'+n
   const shot=await p.screenshot({path:path+'.png'})
   const pixels=await sharp(shot).stats()
   const deviation=pixels.channels[0].stdev
   const text=await p.locator(n==='defeat'?'.result-banner':'#alert').innerText()
   console.log(mode,n,d.living,d.jumping,d.scars,d.renderer.calls,Math.round(d.renderer.triangles/1000)+'k',text.replaceAll('\n',' '))
   writeFileSync(path+'.json',JSON.stringify({runId:manifest.runId,mode,state,...capture,viewport:{width,height},screenshotPath:path+'.png',deviation,text,consoleErrors,pageErrors,...d},null,2))
   assert.ok(deviation>25)
   assert.equal(d.phase,n==='defeat'?'defeat':'combat')
   if(n==='gate')assert.ok(d.gate.age>1.9&&d.gate.age<4.1)
   if(n==='jump'||n==='wall')assert.ok(d.jumping>0)
   if(n==='scars')assert.ok(d.scars>0)
   if(extended){
    assert.equal(d.region,n.split('-')[1])
    assert.ok(d.reserves>0)
   }
   if(n==='banner'||n==='guards'||n.startsWith('reserve-')){
    const target=await p.locator('#target').innerText()
    console.log('target',target)
    if(extended)assert.match(target,/Tiếp viện/)
    if(mobile)await use('fire')
    else await p.mouse.click(width/2,height/2)
    await p.locator('#hit:visible').waitFor()
    if(extended){
     await p.waitForFunction(({label,kills})=>window.__THREE_GAME_DIAGNOSTICS__.kills>kills||
      document.querySelector('#target').innerText!==label,{label:target,kills:d.kills})
     const damage=await p.locator('#hit').innerText()
     assert.match(damage,/[1-9]/)
     const killed=(await diag(p)).kills>d.kills
     assert.equal(killed,d.region==='abyss'||d.region==='grove')
     report.shots.push({mode,region:d.region,target,damage,killed})
    }
   }
   if(n==='defeat'){
    await use('restart')
    await use('next')
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
    assert.equal((await diag(p)).scars,0)
    await p.keyboard.press('Escape')
    await p.locator('[data-a=resume]:visible').waitFor()
    await p.waitForTimeout(260)
   }
  }
  if(!mobile&&motion)await record(p)
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await browser.close()
}
