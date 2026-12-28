import {preview} from 'vite'
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const hosted=process.argv.includes('--hosted'),release=process.argv.includes('--release')
const dir=(process.argv.includes('--p42')?'artifacts/p42':'artifacts/p41')+(hosted?'/checks/hosted':release?'/checks/release':''),errors=[],runs=[]
mkdirSync(dir,{recursive:true})
const site=hosted?null:await preview({build:{outDir:release?'dist':dir+'/dist'},preview:{host:'127.0.0.1',port:4275,open:false}})
const url=hosted?'https://game2.cuongnm.click/':site.resolvedUrls.local[0]
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of [true,false]){
  const mode=mobile?'mobile':'desktop',viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  p.setDefaultTimeout(14000)
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
  const response=await p.goto(url,{timeout:60000})
  assert.equal(response.status(),200)
  if(hosted||release)assert.ok((await response.text()).includes('<!-- pixelfx'))
  if(hosted){
   const current=await p.request.get(url+'game2-version.txt?check='+Date.now())
   assert.equal((await current.text()).trim(),revision)
  }
  assert.equal(await p.evaluate(()=>typeof window.__THREE_GAME_TEST_HOOKS__),'undefined')
  const use=a=>p.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
  await use('start');await use('trial-calamity');await use('next')
  const ammo=n=>p.waitForFunction(n=>document.querySelector('#ammo b')?.innerText.includes(n+' / 30'),n)
  await ammo(30)
  if(mobile)await use('fire')
  else await p.mouse.click(viewport.width/2,viewport.height/2)
  await ammo(29)
  if(process.argv.includes('--p42')){
   const zoom=p.locator('#hud button[data-a="zoom"]')
   if(mobile)await use('zoom')
   else await p.mouse.down({button:'right'})
   await p.waitForFunction(()=>document.querySelector('#hud button[data-a="zoom"]')?.ariaPressed==='true')
   if(mobile)await use('zoom')
   else await p.mouse.up({button:'right'})
   await p.waitForFunction(()=>document.querySelector('#hud button[data-a="zoom"]')?.ariaPressed==='false')
   assert.equal(await zoom.count(),1)
  }
  await p.waitForTimeout(2000)
  const timing=await p.evaluate(async()=>{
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
    p95Ms:+marks[Math.floor(marks.length*.95)].toFixed(2)}
  })
  await p.screenshot({path:dir+'/production-'+mode+'.png'})
  if(mobile)await use('command')
  else await p.keyboard.press('c')
  await p.locator('.command-sheet').waitFor()
  assert.equal(await p.locator('[data-a="order-boss"]').count(),0)
  await p.keyboard.press('b')
  assert.equal(await p.locator('.tactics [aria-pressed="true"]').getAttribute('data-a'),'order-defend')
  await use('inspect-immortal');await use('guardian-zoom')
  assert.equal(await p.locator('[data-a="guardian-zoom"]').getAttribute('aria-pressed'),'true')
  await p.waitForTimeout(650)
  await p.screenshot({path:dir+'/production-'+mode+'-face.png'})
  await use('command-close')
  await p.locator('#hud .command-toggle').waitFor()
  await p.close()
  runs.push({mode,viewport,timing})
  console.log(mode,timing)
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 await site?.close()
 writeFileSync(dir+'/production.json',JSON.stringify({runs,errors,...(hosted?{url,revision}:{})},null,2)+'\n')
}
