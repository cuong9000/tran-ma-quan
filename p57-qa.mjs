import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'

const dir='artifacts/p57/'
mkdirSync(dir,{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4293,strictPort:true,open:false}})
const errors=[],runs=[],zones=['mountain','coast','grove','heaven','abyss']
try{
 for(const [width,height,touch] of [[1366,768,false],[844,390,true]]){
  const en=touch
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,270))})
  p.setDefaultTimeout(16000)
  const run={width,height,touch,en,full:[],checks:[]}
  runs.push(run)
  const btn=k=>p.locator('[data-a="'+k+'"]:visible').first()
  const hit=k=>touch?btn(k).tap():btn(k).click()
  const ss=async name=>p.screenshot({path:dir+'build-'+width+'-'+name+'.jpg',quality:94})
  const flight=p.locator('#passage:visible')
  const waitFlight=async zone=>{
   await flight.waitFor()
   assert.equal(await flight.getAttribute('data-zone'),zone)
   assert.equal(await p.locator('main').evaluate(n=>n.inert),true)
   assert.equal(await p.locator('#hud').isVisible(),false)
   assert.equal((await btn('passage-skip').innerText()).trim(),en?'Skip':'Bỏ qua')
   assert.equal((await btn('passage-back').innerText()).trim(),en?'Back to map':'Về bản đồ')
  }
  const waitField=()=>p.waitForFunction(()=>Number(document.querySelector('#passage').style.getPropertyValue('--arrival'))>.92)
  const checkLayout=async()=>{
   const fail=await p.evaluate(()=>{
    const out=[]
    for(const n of document.querySelectorAll('#passage button,#passage h2,.passage-place span')){
     const r=n.getBoundingClientRect()
     if(n.matches('button')&&(r.width<44||r.height<44||!n.contains(document.elementFromPoint(r.left+10,r.top+21))))out.push(n.className)
     if(r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||n.scrollWidth>innerWidth)out.push(n.outerHTML.slice(0,100))
    }
    return out
   })
   assert.deepEqual(fail,[])
  }
  const region=()=>p.locator('canvas').first().getAttribute('data-region')
  const saved=(key,record)=>p.evaluate(([key,record])=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('hai-long-quan',1)
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('campaign','readwrite'),store=tx.objectStore('campaign')
    if(record===null)store.delete(key)
    else if(record)store.put(record,key)
    const read=store.get(key)
    tx.oncomplete=()=>{db.close();resolve(read.result)}
    tx.onabort=()=>reject(tx.error)
   }
  }),[key,record??(record===null?null:false)])
  await p.goto('http://127.0.0.1:4293/?preview=map')
  await btn('map').waitFor()
  assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_DIAGNOSTICS__||!!window.__THREE_GAME_TEST_HOOKS__),false)
  await p.evaluate(en=>{
   localStorage.setItem('tmqLanguage',en?'en':'vi')
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:en?0:1}))
  },en)
  await p.reload()
  // Direct home entry skips all atlas transitions.
  await hit('start')
  await p.locator('main.preparation').waitFor()
  assert.equal(await flight.count(),0)
  await hit('menu')
  await hit('map')
  run.checks.push('direct-home')
  // Begin during camera flight, then cancel in the 3D field and select another region.
  await hit('region-3')
  await hit('start')
  await waitFlight('heaven')
  if(!touch){
   await p.keyboard.down('Enter')
   await p.keyboard.up('Enter')
   await p.locator('main.preparation').waitFor()
   await hit('menu')
   await hit('map')
   await hit('start')
   await waitFlight('heaven')
   run.checks.push('keyboard-skip')
  }
  await waitField()
  if(touch)await hit('passage-back')
  else await p.keyboard.press('Escape')
  await btn('region-3').waitFor()
  assert.equal(await p.locator('main').evaluate(n=>n.inert),false)
  assert.equal(await btn('start').isDisabled(),false)
  assert.equal(await btn('region-3').getAttribute('aria-pressed'),'true')
  run.checks.push('cancel-in-field')
  for(const i of [0,1,2,3,4]){
   await hit('region-'+i)
   if(i===1)await hit('atlas-wide')
   if(i===1)await p.locator('#relief:not(.returning) .map-pin').first().waitFor()
   else await p.waitForTimeout(1080)
   const name=await p.locator('.map-info h3').innerText()
   await hit('start')
   await waitFlight(zones[i])
   await waitField()
   await checkLayout()
   assert.equal(await p.locator('#arrival-title').innerText(),name)
   await p.waitForTimeout(350)
   await ss(zones[i])
   await p.locator('main.preparation').waitFor()
   assert.equal(await region(),zones[i])
   assert.equal(await flight.count(),0)
   assert.equal(await p.locator('main .cel-title strong').innerText().then(t=>t.toLowerCase()),name.toLowerCase())
   run.full.push(name)
   console.log(width,name)
   if(i===4){
    await hit('next')
    await btn('pause').waitFor()
    await p.waitForTimeout(420)
    await ss('combat')
    await p.reload()
   }else await hit('menu')
   await hit('map')
  }
  await hit('region-1')
  await hit('start')
  await waitFlight('coast')
  if(touch){
   await p.setViewportSize({width:390,height:844})
   await waitField()
   await checkLayout()
   await ss('portrait')
   await hit('passage-skip')
   await p.setViewportSize({width,height})
  }else{
   await p.keyboard.press('Space')
  }
  await p.locator('main.preparation').waitFor()
  run.checks.push(touch?'rotation-skip':'space-skip')
  await saved('coast-unified',camp)
  await p.reload()
  await hit('map')
  await hit('region-1')
  await hit('raid')
  await waitFlight('coast')
  await hit('passage-back')
  await hit('continue')
  await waitFlight('coast')
  await waitField()
  assert.deepEqual(await saved('coast-unified'),camp)
  await btn('select-2').waitFor()
  await hit('next')
  await btn('choices').waitFor()
  await p.waitForTimeout(330)
  await ss('wave7')
  assert.deepEqual(await saved('coast-unified'),camp)
  run.checks.push('raid-cancel','resume-wave7')
  await saved('coast-unified',null)
  const legacy={version:1,wave:4,hp:50,gold:0,gems:0,level:1,mana:0}
  await saved(1,legacy)
  await p.reload()
  await hit('map')
  await hit('continue')
  await waitFlight('coast')
  await waitField()
  await ss('legacy')
  await p.locator('main.preparation').waitFor()
  assert.deepEqual(await saved(1),legacy)
  await hit('menu')
  run.checks.push('legacy-causeway')
  if(touch)await p.emulateMedia({reducedMotion:'reduce'})
  else{
   await p.evaluate(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,reduced:true})))
   await p.reload()
  }
  await hit('map')
  await hit('region-4')
  await p.evaluate(()=>{
   window.entered=false
   new MutationObserver(()=>{window.entered=true}).observe(document.querySelector('#passage'),{attributeFilter:['hidden']})
  })
  await hit('start')
  await p.locator('main.preparation').waitFor()
  assert.equal(await p.evaluate(()=>window.entered),false)
  run.checks.push(touch?'system-reduced':'game-reduced')
  await p.close()
 }
}finally{
 await browser.close()
 await server.close()
 writeFileSync(dir+'release.json',JSON.stringify({runs,errors},null,2))
}
assert.deepEqual(errors,[])
