// Browser campaign regression using isolated profiles and the Vite-only impact accelerator.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'

const url=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const phase=['p30','p29','p25'].find(name=>process.argv.includes('--'+name))
const p25=!!phase
const dir=phase?'artifacts/'+phase+'/regions':process.argv.includes('--p24')?'artifacts/p24/regions':process.argv.includes('--p227')?'artifacts/p22/tuning/regions':process.argv.includes('--p21')?'artifacts/p21/regions':process.argv.includes('--p20')?'artifacts/p20/regions':process.argv.includes('--p19')?'artifacts/p19/regions':'artifacts/p18-7'
mkdirSync(dir,{recursive:true})
const write=(file,data)=>writeFileSync(dir+'/'+file+'.json',JSON.stringify(data,null,2))
const regions=[
 {id:'coast',quota:200,mini:'sea_drake',boss:'hai_long_vuong'},
 {id:'grove',quota:244,mini:'venom_bloom',boss:'grove_lord'},
 {id:'heaven',quota:176,mini:'storm_hawk',boss:'sky_phoenix'},
 {id:'abyss',quota:224,mini:'blood_marshal',boss:'demon_emperor'}
]
const modes=['desktop','mobile']
const report={errors:[],runs:[],shots:[],movies:[]}
const manifest={version:1,runId:'regions-'+Date.now(),captures:[],artifacts:[dir+'/qa.json']}
for(const mode of modes)for(const {id} of regions){
 const states=mode==='desktop'?['open','mini','boss','tour','landmark']:['camp','boss','result']
 for(const beat of states){
  const state=id+'-'+beat
  manifest.captures.push({mode,state,report:dir+'/'+mode+'-'+state+'.json'})
 }
 if(mode==='desktop')manifest.artifacts.push(dir+'/'+id+'.webm')
}
write('manifest',manifest)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile'
  const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(24000)
  const pageErrors=[],consoleErrors=[]
  const fail=(log,value)=>{log.push(value);report.errors.push(value);console.error(value)}
  p.on('pageerror',e=>fail(pageErrors,e.message))
  p.on('console',m=>{if(m.type()==='error')fail(consoleErrors,m.text())})
  p.on('response',r=>{if(r.status()>=400)fail(consoleErrors,r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:2})),mobile)
  const diag=()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const hook=(method,value)=>p.evaluate(([m,x])=>window.__THREE_GAME_TEST_HOOKS__[m](x),[method,value])
  const freeze=x=>hook('setPausedForScreenshot',x)
  async function boot(){
   await p.goto(url)
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await freeze(true)
   await frame()
  }
  const use=async id=>{
   const locator=p.locator('[data-a="'+id+'"]:visible').first()
   await locator[mobile?'tap':'click']()
   if(['start','continue','raid'].includes(id))await p.locator('main.workshop:visible').waitFor()
   await frame()
  }
  const read=(id,unified=true)=>p.evaluate(async ([id,u])=>(await import('/src/save.ts')).checkpoint(undefined,id,u),[id,unified])
  const map=async id=>{
   await use('map')
   await use('region-'+(regions.findIndex(r=>r.id===id)+1))
  }
  async function step(t){
   while(t>0){await hook('advanceForScreenshot',Math.min(5,t));t-=5}
   await frame()
  }
  const objective=async (goal='wave')=>{
   await hook('passObjective',goal)
   await frame()
   return diag()
  }
  const snap=async state=>{
   const d=await diag(),name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const buffer=await p.screenshot({path:screenshotPath})
   const stats=await sharp(await sharp(buffer).resize(160,90).png().toBuffer()).stats()
   const metrics={deviation:Math.max(...stats.channels.map(c=>c.stdev)),colorEntropyBits:stats.entropy}
   const result={ok:metrics.colorEntropyBits>2&&metrics.deviation>12,metrics}
   assert.ok(result.ok)
   report.shots.push({name,phase:d.phase,wave:d.wave,troops:d.troops,calls:d.renderer.calls,triangles:d.renderer.triangles})
   write(name,{runId:manifest.runId,mode,state,requestedState:state,appliedState:state,viewport,screenshotPath,result,...d,pageErrors,consoleErrors})
   console.log(name,d.wave,d.phase,d.kills,d.troops,d.renderer.calls)
  }
  await boot()
  // Seed an independent V1 coast slot and three legacy V2 slots.
  await p.evaluate(async ids=>{
   const {Game}=await import('/src/game.ts')
   const {snapshot,checkpoint}=await import('/src/save.ts')
   for(const id of ids){
    const legacy=new Game()
    legacy.start(id)
    legacy.wave=4
    const old=snapshot(legacy,0)
    if(id==='coast')old.version=1
    await checkpoint(old,id)
   }
  },regions.map(r=>r.id))
  await boot()
  const camps=new Map()
  for(const {id,quota} of regions){
   await map(id)
   assert.ok((await p.locator('main').innerText()).toLowerCase().includes('bản cũ'))
   await use('raid')
   assert.equal(await p.locator('.mode-picker:visible').count(),0)
   await use('next')
   let d=await diag()
   assert.deepEqual([d.region,d.unified,d.quota,d.wave,d.muster],[id,true,quota,1,8])
   await step(11)
   if(!mobile)await snap(id+'-open')
   if(mobile)await use('fire')
   else await p.mouse.click(635,353)
   await frame()
   assert.equal((await diag()).ammo,d.ammo-1)
   if(mobile)await use('q')
   else await p.keyboard.press('q')
   await step(.4)
   assert.ok((await diag()).frost.locked>0)
   d=await objective()
   assert.deepEqual([d.wave,d.pendingCards],[2,1])
   if(mobile)await use('choices')
   else{await p.keyboard.press('u');await frame()}
   assert.equal((await diag()).cardBreak,true)
   await use('claim')
   await use('next')
   assert.equal((await diag()).wave,2)
   assert.equal(await read(id),undefined)
   assert.equal((await objective()).wave,3)
   d=await objective()
   assert.deepEqual([d.phase,d.pendingCards],['intermission',2])
   if(mobile)await snap(id+'-camp')
   if(p25){
    await use('construct');await use('build-tower');await use('arts');await use('attune-ice');await use('cards')
   }
   await use('training');await use('train-walls');await use('cards')
   await use('forge');await use('evolve');await use('cards')
   const camp=await read(id)
   assert.deepEqual([camp.wave,camp.training.walls,camp.tiers[camp.weapon]],[3,1,2])
   camps.set(id,camp)
   await use('menu')
  }
  await boot()
  for(const [id,camp] of camps)assert.deepEqual(await read(id),camp)
  for(const {id,quota,mini,boss} of regions){
   await map(id);await use('continue')
   const camp=camps.get(id)
   let d=await diag()
   assert.deepEqual([d.region,d.phase,d.kills,d.pendingCards],[id,'intermission',camp.kills,2])
   assert.deepEqual(d.tiers,camp.tiers)
   if(p25)assert.equal(d.command.tower,'ice')
   await use('next')
   assert.equal((await diag()).muster,0)
   if(!mobile){
    const lost=await objective('defeat')
    assert.equal(lost.phase,'defeat')
    await use('continue')
    assert.equal((await diag()).kills,camp.kills)
    await use('next')
   }
   await step(6)
   d=await objective()
   assert.deepEqual([d.wave,d.miniId,d.bossId],[5,mini,undefined])
   await step(id==='coast'?5:7)
   if(!mobile)await snap(id+'-mini')
   for(const wave of [6,7,8,9,10]){
    d=await objective()
    if(wave===7||wave===10){
     assert.equal(d.phase,'intermission')
     assert.equal((await read(id)).wave,wave-1)
     await use('next')
     d=await diag()
    }
    assert.deepEqual([d.wave,d.phase],[wave,'combat'])
    if(wave!==10)await step(2)
   }
   assert.equal(d.bossId,boss)
   assert.ok(d.bossHp>=3200)
   await step(id==='heaven'?6:8)
   await snap(id+'-boss')
   if((process.argv.includes('--p20')||process.argv.includes('--p21'))&&id==='abyss'){
    const now=await diag()
    assert.ok(now.renderer.calls<300,'Ma Vực boss exceeded 300 draws')
    assert.equal(now.bossId,'demon_emperor')
    assert.ok(now.troops>=60,'Missing escort units')
   }
   if(!mobile){
    await p.evaluate(()=>{
     const stream=document.querySelector('canvas').captureStream(24)
     const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:2300000})
     const chunks=[]
     recorder.ondataavailable=e=>chunks.push(e.data)
     window.finishClip=()=>new Promise(done=>{
      recorder.onstop=()=>{
       const file=new FileReader()
       file.onload=()=>done(file.result.split(',')[1])
       file.readAsDataURL(new Blob(chunks))
       stream.getTracks().forEach(t=>t.stop())
      }
      recorder.stop()
     })
     recorder.start()
    })
    await freeze(false)
    await p.waitForTimeout(1100)
    await freeze(true)
   }
   d=await objective(mobile?'wave':'boss')
   assert.deepEqual([d.phase,d.bossSlain],['victory',!mobile])
   assert.ok(mobile?d.kills===quota:d.kills<quota)
   assert.equal(await read(id),undefined)
   assert.equal((await read(id,false)).wave,4)
   camps.delete(id)
   for(const [other,saved] of camps)assert.deepEqual(await read(other),saved)
   const film=p.locator('#aftermath')
   await p.mouse.click(viewport.width/2,viewport.height/2)
   assert.ok(await film.isVisible())
   await freeze(false)
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>.85)
   if(!mobile)await snap(id+'-tour')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=3.05)
   const unlock=(await diag()).tour
   if(!mobile){
    await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.tour>=4)
    await snap(id+'-landmark')
   }
   if(mobile)await film.tap()
   await film.waitFor({state:'hidden'})
   if(!mobile){
    const bytes=Buffer.from(await p.evaluate(()=>window.finishClip()),'base64')
    assert.ok(bytes.length>50000)
    writeFileSync(dir+'/'+id+'.webm',bytes)
    report.movies.push({id,bytes:bytes.length})
   }else await snap(id+'-result')
   report.runs.push({mode,id,via:mobile?'quota':'boss',kills:d.kills,unlock,skipped:mobile,legacyRetained:true})
   write('qa',report)
   await freeze(true)
   await use('restart')
   d=await diag()
   assert.deepEqual([d.region,d.unified,d.phase,d.wave,d.kills,d.pendingCards],[id,true,'preparation',1,0,0])
   await use('menu')
   await use('continue')
   d=await diag()
   assert.deepEqual([d.region,d.unified,d.phase,d.wave],[id,false,'preparation',4])
   await use('menu')
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.equal(report.shots.length,manifest.captures.length)
}finally{
 write('qa',report)
 await browser.close()
}
