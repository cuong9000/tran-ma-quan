import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/p14'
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
   const store=tx.objectStore('campaign'),one=store.get(1),two=store.get(2),three=store.get(3)
   tx.oncomplete=()=>{db.close();resolve([one.result,two.result,three.result])}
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
  await p.goto('http://127.0.0.1:5190/?preview=u-minh-coc-4')
  await sel('next').waitFor()
  assert.match(await p.locator('h2').innerText(),/U Minh Cốc/)
  await snap('brief')
  await layout('brief')
  if(!touch)await p.mouse.move(width/2,height/2)
  for(const state of ['ambush','shade','grove','mist','bloom','lord','rage-lord']){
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
   assert.equal(data.title,'U Minh Cốc')
   if(state.includes('lord'))assert.equal(data.boss,'MỘC YÊU VƯƠNG')
   if(state==='ambush')assert.match(data.alert,/Phục kích bên trái/)
   if(state==='shade'){
    assert.match(await p.locator('#target').textContent(),/Ảnh Quỷ · 96\/96/)
    if(touch)await use('fire')
    else await p.mouse.click(width/2,height/2)
    await p.waitForSelector('#hit:visible',{timeout:4000})
    assert.doesNotMatch(await p.locator('#target').textContent(),/96\/96/)
   }
   if(state==='mist')assert.equal(await p.locator('#hud.poisoned').count(),1)
   if(state==='bloom'||state==='lord'){
    assert.equal(data.weak,true)
    if(touch)await use('fire')
    else await p.mouse.click(width/2,height/2)
    await p.waitForSelector('#hit.critical:visible',{timeout:4000})
    await p.waitForSelector('#cross:not(.weak)')
    if(state==='bloom')assert.match(await p.locator('#alert').textContent(),/Đã ngắt/)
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
  await use('start')
  await use('classic')
  await use('next')
  await pause()
  await use('menu')
  const [,mountain]=await read(p)
  assert.equal(mountain.campaign,'mountain')
  await use('map')
  await use('region-2')
  await snap('map')
  await layout('map')
  assert.equal(await p.locator('.map-pin.open').count(),5)
  await use('start')
  await use('classic')
  await layout('first')
  await use('next')
  await p.waitForSelector('#hud:visible')
  await snap('first')
  await pause()
  assert.match(await p.locator('.truce').innerText(),/U Minh Cốc/i)
  const [other,pass,grove]=await read(p)
  assert.deepEqual(other,coast)
  assert.deepEqual(pass,mountain)
  assert.equal(grove.campaign,'grove')
  await p.reload()
  await sel('continue').waitFor()
  assert.match(await p.locator('.saved-at').innerText(),/U Minh Cốc/i)
  await use('continue')
  assert.match(await p.locator('h2').innerText(),/U Minh Cốc/)
  await use('next')
  await p.waitForSelector('#hud:visible')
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
  assert.deepEqual((await read(p))[2],grove)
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
