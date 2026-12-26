import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p3.json')).runId
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],checks:[]}
function watch(p){
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|feedback loop/i.test(m.text()))report.errors.push(m.text())})
}
function pass(name){report.checks.push(name);console.log('PASS',name)}
const dev='http://127.0.0.1:5190'
let server
try{
 const p=await browser.newPage({viewport:{width:1152,height:648}})
 watch(p)
 await p.goto(dev)
 await p.waitForSelector('[data-a=start]')
 const state=async name=>p.evaluate(name=>window.__THREE_GAME_TEST_HOOKS__.setState(name),name)
 const stats=async()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
 const wait=ms=>p.waitForTimeout(ms)
 const click=id=>p.locator('[data-a="'+id+'"]').first().click()
 const shot=async()=>{await p.mouse.down();await wait(68);await p.mouse.up()}
 await p.mouse.move(576,324)
 // Warm the effects shaders before sampling. The action below runs on the live clock.
 await state('ship-fire');await wait(520)
 await state('critical');await wait(360)
 await state('active-play')
 await p.waitForFunction(()=>document.querySelector('#wave').innerText.includes('4/10')&&window.__THREE_GAME_DIAGNOSTICS__.activeEffects===0)
 await wait(580)
 const ffmpeg=process.argv[2]
 const frames=[]
 const session=await p.context().newCDPSession(p)
 if(ffmpeg){
  session.on('Page.screencastFrame',f=>{
   frames.push({t:f.metadata.timestamp,bytes:Buffer.from(f.data,'base64')})
   session.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
  })
  await session.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1152,maxHeight:648,everyNthFrame:1})
 }
 await wait(330)
 await p.keyboard.press('q')
 await wait(960)
 await p.keyboard.press('e')
 await wait(1280)
 await state('broadside')
 await wait(240)
 await p.keyboard.press('e')
 await wait(455)
 await shot()
 await p.waitForFunction(()=>document.querySelector('#money').innerText.includes('22'))
 await wait(1850)
 await state('weak-point')
 await wait(150)
 await shot()
 await p.waitForFunction(()=>document.querySelector('#hit').textContent.includes('128'))
 await wait(1170)
 pass('live spell and cannon kill, 22 gold, 128 weak-point damage')
 if(ffmpeg){
  await session.send('Page.stopScreencast')
  // CDP can send a cached composite from the preceding setup frame.
  if(frames.length>1)frames.shift()
  assert.ok(frames.length>35)
  report.recording={frames:frames.length,seconds:frames.at(-1).t-frames[0].t}
  const samples=[]
  for(let t=frames[0].t,i=0;t<=frames.at(-1).t;t+=1/25){
   while(i+1<frames.length&&frames[i+1].t<=t)i++
   samples.push(frames[i].bytes)
  }
  const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libvpx-vp9','-threads','4','-deadline','realtime','-cpu-used','5','-b:v','0','-crf','24','-y',dir+'/p3.webm'],{input:Buffer.concat(samples),windowsHide:true})
  assert.equal(result.status,0,String(result.stderr||result.error))
  console.log(report.recording)
 }
 await state('ice');await wait(140)
 assert.equal((await stats()).depth,1)
 await p.keyboard.press('Escape');await p.waitForSelector('[data-a=resume]')
 await wait(200)
 const frozen=await p.screenshot()
 await wait(250)
 assert.ok((await p.screenshot()).equals(frozen))
 pass('pause freezes the displayed spell')
 await click('settings')
 await p.locator('[data-pref=reduced]').check()
 await wait(280)
 assert.equal((await stats()).depth,0)
 assert.equal((await stats()).activeEffects,0)
 await click('settings');await click('restart')
 await state('critical');await wait(150)
 assert.match(await p.locator('#hit').textContent(),/128/)
 assert.equal((await stats()).activeEffects,0)
 await p.screenshot({path:dir+'/reduced.png'})
 pass('reduced effects clear all emitters and keep the damage number')
 await p.keyboard.press('Escape');await click('settings')
 await p.locator('[data-pref=quality]').selectOption('0')
 await p.locator('[data-pref=reduced]').uncheck()
 await click('settings');await click('restart')
 await state('ice');await wait(290)
 assert.equal((await stats()).depth,0)
 assert.ok((await stats()).activeEffects>0)
 await p.screenshot({path:dir+'/low.png'})
 await p.keyboard.press('Escape');await click('settings')
 await p.locator('[data-pref=quality]').selectOption('1')
 await p.setViewportSize({width:1000,height:570})
 await wait(250)
 assert.equal((await stats()).depth,1)
 await click('settings');await click('restart');await wait(120)
 assert.equal((await stats()).activeEffects,0)
 pass('graphics tier changes, resize, restart')
 await p.close()

 // Seed only a disposable browser profile with a valid low-HP checkpoint.
 const fail=await browser.newPage()
 watch(fail)
 await fail.goto(dev)
 await fail.evaluate(async()=> (await import('/src/save.ts')).checkpoint({version:1,wave:10,hp:1,level:1,gold:0,gems:0,mana:100}))
 await fail.reload()
 for(const id of ['continue','next'])await fail.click('[data-a='+id+']')
 await fail.getByRole('heading',{name:/Thất thủ/}).waitFor({timeout:30000})
 await fail.click('[data-a=continue]')
 assert.match(await fail.locator('h2').textContent(),/10/)
 await fail.click('[data-a=next]')
 await fail.waitForSelector('#ammo:not(:empty)')
 assert.match(await fail.locator('#wave').textContent(),/10\/10/)
 pass('wave 10 defeat and retry from a temporary checkpoint')
 await fail.close()

 server=await preview({preview:{host:'127.0.0.1',port:5192,strictPort:true}})
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile})
  watch(page)
  await page.goto('http://127.0.0.1:5192/?preview=4')
  await page.waitForSelector('[data-a=start]')
  assert.equal(await page.evaluate(()=>('__THREE_GAME_TEST_HOOKS__' in window)||('__THREE_GAME_DIAGNOSTICS__' in window)),false)
  const use=id=>page.locator('[data-a="'+id+'"]').first()[mobile?'tap':'click']()
  await use('start');await use('classic');await use('next')
  await page.waitForSelector('#ammo:not(:empty)')
  assert.match(await page.locator('#wave').textContent(),/1\/10/)
  if(mobile){await use('q');await use('fire')}
  else{await page.keyboard.press('q');await page.mouse.down();await page.mouse.up()}
  await page.waitForTimeout(450)
  assert.match(await page.locator('#hit').textContent(),/18/)
  assert.match(await page.locator('[data-a=q]').textContent(),/s/)
  await page.screenshot({path:dir+'/build-'+(mobile?'touch':'desktop')+'.png'})
  pass('production '+(mobile?'touch':'desktop')+' input, frost and 18 damage, no dev shortcuts')
  await page.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/p3-qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
