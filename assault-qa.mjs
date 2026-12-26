import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/assault',url='http://127.0.0.1:5190/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={runs:[],errors:[]}
const btn=(p,id)=>p.locator('[data-a="'+id+'"]:visible').first()
const freeze=(p,value)=>p.evaluate(value=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(value),value)
const state=async(p,name,freeze=true)=>{
 await p.evaluate(({name,freeze})=>{
  const h=window.__THREE_GAME_TEST_HOOKS__
  h.setPausedForScreenshot(freeze)
  return h.setState(name)
 },{name,freeze})
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png'})
const diag=p=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
const saved=p=>p.evaluate(async()=>await (await import('/src/save.ts')).checkpoint())
async function record(p){
 await p.evaluate(()=>{
  const stream=document.querySelector('canvas').captureStream(30)
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4700000})
  const parts=[]
  let frames=0
  rec.ondataavailable=e=>parts.push(e.data)
  window.video=new Promise(resolve=>{
   rec.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop())
    const reader=new FileReader()
    reader.onload=()=>resolve({data:reader.result.split(',')[1],frames})
    reader.readAsDataURL(new Blob(parts,{type:'video/webm'}))
   }
  })
  function sample(){
   frames++
   if(document.querySelector('#aftermath').hidden)rec.stop()
   else requestAnimationFrame(sample)
  }
  rec.start()
  window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false)
  requestAnimationFrame(sample)
 })
 const {frames,data}=await p.evaluate(()=>window.video)
 const video=Buffer.from(data,'base64')
 assert.ok(video.length>10000)
 writeFileSync(dir+'/battlefield.webm',video)
 report.video={frames,bytes:video.length}
}
try{
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const width=touch?844:1280,height=touch?390:720
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:{width,height}})
  const use=id=>touch?btn(p,id).tap():btn(p,id).click()
  const skip=()=>touch?p.touchscreen.tap(width*.31,height*.44):p.mouse.click(width*.31,height*.44)
  p.on('pageerror',err=>{console.error(err);report.errors.push(err.message)})
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text());report.errors.push(m.text())}})
  p.setDefaultTimeout(20000)
  await p.goto(url)
  await p.waitForFunction(()=>!!window.__THREE_GAME_TEST_HOOKS__)
  if(!touch){
   // Make a real ten-wave save, then start a new assault in the same region.
   await use('start')
   assert.equal(await btn(p,'assault').getAttribute('aria-pressed'),'true')
   await use('classic')
   await use('next')
   await p.waitForTimeout(350)
   await p.keyboard.press('Escape')
   await use('menu')
   const slot=await saved(p)
   assert.equal(slot.wave,1)
   await use('new')
   await use('start')
   await use('next')
   await p.keyboard.press('Escape')
   await use('menu')
   assert.deepEqual(await saved(p),slot)
   report.classicSave=slot
   console.log('classic save ok')
  }
  await use('map')
  if(!touch){
   await use('region-1')
   await use('raid')
   assert.match(await p.locator('.assault-goal').innerText(),/40/)
   await use('menu')
   await use('map')
   assert.deepEqual(await saved(p),report.classicSave)
  }
  await use('region-0')
  await use('start')
  await use('classic')
  await use('assault')
  await shot(p,mode+'-brief')
  await use('next')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.troops>100)
  assert.ok((await diag(p)).assault)
  await shot(p,mode+'-far')
  if(touch)await use('pause')
  else await p.keyboard.press('Escape')
  await btn(p,'resume').waitFor()
  if(!touch)await p.mouse.move(width/2,height/2)
  await state(p,'last-mountain')
  if(touch)await use('fire')
  else await p.mouse.click(width/2,height/2)
  await p.waitForSelector('#aftermath:visible',{timeout:4000}).catch(async err=>{
   console.log(await diag(p))
   await p.screenshot({path:'artifacts/insight/miss.png'})
   throw err
  })
  await freeze(p,false)
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>0)
  await skip()
  assert.equal(await p.locator('#aftermath').isVisible(),true)
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=3.1)
  const before=await diag(p)
  assert.equal(before.troops,0)
  assert.equal(before.kills,120)
  await shot(p,mode+'-sweep')
  await skip()
  await btn(p,'restart').waitFor()
  assert.ok(!await p.locator('#aftermath').isVisible())
  console.log(mode,'skip after',before.tour)
  await shot(p,mode+'-result')
  await use('restart')
  assert.equal(await btn(p,'assault').getAttribute('aria-pressed'),'true')
  await use('next')
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.troops>100)
  assert.equal((await diag(p)).kills,0)
  if(touch)await use('pause')
  else await p.keyboard.press('Escape')
  await btn(p,'resume').waitFor()
  await p.waitForFunction(()=>document.pointerLockElement===null)
  await p.waitForTimeout(200)
  report.runs.push({mode,skipped:before.tour})
  if(touch){
   await state(p,'rush-mountain')
   await shot(p,mode+'-mountain')
   await p.setViewportSize({width:568,height:320})
   await p.goto(url+'?assault=ma-vuc')
   await btn(p,'next').waitFor()
   const box=await btn(p,'next').boundingBox()
   assert.ok(box.y>=0&&box.y+box.height<=321)
   await use('next')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.troops>5)
   const tiny=await diag(p)
   assert.equal(tiny.region,'abyss')
   assert.ok(tiny.assault)
   await shot(p,'touch-568')
   report.smallScreen='568 × 320'
  }else{
   for(const region of ['coast','abyss','grove','heaven','mountain']){
    await state(p,'rush-'+region)
    const view=await diag(p)
    assert.equal(view.region,region)
    assert.equal(view.phase,'combat')
    await shot(p,mode+'-'+region)
    await state(p,'finish-'+region)
    await p.waitForSelector('#aftermath:visible')
    await shot(p,'panorama-'+region)
    console.log(region,view.troops)
    report.runs.push({region,troops:view.troops,calls:view.renderer.calls})
   }
   const start=Date.now()
   await record(p)
   await btn(p,'restart').waitFor()
   const elapsed=(Date.now()-start)/1000
   console.log('auto',elapsed,'s',report.video)
   report.autoSeconds=elapsed
   assert.ok(elapsed>=7.9&&elapsed<10.5)
   assert.deepEqual(await saved(p),report.classicSave)
   await p.emulateMedia({reducedMotion:'reduce'})
   await state(p,'finish-heaven',false)
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>3)
   await p.keyboard.press('Escape')
   await btn(p,'restart').waitFor()
   report.reducedMotion='Escape'
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await browser.close()
}
