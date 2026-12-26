import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p11'
mkdirSync(dir,{recursive:true})
const report={layouts:[],passed:[],errors:[]}
// Start from a P9 checkpoint in Playwright's isolated storage.
const legacy={version:2,wave:5,hp:600,gold:1050,gems:1,level:1,mana:100,weapon:0,
 intermission:true,earned:160,tiers:[2,1,1],ranks:[1,0,0,1,1,1],picked:-1,cooldowns:[0,0,0,0]}
function checkpoint(page,record){
 return page.evaluate(record=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('hai-long-quan',1)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign',record?'readwrite':'readonly'),store=tx.objectStore('campaign')
   const result=record?store.put(record,1):store.get(1)
   tx.oncomplete=()=>{db.close();resolve(result.result)}
   tx.onabort=()=>reject(tx.error)
  }
 }),record)
}

async function layout(page,state){
 await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const data=await page.evaluate(()=>{
  const section=document.querySelector('main section')
  const issues=[]
  for(const button of section.querySelectorAll('button')){
   const b=button.getBoundingClientRect()
   // The 3D deck rotates and scales its inscription beyond the hit box by design.
   // Check the visible text against the viewport and the hit box separately.
   const outside=rect=>rect.x<0||rect.y<0||rect.right>innerWidth+1||rect.bottom>innerHeight+1
   const overflow=button.matches('.blessing')
    ?[...button.querySelectorAll('.rank,.detail')].some(text=>outside(text.getBoundingClientRect()))
    :button.scrollWidth>button.clientWidth+1
   if(outside(b)||b.height<43.9||overflow||!button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
    issues.push(button.dataset.a)
  }
  if(section.scrollHeight>section.clientHeight+1)issues.push('scroll')
  return {w:innerWidth,h:innerHeight,issues}
 })
 report.layouts.push({state,...data})
 if(data.issues.length)console.log(state,data)
}

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
try{
 server=await preview({preview:{host:'127.0.0.1',port:5197,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,
    viewport:touch?{width:390,height:844}:{width:1280,height:720}})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  const sel=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const use=a=>sel(a)[touch?'tap':'click']()
  const snap=name=>p.screenshot({path:dir+'/'+mode+'-'+name+'.png'})
  const back=()=>touch?use('cards'):p.keyboard.press('Escape')
  await p.goto('http://127.0.0.1:5197/')
  await sel('start').waitFor()
  await checkpoint(p,legacy)
  await p.reload()
  await use('continue')
  await snap('rewards')
  await layout(p,'rewards')
  await use('select-1')
  await use('training')
  await layout(p,'training')
  await snap('training')
  await use('train-walls')
  assert.match(await p.locator('.training-stat').innerText(),/1\.150/)
  for(const [i,key] of ['repair','mana','power','haste'].entries()){
   if(touch)await use('branch-'+key)
   else await p.keyboard.press(String(i+2))
   await use('train-'+key)
  }
  await snap('haste')
  await back()
  assert.equal(await sel('select-1').getAttribute('aria-pressed'),'true')
  await use('claim')
  await use('repair')
  await use('forge')
  await back()
  const data=await checkpoint(p)
  assert.equal(data.hp,975)
  assert.equal(data.gold,510)
  assert.equal(data.mana,120)
  assert.equal(data.picked,1)
  assert.deepEqual(data.training,{walls:1,repair:1,mana:1,power:1,haste:1})
  await p.reload()
  await use('continue')
  for(const [width,height] of touch?[[320,568],[360,640],[390,664],[568,320],[667,375],[740,360],[844,390],[768,1024]]:[[1024,768],[960,540],[1366,768],[900,600],[1280,600]]){
   await p.setViewportSize({width,height})
   await layout(p,'rewards')
   await use('training')
   await layout(p,'training')
   await use('branch-haste')
   if(width===667||width===320||width===568)await snap('haste-'+width)
   await layout(p,'haste')
   await back()
  }
  await use('training')
  await use('branch-walls')
  await use('train-walls')
  await use('train-walls')
  assert.equal(await sel('train-walls').count(),0)
  await use('branch-power')
  assert.equal(await sel('train-power').isDisabled(),true)
  assert.match(await p.locator('.training-info').innerText(),/Thiếu 30 Kim Nguyên/)
  await back()
  if(touch)await p.setViewportSize({width:844,height:390})
  await use('next')
  await p.locator('#hud:visible').waitFor()
  assert.equal(await p.locator('#hp span:last-child').innerText(),'88%')
  assert.equal(await p.locator('#mana').getAttribute('aria-valuemax'),'120')
  await snap('combat')
  await p.reload()
  await use('continue')
  assert.match(await p.locator('.walls').innerText(),/1275 \/ 1450/)
  if(process.argv.includes('--dev')){
   await p.goto('http://127.0.0.1:5190/')
   await sel('start').waitFor()
   await checkpoint(p,legacy)
   await p.goto('http://127.0.0.1:5190/?preview=training')
   await sel('train-walls').waitFor()
   await layout(p,'preview')
   await use('train-walls')
   assert.match(await p.locator('.training-stat').innerText(),/1\.150/)
   await back()
   await use('next')
   await p.locator('#hud:visible').waitFor()
   assert.deepEqual(await checkpoint(p),legacy)
  }
  report.passed.push(mode)
  console.log('PASS',mode)
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.deepEqual(report.layouts.filter(x=>x.issues.length),[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await browser.close()
 await server?.close()
}
