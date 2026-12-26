import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/p13-dusk'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],frames:[],passed:[],layouts:[]}
const prod='http://127.0.0.1:5199/'
let server
function read(p){
 return p.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('hai-long-quan',1)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign')
   const store=tx.objectStore('campaign'),one=store.get(1),two=store.get(2)
   tx.oncomplete=()=>{db.close();resolve([one.result,two.result])}
   tx.onabort=()=>reject(tx.error)
  }
 }))
}
try{
 server=await preview({preview:{host:'127.0.0.1',port:5199,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const width=touch?844:1280,height=touch?390:720
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:{width,height}})
  p.setDefaultTimeout(16000)
  p.on('pageerror',err=>report.errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  const sel=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const use=a=>sel(a)[touch?'tap':'click']()
  const snap=async name=>{await p.waitForTimeout(300);await p.screenshot({path:dir+'/'+mode+'-'+name+'.png'})}
  const pause=async()=>{
   if(touch)await use('pause')
   else await p.keyboard.press('Escape')
   await sel('resume').waitFor()
  }
  const layout=async state=>{
   const issues=await p.evaluate(()=>{
    const root=document.querySelector('main section')
    const issues=[]
    if(root.scrollHeight>root.clientHeight+1)issues.push('overflow')
    for(const b of root.querySelectorAll('button')){
     const r=b.getBoundingClientRect()
     if(!r.width)continue
     if(r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push(b.dataset.a)
    }
    return issues
   })
   report.layouts.push({mode,state,issues})
  }
  await p.goto('http://127.0.0.1:5190/?preview=son-mon-4')
  await sel('next').waitFor()
  assert.match(await p.locator('h2').innerText(),/Sơn Môn/)
  await snap('brief')
  await layout('brief')
  if(!touch)await p.mouse.move(width/2,height/2)
  for(const state of ['muster','march','pass','line','wolf','infantry','crowd','bull','stone','ram','king','king-rage']){
   await p.evaluate(state=>{
    const hooks=window.__THREE_GAME_TEST_HOOKS__
    hooks.setPausedForScreenshot(true)
    return hooks.setState(state)
   },state)
   await snap(state)
   const data=await p.evaluate(()=>({
    title:document.querySelector('.fortress strong').textContent,
    alert:document.querySelector('#alert').textContent,
    markers:document.querySelectorAll('.enemy-hp:not([hidden])').length,
    weak:document.querySelector('#cross').classList.contains('weak'),
    boss:document.querySelector('#bossBar:not([hidden]) strong')?.textContent,
    phase:document.querySelector('#bossBar .phase').textContent,
    ...window.__THREE_GAME_DIAGNOSTICS__.renderer
   }))
   console.log(mode,state,data.weak,data.boss,data.calls,data.triangles)
   report.frames.push({mode,state,...data})
   assert.equal(data.title,'Sơn Môn')
   if(state.startsWith('king'))assert.equal(data.boss,'THIẾT GIÁP VƯƠNG')
   if(state==='muster'){
    assert.match(data.alert,/tập kết · 6 giây/)
    assert.equal(data.markers,0)
   }
   if(state==='pass')assert.equal(data.markers,3)
   if(['bull','stone','ram','king','king-rage','pass','infantry','wolf'].includes(state)){
    const weak=!['pass','stone','infantry','wolf'].includes(state)
    assert.equal(data.weak,weak)
    if(touch)await use('fire')
    else await p.mouse.click(width/2,height/2)
    await p.waitForSelector(weak?'#hit.critical:visible':'#hit:visible',{timeout:4000})
    if(state==='stone')assert.match(await p.locator('#hit').textContent(),/× 1$/)
    if(state==='infantry')assert.match(await p.locator('#hit').textContent(),/× 18$/)
    if(state==='wolf'||state==='pass')assert.match(await p.locator('#hit').textContent(),/× 15$/)
   }
  }

  await p.goto(prod)
  await use('start')
  await use('classic')
  await use('next')
  await p.waitForSelector('#hud:visible')
  await pause()
  await use('menu')
  const [coast]=await read(p)
  assert.equal(coast.wave,1)
  await use('map')
  await use('region-0')
  await snap('map')
  await layout('map')
  assert.equal(await p.locator('.map-pin.open').count(),5)
  await use('start')
  await use('classic')
  await layout('first')
  await use('next')
  await p.waitForSelector('#hud:visible')
  await snap('first')
  assert.match(await p.locator('#alert').textContent(),/tập kết/)
  await pause()
  assert.match(await p.locator('.truce').innerText(),/Sơn Môn/i)
  const [other,mountain]=await read(p)
  assert.deepEqual(other,coast)
  assert.equal(mountain.campaign,'mountain')
  await p.reload()
  await sel('continue').waitFor()
  assert.match(await p.locator('.saved-at').innerText(),/Sơn Môn/i)
  await use('continue')
  assert.match(await p.locator('h2').innerText(),/Sơn Môn/)
  await use('next')
  await p.waitForFunction(()=>document.querySelector('#alert').textContent.includes('tiến công!'),undefined,{timeout:40000})
  await pause()
  await use('menu')
  await use('map')
  await use('region-1')
  await use('continue')
  await use('next')
  await p.waitForSelector('#hud:visible')
  await snap('coast')
  assert.equal(await p.locator('.fortress strong').innerText().then(s=>s.toLowerCase()),'hải long quan')
  assert.deepEqual((await read(p))[1],mountain)
  await p.close()
  report.passed.push(mode)
 }
 assert.deepEqual(report.errors,[])
 assert.deepEqual(report.layouts.filter(x=>x.issues.length),[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await browser.close()
 await server?.close()
}
