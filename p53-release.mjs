// Exercise the packaged game via its own Continue, purchase, save and next-wave controls.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p53/'
mkdirSync(dir,{recursive:true})
const camp=JSON.parse(readFileSync('artifacts/p45/camp.json','utf8'))
const zones=['coast','mountain','grove','heaven','abyss']
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4291,strictPort:true,open:false}})
const rows=[],errors=[]
try{
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile})
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const press=a=>mobile?button(a).tap():button(a).click()
  const pause=ms=>p.waitForTimeout(ms)
  const shot=name=>p.screenshot({path:dir+'build-'+(mobile?'phone-':'')+name+'.jpg',quality:93})
  await p.goto('http://127.0.0.1:4291/')
  await button('start').waitFor()
  assert.equal(await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__),false)
  await p.evaluate(({camp,zones,mobile})=>new Promise((resolve,reject)=>{
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1}))
   localStorage.setItem('tmqLanguage',mobile?'en':'vi')
   const req=indexedDB.open('hai-long-quan',1)
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('campaign','readwrite')
    for(const campaign of zones){
     const data={...camp,gold:3000,gems:10}
     if(campaign!=='coast')data.campaign=campaign
     tx.objectStore('campaign').put(data,campaign+'-unified')
    }
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }),{camp,zones,mobile})
  for(const zone of mobile||process.argv.includes('--quick')?['coast']:zones){
   await p.evaluate(zone=>localStorage.setItem('tmqCampaign',zone),zone)
   await p.reload()
   await press('continue')
   await press('training')
   await button('branch-walls').waitFor()
   await button('preview-dragon').waitFor()
   const pads=p.locator('.city-pad.occupied')
   assert.equal(await pads.count(),2)
   await press('citypost-2')
   await press('choose-ward')
   await press('build-ward')
   await press('overview')
   await press('cards')
   await button('preview-dragon').waitFor()
   assert.equal(await pads.count(),3)
   if(zone==='coast'){
    await press('preview-dragon')
    await p.locator('.guardian-preview').waitFor()
    await press('guardian-art')
    await pause(640)
    await shot('guardian')
    await press('command-close')
   }
   const ids=zone==='coast'?['walls','power','haste','mana','repair']:['walls','power']
   for(const id of ids){
    await press('branch-'+id)
    await press('train-'+id)
    await p.locator('.upgrade-success').waitFor()
    await press('wide')
   }
   await pause(950)
   if(zone==='coast')await shot('upgraded')
   const gold=await p.locator('.purse .coin').innerText()
   assert.equal(Number(gold.replace(/\D/g,'')),zone==='coast'?2560:2800)
   await p.reload()
   await press('continue')
   await press('training')
   await pause(350)
   await button('citypost-2').waitFor()
   assert.equal(await pads.count(),3)
   assert.equal(await button('citypost-2').innerText(),'I')
   assert.equal(await p.locator('.branches .site-label b').count(),ids.length)
   assert.equal(await p.locator('.upgrade-success').count(),0)
   assert.equal(await p.locator('.purse .coin').innerText(),gold)
   const region=await p.locator('.training-title>span').textContent()
   await press('branch-power')
   assert.equal(await p.locator('.training-stat b').innerText(),'115% → 130%')
   await pause(980)
   if(zone==='coast'){
    await shot('power')
    await press('wide')
    for(const id of ids){
     await press('branch-'+id)
     await press('train-'+id)
     await press('train-'+id)
     await press('wide')
    }
    await pause(1150)
    assert.deepEqual(await p.locator('.site-label b').allInnerTexts(),ids.map(()=>'III'))
    await shot('rank-iii')
    const balance=Number((await p.locator('.purse .coin').innerText()).replace(/\D/g,''))
    assert.equal(balance,900)
    for(const id of ['mana','repair','walls']){
     await press('branch-'+id)
     await pause(1100)
     await shot('max-'+id)
     await press('wide')
    }
   }
   if(zone==='coast'){
    await press('branch-repair')
    await press('cityforge')
    await press('evolve')
    await p.locator('.upgrade-success').waitFor()
    await pause(380)
    await shot('forge')
    await press('cards')
    await button('preview-dragon').waitFor()
   }
   await press('cards')
   const next=await button('next').boundingBox()
   await press('next')
   await button('command').waitFor()
   await pause(300)
   if(!mobile){
    // Turn across the firing step by moving the pointer from the Next button.
    const cx=next.x+next.width/2
    await p.mouse.move(cx+(cx>680?-377:377),next.y+next.height/2+(zone==='coast'?-45:110),{steps:4})
    await pause(420)
   }
   if(zone==='coast'||zone==='mountain')await shot('battle-'+zone)
   const wave=await p.locator('#wave').innerText()
   assert.match(wave,/7\/10/)
   rows.push({mobile,zone,region,wave,rankCount:ids.length,gold,structures:3})
   console.log(JSON.stringify(rows.at(-1)))
  }
  await p.close()
 }
}finally{
 await browser.close()
 await server.close()
 writeFileSync(dir+'release.json',JSON.stringify({rows,errors},null,2))
}
assert.deepEqual(errors,[])
