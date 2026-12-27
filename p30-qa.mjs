// Live-model inspection with the game's dev-only, deterministic scene hooks.
// The camera centres on a real target. Shots still go through input and trace().
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/p30/field',runId='p30-'+Date.now()
mkdirSync(dir,{recursive:true})
const modes=['desktop','mobile']
const zones=['mountain','coast','grove','heaven','abyss']
const stages=[...zones,'wolf','bull_demon','crawler','shore','recoil','collapse','settled','quiet']
const runs=[],errors=[]
const save=(name,o)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(o,null,2)+'\n')
save('manifest',{version:1,runId,captures:modes.flatMap(mode=>stages.map(state=>({state,mode,report:dir+'/'+mode+'-'+state+'.json'}))),artifacts:[dir+'/qa.json']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(low=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,shake:false,quality:low?0:2})),mobile)
  await p.goto(process.env.TMQ_URL??'http://127.0.0.1:5190/')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const call=(id,x)=>p.evaluate(([k,v])=>window.__THREE_GAME_TEST_HOOKS__[k](v),[id,x])
  const tick=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
  const step=async t=>{await call('advanceForScreenshot',t);await tick()}
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  await call('setPausedForScreenshot',true)
  const snap=async(state,focus)=>{
   await tick()
   const d=await diag()
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const stats=await sharp(await p.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const ok=d.phase==='combat'&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!errors.length
   const row={mode,state,zone:d.region,boss:d.bossId,wave:d.wave,phase:d.phase,troops:d.troops,kills:d.kills,focus,
    shots:d.run.shots,...d.enemyDetail,renderBudget:d.renderer,viewport,metrics}
   runs.push(row)
   save(name,{...row,runId,requestedState:state,appliedState:state,result:{ok,metrics},screenshotPath,pageErrors:errors})
   console.log(name,d.bossId??'',d.run.shots,d.kills,d.enemyDetail.hits,d.enemyDetail.corpses,d.enemyDetail.shards,d.renderer.triangles)
   assert.ok(ok,errors.join('\n'))
   return d
  }
  for(const zone of zones){
   await call('p22Scene',{zone,form:2,integrity:1})
   const d=await snap(zone)
   assert.ok(d.bossId&&d.region===zone)
  }
  const aim=async(kind,zone,wave,age)=>{
   await call('p24Scene',{zone,wave,age,seconds:15})
   const focus=await call('focusEnemy',kind)
   assert.ok(focus,'need live '+kind+' at '+age)
   await snap(kind,focus)
  }
  await aim('wolf','mountain',4,14)
  await aim('bull_demon','mountain',5,14)
  await aim('crawler','mountain',1,21)
  await aim('shore','coast',1,17)
  const fire=async()=>{
   if(mobile)await p.locator('[data-a="fire"]:visible').first().tap()
   else {await p.mouse.down();await p.mouse.up()}
   await step(.11)
  }
  await fire()
  const hit=await snap('recoil')
  assert.ok(hit.run.shots>0&&hit.enemyDetail.hits>0,'expected an actual nonlethal strike')
  for(let n=0;n<7&&!(await diag()).enemyDetail.corpses;n++){
   await step(.23)
   await call('focusEnemy','shore')
   await fire()
  }
  await step(.24)
  const fallen=await snap('collapse')
  await step(1.3)
  const still=await snap('settled')
  assert.ok(fallen.kills>0&&still.enemyDetail.corpses>0,'expected a settled body after impact')
  await p.emulateMedia({reducedMotion:'reduce'})
  await step(.12)
  const quiet=await snap('quiet')
  assert.equal(quiet.enemyDetail.corpses+quiet.enemyDetail.shards,0)
  await p.close()
 }
 assert.equal(runs.length,stages.length*modes.length)
}finally{
 save('qa',{runId,runs,errors})
 await browser.close()
}
