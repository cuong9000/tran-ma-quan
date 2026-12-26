// npm run build && node loading-qa.mjs. Exercise the real production UI with cold browser profiles.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {preview} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'

const dir='artifacts/loading'
const regions=[
 ['mountain','son-mon-dusk.webp'],
 ['coast','long-bay.webp','storm.webp'],
 ['grove','u-minh-coc.webp'],
 ['heaven','thien-tien-dai.webp'],
 ['abyss','ma-vuc.webp']
]
const skies=regions.flatMap(([, ...images])=>images)
const shared=['bastion.webp','cards.webp','frost.webp','spirit.webp']
const viewports={desktop:{width:1280,height:720},mobile:{width:844,height:390}}
const manifest={version:1,runId:'loading-'+Date.now(),captures:[],artifacts:[dir+'/qa.json']}
const write=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n')
mkdirSync(dir,{recursive:true})
for(const mode of Object.keys(viewports))for(const [state] of regions){
 manifest.captures.push({mode,state,report:dir+'/'+mode+'-'+state+'.json'})
}
write(dir+'/manifest.json',manifest)
const chunks=Object.fromEntries(readdirSync('dist/assets').filter(f=>f.endsWith('.js')).map(f=>[f,statSync('dist/assets/'+f).size]))
assert.ok(Object.keys(chunks).length>0&&Math.max(...Object.values(chunks))<500000)
const qa={runId:manifest.runId,chunks,home:{},plays:[],errors:[]}
const server=await preview({preview:{host:'127.0.0.1',port:4190,strictPort:true}})
const url=server.resolvedUrls.local[0]
const resources=p=>p.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
 .map(e=>({file:e.name.split('/').at(-1)||'index.html',bytes:e.decodedBodySize})))
const total=entries=>entries.reduce((sum,e)=>sum+e.bytes,0)
const frame=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
const button=(p,id)=>p.locator('[data-a="'+id+'"]:visible').first()
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 qa.browser=browser.version()
 for(const [mode,viewport] of Object.entries(viewports)){
  const mobile=mode==='mobile'
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(45000)
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>pageErrors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  p.on('requestfailed',r=>qa.errors.push(r.url()))
  p.on('response',r=>{if(r.status()>=400)qa.errors.push(r.url())})
  const use=id=>button(p,id)[mobile?'tap':'click']()
  await p.goto(url)
  await button(p,'map').waitFor()
  await p.waitForLoadState('networkidle')
  assert.equal(await p.evaluate(()=>!!(window.__THREE_GAME_TEST_HOOKS__||window.__THREE_GAME_DIAGNOSTICS__)),false)
  const home=await resources(p)
  qa.home[mode]={bytes:total(home),resources:home}
  assert.ok(total(home)<2500000)
  assert.ok(!home.some(e=>[...shared,...skies].includes(e.file)||/^(bay|heavenWorld|groveWorld|abyssWorld)-/.test(e.file)))
  console.log(mode,'home',total(home))
  const expected=[...shared]
  for(const index of mobile?[4,3,2,1,0]:[0,1,2,3,4]){
   const [state,...images]=regions[index]
   const slot=manifest.captures.find(c=>c.mode===mode&&c.state===state)
   await use('map')
   await use('region-'+index)
   await use('start')
   await use('next')
   await p.locator('#hud.unified:visible').waitFor()
   await frame(p)
   await p.waitForLoadState('networkidle')
   assert.equal(await p.locator('canvas').first().getAttribute('data-region'),state)
   assert.equal(await p.locator('#wave strong').textContent(),'Đợt 1/10')
   const entries=await resources(p)
   expected.push(...images)
   assert.deepEqual(entries.map(e=>e.file).filter(f=>shared.includes(f)||skies.includes(f)).sort(),expected.sort())
   const ammo=()=>p.locator('#ammo b').textContent().then(x=>parseInt(x))
   const before=await ammo()
   if(mobile)await use('fire')
   // Pointer lock converts mouse movement into yaw and pitch. Fire in place.
   else {await p.mouse.down();await p.mouse.up()}
   await frame(p)
   const after=await ammo()
   assert.ok(after<before)
   const screenshotPath=slot.report.replace('.json','.png')
   const shot=await p.screenshot({path:screenshotPath})
   const {width,height}=viewport
   const crop=await sharp(shot).extract({left:Math.floor(width*.2),top:Math.floor(height*.25),width:Math.floor(width*.6),height:Math.floor(height*.45)}).png().toBuffer()
   const stats=await sharp(crop).stats()
   const metrics={colorEntropyBits:stats.entropy}
   assert.ok(stats.entropy>3,mode+' '+state+' entropy '+stats.entropy)
   const play={mode,state,bytes:total(entries),before,after,metrics}
   qa.plays.push(play)
   assert.deepEqual([...pageErrors,...consoleErrors,...qa.errors],[])
   write(slot.report,{...slot,runId:manifest.runId,viewport,requestedState:state,appliedState:state,screenshotPath,pageErrors,consoleErrors,result:{ok:true,metrics}})
   console.log(mode,state,total(entries),before,'->',after)
   if(mobile)await use('pause')
   else await p.keyboard.press('Escape')
   await use('menu')
  }
  // Re-enter the last region using the home button without new texture requests.
  await use('start')
  await button(p,'next').waitFor()
  await frame(p)
  assert.deepEqual((await resources(p)).map(e=>e.file).filter(f=>shared.includes(f)||skies.includes(f)).sort(),expected)
  assert.deepEqual([...pageErrors,...consoleErrors,...qa.errors],[])
  await p.close()
 }
 // In a separate profile, delay one request and deliberately fail another once.
 const p=await browser.newPage({viewport:viewports.desktop})
 p.on('pageerror',e=>qa.errors.push(e.message))
 const use=id=>button(p,id).click()
 const hold=Promise.withResolvers()
 await p.route('**/ma-vuc.webp',async route=>{
  await hold.promise
  await route.continue()
 })
 let attempts=0
 await p.route('**/u-minh-coc.webp',route=>++attempts===1?route.abort():route.continue())
 await p.goto(url)
 await use('map');await use('region-4')
 await Promise.all([p.waitForRequest('**/ma-vuc.webp'),use('start')])
 assert.equal(await button(p,'start').isDisabled(),true)
 await use('region-2')
 const released=p.waitForResponse('**/ma-vuc.webp')
 hold.resolve()
 await (await released).finished()
 await frame(p)
 assert.equal(await button(p,'region-2').getAttribute('aria-pressed'),'true')
 await use('start')
 await p.locator('[data-a=start]:enabled').filter({hasText:'Tải lại'}).waitFor()
 assert.equal(await p.locator('#hud:visible').count(),0)
 await use('start');await use('next')
 await p.locator('#hud.unified:visible').waitFor()
 assert.equal(await p.locator('canvas').first().getAttribute('data-region'),'grove')
 assert.equal(attempts,2)
 qa.recovery={ignoredLateEntry:'abyss',retried:'grove',attempts}
 assert.deepEqual(qa.errors,[])
 write(dir+'/qa.json',qa)
 console.log('PASS',qa.recovery)
}finally{
 await browser?.close()
 await server.close()
}
