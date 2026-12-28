import {preview} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p40',errors=[],runs=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const revision of ['p39','p40']){
  const outDir='artifacts/'+revision+'/dist'
  if(revision==='p39'&&!existsSync(outDir+'/index.html'))continue
  const site=await preview({build:{outDir},preview:{host:'127.0.0.1',port:4274,open:false}})
  try{
   for(const mobile of [true,false]){
    const mode=mobile?'mobile':'desktop',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
    const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
    page.setDefaultTimeout(10000)
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
    await page.goto(site.resolvedUrls.local[0])
    assert.equal(await page.evaluate(()=>typeof window.__THREE_GAME_TEST_HOOKS__),'undefined')
    const use=a=>page.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
    await use('start')
    await use('trial-nightmare');await use('trial-calamity');await use('trial-normal')
    await use('next')
    const ammo=n=>page.waitForFunction(n=>document.querySelector('#ammo b')?.innerText.includes(n+' / 30'),n)
    await ammo(30)
    if(mobile)await use('fire')
    else await page.mouse.click(640,360)
    await ammo(29)
    await page.waitForTimeout(2300)
    const timing=await page.evaluate(async()=>{
     const marks=[]
     const gl=document.querySelector('canvas').getContext('webgl2')
     const ext=gl.getExtension('WEBGL_debug_renderer_info')
     const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
     const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     let start=await next(),last=start
     do{
      const t=await next()
      marks.push(t-last);last=t
     }while(last-start<3000)
     marks.sort((a,b)=>a-b)
     return {gpu,frames:marks.length,elapsedMs:Math.round(last-start),fps:Math.round(marks.length*10000/(last-start))/10,
      p95Ms:+marks[Math.floor(marks.length*.95)].toFixed(2),heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)}
    })
    console.log(revision,mode,timing.frames,timing.fps,timing.p95Ms)
    runs.push({revision,mode,viewport,timing})
    if(revision==='p40'){
     await page.screenshot({path:dir+'/production-'+mode+'-battle.png'})
     if(mobile)await use('command')
     else await page.keyboard.press('c')
     await use('inspect-immortal');await use('guardian-zoom')
     await page.waitForTimeout(520)
     const zoom=page.locator('[data-a="guardian-zoom"]')
     assert.equal(await zoom.getAttribute('aria-pressed'),'true')
     await page.screenshot({path:dir+'/production-'+mode+'-face.png'})
     const stage=page.locator('.guardian-stage')
     if(mobile){
      const box=await stage.boundingBox(),session=await page.context().newCDPSession(page)
      const x=box.x+box.width*.62,y=box.y+box.height*.52
      for(const [type,dx] of [['touchStart',0],['touchMove',box.width*.13],['touchEnd',0]]){
       await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y}]})
      }
     }else{
      await stage.focus()
      for(let j=0;j<3;j++)await page.keyboard.press('ArrowRight')
     }
     await page.waitForTimeout(220)
     const a=await page.screenshot({path:dir+'/production-'+mode+'-side.png'})
     await use('guardian-art')
     await page.waitForTimeout(650)
     await page.screenshot({path:dir+'/production-'+mode+'-art.png'})
     await page.locator('.survival-trait[aria-pressed="false"]').waitFor()
     assert.equal(await zoom.getAttribute('aria-pressed'),'true')
     if(mobile)await page.setViewportSize({width:568,height:320})
     await use('inspect-tiger')
     assert.equal(await zoom.getAttribute('aria-pressed'),'false')
     await use('inspect-immortal');await use('guardian-zoom')
     await page.waitForTimeout(350)
     if(mobile)await page.screenshot({path:dir+'/production-small.png'})
     assert.ok(a.length>20000)
     await use('command-close')
     await page.locator('#hud .command-toggle').waitFor()
    }
    await page.close()
   }
  }finally{await site.close()}
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 writeFileSync(dir+'/production.json',JSON.stringify({runs,errors},null,2)+'\n')
}
