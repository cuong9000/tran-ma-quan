import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p12'
mkdirSync(dir,{recursive:true})
const report={frames:[],layouts:[],passed:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
try{
 server=await preview({preview:{host:'127.0.0.1',port:5198,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const viewport=touch?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport})
  p.setDefaultTimeout(17000)
  p.on('pageerror',err=>report.errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  const sel=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const use=a=>sel(a)[touch?'tap':'click']()
  const snap=name=>p.screenshot({path:dir+'/'+mode+'-'+name+'.png'})
  const dev='http://127.0.0.1:5190/',prod='http://127.0.0.1:5198/'
  for(const wave of [7,9]){
   await p.goto(dev+'?preview='+wave)
   await sel('next').waitFor()
   assert.match(await p.locator('h2').innerText(),/Không chiến/)
   assert.match(await p.locator('h3').innerText(),wave===9?/Lôi Ưng/:/Huyết Ưng/)
   for(const [width,height] of touch?[[320,568],[390,664],[568,320],[667,375],[844,390]]:[[1024,768],[1280,720]]){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const issues=await p.evaluate(()=>{
     const issues=[]
     for(const node of document.querySelectorAll('main button, main section, .recipe, .orders, h3,.recipe>*')){
      const r=node.getBoundingClientRect()
      const clip=node.matches('section,h3,.orders')&&(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)
      if(r.width && (r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||
         clip))
       issues.push(node.dataset.a||node.className||node.tagName)
     }
     return issues
    })
    if(issues.length)console.log(wave,width,issues)
    report.layouts.push({wave,width,height,issues})
    if(wave===9&&(width===568||width===320||width===1280))await snap('brief-'+width)
   }
  }
  if(!touch)await p.mouse.move(viewport.width/2,viewport.height/2)
  await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
  for(const state of ['sky-flock','sky-above','sky-armor','sky-dive']){
   await p.evaluate(s=>window.__THREE_GAME_TEST_HOOKS__.setState(s),state)
   await p.waitForTimeout(220)
   await snap(state)
   const data=await p.evaluate(()=>({
    weak:document.querySelector('#cross').classList.contains('weak'),
    alert:document.querySelector('#alert').textContent,
    target:document.querySelector('#target').textContent,
    arrows:document.querySelector('#left').textContent+document.querySelector('#right').textContent,
    ...window.__THREE_GAME_DIAGNOSTICS__.renderer
   }))
   console.log(mode,state,data.target,data.alert,data.arrows)
   report.frames.push({mode,state,...data})
   assert.match(data.alert,/bổ nhào/)
   if(state==='sky-above')assert.match(data.arrows,/Ưng/)
   if(state==='sky-armor'||state==='sky-dive'){
    assert.equal(data.weak,true)
    if(touch)await use('fire')
    else await p.mouse.click(viewport.width/2,viewport.height/2)
    await p.waitForSelector('#hit.critical:visible',{timeout:3500})
    await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Nạp'))
    await snap(state+'-hit')
   }
  }
  // A real legacy checkpoint in a fresh browser context, no debug controls on the build.
  await p.goto(prod)
  await sel('start').waitFor()
  assert.equal(await p.evaluate(()=>'__THREE_GAME_TEST_HOOKS__' in window),false)
  await p.evaluate(()=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('hai-long-quan',1)
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('campaign','readwrite')
    tx.objectStore('campaign').put({version:1,wave:7,hp:1000,mana:100,level:1,gold:400,gems:1},1)
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }))
  await p.reload()
  await use('continue')
  await use('next')
  await p.waitForFunction(()=>document.querySelector('#alert').textContent.includes('bổ nhào'))
  if(touch)await use('q')
  else await p.keyboard.press('q')
  await p.waitForFunction(()=>document.querySelector('.marker.air')?.textContent==='❄')
  await p.waitForTimeout(390)
  await snap('frost')
  if(touch)await use('e')
  else await p.keyboard.press('e')
  await p.waitForFunction(()=>document.querySelectorAll('.marker.air:not([hidden])').length===0)
  report.passed.push(mode)
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.deepEqual(report.layouts.filter(l=>l.issues.length),[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await browser.close()
 await server?.close()
}
