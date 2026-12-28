// Exercise the real order, summon, fire and sword controls with a seeded
// late-wave stress fixture. This is separate from the full campaign runs.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const towers=process.argv.includes('--p42')
const dir=towers?'artifacts/p42/checks/stress':'artifacts/p41',baseline=process.argv.includes('--before'),live=process.argv.includes('--live')
const zones=['coast','mountain','grove','heaven','abyss']
const pilot=towers||process.argv.includes('--pilot')
const pass=live?'live':baseline?'before':pilot?'pilot':'after'
const modes=baseline||pilot||live?['mobile']:['mobile','desktop']
const times=[0,.38,.68,.96,1.24,1.69,2.12,2.53,3.15]
const rows=[],errors=[],runId=(towers?'p42-':'p41-')+Date.now()
mkdirSync(dir,{recursive:true})
const save=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,1)+'\n')
const captures=modes.flatMap(mode=>zones.map(zone=>({mode,state:zone,report:dir+'/'+pass+'-'+mode+'-'+zone+'.json'})))
save('manifest-'+pass,{version:1,runId,captures})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  await p.routeWebSocket('**/*',()=>{})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const use=async(a,key)=>{
   if(!mobile&&key)await p.keyboard.press(key)
   else await p.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
   await wait()
  }
  const open=async()=>{
   await use('command','c')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.open&&!document.pointerLockElement)
   await wait()
  }
  const buttons=async()=>{
   const list=await p.locator('.tactics button').evaluateAll(all=>all.map(el=>{
    const {x,y,width,height,right,bottom}=el.getBoundingClientRect()
    return {a:el.dataset.a,x,y,width,height,right,bottom,fits:el.scrollWidth<=el.clientWidth+1&&
     el.scrollHeight<=el.clientHeight+1&&right<=innerWidth&&bottom<=innerHeight&&x>=0&&y>=0,
     pressed:el.ariaPressed}
   }))
   assert.ok(list.every((v,i)=>v.fits&&v.width>=44&&v.height>=44&&(!i||v.x>=list[i-1].right)),JSON.stringify(list))
   return list
  }
  for(const zone of zones){
   const name=pass+'-'+mode+'-'+zone,frames=[]
   const boss=await p.evaluate(async zone=>{
    if(document.pointerLockElement)await new Promise(r=>{
     document.addEventListener('pointerlockchange',r,{once:true});document.exitPointerLock()
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    return h.p41Boss(zone)
   },zone)
   await wait()
   console.log(mode,zone,boss)
   assert.ok(boss.hp>0)
   await open()
   const focus=await p.locator('[data-a="order-focus"]').getAttribute('title')
   if(!baseline&&!pilot)assert.deepEqual((await buttons()).map(b=>b.a),['order-defend','order-attack','order-focus','order-boss'])
   if(!baseline&&!pilot&&!live&&zone==='mountain'){
    assert.equal(focus,'Ngưu Ma (T)')
    await use('order-focus','t')
    assert.equal(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.command.order),'focus')
    assert.equal(await p.locator('#bossBar.locked').count(),0)
    await open()
    assert.deepEqual((await buttons()).filter(v=>v.pressed==='true').map(v=>v.a),['order-focus'])
   }
   if(live)await use('order-boss','b')
   else await use('order-attack','a')
   await p.waitForTimeout(260);await open()
   if(mobile)await use('inspect-immortal')
   await use('summon-immortal','5')
   if(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='paused'))await use('resume')
   await use('f','f');await use('g','g')
   if(live){
    const sample=await p.evaluate(async uid=>{
     const h=window.__THREE_GAME_TEST_HOOKS__,next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     let start=await next(),last=start,peak=0,calls=0,seen=false,strikes=0
     const dt=[]
     h.setPausedForScreenshot(false)
     do{
      const now=await next(),d=window.__THREE_GAME_DIAGNOSTICS__
      dt.push(now-last);last=now
      peak=Math.max(peak,d.renderer.triangles)
      calls=Math.max(calls,d.renderer.calls)
      if(d.command.active?.targetUid===uid&&d.command.order==='focus')seen=true
      strikes=Math.max(strikes,d.command.active?.strikes??0)
     }while(last-start<3150)
     h.setPausedForScreenshot(true)
     dt.sort((a,b)=>a-b)
     return {peak,calls,seen,strikes,elapsedMs:Math.round(last-start),frames:dt.length,
      fps:+(dt.length*1000/(last-start)).toFixed(1),p95Ms:+dt[Math.floor(dt.length*.95)].toFixed(1)}
    },boss.uid)
    const result={runId,mode,state:zone,boss,focus,...sample}
    console.log(sample)
    rows.push(result);save(name,result)
    assert.ok(sample.seen&&sample.strikes>=1)
    continue
   }
   let last=0,channels
   for(const t of times){
    if(t>0)await p.evaluate(dt=>window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(dt),t-last)
    last=t
    await wait()
    const frame=await p.evaluate(()=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__,s=d.command.active
     return {phase:d.phase,order:d.command.order,age:s?.age,hp:s?.hp,id:s?.id,strikes:s?.strikes,lock:s?.targetUid,
      name:s?.target,boss:d.bossId,hpBoss:d.bossHp,round:d.battle?.round,troops:d.troops,meteor:d.fireCooldown,
      swords:d.swordCooldown,blades:d.blades,embers:d.embers,renderer:d.renderer}
    })
    frames.push(frame)
    if(t===.68){
     const buf=await p.screenshot({path:dir+'/'+name+'.png'})
     channels=(await sharp(buf).stats()).channels.slice(0,3).map(c=>Math.round(c.stdev))
     assert.ok(Math.max(...channels)>10)
    }
    if(t===1.24&&!baseline)await p.screenshot({path:dir+'/'+name+'-impact.png'})
   }
   const peak=Math.max(...frames.map(r=>r.renderer.triangles)),calls=Math.max(...frames.map(r=>r.renderer.calls))
   const groups=await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.drawGroups())
   if(process.argv.includes('--pilot')){
    const parts=await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.drawGroups(true))
    mkdirSync(dir+'/checks',{recursive:true})
    save('checks/'+name+'-detail',Object.entries(parts).sort((a,b)=>b[1].tris-a[1].tris))
   }
   const row={runId,mode,state:zone,boss,focus,peak,calls,channels,frames,groups}
   rows.push(row);save(name,row)
   console.log('peak',peak,calls,'target',frames[2].name,'focus',focus)
   assert.ok(frames.every(r=>r.round===5&&r.phase==='combat'&&r.boss===boss.id&&r.id==='immortal'&&r.order==='attack'))
   assert.ok(frames.every(r=>r.meteor>0&&r.swords>0))
   assert.ok(frames.at(-1).strikes>=2)
   assert.ok(frames.some(r=>r.lock===boss.uid))
   if(!baseline&&!pilot){
    await open()
    await use('order-boss','b')
    await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(.62))
    await wait()
    const lock=await p.evaluate(()=>{
     const c=window.__THREE_GAME_DIAGNOSTICS__.command
     return {order:c.order,uid:c.active?.targetUid,target:c.active?.target,strikes:c.active?.strikes,
      label:document.querySelector('#bossBar.locked strong')?.innerText}
    })
    console.log('lock',lock)
    assert.equal(lock.order,'focus')
    assert.equal(lock.uid,boss.uid)
    assert.ok(lock.strikes>frames.at(-1).strikes&&lock.label?.startsWith('◎'))
    await p.screenshot({path:dir+'/target-'+mode+'-'+zone+'.png'})
    await open()
    const bar=await buttons()
    assert.deepEqual(bar.filter(v=>v.pressed==='true').map(v=>v.a),['order-boss'])
    assert.equal(bar.at(-1).a,'withdraw')
    await p.waitForTimeout(480)
    await p.screenshot({path:dir+'/lock-'+mode+'-'+zone+'.png'})
    if(mobile&&zone==='mountain'){
     for(const [width,height] of [[568,320],[390,844]]){
      await p.setViewportSize({width,height});await wait()
      lock['size'+width]=await buttons()
      await p.screenshot({path:dir+'/lock-'+width+'.png'})
     }
     await p.setViewportSize(viewport);await wait()
    }
    await use('withdraw','r')
    assert.equal(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.command.exit),'recalled')
    Object.assign(row,{lock,bar});save(name,row)
   }
  }
  if(live){
   const sink=await p.evaluate(async()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    await h.p41Boss('coast')
    return h.p41Sink()
   })
   save('convoy',sink)
   for(const [i,ship] of sink.start.entries()){
    assert.ok(ship.batched&&!ship.alive&&ship.visible)
    assert.ok(sink.sinking[i].visible&&sink.sinking[i].y<ship.y-1)
    assert.ok(!sink.end[i].visible)
   }
  }
  await p.close()
 }
 assert.equal(rows.length,captures.length)
 if(pass==='after'||towers){
  const source=towers?'artifacts/p41/profile-after.json':dir+'/profile-before.json'
  const reference=JSON.parse(readFileSync(source,'utf8')).rows.filter(r=>r.mode==='mobile')
  for(const {state,frames} of reference){
   const row=rows.find(r=>r.state===state&&r.mode==='mobile')
   assert.ok(row.peak<300000&&row.calls<=150,state+' exceeds low quality budget')
   for(const [i,f] of frames.entries()){
    for(const key of ['hp','hpBoss','troops','strikes','order','meteor','swords']){
     assert.equal(row.frames[i][key],f[key],state+' '+i+' '+key)
    }
   }
  }
 }
 assert.deepEqual(errors,[])
 if(towers)writeFileSync('artifacts/p42/profile.json',JSON.stringify({runId,rows,errors},null,1)+'\n')
}finally{save('profile-'+pass,{runId,rows,errors});await browser.close()}
