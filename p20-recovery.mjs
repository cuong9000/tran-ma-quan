// Run against Vite on localhost. Context loss is confined to an isolated
// Playwright profile. Read the IndexedDB slot again after an actual reload.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import sharp from 'sharp'

const dir=process.argv.includes('--p21')?'artifacts/p21/recovery':'artifacts/p20/recovery'
const base=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const runId='recovery-'+Date.now()
mkdirSync(dir,{recursive:true})
function write(name,record){
 writeFileSync(dir+'/'+name+'.json',JSON.stringify(record,null,2)+'\n')
}
const cases=[
 {mode:'desktop',viewport:{width:1280,height:720},states:['lost','restored']},
 {mode:'mobile',viewport:{width:844,height:390},states:['portrait','lost','restored','preview']}
]
write('manifest',{version:1,runId,captures:cases.flatMap(({mode,states})=>states.map(state=>({
 mode,state,report:dir+'/'+mode+'-'+state+'.json'
}))),artifacts:[dir+'/qa.json']})
const qa={runId,runs:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const {mode,viewport} of cases){
  const mobile=mode==='mobile'
  const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(35000)
  const pageErrors=[],consoleErrors=[]
  page.on('pageerror',e=>{pageErrors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text())}})
  page.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  await page.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:1})),mobile)
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const hook=(key,value)=>page.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const diag=()=>page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const read=()=>page.evaluate(async()=>(await import('/src/save.ts')).checkpoint(undefined,'coast',true))
  const step=async dt=>{await hook('advanceForScreenshot',dt);await frame();return diag()}
  async function boot(){
   await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await hook('setPausedForScreenshot',true)
   await frame()
  }
  async function use(id){
   await page.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
   await frame()
  }
  async function snap(state){
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const buffer=await page.screenshot({path:screenshotPath})
   const stats=await sharp(buffer).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const result={ok:metrics.colorEntropyBits>2&&metrics.deviation>10&&!pageErrors.length&&!consoleErrors.length,metrics}
   write(name,{runId,mode,state,requestedState:state,appliedState:state,viewport:page.viewportSize(),
    screenshotPath,result,pageErrors,consoleErrors})
   assert.ok(result.ok,JSON.stringify({metrics,pageErrors,consoleErrors}))
  }
  async function lose(state,expected){
   const supported=await page.evaluate(()=>{
    const gl=document.querySelector('canvas.battle-view').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_lose_context')
    if(!ext)return false
    ext.loseContext()
    return true
   })
   assert.ok(supported,'Browser cannot simulate context loss')
   const status=page.locator('#recovery-checkpoint[data-ready=true]')
   await status.waitFor()
   assert.match(await status.innerText(),expected)
   await page.keyboard.press('q')
   await page.keyboard.press('Escape')
   await page.keyboard.press('Space')
   assert.equal(await page.locator('dialog[open]#context-recovery').count(),1)
   assert.equal(await page.locator('#recovery-title').evaluate(el=>el===document.activeElement),true)
   const rect=await page.locator('#recovery-reload').boundingBox()
   assert.ok(rect&&rect.y>=0&&rect.height>=44&&rect.y+rect.height<=page.viewportSize().height)
   await snap(state)
  }
  await page.goto(base)
  await boot()
  await use('map');await use('region-1');await use('start')
  await use('next')
  await step(1)
  const report={mode}
  if(mobile){
   const pointer=(target,type,id,x=120)=>page.evaluate(([q,event,pointerId,clientX])=>{
    document.querySelector(q).dispatchEvent(new PointerEvent(event,{pointerId,clientX,clientY:168,
     bubbles:true,pointerType:'touch',button:0}))
   },[target,type,id,x])
   const gun='#hud [data-a=fire]',field='canvas.battle-view'
   const start=await diag()
   // Dispatch the down and cancel in one task. Rendering still processes
   // a shot at dt=0 between two separate Playwright round trips.
   await page.evaluate(gun=>{
    for(const type of ['pointerdown','pointercancel']){
     document.querySelector(gun).dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:10,button:0,bubbles:true}))
    }
   },gun)
   assert.equal((await step(.3)).ammo,start.ammo,'cancel should not spend ammo')
   await pointer(field,'pointerdown',11)
   await pointer(gun,'pointerdown',12)
   await pointer(field,'pointermove',11,155)
   await pointer(field,'pointerup',11,155)
   await page.evaluate(()=>document.dispatchEvent(new MouseEvent('mouseup',{button:0})))
   const held=await step(.62)
   assert.ok(held.ammo<=start.ammo-2)
   assert.notEqual(held.landing.yaw,start.landing.yaw)
   await pointer(field,'pointerdown',13)
   await page.setViewportSize({width:390,height:844})
   await frame()
   await pointer(field,'pointermove',13,310)
   const rotated=await step(.55)
   assert.equal(rotated.ammo,held.ammo)
   assert.equal(rotated.landing.yaw,held.landing.yaw)
   await snap('portrait')
   await page.setViewportSize(viewport)
   await frame()
   await pointer(gun,'pointerdown',14)
   const beforeBlur=await step(.3)
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
   assert.equal((await step(.5)).ammo,beforeBlur.ammo)
   await use('fire')
   const afterTap=await step(.3)
   assert.equal(afterTap.ammo,beforeBlur.ammo-1)
   Object.assign(report,{touch:{initial:start.ammo,held:held.ammo,rotated:rotated.ammo,afterTap:(await diag()).ammo}})
   await pointer(gun,'pointerdown',15)
   const beforeHide=await step(.3)
   await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
   })
   assert.equal((await step(.3)).phase,'paused')
   await use('resume')
   assert.equal((await step(.55)).ammo,beforeHide.ammo)
   report.touch.pausedOnHide=true
  }
  for(let i=0;i<3;i++){
   await hook('passObjective','wave')
   await frame()
  }
  assert.equal((await diag()).phase,'intermission')
  await use('training');await use('train-walls');await use('cards')
  await use('forge');await use('evolve');await use('cards')
  const camp=await read()
  assert.deepEqual([camp.wave,camp.training.walls,camp.tiers[camp.weapon]],[3,1,2])
  await use('next')
  assert.equal((await step(1)).wave,4)
  await lose('lost',/trại sau đợt 3/)
  assert.deepEqual(await read(),camp)
  await Promise.all([page.waitForEvent('domcontentloaded'),page.locator('#recovery-reload')[mobile?'tap':'click']()])
  await boot()
  await use('map');await use('region-1');await use('continue')
  await page.locator('main.workshop:visible').waitFor()
  await frame()
  const restored=await diag()
  assert.deepEqual([restored.phase,restored.wave,restored.kills,restored.tiers,restored.training],
   ['intermission',3,camp.kills,camp.tiers,camp.training])
  assert.deepEqual(await read(),camp)
  await snap('restored')
  await use('next')
  const next=await step(.3)
  assert.deepEqual([next.phase,next.wave,next.muster],['combat',4,0])
  Object.assign(report,{checkpoint:camp.wave,retained:true,resumed:next.wave,walls:camp.training.walls,weaponTier:camp.tiers[camp.weapon]})
  if(mobile){
   await page.goto(base+'?pass=hai-long-quan')
   await boot()
   await use('next')
   await lose('preview',/lượt chơi thử/)
   assert.deepEqual(await read(),camp)
   report.previewRetained=true
  }
  qa.runs.push(report)
  console.log(report)
  qa.errors.push(...pageErrors,...consoleErrors)
  await page.close()
 }
 assert.deepEqual(qa.errors,[])
}finally{write('qa',qa);await browser.close()}
