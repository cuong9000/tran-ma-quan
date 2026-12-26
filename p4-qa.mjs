import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p4.json')).runId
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
 await p.goto(dev+'/?preview=10')
 const sample={version:1,wave:6,hp:790,gold:34,gems:2,mana:87,level:3}
 await p.waitForSelector('[data-a=next]')
 await p.evaluate(async data=>(await import('/src/save.ts')).checkpoint(data),sample)
 const state=async name=>p.evaluate(name=>window.__THREE_GAME_TEST_HOOKS__.setState(name),name)
 const stats=async()=>p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
 const wait=ms=>p.waitForTimeout(ms)
 const click=id=>p.locator('[data-a="'+id+'"]').first().click()
 const shot=async()=>{await p.mouse.down();await wait(68);await p.mouse.up()}
 await click('next')
 await p.waitForSelector('#bossBar:not([hidden])')
 await p.waitForSelector('#bossBar[data-mode=danger]')
 await p.waitForSelector('#cross.weak')
 await p.keyboard.press('q')
 await p.waitForSelector('#bossBar[data-mode=ice]')
 await shot()
 await p.waitForFunction(()=>document.querySelector('#bossBar b')?.textContent.includes('3072'))
 await p.screenshot({path:dir+'/real-freeze.png'})
 assert.match(await p.locator('#hit').textContent(),/128/)
 await p.keyboard.press('Escape')
 await p.waitForSelector('[data-a=resume]')
 await wait(200)
 const frozen=await p.screenshot()
 await wait(330)
 assert.ok((await p.screenshot()).equals(frozen))
 await click('resume')
 await p.waitForSelector('#bossBar[data-mode=danger]')
 await p.waitForFunction(()=>document.querySelector('#hp').textContent.includes('90%'))
 assert.deepEqual(await p.evaluate(async()=>(await import('/src/save.ts')).checkpoint()),sample)
 pass('preview 10 without hooks: frozen warning, 128 critical damage, pause, resume, 105 fortress hit, saved campaign intact')
 await p.keyboard.press('Escape')
 await click('settings')
 await p.locator('[data-pref=reduced]').check()
 await click('settings');await click('restart')
 await state('boss');await wait(250)
 assert.equal((await stats()).activeEffects,0)
 assert.equal((await stats()).depth,0)
 await p.screenshot({path:dir+'/reduced.png'})
 await p.keyboard.press('Escape');await click('settings')
 await p.locator('[data-pref=reduced]').uncheck()
 await click('settings');await click('restart')
 pass('reduced motion, restored effects and restart')
 await state('critical');await wait(400)
 await state('tsunami');await wait(400)
 await state('plunge');await wait(400)
 await p.mouse.move(560,300)
 await p.keyboard.press('Escape')
 await click('restart')
 await p.waitForSelector('[data-a=next]')
 await wait(480)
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
 // The independent live-input pass above uses pointer lock. The montage
 // cuts between states, so avoid a queued pointerlockchange pausing a cut.
 const opened=await p.evaluate(()=>{
  const canvas=document.querySelector('canvas')
  Object.defineProperty(canvas,'requestPointerLock',{configurable:true,value:undefined})
  try{document.querySelector('[data-a=next]').click()}finally{delete canvas.requestPointerLock}
  return Date.now()/1000
 })
 await p.waitForSelector('#bossBar:not([hidden])')
 await wait(2670)
 await state('duel')
 await p.waitForSelector('#cross.weak')
 await wait(410)
 await shot()
 await p.waitForFunction(()=>document.querySelector('#bossBar b').textContent.includes('3072'))
 await p.waitForFunction(()=>document.querySelector('#hp').textContent.includes('58%')||parseInt(document.querySelector('#hp').textContent.split(' ')[1])<60)
 await wait(540)
 await state('rage')
 await wait(1450)
 await state('last-stand')
 await wait(310)
 await shot()
 await wait(360)
 assert.ok(await p.locator('main').isHidden())
 await p.getByRole('heading',{name:/Đại thắng/}).waitFor()
 pass('real-time playback from prepared states: warning, heart shot, wave impact, rage, final kill, delayed victory menu')
 if(ffmpeg){
  await session.send('Page.stopScreencast')
  while(frames.length&&frames[0].t<opened)frames.shift()
  assert.ok(frames.length>35)
  report.recording={frames:frames.length,seconds:frames.at(-1).t-frames[0].t}
  const samples=[]
  for(let t=frames[0].t,i=0;t<=frames.at(-1).t;t+=1/25){
   while(i+1<frames.length&&frames[i+1].t<=t)i++
   samples.push(frames[i].bytes)
  }
  const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','image2pipe','-framerate','25','-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libvpx-vp9','-threads','4','-deadline','realtime','-cpu-used','5','-b:v','0','-crf','24','-y',dir+'/p4.webm'],{input:Buffer.concat(samples),windowsHide:true})
  assert.equal(result.status,0,String(result.stderr||result.error))
  console.log(report.recording)
 }
 await click('restart')
 await state('last-shot')
 const remaining=async()=>Number((await p.locator('#wave').innerText()).split(' ').at(-1))
 const before=await remaining()
 await p.keyboard.press('e')
 await p.waitForSelector('#bossBar[data-mode=dead]')
 await p.waitForSelector('#bossBar[hidden]',{state:'attached'})
 assert.ok(await p.locator('#hud').isVisible())
 // E can also kill up to four infantry in view for 8 gold each.
 const escorts=before-1-await remaining()
 assert.ok(escorts>=0&&escorts<=4)
 const rewards=(await p.locator('#money').innerText()).match(/\d+/g).map(Number)
 assert.deepEqual(rewards,[250+escorts*8,1])
 await p.screenshot({path:dir+'/survivors.png'})
 pass('lightning kill with surviving reinforcements keeps combat running')
 await p.close()

 // A separate local profile, UI only. No test hooks in the production build.
 server=await preview({preview:{host:'127.0.0.1',port:5192,strictPort:true}})
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile})
  watch(page)
  const url='http://127.0.0.1:5192/?preview=10'
  await page.goto(url)
  await page.waitForSelector('[data-a=start]')
  assert.equal(await page.evaluate(()=>('__THREE_GAME_TEST_HOOKS__' in window)||('__THREE_GAME_DIAGNOSTICS__' in window)),false)
  const use=id=>page.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
  await use('start')
  await use('classic')
  assert.match(await page.locator('h2').innerText(),/Đợt 1 ·/)
  await page.evaluate(async()=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('hai-long-quan',1)
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('campaign','readwrite')
    tx.objectStore('campaign').put({version:1,wave:10,hp:1000,level:1,gold:1200,gems:3,mana:100},1)
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }))
  await page.reload()
  await use('continue');await use('3');await use('next')
  await page.waitForSelector('#bossBar[data-mode=danger]')
  if(mobile){await use('q');await use('fire')}
  else{await page.keyboard.press('q');await page.mouse.down();await page.mouse.up()}
  await page.waitForFunction(()=>document.querySelector('#bossBar b').textContent.includes('3072'))
  await page.waitForTimeout(400)
  await page.screenshot({path:dir+'/build-'+(mobile?'touch':'desktop')+'.png'})
  pass('production '+(mobile?'touch':'desktop')+' checkpoint, warning, Q and critical hit, no shortcuts')
  await page.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/p4-qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
