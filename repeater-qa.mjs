import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/repeater'
const regions=['coast','mountain','grove','heaven','abyss']
const cases=regions
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2))
const report={shots:[],errors:[]}
const manifest={version:1,runId:'repeater-'+Date.now(),captures:[],artifacts:[dir+'/qa.json',dir+'/shots.webm']}
for(const mode of modes)for(const id of cases){
 manifest.captures.push({mode,state:'repeater-'+id,report:dir+'/'+mode+'-'+id+'.json'})
 manifest.artifacts.push(dir+'/'+mode+'-'+id+'-charge.png')
}
manifest.artifacts.push(dir+'/desktop-briefing.png',dir+'/mobile-briefing.png',dir+'/portrait.png')
write('manifest',manifest)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const diag=p=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
try{
 for(const mode of modes){
  const mobile=mode==='mobile',width=mobile?844:1280,height=mobile?390:720
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height}})
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>{console.error(e.message);pageErrors.push(e.message);report.errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());report.errors.push(m.text())}})
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
  p.setDefaultTimeout(16000)
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true})),mobile?0:2)
  await p.goto('http://127.0.0.1:5190/?assault=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  if(!mobile)await p.mouse.move(width/2,height/2)
  const use=id=>p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
  const cdp=await p.context().newCDPSession(p)
  async function hold(start){
   if(!mobile)return start?p.mouse.down():p.mouse.up()
   const box=await p.locator('[data-a="fire"]').boundingBox()
   const x=box.x+box.width/2,y=box.y+box.height/2
   await cdp.send('Input.dispatchTouchEvent',{type:start?'touchStart':'touchEnd',touchPoints:start?[{x,y}]:[]})
  }
  async function advance(rounds){
   return p.evaluate(rounds=>new Promise((resolve,reject)=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(false)
    const start=performance.now()
    function check(){
     const d=window.__THREE_GAME_DIAGNOSTICS__
     if(d.ammo<=rounds){
      h.setPausedForScreenshot(true)
      resolve(d)
     }else if(performance.now()-start>8000)reject(Error('Fire timeout, remaining '+d.ammo))
     else requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
   }),rounds)
  }
  if(mobile)await use('1')
  else await p.keyboard.press('1')
  await p.waitForFunction(()=>document.querySelector('.orders')?.textContent.includes('Liên Xạ'))
  await p.screenshot({path:dir+'/'+mode+'-briefing.png'})
  for(const id of cases){
   const region=id.split('-')[0]
   const state='repeater-'+id
   const appliedState=await p.evaluate(async state=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    return (await h.setState(state))?.state
   },state)
   assert.equal(appliedState,state)
   const name=mode+'-'+id
   await p.waitForFunction(region=>window.__THREE_GAME_DIAGNOSTICS__.region===region&&window.__THREE_GAME_DIAGNOSTICS__.phase==='combat',region)
   if(mobile)await use('q')
   else await p.keyboard.press('q')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.mana===65)
   const start=await diag(p)
   await hold(true)
   const charge=await advance(26)
   await p.screenshot({path:dir+'/'+name+'-charge.png'})
   assert.equal(charge.boltCharge,4,name+' charge')
   assert.equal(await p.locator('#repeater').getAttribute('aria-valuenow'),'4')
   const run=await advance(23)
   await hold(false)
   const gained=run.mana-65-2*(run.simTime-start.simTime)
   console.log(name,run.rapidLeft,'left, mana gained',gained.toFixed(2),run.kills,'kills')
   assert.equal(run.rapidLeft,8)
   assert.equal(await p.locator('#repeater.rapid').getAttribute('aria-valuenow'),'8')
   assert.equal(await p.locator('#cross.rapid').count(),1)
   assert.ok(Math.abs(gained-2)<1e-6)
   const sample=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const c=document.createElement('canvas')
    c.width=160;c.height=90
    c.getContext('2d').drawImage(document.querySelector('canvas'),0,0,c.width,c.height)
    resolve(c.toDataURL().split(',')[1])
   }))))
   const stats=await sharp(Buffer.from(sample,'base64')).stats()
   const metrics={deviation:stats.channels[0].stdev,entropy:stats.entropy}
   const result={ok:metrics.entropy>2&&metrics.deviation>15,metrics}
   assert.ok(result.ok)
   const before=await diag(p)
   assert.equal(before.region,region)
   assert.equal(before.phase,'combat')
   const screenshotPath=dir+'/'+name+'.png'
   const label=await p.locator('#repeater').innerText()
   await p.screenshot({path:screenshotPath})
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState,viewport:{width,height},screenshotPath,result,...before,label,pageErrors,consoleErrors})
   report.shots.push({name,kills:run.kills,left:run.rapidLeft,manaBonus:Math.round(gained)})
   if(region==='mountain'&&mobile){
    await p.setViewportSize({width:390,height:844})
    await p.waitForTimeout(350)
    const gain=await p.locator('.mana-return').boundingBox()
    assert.ok(gain&&gain.x>=0&&gain.x+gain.width<195)
    await p.screenshot({path:dir+'/portrait.png'})
    await p.setViewportSize({width,height})
   }
   if(mobile)await use('2')
   else await p.keyboard.press('2')
   await p.waitForSelector('#repeater',{state:'hidden'})
   if(mobile)await use('1')
   else await p.keyboard.press('1')
   await p.waitForSelector('#repeater.rapid:visible')
   assert.equal((await diag(p)).rapidLeft,8)
   if(region==='coast'){
    await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
    await p.waitForFunction(t=>window.__THREE_GAME_DIAGNOSTICS__.simTime>t+.45,run.simTime)
    assert.equal((await diag(p)).ammo,23)
    if(mobile)await use('r')
    else await p.keyboard.press('r')
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.ammo===30)
    assert.equal((await diag(p)).rapidLeft,8)
   }
  }
  if(!mobile){
   const movie=await p.evaluate(async regions=>{
    const canvas=document.querySelector('canvas'),stream=canvas.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4700000})
    const chunks=[]
    const done=new Promise(resolve=>{
     rec.ondataavailable=e=>chunks.push(e.data)
     rec.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop())
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
     }
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    rec.start()
    for(const id of regions){
     await h.setState('repeater-'+id)
     window.dispatchEvent(new KeyboardEvent('keydown',{key:'q'}))
     h.setPausedForScreenshot(false)
     canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button:0,buttons:1}))
     const began=performance.now()
     do{await new Promise(resolve=>requestAnimationFrame(resolve))}
     while((performance.now()-began<2800||window.__THREE_GAME_DIAGNOSTICS__.ammo>18)&&performance.now()-began<9000)
     if(window.__THREE_GAME_DIAGNOSTICS__.ammo>18||window.__THREE_GAME_DIAGNOSTICS__.mana>=100)throw Error('Volley not recorded')
     canvas.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'mouse',button:0}))
    }
    rec.stop()
    return done
   },['mountain','grove','coast'])
   const bytes=Buffer.from(movie,'base64')
   assert.ok(bytes.length>30000)
   writeFileSync(dir+'/shots.webm',bytes)
   report.videoBytes=bytes.length
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.ok(report.shots.filter(s=>s.manaBonus>0).length>=6)
}finally{
 write('qa',report)
 await browser.close()
}
