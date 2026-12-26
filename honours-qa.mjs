import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const url=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const dir='artifacts/honours'
mkdirSync(dir,{recursive:true})
const write=(file,data)=>writeFileSync(dir+'/'+file+'.json',JSON.stringify(data,null,2))
const manifest={version:1,runId:'honours-'+Date.now(),captures:[],artifacts:[dir+'/qa.json']}
const report={shots:[],errors:[],checks:[]}
for(const mode of ['desktop','mobile']){
 const states=['victory','defeat','map']
 if(mode==='mobile')states.push('portrait-win','portrait-map')
 for(const state of states)manifest.captures.push({mode,state,report:dir+'/'+mode+'-'+state+'.json'})
}
write('manifest',manifest)

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of ['desktop','mobile']){
  const mobile=mode==='mobile',region=mobile?'heaven':'mountain',index=mobile?3:0
  const view=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:view})
  const pageErrors=[],consoleErrors=[]
  const fail=(list,value)=>{list.push(value);report.errors.push(value);console.error(value)}
  p.on('pageerror',e=>fail(pageErrors,e.message))
  p.on('console',m=>{if(m.type()==='error')fail(consoleErrors,m.text())})
  p.on('response',r=>{if(r.status()>=400)fail(consoleErrors,r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:2})),mobile)
  p.setDefaultTimeout(20000)
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const hook=(key,value)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[key,value])
  const freeze=x=>hook('setPausedForScreenshot',x)
  const use=async id=>{
   await p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
   if(['start','continue','raid'].includes(id))await p.locator('main.workshop:visible').waitFor()
   await frame()
  }
  const objective=async (goal='wave')=>{
   await hook('passObjective',goal)
   await frame()
   return diag()
  }
  const step=async t=>{
   while(t>0){await hook('advanceForScreenshot',Math.min(5,t));t-=5}
   await frame()
  }
  const boot=async ()=>{
   await p.goto(url)
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await freeze(true)
   await frame()
  }
  const snap=async state=>{
   const viewport=p.viewportSize(),name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const d=await diag()
   const layout=await p.evaluate(()=>{
    const bounds=[...document.querySelectorAll('.result-action,.result-stars,.star-guide,.combat-stats,.map-best,.result-links button,.map-info button')].map(el=>{
     const {top,bottom,left,right}=el.getBoundingClientRect()
     return {name:el.className||el.dataset.a,top,bottom,left,right}
    })
    return {bounds,fits:bounds.every(r=>r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1)}
   })
   const shot=await p.screenshot({path:screenshotPath})
   const stats=await sharp(await sharp(shot).resize(160,90).png().toBuffer()).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const result={ok:metrics.colorEntropyBits>2&&metrics.deviation>15&&layout.fits,metrics}
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState:state,viewport,screenshotPath,result,layout,...d,pageErrors,consoleErrors})
   report.shots.push({mode,state,region,run:d.run,stars:d.stars,layout:layout.fits})
   console.log(name,d.run,d.stars,layout.fits)
   if(!layout.fits)console.log(layout.bounds)
   assert.ok(result.ok)
  }
  const best=()=>p.evaluate(key=>JSON.parse(localStorage.getItem('tmqHonours.v1.'+key)),region)
  await boot()
  await use('map');await use('region-'+index);await use('start')
  if(!mobile)await use('2')
  await use('next')
  if(mobile){
   await use('fire')
   await step(.25)
   assert.equal((await diag()).run.hits,0)
  }else{
   await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementY:14})))
   await step(.03)
   assert.ok((await diag()).coverage>1)
   await p.mouse.down();await frame();await p.mouse.up()
   await step(2)
   const impact=await diag()
   assert.ok(impact.burstInfo.hits>1)
   assert.deepEqual([impact.run.shots,impact.run.hits],[1,1])
  }
  await step(9)
  await objective()
  if(mobile)await use('choices')
  else{await p.keyboard.press('u');await frame()}
  const stats=(await diag()).run
  await step(3)
  assert.deepEqual((await diag()).run,stats)
  await use('next')
  await objective();await objective()
  const camp=await diag()
  assert.equal(camp.phase,'intermission')
  assert.equal(await best(),null)
  await boot()
  await use('continue')
  assert.deepEqual((await diag()).run,camp.run)
  await use('next')
  assert.equal((await objective('defeat')).phase,'defeat')
  await snap('defeat')
  assert.equal(await best(),null)
  await use('continue')
  assert.deepEqual((await diag()).run,camp.run)
  for(const wave of [3,6]){
   await use('next')
   await step(4)
   for(let j=0;j<3;j++)await objective()
   assert.equal((await diag()).wave,wave+3)
  }
  await use('next')
  await step(2)
  const won=await objective('boss')
  assert.equal(won.phase,'victory')
  assert.equal(won.stars,mobile?2:3)
  assert.ok(won.personalBest)
  assert.equal(won.run.shots,1)
  assert.equal(won.run.hits,mobile?0:1)
  await freeze(false)
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=3.1)
  await p.locator('#aftermath').click()
  await frame()
  assert.deepEqual((await diag()).run,won.run)
  assert.equal(await p.locator('.result-stars .earned').count(),won.stars)
  assert.ok(await p.locator('.new-best').isVisible())
  const record=await best()
  assert.equal(record.stars,won.stars)
  assert.equal(record.precision,mobile?0:100)
  await p.waitForTimeout(450)
  await snap('victory')
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await frame()
   await snap('portrait-win')
  }
  await use('world')
  assert.ok(await p.locator('.map-best').isVisible())
  assert.equal(await p.locator('[data-a="region-'+index+'"]').getAttribute('aria-pressed'),'true')
  if(mobile){
   await snap('portrait-map')
   await p.setViewportSize(view)
   await frame()
  }
  await snap('map')
  await use('region-1')
  assert.equal(await p.locator('.map-best:visible').count(),0)
  await boot()
  await use('map')
  await use('region-'+index)
  assert.ok(await p.locator('.map-best').isVisible())
  await use('start')
  assert.equal((await diag()).run.shots,0)
  assert.deepEqual(await best(),record)
  report.checks.push({region,record,restored:true,failedAttemptDiscarded:true,retainedOnNewRun:true})
  await p.close()
 }
 assert.equal(report.shots.length,manifest.captures.length)
 assert.deepEqual(report.errors,[])
}finally{
 write('qa',report)
 await browser.close()
}
