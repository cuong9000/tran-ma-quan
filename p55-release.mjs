import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p55/'
mkdirSync(dir,{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4291,strictPort:true,open:false}})
const errors=[],runs=[]
try{
 for(const touch of [false,true]){
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1366,height:768},hasTouch:touch,isMobile:touch})
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
  p.setDefaultTimeout(19000)
  const btn=k=>p.locator('[data-a="'+k+'"]:visible').first()
  const hit=k=>touch?btn(k).tap():btn(k).click()
  const snap=async name=>{
   await p.waitForTimeout(780)
   await p.screenshot({path:dir+'build-'+(touch?'phone-':'')+name+'.jpg',quality:93})
  }
  const ids=()=>p.locator('.blessing').evaluateAll(nodes=>nodes.map(n=>+n.dataset.art))
  const stored=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('hai-long-quan',1)
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result,read=db.transaction('campaign').objectStore('campaign').get('coast-unified')
    read.onerror=()=>reject(read.error)
    read.onsuccess=()=>{db.close();resolve(read.result)}
   }
  }))
  await p.goto('http://127.0.0.1:4291/?preview=relics')
  await btn('start').waitFor()
  assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__||!!window.__THREE_GAME_DIAGNOSTICS__),false)
  await p.evaluate(({camp,touch})=>new Promise((resolve,reject)=>{
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1}))
   localStorage.setItem('tmqLanguage',touch?'en':'vi')
   localStorage.setItem('tmqCampaign','coast')
   const open=indexedDB.open('hai-long-quan',1)
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('campaign','readwrite')
    tx.objectStore('campaign').put({...camp,ranks:[0,1,2,0,0,1],gold:840,gems:4},'coast-unified')
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }),{camp,touch})
  const resume=async()=>{
   await p.reload()
   await hit('continue')
   await btn('select-4').or(btn('select-2')).first().waitFor()
  }
  await resume()
  assert.deepEqual(await ids(),[0,1,2])
  const before=await stored()
  await hit('select-2')
  await hit('relic-preview')
  await btn('relic-close').waitFor()
  await snap('burn')
  await hit('relic-close')
  assert.deepEqual(await stored(),before)
  await hit('claim')
  await btn('select-4').waitFor()
  await snap('queue')
  const first=await stored()
  assert.deepEqual(first.ranks,[0,1,3,0,0,1])
  assert.equal(first.picked,-1)
  await resume()
  assert.deepEqual(await ids(),[3,4,5])
  if(touch){
   // Leave a choice unspent. Reopen it inside the actual battle and continue
   // the same wave without replacing the intermission checkpoint.
   await hit('next')
   await btn('choices').waitFor()
   await hit('choices')
   assert.equal(await p.locator('.camp').count(),0)
   await hit('select-5')
   await hit('relic-preview')
   await snap('midwave')
   await hit('relic-close')
   await hit('claim')
   await p.locator('.deck.claimed').waitFor()
   await hit('next')
   await btn('command').waitFor()
   await snap('resume')
   assert.equal(await p.locator('[data-a=choices]:visible').count(),0)
   assert.match(await p.locator('#wave').innerText(),/7\/10/)
   assert.deepEqual(await stored(),first)
   await resume()
   assert.deepEqual(await ids(),[3,4,5])
  }
  await hit('select-4')
  await hit('claim')
  await p.locator('.deck.claimed').waitFor()
  await p.waitForTimeout(1140)
  const final=await stored()
  assert.deepEqual(final.ranks,[0,1,3,0,1,1])
  assert.equal(final.picked,4)
  assert.equal(final.gold,840)
  assert.equal(final.gems,4)
  await resume()
  assert.equal(await p.locator('.blessing:disabled').count(),3)
  assert.equal(await btn('select-4').getAttribute('aria-pressed'),'true')
  assert.equal(await p.locator('[data-a=claim]').count(),0)
  await snap('claimed')
  await hit('next')
  await btn('command').waitFor()
  const wave=await p.locator('#wave').innerText()
  assert.match(wave,/7\/10/)
  if(touch)await hit('pause')
  else await p.keyboard.press('Escape')
  await p.locator('.collected').waitFor()
  assert.equal(await p.locator('.collected .spell').count(),4)
  await snap('collected')
  runs.push({touch,before:before.ranks,first:first.ranks,final:final.ranks,midWaveResumed:touch,wave,gold:final.gold,gems:final.gems})
  console.log(runs.at(-1))
  await p.close()
 }
}finally{
 await server.close();await browser.close()
 writeFileSync(dir+'release.json',JSON.stringify({runs,errors},null,2))
}
assert.deepEqual(errors,[])
