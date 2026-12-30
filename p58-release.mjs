// Exercise the packaged renderer without any development hooks. An isolated
// browser profile resumes a compatible wave-nine camp for each region.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p58/'
mkdirSync(dir,{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const checkpoints={mountain:640,coast:164,grove:204,heaven:146,abyss:186}
const errors=[],runs=[]
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4294,strictPort:true,open:false}})
try{
 for(const [width,height,touch] of [[1280,720,false],[844,390,true]]){
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(t=>{
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:t?0:1}))
   localStorage.setItem('tmqLanguage',t?'en':'vi')
  },touch)
  const btn=key=>p.locator('[data-a="'+key+'"]:visible').first()
  const hit=key=>touch?btn(key).tap():btn(key).click()
  await p.goto('http://127.0.0.1:4294/')
  await btn('map').waitFor()
  assert.equal(await p.evaluate(()=>!!(window.__THREE_GAME_DIAGNOSTICS__||window.__THREE_GAME_TEST_HOOKS__)),false)
  await p.evaluate(([camp,checkpoints])=>new Promise((res,rej)=>{
   const request=indexedDB.open('hai-long-quan',1)
   request.onerror=()=>rej(request.error)
   request.onsuccess=()=>{
    const db=request.result,tx=db.transaction('campaign','readwrite')
    delete camp.battle
    for(const [zone,kills] of Object.entries(checkpoints)){
     const data={...camp,wave:9,kills}
     if(zone!=='coast')data.campaign=zone
     tx.objectStore('campaign').put(data,zone+'-unified')
    }
    tx.oncomplete=()=>{db.close();res(true)}
    tx.onabort=()=>rej(tx.error)
   }
  }),[camp,checkpoints])
  for(const [i,zone] of Object.keys(checkpoints).entries()){
   await p.reload()
   await hit('map')
   await hit('region-'+i)
   await hit('continue')
   await hit('passage-skip')
   await btn('select-2').waitFor()
   await hit('next')
   const bar=p.locator('#bossBar:visible')
   await bar.waitFor()
   const region=await p.locator('canvas').first().getAttribute('data-region')
   assert.equal(region,zone)
   await p.waitForTimeout(880)
   const label=await bar.innerText()
   console.log(width,region,label.split('\n')[0])
   assert.ok(label.length>6)
   if(zone==='coast'){
    await p.screenshot({path:dir+'build-'+width+'.jpg',quality:91})
    if(touch)await hit('pause')
    else await p.keyboard.press('Escape')
    await hit('resume')
    await bar.waitFor()
   }
   runs.push({width,height,touch,zone,label})
  }
  await p.close()
 }
}finally{
 await b.close()
 await server.close()
 writeFileSync(dir+'release.json',JSON.stringify({runs,errors},null,1)+'\n')
}
assert.deepEqual(errors,[])
