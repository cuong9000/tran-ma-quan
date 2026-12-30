// Enter real wave 7 from one disposable checkpoint per map, without DEV hooks.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p49/',rows=[],errors=[]
mkdirSync(dir+'checks',{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const zones=['coast','mountain','grove','heaven','abyss']
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4279,strictPort:true,open:false}})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
 await p.goto('http://127.0.0.1:4279/')
 await button('start').waitFor()
 assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__),false)
 await p.evaluate(({camp,zones})=>new Promise((resolve,reject)=>{
  localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1}))
  const req=indexedDB.open('hai-long-quan',1)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('campaign','readwrite')
   for(const campaign of zones){
    tx.objectStore('campaign').put(campaign==='coast'?camp:{...camp,campaign},campaign+'-unified')
   }
   tx.oncomplete=()=>{db.close();resolve()}
   tx.onabort=()=>reject(tx.error)
  }
 }),{camp,zones})
 for(const [i,zone] of zones.entries()){
  await p.evaluate(zone=>localStorage.setItem('tmqCampaign',zone),zone)
  await p.reload()
  for(const name of ['continue','next'])await button(name).click()
  await button('command').waitFor()
  await p.keyboard.press('c')
  await p.locator('.command-sheet').waitFor()
  const ids=await p.locator('.spirits button').evaluateAll(all=>all.map(b=>b.dataset.a))
  assert.deepEqual(ids,['inspect-dragon','inspect-tiger','inspect-phoenix','inspect-turtle','inspect-immortal'])
  await p.keyboard.press(String(i+1))
  await p.locator('.ally-health:visible').waitFor()
  await p.waitForTimeout(1300)
  const health=await p.locator('.ally-health').innerText()
  const wave=await p.locator('#wave').innerText()
  console.log(zone,wave,health)
  assert(health.includes(['Thanh Long','Bạch Hổ','Chu Tước','Huyền Vũ','Kiếm Tiên'][i]))
  assert(wave.includes('7/10'))
  await p.screenshot({type:'jpeg',quality:90,path:dir+'checks/production-'+zone+'.jpg'})
  await p.keyboard.press('c')
  await button('withdraw').waitFor()
  await p.keyboard.press('r')
  await p.locator('.ally-health:visible').waitFor({state:'hidden'})
  rows.push({zone,wave,health,withdrawn:true})
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'release.json',JSON.stringify({rows,errors},null,2))
 await browser.close()
 await server.close()
}
