import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const pilot=process.argv.includes('--pilot'),release=process.argv.includes('--release')
const dir='artifacts/p44'+(pilot?'/checks':release?'/checks/release':'')
mkdirSync(dir,{recursive:true})
const server=release?await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4277,strictPort:true,open:false}}):null
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],rows=[]
try{
 if(process.argv.includes('--video')){
  const viewport={width:1280,height:720}
  const page=await browser.newPage({viewport,recordVideo:{dir:dir+'/checks',size:viewport}})
  const video=page.video()
  await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('.home-menu h1 img:visible').waitFor()
  await page.waitForTimeout(1900)
  await page.mouse.move(1030,352,{steps:14})
  await page.mouse.down()
  await page.mouse.move(597,352,{steps:45})
  await page.waitForTimeout(475)
  await page.mouse.up()
  await page.waitForTimeout(900)
  await page.locator('[data-lang=en]').click()
  await page.waitForTimeout(1900)
  await page.close()
  await video.saveAs(dir+'/dawn.webm')
 }
 for(const [mode,width,height,q] of [['desktop',1440,810,1],['mobile',844,390,0],['portrait',390,844,1],['wide',1800,760,2],['compact',640,360,0]]){
  if(pilot&&mode==='compact')continue
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(16000)
  p.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality})),q)
  const shot=async name=>p.screenshot({path:dir+'/'+mode+'-'+name+'.jpg',quality:92})
  const press=async selector=>{
   const el=p.locator(selector+':visible').first()
   if(touch)await el.tap()
   else await el.click()
  }
  await p.goto(release?'http://127.0.0.1:4277/':'http://127.0.0.1:5173/')
  await p.locator('.home-menu h1 img:visible').waitFor()
  await p.waitForTimeout(550)
  const snapshot=await shot('home')
  const data=await p.evaluate(()=>({
   renderer:window.__THREE_GAME_DIAGNOSTICS__?.renderer,
   menu:[...document.querySelectorAll('.home-menu button,.language-switch button,.sound-switch')].map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return {button:el.dataset.a||el.dataset.lang,x,y,width,height}
   })
  }))
  console.log(mode,data.renderer)
  rows.push({mode,width,height,q,...data})
  if(!pilot){
   assert.ok(data.menu.every(b=>b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1),mode+' menu fits')
   if(!touch)await p.mouse.move(width*.88,height*.67)
   const stats=await p.evaluate(async()=>{
    const frames=[],draws=[],tris=[]
    let t0=performance.now(),last=t0
    while(last-t0<1650){
     const t=await new Promise(r=>requestAnimationFrame(r))
     const info=window.__THREE_GAME_DIAGNOSTICS__?.renderer
     if(info){draws.push(info.calls);tris.push(info.triangles)}
     if(t>last)frames.push(t-last)
     last=t
    }
    return {fps:Math.round(frames.length*1000/(last-t0)),p95:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)],maxDraws:draws.length?Math.max(...draws):null,maxTris:tris.length?Math.max(...tris):null}
   })
   Object.assign(rows.at(-1),stats)
   const motion=await shot('motion')
   const thumb=buf=>sharp(buf).resize(256).greyscale().raw().toBuffer()
   const a=await thumb(snapshot),b=await thumb(motion)
   const change=b.reduce((n,v,i)=>n+Number(Math.abs(v-a[i])>8),0)/a.length
   rows.at(-1).change=change
   assert.ok(change>.002)
   if(!release){
    assert.ok(stats.maxDraws<150)
    assert.ok(stats.maxTris<300000)
   }
   if(mode==='desktop'||mode==='mobile'){
    // Drag over the right side, keeping the touch away from menu controls.
    const client=await p.context().newCDPSession(p)
    await p.evaluate(()=>document.addEventListener('gotpointercapture',e=>{
     window.__capturedScene=e.target.closest('main.home')!==null
    },{once:true}))
    const move=async (x,type='touchMove')=>{
     if(touch)await client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:Math.round(width*x),y:Math.round(height*.52)}]:[]})
     else if(x)await p.mouse.move(x*width,.52*height)
    }
    await move(.86,'touchStart')
    if(!touch)await p.mouse.down()
    for(let n=1;n<=14;n++)await move(.86-.026*n)
    await p.waitForTimeout(340)
    await shot('drag')
    assert.ok(await p.evaluate(()=>window.__capturedScene),'scene drag captured')
    if(touch)await move(0,'touchEnd')
    else await p.mouse.up()
    await client.detach()
    await p.waitForTimeout(800)
    await p.locator('.home-menu').waitFor()
   }
   await press('[data-lang="en"]')
   await p.waitForTimeout(240)
   assert.equal(await p.locator('.home-menu h1 span:visible').innerText(),'TRẤN MA QUAN')
   await shot('english')
   if(mode==='desktop'||mode==='mobile'){
    await press('[data-a=map]')
    await p.locator('#relief').waitFor()
    await press('[data-a=home]')
    await press('[data-a=arsenal]')
    await press('[data-a=home]')
    await press('[data-a=settings]')
    await press('[data-a=settings]')
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForTimeout(300)
    const still=await shot('quiet')
    await p.waitForTimeout(500)
    const again=await p.screenshot({type:'jpeg',quality:92})
    assert.ok(still.equals(again),'reduced motion is still')
    await p.emulateMedia({reducedMotion:'no-preference'})
    await press('[data-a=start]')
    await press('[data-a=next]')
    await p.locator('#wave:visible').filter({hasText:/Wave/i}).waitFor()
    await p.waitForTimeout(350)
    await shot('combat')
    if(touch)await press('[data-a=pause]')
    else await p.keyboard.press('Escape')
    await press('[data-a=menu]')
    await press('[data-lang=vi]')
    await p.locator('.home-menu').waitFor()
    await shot('return')
   }
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify({errors,rows},null,2))
 if(release)writeFileSync('artifacts/p44/release.json',JSON.stringify({errors,rows},null,2))
 await browser.close()
 await server?.close()
}
