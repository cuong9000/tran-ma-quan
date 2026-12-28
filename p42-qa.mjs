// Render real pass scenes with a fixed simulation clock for comparable views.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/p42',pilot=process.argv.includes('--pilot')
const pitches={coast:-31.5,mountain:0,grove:-4.6,heaven:10,abyss:-5}
const rows=[],errors=[],runId='p42-'+Date.now()
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of process.argv.includes('--touch')?[true]:pilot?[false]:[false,true]){
  const mode=mobile?'mobile':'desktop'
  const viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  await p.routeWebSocket('**/*',()=>{})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const scene=async(zone,wave=1,age=4)=>p.evaluate(async args=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p24Scene(args)
  },{zone,wave,seconds:age,age,trial:true})
  const shoot=async(name,options={},step=0)=>{
   const sample=await p.evaluate(({options,step})=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    if(step)h.advanceForScreenshot(step)
    return h.p42View(options)
   },{options,step})
   await wait()
   const file=mode+'-'+name+'.jpg'
   const buf=await p.screenshot({path:dir+'/'+file,quality:93})
   const channels=(await sharp(buf).stats()).channels.slice(0,3).map(c=>Math.round(c.stdev))
   assert.ok(Math.max(...channels)>10)
   const renderer=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer)
   rows.push({file,...sample,channels,renderer})
   console.log(file,sample.yaw,sample.pitch,sample.posts.map(o=>o.ndc[0].toFixed(2)),sample.shots.length)
   return sample
  }
  for(const [zone,pitch] of Object.entries(pitches)){
   await scene(zone)
   const base=await shoot(zone,{pitch})
   assert.deepEqual(base.posts.map(o=>o.visible),[false,false])
   const sidePitch=zone==='coast'?-16:-6
   for(const sign of [-1,1]){
    const side=await shoot(zone+(sign<0?'-left':'-right'),{yaw:-sign*63,pitch:sidePitch})
    assert.deepEqual(side.posts.map(o=>o.visible),[sign<0,sign>0])
    assert.deepEqual(side.posts.map(o=>o.floor),base.posts.map(o=>o.floor))
   }
   if(zone==='coast'){
    const turn=await shoot('right',{yaw:-50,pitch:-18})
    assert.deepEqual(turn.posts.map(o=>o.floor),base.posts.map(o=>o.floor))
    assert.deepEqual(turn.posts.map(o=>o.muzzle),base.posts.map(o=>o.muzzle))
    assert.deepEqual(turn.posts.map(o=>o.visible),[false,true])
    const close=await shoot('zoom',{yaw:-76,pitch:-14,zoom:true,level:2,kind:'ice'})
    assert.deepEqual(close.posts.map(o=>o.floor),base.posts.map(o=>o.floor))
    if(!pilot){
     // Turn and zoom through the browser's input path, without assigning
     // the new camera angle in the diagnostic hook.
     if(!mobile)await p.mouse.move(406,391)
     await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.p42View({yaw:0,zoom:false}))
     if(mobile){
      const session=await p.context().newCDPSession(p)
      const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:172,id:1}]:[]})
      await touch('touchStart',321)
      for(let i=1;i<=6;i++){
       await touch('touchMove',321+i*32)
       await p.waitForTimeout(48)
      }
      await p.waitForTimeout(160)
      await touch('touchEnd')
      await session.detach()
     }else await p.mouse.move(790,391,{steps:6})
     const read=()=>p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.p42View())
     const dragged=await read()
     assert.ok(Math.abs(dragged.yaw+40.32)<.5,JSON.stringify(dragged))
     assert.deepEqual(dragged.posts.map(o=>o.visible),[false,true])
     assert.deepEqual(dragged.posts.map(o=>o.floor),base.posts.map(o=>o.floor))
     const zoomButton=p.locator('[data-a="zoom"]:visible').first()
     if(mobile){await wait();await zoomButton.tap()}
     else await p.mouse.down({button:'right'})
     await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.zoom,{},{timeout:2500})
     const aimed=await read()
     assert.equal(aimed.zoom,true)
     if(mobile)await zoomButton.tap()
     else await p.mouse.up({button:'right'})
     await p.waitForFunction(()=>!window.__THREE_GAME_DIAGNOSTICS__.zoom,{},{timeout:2500})
     const released=await read()
     assert.equal(released.zoom,false)
     const input={yaw:dragged.yaw,visible:dragged.posts.map(o=>o.visible),zoom:aimed.zoom,released:!released.zoom}
     if(mobile){
      const session=await p.context().newCDPSession(p)
      const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:172,id:1}]:[]})
      await touch('touchStart',620)
      for(let i=1;i<=6;i++)await touch('touchMove',620-i*84)
      await touch('touchEnd')
      await session.detach()
      await zoomButton.tap()
      await wait()
      const fast=await read()
      assert.deepEqual(fast.posts.map(o=>o.visible),[true,false])
      assert.equal(fast.zoom,true)
      await zoomButton.tap()
      await wait()
      assert.equal((await read()).zoom,false)
      input.fastSwipe={yaw:fast.yaw,zoom:fast.zoom,released:true}
     }
     rows.push({mode,input})
     for(const [name,yaw,pitch] of [['left-limit',85,-20],['right-limit',-85,-20],['beach',0,-60],['sky',0,33]]){
      const state=await shoot(name,{yaw,pitch,zoom:false})
      assert.deepEqual(state.posts.map(o=>o.floor),base.posts.map(o=>o.floor))
     }
     const damage=await shoot('damage',{yaw:63,pitch:-23,level:3,kind:'flame',hp:.2})
     assert.equal(damage.stage,3)
     assert.ok(damage.masonry<base.masonry)
     const repair=await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.p42View({hp:1}))
     assert.equal(repair.masonry,base.masonry)
    }
   }
  }
  if(!pilot){
   await scene('mountain',4,1)
   await shoot('ready',{yaw:-57,pitch:-5,level:1,kind:'thunder'})
   // Find fresh volleys produced by the running garrison, never inject bolts.
   const findShot=()=>p.evaluate(()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    for(let i=0;i<210;i++){
     h.advanceForScreenshot(1/30)
     const frame=h.p42View()
     const bolt=frame.shots.find(v=>v.tower&&v.age<.07)
     if(bolt)return bolt
    }
   })
   const first=await findShot()
   assert.ok(first,'no tower shot')
   await shoot('release')
   await shoot('flight',{},.118)
   const mid=await shoot('mid-turn',{yaw:first.side>0?-71:71,zoom:true},.087)
   assert.ok(mid.shots.some(v=>v.tower&&v.side===first.side))
   await shoot('reload',{zoom:false,yaw:-57},.28)
   const second=await findShot()
   assert.equal(second?.side,-first.side)
   await shoot('opposite',{yaw:57},.105)
   // Let the game clock and the actual renderer run together.
   const timing=await p.evaluate(async()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    const next=()=>new Promise(r=>requestAnimationFrame(r))
    let previous=await next(),start=previous
    const dt=[],sides=new Set()
    h.setPausedForScreenshot(false)
    do{
     const t=await next()
     dt.push(t-previous);previous=t
     const d=window.__THREE_GAME_DIAGNOSTICS__
     sides.add(d.phase)
    }while(previous-start<2600)
    h.setPausedForScreenshot(true)
    return {frames:dt.length,elapsed:Math.round(previous-start),states:[...sides]}
   })
   rows.push({mode,timing})
   assert.deepEqual(timing.states,['combat'])
   assert.ok(timing.frames>3)
   if(mobile){
    await p.setViewportSize({width:390,height:844})
    await wait()
    await shoot('portrait',{yaw:-69,pitch:-5})
    await p.setViewportSize(viewport)
   }
  }
  await p.close()
 }
}finally{
 await browser.close()
 writeFileSync(dir+'/'+(pilot?'pilot':'qa')+'.json',JSON.stringify({runId,rows,errors},null,1)+'\n')
}
assert.deepEqual(errors,[])
