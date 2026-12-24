import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {preview} from 'vite'

const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p5.json')).runId
mkdirSync(dir,{recursive:true})
const report={checks:[],errors:[],layout:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
const pass=label=>{console.log('PASS',label);report.checks.push(label)}
const sample={version:1,wave:4,hp:720,gold:108,gems:0,level:2,mana:48}
const pending={...sample,version:2,wave:1,level:1,weapon:0,mana:100,hp:1000,gold:104,
 intermission:true,earned:104,ranks:[0,0,0,0,0,0],tiers:[1,1,1],picked:-1,cooldowns:[0,0]}
function stored(page,value){
 return page.evaluate(v=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('hai-long-quan',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('campaign')
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign',v?'readwrite':'readonly'),store=tx.objectStore('campaign')
   const r=v?store.put(v,1):store.get(1)
   tx.oncomplete=()=>{db.close();resolve(r.result)}
   tx.onabort=()=>reject(tx.error)
  }
 }),value)
}
async function layout(page,name){
 const result=await page.evaluate(()=>{
  const s=document.querySelector('section')
  const buttons=[...s.querySelectorAll('button')].map(a=>a.getBoundingClientRect())
  return {width:innerWidth,height:innerHeight,overflow:[s.scrollWidth-s.clientWidth,s.scrollHeight-s.clientHeight],
   bottom:Math.ceil(Math.max(...buttons.map(b=>b.bottom))),right:Math.ceil(Math.max(...buttons.map(b=>b.right)))}
 })
 console.log(name,result)
 report.layout.push({name,...result})
 assert.ok(result.right<=result.width+1&&result.overflow[0]<=1)
}
function controls(p,touch=false){
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|feedback loop/i.test(m.text()))report.errors.push(m.text())})
 const use=a=>p.locator('[data-a="'+a+'"]:visible').first()[touch?'tap':'click']()
 return {use,snap:async name=>{
  await p.waitForTimeout(350)
  await p.screenshot({path:dir+'/'+name+'.png'})
 }}
}
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const {use,snap}=controls(p)
 await p.goto('http://127.0.0.1:5190/?preview=forge')
 await p.waitForSelector('.deck')
 await stored(p,sample)
 await layout(p,'preview')
 await use('select-2')
 await use('forge')
 await use('tier-5')
 assert.ok(await p.locator('[data-a=evolve]').isDisabled())
 await use('weapon-1');await use('tier-5');await snap('cannon')
 await use('weapon-2');await use('tier-4');await snap('bow')
 await use('weapon-0');await use('evolve')
 await snap('evolved')
 await use('tier-5')
 assert.ok(await p.locator('[data-a=evolve]').isDisabled())
 await use('cards')
 assert.equal(await p.locator('[aria-pressed=true]').getAttribute('data-a'),'select-2')
 await use('claim')
 await use('next')
 await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('IV'))
 assert.deepEqual(await stored(p),sample)
 await p.close()
 pass('preview preserves campaign, pending selection, weapon previews, tier prerequisites and cost limits')

 server=await preview({preview:{host:'127.0.0.1',port:5192,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const page=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:812,height:375}:{width:1366,height:768}})
  const {use,snap}=controls(page,touch)
  await page.goto('http://127.0.0.1:5192/?preview=forge')
  await page.waitForSelector('[data-a=start]')
  assert.equal(await page.evaluate(()=>('__THREE_GAME_TEST_HOOKS__' in window)||('__THREE_GAME_DIAGNOSTICS__' in window)),false)
  await stored(page,sample)
  await page.reload()
  await use('continue')
  assert.match(await page.locator('h2').innerText(),/Đợt 4/)
  await use('next')
  await page.waitForSelector('#ammo:not(:empty)')
  assert.equal((await stored(page)).version,2)
  await stored(page,pending)
  await page.reload()
  await use('continue')
  await layout(page,mode+'-reward')
  await snap(mode+'-reward')
  await use('select-0')
  assert.equal((await stored(page)).picked,-1)
  await use('claim')
  assert.equal(await page.locator('.blessing:disabled').count(),3)
  assert.equal((await stored(page)).picked,0)
  await use('forge')
  await layout(page,mode+'-forge')
  await snap(mode+'-forge')
  await use('evolve')
  const record=await stored(page)
  assert.deepEqual(record.tiers,[2,1,1])
  assert.equal(record.gold,14)
  assert.deepEqual(record.ranks,[1,0,0,0,0,0])
  await page.reload()
  await use('continue')
  assert.equal(await page.locator('.blessing:disabled').count(),3)
  assert.equal(await page.locator('[data-a=claim]').count(),0)
  await snap(mode+'-claimed')
  await use('next')
  await page.waitForFunction(()=>document.querySelector('#wave').textContent.includes('Đợt 2/'))
  assert.match(await page.locator('#ammo').innerText(),/Châu II/)
  if(touch)await use('fire')
  else {await page.mouse.down();await page.mouse.up()}
  await page.waitForFunction(()=>document.querySelector('#hit').textContent.includes('21'))
  assert.ok(await page.locator('[data-effect=split]').count()>0)
  await snap('build-'+mode)
  const combat=await stored(page)
  assert.equal(combat.wave,2)
  assert.equal(combat.intermission,false)
  assert.equal(combat.picked,-1)
  assert.equal(combat.ranks[0],1)
  await page.reload()
  await use('continue')
  assert.match(await page.locator('h2').innerText(),/Đợt 2/)
  assert.match(await page.locator('.collected').innerText(),/Vạn Tiễn I/)
  await page.close()
  pass('production '+mode+' · V1 to V2, pending and claimed rewards, single payment, first shot 21 plus split, reload wave 2')
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/p5-qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
