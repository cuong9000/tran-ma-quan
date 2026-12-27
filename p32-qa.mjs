// Run against local Vite. Each viewport has an isolated, empty Chrome profile.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const base=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const dir='artifacts/p32'
mkdirSync(dir,{recursive:true})
const qa={errors:[],views:[],slots:[],inputs:[],seed:3107,completed:false}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [width,height] of [[568,320],[1280,720],[844,390]]){
  const mobile=width!==1280
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>qa.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')qa.errors.push(m.text().slice(0,400))})
  p.on('response',r=>{if(r.status()>=400)qa.errors.push(r.url())})
  await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:0,shake:false})))
  const hook=(method,...args)=>p.evaluate(([m,a])=>window.__THREE_GAME_TEST_HOOKS__[m](...a),[method,args])
  const boot=async(path='')=>{
   await p.goto(base+path)
   await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
   await hook('setPausedForScreenshot',true)
  }
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const click=a=>button(a)[mobile?'tap':'click']()
  const read=()=>p.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const {challenge,phase,wave,kills,run,mana}=window.__THREE_GAME_DIAGNOSTICS__
   return {challenge,phase,wave,kills,run,mana}
  })
  const capture=async(name)=>{
   const shot=width+'-'+name+'.png'
   const data=await p.screenshot({path:dir+'/'+shot})
   const stats=await sharp(data).stats()
   assert.ok(stats.channels[0].stdev>10)
   const bounds=await p.evaluate(()=>Array.from(document.querySelectorAll('.trials button,.preparation button[data-a=next],.preparation .resume-trial,#hud .omen')).filter(b=>b.offsetHeight).map(b=>{
    const r=b.getBoundingClientRect()
    return {button:b.dataset.a??'banner',text:b.innerText,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
     visible:r.left>=-.5&&r.top>=-.5&&r.bottom<=innerHeight+.5&&r.right<=innerWidth+.5}
   }))
   qa.views.push({shot,bounds,...await read()})
   assert.ok(bounds.every(b=>b.visible),JSON.stringify(bounds))
   assert.ok(bounds.filter(b=>b.button.startsWith('trial-')).every(b=>b.h>=44))
  }
  await boot('?pass=hai-long-quan&seed='+qa.seed)
  await click('trial-calamity')
  assert.equal(await button('trial-calamity').getAttribute('aria-pressed'),'true')
  await capture('trial')
  await click('trial-nightmare')
  await click('next')
  assert.equal((await read()).challenge.mode,'nightmare')
  if(mobile)await click('pause')
  else await p.keyboard.press('Escape')
  await click('restart')
  assert.equal(await button('trial-nightmare').getAttribute('aria-pressed'),'true')
  await click('trial-normal')
  await click('next')
  if(mobile){await click('2');await click('fire')}
  else{await p.keyboard.press('2');await p.mouse.down();await p.mouse.up()}
  for(const t of [4.5,4.5])await hook('advanceForScreenshot',t)
  const before=await read()
  assert.ok(before.run.shots>0)
  assert.match(await p.locator('#hud .omen').innerText(),mobile?/Chạm Hỏa/:/Thiên Hỏa/)
  await capture('lesson')
  if(mobile)await click('f')
  else await p.keyboard.press('f')
  await hook('advanceForScreenshot',1)
  const after=await read()
  assert.equal(after.challenge.casts&4,4)
  assert.ok(after.mana<before.mana)
  qa.inputs.push({width,before,after})
  console.log('Controls OK',width)
  if(width===1280){
   await p.keyboard.press('Escape')
   await p.waitForFunction(()=>!document.pointerLockElement)
   let event
   for(let i=1;i<30;i++){
    event=await hook('p31Scene','mountain',7,i,'calamity')
    if(['flank','sky','heavy','swarm'].includes(event?.effect))break
   }
   await hook('advanceForScreenshot',event.warning+.5)
   assert.ok((await read()).challenge.arts.length)
   await capture('elite')
   await hook('p31Scene','coast',10,3107,'nightmare')
   await hook('advanceForScreenshot',3.1)
   assert.ok((await read()).challenge.boss)
   await capture('boss')
  }
  if(width===844){
   // Production menu and IndexedDB code; only the kill loop is accelerated.
   for(const mode of ['normal','calamity']){
    await boot()
    await click('map');await click('region-0')
    await click(mode==='normal'?'start':'raid')
    await click('trial-'+mode);await click('next')
    for(let i=0;i<3;i++)await hook('passObjective','wave')
    const point=await read()
    assert.equal(point.phase,'intermission')
    assert.equal(point.wave,3)
    assert.equal(point.challenge.mode,mode)
    qa.slots.push(point)
    await p.waitForFunction(async m=>{
     const {checkpoint}=await import('/src/save.ts')
     return (await checkpoint(undefined,'mountain',true,m))?.challenge?.mode===m
    },mode)
   }
   await boot();await click('continue')
   await p.locator('main.workshop:visible').waitFor()
   assert.equal((await read()).challenge.mode,'calamity')
   await click('menu');await click('map');await click('region-0');await click('raid')
   await click('trial-normal')
   await button('continue').waitFor()
   await capture('resume')
   await click('continue')
   const restored=await read()
   assert.equal(restored.phase,'intermission')
   assert.equal(restored.challenge.mode,'normal')
   assert.equal(restored.kills,qa.slots[0].kills)
   qa.restored=restored
   for(let attempt=1;attempt<=2;attempt++){
    await click('next')
    await hook('passObjective','defeat')
    await p.locator('main.defeat:visible').waitFor()
    assert.match(await p.locator('.result-banner p').innerText(),/Thiên Hỏa/)
    if(attempt===2)await capture('defeat')
    await click('continue')
    assert.equal((await read()).challenge.failures,attempt)
   }
   await click('menu');await click('map');await click('region-0');await click('raid')
   await click('trial-normal')
   assert.match(await p.locator('.orders').innerText(),/trợ lực/)
   await click('trial-calamity')
   assert.equal((await read()).challenge.failures,0)
   qa.streakIsolated=true
  }
  await p.close()
 }
 assert.deepEqual(qa.errors,[])
 qa.completed=true
 console.log('P32 Chrome OK',qa.views.length,'captures,',qa.slots.length,'camps')
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(qa,null,2)+'\n')
 await browser.close()
}
