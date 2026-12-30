// Run against the local dev server. The test profile skips to wave ten,
// but uses game.update, skill controls and Game.hit to drive each outcome.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'

const dir='artifacts/p58/',url=process.env.TMQ_URL||'http://127.0.0.1:5186/'
mkdirSync(dir,{recursive:true})
const zones=['mountain','coast','grove','heaven','abyss']
const runId='p58-'+Date.now(),states=[],errors=[]
const sizes=[['desktop',1280,720],['touch',844,390]]
const captures=sizes.flatMap(([mode,width,height])=>zones.map(zone=>({mode,width,height,zone,file:mode+'-'+zone+'.jpg'})))
const save=(file,data)=>writeFileSync(dir+file,JSON.stringify(data,null,1)+'\n')
save('manifest.json',{runId,captures})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [mode,width,height] of sizes){
  const touch=mode==='touch'
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,350));console.error(errors.at(-1))}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(t=>localStorage.setItem('tmqSettings',JSON.stringify({quality:t?0:1,muted:true})),touch)
  await p.goto(url+'?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const state=()=>p.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const {phase,ritual,invocation,bossId,bossHp,renderer,frostCooldown,region,simTime}=window.__THREE_GAME_DIAGNOSTICS__
   const bar=document.querySelector('#bossBar')
   const rect=bar.getBoundingClientRect()
   const fits=rect.width>0&&rect.left>=0&&rect.right<=innerWidth+.5&&rect.top>=0&&rect.bottom<=innerHeight
   return {phase,region,ritual,invocation,bossId,bossHp,renderer,frostCooldown,simTime,fits}
  })
  const load=zone=>p.evaluate(async zone=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p22Scene({zone,form:3,integrity:1,seed:58,entry:zone==='mountain'?6.4:4.5,ritual:1.8})
  },zone)
  const advance=dt=>p.evaluate(dt=>window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(dt),dt)
  const shot=key=>p.screenshot({path:dir+key+'.jpg',quality:91})
  for(const zone of zones){
   await load(zone)
   const charge=await state()
   console.log(mode,zone,charge.invocation.stage,charge.bossId)
   assert.equal(charge.region,zone)
   assert.equal(charge.phase,'combat')
   assert.equal(charge.invocation.stage,'ritual')
   assert.ok(charge.fits&&charge.ritual.hits===4&&charge.invocation.pieces>0)
   const image=await shot(mode+'-'+zone)
   const region=await sharp(image).extract({left:width/4,top:Math.floor(height*.24),width:width/2,height:Math.floor(height*.5)}).png().toBuffer()
   const contrast=(await sharp(region).stats()).channels.map(c=>Math.round(c.stdev))
   assert.ok(Math.min(...contrast)>14)
   await advance(charge.ritual.left+.15)
   const released=await state()
   assert.equal(released.invocation.stage,'release')
   assert.ok(!released.ritual.broken&&released.ritual.flash>0&&!released.invocation.pieces)
   if(!touch)await shot('release-'+zone)
   await load(zone)
   await p.evaluate(()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    for(let i=0;i<4;i++)h.p58Hit()
    h.advanceForScreenshot(.13)
   })
   const broken=await state()
   assert.equal(broken.invocation.stage,'break')
   assert.ok(broken.ritual.broken&&broken.invocation.pieces===0&&broken.invocation.triangles>0)
   if(!touch)await shot('break-'+zone)
   await advance(1.16)
   const after=await state()
   assert.notEqual(after.invocation.stage,'break')
   assert.ok(after.ritual.broken&&after.ritual.flash===0)
   states.push({zone,mode,charge,contrast,released,broken,after})
   save('checks.json',{runId,states,errors})
  }
  await load('grove')
  const before=await state()
  if(touch)await p.locator('[data-a="q"]:visible').first().tap()
  else await p.keyboard.press('q')
  await advance(.32)
  const iced=await state()
  assert.ok(iced.frostCooldown>0)
  assert.equal(iced.ritual.left,before.ritual.left)
  assert.equal(iced.invocation.stage,'ritual')
  if(!touch)await shot('ice')
  states.push({mode,input:touch?'tap':'Q',before,iced})
  await p.close()
 }
 save('checks.json',{runId,states,errors})
 assert.deepEqual(errors,[])
 console.log('PASS',captures.length,'boss fights and 2 ice tests')
}finally{await b.close()}
