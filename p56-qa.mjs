import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p56/'
mkdirSync(dir,{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4292,strictPort:true,open:false}})
const errors=[],runs=[]
try{
 for(const [width,height,en] of [[1366,768,false],[844,390,true],[390,844,false],[568,320,false],[320,568,true],[1024,768,true]]){
  const touch=width<1024
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
   reducedMotion:width===1366?'no-preference':'reduce'})
  p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
  p.setDefaultTimeout(18000)
  const btn=k=>p.locator('[data-a="'+k+'"]:visible').first()
  const hit=k=>touch?btn(k).tap():btn(k).click()
  const snap=async name=>{
   await p.screenshot({path:dir+'build-'+width+'-'+name+'.jpg',quality:93})
  }
  const check=async (view)=>{
   const issues=await p.evaluate(()=>{
    const issues=[]
    const rect=n=>n.getBoundingClientRect()
    const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
    const buttons=Array.from(document.querySelectorAll('main button'))
    for(const [i,n] of buttons.entries()){
     const r=rect(n)
     if(r.left<-.6||r.right>innerWidth+.6||r.top<-.6||r.bottom>innerHeight+.6||r.height<43.9||r.width<43.9)issues.push([n.dataset.a,'bounds',r.toJSON()])
     if(!n.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))issues.push([n.dataset.a,'covered'])
     for(const other of buttons.slice(i+1))if(overlaps(r,rect(other)))issues.push([n.dataset.a,other.dataset.a,'overlap'])
    }
    for(const n of document.querySelectorAll('.map-info h3,.map-info p,.map-info .itinerary,.map-best,.map-head h2')){
     const r=rect(n)
     if(r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight)issues.push([n.className,'text bounds'])
     for(const b of buttons)if(overlaps(r,rect(b)))issues.push([n.textContent,b.dataset.a])
    }
    return issues
   })
   if(issues.length){console.log(width,view,issues);errors.push({width,view,issues});await snap('issue-'+view)}
  }
  const stored=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('hai-long-quan',1)
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result,read=db.transaction('campaign').objectStore('campaign').get('coast-unified')
    read.onerror=()=>reject(read.error)
    read.onsuccess=()=>{db.close();resolve(read.result)}
   }
  }))
  await p.goto('http://127.0.0.1:4292/?preview=map')
  await btn('start').waitFor()
  assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__||!!window.__THREE_GAME_DIAGNOSTICS__),false)
  await hit('map')
  await btn('region-1').waitFor()
  assert.equal(await p.locator('.atlas-score b').innerText(),'0 / 5')
  await check('empty')
  await hit('home')
  await p.evaluate(({camp,en})=>new Promise((resolve,reject)=>{
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1}))
   localStorage.setItem('tmqLanguage',en?'en':'vi')
   localStorage.setItem('tmqCampaign','coast')
   localStorage.setItem('tmqHonours.battle.abyss',JSON.stringify({stars:3,seconds:863,precision:83}))
   localStorage.setItem('tmqHonours.battle.coast.nightmare',JSON.stringify({stars:2,seconds:941,precision:62}))
   localStorage.setItem('tmqHonours.v1.grove',JSON.stringify({stars:1,seconds:null,precision:null}))
   const open=indexedDB.open('hai-long-quan',1)
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('campaign','readwrite')
    tx.objectStore('campaign').put(camp,'coast-unified')
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }),{camp,en})
  await p.reload()
  await btn('continue').waitFor()
  const before=await stored()
  await hit('map')
  await btn('region-1').waitFor()
  await p.waitForTimeout(330)
  await snap('progress')
  assert.equal(await p.locator('.map-head h2').innerText(),en?'World map':'Bản đồ thế giới')
  assert.equal(await p.locator('.atlas-score b').innerText(),'3 / 5')
  assert.equal(await p.locator('[data-lang]').count(),0)
  assert.equal(await p.locator('.stages .won').count(),6)
  assert.equal(await p.locator('.pin-medal').count(),3)
  await check('progress')
  const names=[]
  for(const i of [1,2,3,4,0]){
   if(!touch&&i!==1)await p.keyboard.press('ArrowRight')
   else await hit('region-'+i)
   await p.locator('[data-a="region-'+i+'"][aria-pressed=true]').waitFor()
   await p.waitForTimeout(width===1366?1480:120)
   const title=await p.locator('.map-info h3').innerText()
   names.push(title)
   if(i===2)assert.match(await p.locator('.map-best').innerText(),en?/Legacy best/:/Kỷ lục cũ/)
   if(i===4)assert.match(await p.locator('.map-best').innerText(),/83%/)
   if(i===1||i===4)await snap('pass-'+i)
   await check(i)
  }
  assert.equal(new Set(names).size,5)
  if(touch)await hit('atlas-wide')
  else await p.keyboard.press('Escape')
  await p.locator('#relief:not(.atlas-close):not(.returning) .map-pin[aria-pressed=true]').waitFor()
  assert.deepEqual(await stored(),before)
  const run={width,height,en,touch,names,progress:'3/5',checkpoint:before.wave}
  if(width===844||width===1366){
   await hit('start')
   await p.locator('.preparation').waitFor()
   await btn('next').waitFor()
   await hit('menu')
   await hit('map')
   await hit('region-1')
   await hit('raid')
   await p.locator('.preparation').waitFor()
   await hit('menu')
   assert.deepEqual(await stored(),before)
   await hit('map')
   await hit('region-1')
   await hit('continue')
   await btn('select-2').waitFor()
   await hit('next')
   await btn('choices').waitFor()
   await p.waitForTimeout(340)
   await snap('battle')
   assert.deepEqual(await stored(),before)
   run.entered=['mountain-preparation','coast-preparation','coast-intermission','coast-combat']
  }
  runs.push(run)
  console.log('Checked',width,height,en?'en':'vi',names.join(', '))
  await p.close()
 }
}finally{
 await browser.close()
 await server.close()
 writeFileSync(dir+'release.json',JSON.stringify({runs,errors},null,2))
}
assert.deepEqual(errors,[])
