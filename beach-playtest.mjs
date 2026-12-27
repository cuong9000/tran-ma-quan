// Run with Vite dev on port 5190. Advance the clock in fixed frames and
// read telemetry, but aim, attack, buy and retry through the game's inputs.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import sharp from 'sharp'

const phase=['p32','p31','p30','p29','p25','p24','p22','p21','p20','p19'].find(name=>process.argv.includes('--'+name))
const seeded=phase==='p31'||phase==='p32'
const command=seeded||phase==='p30'||phase==='p29'||phase==='p25'
const dir=phase?'artifacts/'+phase+'/landing':'artifacts/beach-playtest'
mkdirSync(dir,{recursive:true})
const save=(name,value)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(value,null,2)+'\n')
const url=new URL('?pass=hai-long-quan'+(seeded?'&seed=3107':''),process.env.TMQ_URL??'http://127.0.0.1:5190/').href
const runId='intercept-'+Date.now()
const cases=[
 {mode:'desktop',width:1280,height:720,delay:.5,states:['intercept','boss']},
 {mode:'mobile',width:844,height:390,delay:.5,missEvery:5,states:['intercept','boss']},
 {mode:'mobile',width:844,height:390,delay:4,slow:true,states:['retry']}
]
save('manifest',{version:1,runId,captures:cases.flatMap(({mode,states,slow})=>
 states.map(state=>({mode,state,report:dir+'/'+(slow?'slow':mode)+'-'+state+'.json'}))),artifacts:[dir+'/qa.json']})
const qa={runId,errors:[],plays:[],seed:seeded?3107:undefined}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const {mode,width,height,delay,missEvery,slow} of cases){
  const mobile=mode==='mobile',viewport={width,height}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const consoleErrors=[],pageErrors=[]
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  p.on('pageerror',e=>pageErrors.push(e.message))
  p.on('pageerror',e=>console.error('Game error',e.message))
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1000))})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  p.setDefaultTimeout(35000)
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:1,shake:false})),mobile)
  await p.goto(url)
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
  const button=id=>p.locator('[data-a="'+id+'"]:visible').first()
  const click=async id=>button(id)[mobile?'tap':'click']()
  const read=(seconds=0)=>p.evaluate(async seconds=>{
   if(seconds)window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(seconds)
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const {phase,run,wave,kills,landing,fortress,pendingCards,cardBreak,bossHp,bossSlain,stars,mana,
    fireCooldown,swordCooldown,ammo,weapon,command}=window.__THREE_GAME_DIAGNOSTICS__
   return {phase,run,wave,kills,landing,fortress,pendingCards,cardBreak,bossHp,bossSlain,stars,mana,
    fireCooldown,swordCooldown,ammo,weapon,command,target:document.querySelector('#target')?.textContent}
  },seconds)
  const aim=async(d,x,y,z)=>{
   const yaw=-Math.atan2(x,-z)*180/Math.PI,pitch=Math.atan2(y-19.5,Math.hypot(x,z))*180/Math.PI
   const dx=(d.landing.yaw-yaw)/.105,dy=(d.landing.pitch-pitch)/.105
   await p.evaluate(([dx,dy,touch])=>{
    if(!touch){
     document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementX:dx,movementY:dy}))
     return
    }
    const canvas=document.querySelector('canvas.battle-view')
    const move=(name,x,y)=>canvas.dispatchEvent(new PointerEvent(name,{pointerId:23,pointerType:'touch',bubbles:true,clientX:x,clientY:y}))
    move('pointerdown',300,200)
    move('pointermove',300+dx/2,200+dy/2)
    move('pointerup',300+dx/2,200+dy/2)
   },[dx,dy,mobile])
  }
  async function shoot(){
   if(mobile)await click('fire')
   else {await p.mouse.down();await p.mouse.up()}
  }
  async function snap(state,d){
   const name=(slow?'slow':mode)+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const pixels=await p.screenshot({path:screenshotPath})
   const crop=await sharp(pixels).extract({left:width>>2,top:height>>2,width:width>>1,height:height>>1}).png().toBuffer()
   const stats=await sharp(crop).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const ok=metrics.colorEntropyBits>3&&metrics.deviation>12&&!consoleErrors.length&&!pageErrors.length
   save(name,{runId,mode,state,requestedState:state,appliedState:state,viewport,screenshotPath,consoleErrors,pageErrors,
    result:{ok,metrics},phase:d.phase,wave:d.wave,run:d.run,fortress:d.fortress,target:d.target})
   assert.ok(ok,JSON.stringify({consoleErrors,pageErrors,metrics}))
  }
  await click('next')
  if(mobile)await click('2')
  else await p.keyboard.press('2')
  let d=await read()
  assert.equal(d.weapon,1)
  assert.equal(d.landing.ships.length,5)
  await aim(d,0,3.2,-79)
  for(let i=0;i<3;i++){await shoot();d=await read(1.92)}
  console.log(mode,d.target,d.run,d.kills)
  assert.equal(d.landing.intercepted,8)
  assert.ok(d.target.includes('8 lính'))
  assert.equal(d.kills,1)
  assert.equal(d.landing.ships.length,4)
  if(!slow)await snap('intercept',d)
  const play={mode,delay,missEvery,firstKillBy:d.run.seconds,waves:[],camps:[],steps:0,maxDrought:0}
  let lastKill=d.run.seconds,bossCaptured=false
  for(;play.steps<550&&d.run.seconds<265;play.steps++){
   if(d.phase==='intermission'){
    play.camps.push(d.wave)
    assert.ok(!d.cardBreak)
    for(let n=0;n<d.pendingCards;n++){
     for(const id of [1,4,0,3,5,2])if(await button('select-'+id).isVisible()){await click('select-'+id);break}
     await click('claim')
    }
    if(command&&!slow&&d.wave===3){
     await click('construct');await click('build-tower');await click('arts');await click('attune-thunder');await click('cards')
    }
    await click('training')
    if(await button('train-walls').isEnabled())await click('train-walls')
    await click('cards')
    await click('forge')
    if(await button('evolve').isEnabled())await click('evolve')
    await click('cards')
    if(await button('upgrade').isEnabled())await click('upgrade')
    for(let n=0;n<10&&await button('repair').isEnabled();n++)await click('repair')
    await click('next')
    d=await read()
   }
   if(d.phase!=='combat')break
   if(command&&!slow&&d.wave===4&&!play.ally&&d.landing.soldiers.length>=3){
    if(mobile)await click('command')
    else await p.keyboard.press('c')
    await click('summon-phoenix')
    d=await read()
    assert.equal(d.command.tower,'thunder')
    play.ally=d.command.active.id
   }
   if(play.waves.at(-1)?.wave!==d.wave){
    const point={wave:d.wave,kills:d.kills,hp:d.fortress,seconds:Math.round(d.run.seconds)}
    play.waves.push(point)
    console.log(mode,point)
   }
   const {soldiers,ships,dragon,ready}=d.landing
   const nearest=soldiers.sort((a,b)=>b.z-a.z)[0]
   const ship=ships.filter(s=>s.remaining&&s.phase!=='withdraw').sort((a,b)=>b.z-a.z)[0]
   // Deliberately send every fifth shot out over open water on touch.
   if(ready&&missEvery&&(d.run.shots+1)%missEvery===0)await aim(d,55,25,-28)
   else if(dragon)await aim(d,0,5.1,dragon)
   else if(nearest)await aim(d,nearest.x,1+nearest.y,nearest.z)
   else if(ship)await aim(d,ship.x,3.2,ship.z)
   if(!slow&&soldiers.length>=9){
    const cast=key=>mobile?click(key):p.keyboard.press(key)
    if(!d.swordCooldown&&await button('g').isEnabled())await cast('g')
    else if(!d.fireCooldown&&d.mana>=65)await cast('f')
   }
   if(ready&&(dragon||nearest||ship))await shoot()
   const before=d
   d=await read(delay)
   if(d.phase==='combat')assert.ok(d.run.seconds>before.run.seconds,'clock stalled')
   play.maxDrought=Math.max(play.maxDrought,d.run.seconds-lastKill)
   if(d.kills!==before.kills)lastKill=d.run.seconds
   if(!slow&&!bossCaptured&&dragon&&d.bossHp&&dragon> -64&&d.target){
    const label=await p.locator('#target').boundingBox()
    assert.ok(label&&label.y>height*.55,'target label obscures the dragon')
    await snap('boss',d)
    bossCaptured=true
   }
  }
  if(seeded){
   play.events=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.omen.history)
   assert.ok(play.events.length>0)
  }
  Object.assign(play,{phase:d.phase,run:d.run,kills:d.kills,hp:d.fortress,bossSlain:d.bossSlain,stars:d.stars})
  console.log(mode,d.phase,d.run,d.kills,d.fortress,play.camps)
  if(slow){
   assert.equal(d.phase,'defeat')
   await click('restart')
   await click('next')
   d=await read(1)
   assert.deepEqual([d.phase,d.wave,d.kills,d.fortress,d.landing.ships.length],['combat',1,0,1000,5])
   play.retry=true
   await snap('retry',d)
  }else{
   assert.equal(d.phase,'victory')
   if(command)assert.equal(play.ally,'phoenix')
   if(missEvery)assert.ok(d.run.hits<d.run.shots)
   assert.ok(d.bossSlain||d.kills===200)
   assert.equal(play.waves.length,10)
   assert.deepEqual(play.camps,[3,6,9])
   assert.ok(bossCaptured)
  }
  qa.plays.push(play)
  qa.errors.push(...consoleErrors,...pageErrors)
  save('qa',qa)
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
 save('qa',qa)
}finally{await browser.close()}
