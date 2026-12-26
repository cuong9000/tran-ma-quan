import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const dir='artifacts/p16'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],frames:[],passed:[],layouts:[],previews:[]}
const prod='http://127.0.0.1:5199/'
let server
function read(p){
 return p.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('hai-long-quan',1)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign')
   const store=tx.objectStore('campaign'),one=store.get(1),two=store.get(2),three=store.get(3),four=store.get(4),five=store.get(5)
   tx.oncomplete=()=>{db.close();resolve([one.result,two.result,three.result,four.result,five.result])}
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
  for(const wave of [1,5,9,10,4]){
   await p.goto('http://127.0.0.1:5190/?preview=ma-vuc'+(wave===1?'':'-'+wave))
   await sel('next').waitFor()
   assert.equal((await p.locator('h2').textContent()).trim(),'Đợt '+wave+' · Ma Vực')
   if(wave===9||wave===10){
    if(touch)await p.setViewportSize({width:568,height:320})
    await layout('brief-'+wave)
    await snap('brief-'+wave)
    if(touch)await p.setViewportSize({width,height})
   }
   if(wave!==4){
    await use('next')
    await p.waitForSelector('#hud:visible')
    if(wave===5||wave===10)await p.waitForSelector('#bossBar:visible')
    assert.equal(await p.evaluate(()=>localStorage.getItem('tmqCampaign')),null)
   }
   report.previews.push({mode,wave})
  }
  await snap('brief')
  await layout('brief')
  if(!touch)await p.mouse.move(width/2,height/2)
  for(const state of ['abyss','guard','ward','marshal','shield','emperor','emperor-rage']){
   await p.evaluate(state=>{
    const hooks=window.__THREE_GAME_TEST_HOOKS__
    hooks.setPausedForScreenshot(true)
    return hooks.setState(state)
   },state)
   await snap(state)
   const data=await p.evaluate(()=>({
    title:document.querySelector('.fortress strong').textContent,
    alert:document.querySelector('#alert').textContent,
    markers:document.querySelectorAll('.marker.air:not([hidden])').length,
    weak:document.querySelector('#cross').classList.contains('weak'),
    boss:document.querySelector('#bossBar:not([hidden]) strong')?.textContent,
    phase:document.querySelector('#bossBar .phase').textContent,
    ...window.__THREE_GAME_DIAGNOSTICS__.renderer
   }))
   console.log(mode,state,data.weak,data.boss,data.calls,data.triangles)
   report.frames.push({mode,state,...data})
   assert.equal(data.title,'Ma Vực')
   if(state==='marshal')assert.equal(data.boss,'HUYẾT TƯỚNG')
   if(state.startsWith('emperor')||state==='shield')assert.equal(data.boss,'MA ĐẾ')
   if(state==='shield'){
    assert.match(data.phase,/Ma Ấn ×2/)
    assert.match(data.phase,/80%/)
    assert.equal(data.weak,false)
   }
   if(state==='guard'||state==='ward'||state==='marshal'||state.startsWith('emperor')){
    const weak=state!=='guard'
    assert.equal(data.weak,weak)
    if(touch)await use('fire')
    else await p.mouse.click(width/2,height/2)
    await p.waitForSelector(weak?'#hit.critical:visible':'#hit:visible',{timeout:4000})
    if(state==='marshal')await p.waitForSelector('#cross:not(.weak)')
    if(state.startsWith('emperor')){
     assert.match(data.phase,/lõi ×2/)
     await p.waitForFunction(()=>document.querySelector('#bossBar .phase').textContent.includes('lõi ×1'))
    }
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
  await use('start')
  await use('classic')
  await use('next')
  await pause()
  await use('menu')
  const [,,grove]=await read(p)
  assert.equal(grove.campaign,'grove')
  await use('map')
  await use('region-3')
  await use('start')
  await use('classic')
  await use('next')
  await pause()
  await use('menu')
  const [,,,heaven]=await read(p)
  assert.equal(heaven.campaign,'heaven')
  await use('map')
  await use('region-4')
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
  assert.match(await p.locator('.truce').innerText(),/Ma Vực/i)
  const [other,pass,forest,sky,abyss]=await read(p)
  assert.deepEqual(other,coast)
  assert.deepEqual(pass,mountain)
  assert.deepEqual(forest,grove)
  assert.deepEqual(sky,heaven)
  assert.equal(abyss.campaign,'abyss')
  await p.reload()
  await sel('continue').waitFor()
  assert.match(await p.locator('.saved-at').innerText(),/Ma Vực/i)
  await use('continue')
  assert.match(await p.locator('h2').innerText(),/Ma Vực/)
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
  assert.deepEqual((await read(p))[3],heaven)
  assert.deepEqual((await read(p))[4],abyss)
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
