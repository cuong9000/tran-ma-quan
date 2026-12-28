// Chrome on the actual production build. Seed only an isolated browser profile.
import {chromium} from 'playwright'
import {preview,build} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p38',errors=[],results=[],runId='p38-'+Date.now()
const screens={desktop:[1280,720],laptop:[1024,600],compact:[640,360],mobile:[844,390],small:[568,320],portrait:[360,740],mini:[320,568],tablet:[768,1024]}
const states=['briefing','camp','command','revived','combat']
const captures=Object.keys(screens).flatMap(mode=>states.filter(state=>!['combat','revived','command'].includes(state)||['desktop','mobile','small'].includes(mode))
 .map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})))
mkdirSync(dir,{recursive:true})
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2)+'\n')
write('manifest',{version:1,runId,captures})
const bundle=await build({configFile:false,logLevel:'error',plugins:[{name:'fixture',
 resolveId:id=>id.endsWith('p38-fixture')?'\0p38-fixture':undefined,
 load:id=>id==='\0p38-fixture'?"export {Game} from '/src/game.ts';export {snapshot,migrate} from '/src/save.ts'":undefined
}],build:{ssr:'p38-fixture',write:false,minify:false,copyPublicDir:false,target:'es2022'}})
const {Game,snapshot,migrate}=await import('data:text/javascript;base64,'+Buffer.from(bundle.output.find(x=>x.type==='chunk').code).toString('base64'))
const g=new Game()
g.startCampaign('coast',38)
g.wave=3;g.kills=88;g.state='intermission';g.run.seconds=184
const data=snapshot(g,0)
data.command={spent:32,towerType:'arrow',formation:'ward',unlocked:[],order:'defend',last:{id:'dragon',at:179}}
assert.ok(migrate(data))
const server=await preview({build:{outDir:dir+'/dist'},preview:{host:'127.0.0.1',port:4288,strictPort:true,open:false}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const touch of [false,true]){
  const modes=Object.keys(screens).filter(mode=>touch!==['desktop','laptop','compact'].includes(mode))
  const page=await browser.newPage({viewport:{width:1280,height:720},isMobile:touch,hasTouch:touch})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const use=a=>page.locator('[data-a="'+a+'"]:visible').first()[touch?'tap':'click']({timeout:9000})
  const resize=async mode=>{
   const [width,height]=screens[mode]
   await page.setViewportSize({width,height})
   await page.waitForTimeout(280)
  }
  const capture=async(mode,state)=>{
   const name=mode+'-'+state
   const details=await page.evaluate(()=>{
    const $=s=>document.querySelector(s)
    const spells=[...document.querySelectorAll('.preparation .cast [data-spell]')].filter(e=>e.offsetWidth>0)
    const sheet=$('main section'),problems=[]
    const rect=el=>el.getBoundingClientRect()
    const spellData=spells.map(el=>[el.dataset.spell,el.querySelector('span').textContent,el.querySelector('b').textContent])
    const areas=[...document.querySelectorAll('.preparation .recipe > *, .cast [data-spell], .decision button,.guardian-status,.survival-trait,.command-sheet .guardian-info,.command-sheet .guardian-actions button,.preparation .tabs button,.mode-picker button')]
    for(const el of areas){
     const r=rect(el)
     if(!r.height)continue
     const label=el.className||el.innerText
     if(r.x< -1||r.right>innerWidth+1||r.y< -1||r.bottom>innerHeight+1)problems.push([label,'out',r.y,r.bottom])
     if(el.scrollWidth>el.clientWidth+1)problems.push([label,'overflow',el.scrollWidth-el.clientWidth])
     if(el.matches('button')&&r.height<43.9&&matchMedia('(pointer:coarse)').matches)problems.push([label,'short',r.height])
    }
    if(spells.length){
     if(rect($('.preparation .tabs')).bottom>rect($('.preparation .recipe')).top+1&&innerWidth>innerHeight)problems.push(['tabs','overlap'])
     for(const el of spells)if(rect(el.querySelector('b')).left<rect(el.querySelector('span')).right)problems.push(['cost','overlap'])
    }
    return {width:innerWidth,height:innerHeight,spellData,problems,scroll:sheet?sheet.scrollHeight-sheet.clientHeight:0,
     hooks:!!window.__THREE_GAME_TEST_HOOKS__,status:$('.guardian-status')?.textContent,info:$('.survival-trait')?.innerText,
     note:$('.cast small')?.textContent,continueText:$('.resume-trial')?.textContent,hp:$('.ally-health')?.innerText}
   })
   const row={runId,mode,state,...details}
   await page.screenshot({path:dir+'/'+name+'.png'})
   write(name,row)
   results.push(row)
   console.log(name,details.scroll,JSON.stringify(details.problems),details.status??'')
   assert.equal(details.hooks,false)
   if(['briefing','camp'].includes(state)){
    assert.deepEqual(details.spellData,[['q','Băng','35'],['e','Lôi','50'],['f','Hỏa','65'],['g','Kiếm','80']])
    assert.match(details.note,/miễn phí/)
    assert.equal(!!details.continueText,state==='camp')
   }
  }
  await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:0,muted:true})))
  await resize(modes[0])
  await page.goto(server.resolvedUrls.local[0])
  await use('start')
  await page.locator('.preparation .cast').waitFor()
  for(const mode of modes){await resize(mode);await capture(mode,'briefing')}
  await resize(modes[0])
  await use('next')
  await page.waitForFunction(()=>document.querySelector('#ammo b')?.innerText.includes('30 / 30'))
  if(touch)await use('fire')
  else await page.mouse.click(640,360)
  await page.waitForFunction(()=>document.querySelector('#ammo b')?.innerText.includes('29 / 30'))
  for(const mode of modes.filter(mode=>['desktop','mobile','small'].includes(mode))){
   await resize(mode);await capture(mode,'combat')
  }
  if(touch)await use('command')
  else await page.keyboard.press('c')
  await page.waitForSelector('.guardian-status')
  for(let i=0;i<8&&await page.locator('.guardian-status').innerText()==='Đợi kết thúc tập kết';i++){
   await use('command-close');await page.waitForTimeout(1000)
   if(touch)await use('command')
   else await page.keyboard.press('c')
  }
  for (const [id,n] of Object.entries({dragon:27,tiger:22,phoenix:25,turtle:19,immortal:17})){
   await use('inspect-'+id)
   assert.match(await page.locator('.guardian-status').innerText(),new RegExp('Hạ '+n+' địch nữa'))
   assert.match(await page.locator('.survival-trait small').innerText(),id==='phoenix'?/cạn HP/:/30%/)
  }
  await use('inspect-dragon')
  for(const mode of modes.filter(mode=>['desktop','mobile','small'].includes(mode))){
   await resize(mode);await capture(mode,'command')
  }
  await page.evaluate(data=>new Promise((resolve,reject)=>{
   const req=indexedDB.open('hai-long-quan',1)
   req.onerror=()=>reject(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('campaign','readwrite')
    tx.objectStore('campaign').put(data,'coast-unified')
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=()=>reject(tx.error)
   }
  }),data)
  await resize(modes[0])
  await page.reload()
  await use('new');await use('start')
  await page.locator('.resume-trial').waitFor()
  for(const mode of modes){await resize(mode);await capture(mode,'camp')}
  await resize(modes[0])
  await use('trial-calamity')
  assert.equal(await page.locator('.resume-trial').count(),0)
  await use('trial-normal')
  await use('continue')
  await page.locator('.preparation').waitFor({state:'hidden'})
  await use('next')
  await page.locator('.ally-health').waitFor({state:'visible'})
  if(touch)await use('command')
  else await page.keyboard.press('c')
  await page.locator('.guardian-status').waitFor()
  assert.match(await page.locator('.guardian-status').innerText(),/Thanh Long .*1800\/1800 HP · [1-5]s/)
  assert.deepEqual(await page.locator('.guardian-info dd').allTextContents(),['36','10 giây','16 giây'])
  for(const mode of modes.filter(mode=>['desktop','mobile','small'].includes(mode))){
   await resize(mode);await capture(mode,'revived')
  }
  await page.close()
 }
 assert.equal(results.length,captures.length)
 assert.deepEqual(errors,[])
 assert.deepEqual(results.filter(r=>r.problems.length).map(r=>r.mode+'-'+r.state),[])
}finally{
 write('qa',{runId,results,errors})
 await browser.close()
 await server.close()
}
