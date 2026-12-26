import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir=process.argv[2]||'artifacts/'+JSON.parse(readFileSync('artifacts/p6.json')).runId
mkdirSync(dir,{recursive:true})
const report={checks:[],layout:[],errors:[]}
function pass(s){console.log('PASS',s);report.checks.push(s)}
const record={version:2,intermission:true,earned:104,wave:1,hp:975,mana:75,gold:14,gems:0,
 level:1,weapon:0,tiers:[2,1,1],ranks:[1,0,0,0,0,0],picked:0,cooldowns:[0,0]}
function campaign(page,save){
 return page.evaluate(save=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('hai-long-quan',1)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign',save?'readwrite':'readonly'),s=tx.objectStore('campaign')
   const result=save?s.put(save,1):s.get(1)
   tx.oncomplete=()=>{db.close();resolve(result.result)}
   tx.onabort=()=>reject(tx.error)
  }
 }),save)
}
async function layout(p,mode,state){
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const data=await p.evaluate(()=>{
  const s=document.querySelector('section')
  const list=[...s.querySelectorAll('button')].map(el=>({el,b:el.getBoundingClientRect()}))
  const clipped=list.filter(({el,b})=>{
   const hit=document.elementFromPoint(b.left+b.width*.5,b.top+b.height*.5)
   return b.x < -1||b.y < -1||b.right>innerWidth+1||b.bottom>innerHeight+1||!el.contains(hit)
  }).map(({el})=>el.dataset.a||'reset')
  return {w:innerWidth,h:innerHeight,clipped,excess:[s.scrollWidth-s.clientWidth,s.scrollHeight-s.clientHeight]}
 })
 report.layout.push({mode,state,...data})
 assert.deepEqual(data.clipped,[],state+' '+JSON.stringify(data))
 assert.ok(Math.max(...data.excess)<=1,state+' '+JSON.stringify(data))
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
try{
 server=await preview({preview:{host:'127.0.0.1',port:5193,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:664}:{width:1280,height:720}})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|feedback loop/i.test(m.text()))report.errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  const sel=a=>p.locator('main [data-a="'+a+'"]:visible').first()
  const use=a=>sel(a)[touch?'tap':'click']()
  const snap=async name=>{await p.waitForTimeout(320);await p.screenshot({path:dir+'/'+mode+'-'+name+'.png'})}
  const check=state=>layout(p,mode,state)
  await p.goto('http://127.0.0.1:5193/')
  await sel('start').waitFor()
  assert.equal(await p.evaluate(()=>('__THREE_GAME_TEST_HOOKS__' in window)||('__THREE_GAME_DIAGNOSTICS__' in window)),false)
  await check('home')
  await use('settings')
  await p.locator('input[data-pref=reduced]').check()
  await check('settings')
  if(touch)await use('settings')
  else await p.keyboard.press('Escape')
  await use('map')
  await check('map')
  await snap('map')
  await use('region-0')
  assert.ok(await sel('start').isVisible())
  assert.equal(await p.locator('.sealed').count(),0)
  await check('region-0')
  await use('region-2')
  assert.ok(await sel('start').isVisible())
  await check('region-2')
  await use('region-3')
  assert.ok(await sel('start').isVisible())
  await check('region-3')
  await use('region-4')
  assert.ok(await sel('start').isVisible())
  assert.equal(await p.locator('.map-pin.open').count(),5)
  await check('region-4')
  await use('region-1')
  assert.equal(await sel('region-1').getAttribute('aria-pressed'),'true')
  if(!touch){
   await p.keyboard.press('ArrowLeft')
   assert.equal(await sel('region-0').getAttribute('aria-pressed'),'true')
   await p.keyboard.press('ArrowRight')
   await p.keyboard.press('Escape')
  }else{
   await p.setViewportSize({width:812,height:375})
   await check('landscape-map')
   await use('home')
  }
  pass(mode+' · all five regions open, controls and settings')
  await use('arsenal')
  for(let i=0;i<3;i++){
   if(touch)await use('weapon-'+i)
   else await p.keyboard.press(String(i+1))
   assert.equal(await sel('weapon-'+i).getAttribute('aria-pressed'),'true')
   for(let j=1;j<=5;j++){
    await use('tier-'+j)
    assert.equal(await sel('tier-'+j).getAttribute('aria-pressed'),'true')
   }
  }
  await check('arsenal')
  await snap(touch?'arsenal':'build-arsenal')
  await use('equip')
  assert.ok(await sel('equip').isDisabled())
  assert.equal(await campaign(p),undefined)
  await p.reload()
  await use('arsenal')
  assert.equal(await sel('weapon-2').getAttribute('aria-pressed'),'true')
  assert.equal(await sel('tier-1').getAttribute('aria-pressed'),'true')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.tmqSettings).reduced),true)
  await use('home')
  await use('map')
  await use('start')
  await use('classic')
  assert.match(await sel('3').innerText(),/✓ Cung Thiên Long I /)
  await use('next')
  await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Cung Thiên Long'))
  const first=await campaign(p)
  assert.deepEqual(first.tiers,[1,1,1])
  assert.equal(first.weapon,2)
  await snap('start')
  pass(mode+' · 15 previews, choice persisted, new game from map starts at tier I')
  if(touch)await p.locator('[data-a=pause]').tap()
  else await p.keyboard.press('Escape')
  await use('menu')
  await campaign(p,record)
  await p.reload()
  await sel('continue').waitFor()
  await check('saved')
  await use('arsenal')
  await use('weapon-0')
  assert.match(await p.locator('.recorded').innerText(),/II/)
  await use('weapon-1')
  await use('equip')
  await check('saved-arsenal')
  await use('home')
  await use('new')
  await check('confirm')
  await snap('confirm')
  await use('home')
  assert.deepEqual(await campaign(p),record)
  await use('new')
  await use('start')
  assert.match(await sel('2').innerText(),/✓ Pháo Linh Lực I /)
  await use('menu')
  assert.deepEqual(await campaign(p),record)
  await use('map')
  assert.equal(await p.locator('.stages .won').count(),1)
  await use('continue')
  await p.waitForSelector('.claimed')
  assert.deepEqual(await campaign(p),record)
  await use('forge')
  assert.equal(await sel('weapon-0').getAttribute('aria-pressed'),'true')
  await use('cards')
  await use('next')
  await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Nỏ Liên Châu II'))
  assert.equal((await campaign(p)).wave,2)
  await snap('restored')
  pass(mode+' · preview, equip, cancel, return, resume preserve checkpoint, restored crossbow II in wave 2')
  await p.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
