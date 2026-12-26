import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir=process.argv[2]||'artifacts/'+JSON.parse(readFileSync('artifacts/p7.json')).runId
mkdirSync(dir,{recursive:true})
const report={checks:[],layout:[],errors:[]}
function pass(s){console.log('PASS',s);report.checks.push(s)}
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
async function inspect(p,mode,state){
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const data=await p.evaluate(()=>{
  const hud=document.querySelector('#hud'),s=hud.hidden?document.querySelector('main section'):hud
  const list=[...s.querySelectorAll('button')].map(el=>({el,b:el.getBoundingClientRect()})).filter(({b})=>b.width)
  const clipped=[],small=[],overlap=[]
  for(const {el,b} of list){
   const id=el.dataset.a||'reset'
   const hit=document.elementFromPoint(b.left+b.width*.5,b.top+b.height*.5)
   if(b.x < -1||b.y < -1||b.right>innerWidth+1||b.bottom>innerHeight+1||!el.contains(hit))clipped.push(id)
   if(b.width<43.9||b.height<43.9)small.push([id,b.width,b.height])
  }
  if(!hud.hidden){
   const blocks=['.fortress','#wave','#money','#bossBar','.loadout','.spells','aside','#alert','#target','#cross']
    .map(id=>({id,b:s.querySelector(id).getBoundingClientRect()})).filter(({b})=>b.height&&b.width)
   blocks.forEach(({id,b},i)=>{
    for(const {id:other,b:r} of blocks.slice(i+1)){
     if(Math.min(b.right,r.right)>Math.max(b.left,r.left)+2&&Math.min(b.bottom,r.bottom)>Math.max(b.top,r.top)+2)overlap.push([id,other])
    }
   })
  }
  return {w:innerWidth,h:innerHeight,clipped,small,overlap,excess:[s.scrollWidth-s.clientWidth,s.scrollHeight-s.clientHeight]}
 })
 report.layout.push({mode,state,...data})
 if(data.clipped.length||data.small.length||data.overlap.length||Math.max(...data.excess)>1)console.log('CHECK',state,JSON.stringify(data))
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
const dev='http://127.0.0.1:5190/',prod='http://127.0.0.1:5194/'
try{
 server=await preview({preview:{host:'127.0.0.1',port:5194,strictPort:true}})
 for(const touch of [false,true]){
  let mode=touch?'touch':'desktop'
  const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:664}:{width:1280,height:720}})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|feedback loop/i.test(m.text()))report.errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  const el=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const use=a=>el(a)[touch?'tap':'click']()
  const key=a=>touch?use(a):p.keyboard.press(a)
  const pause=()=>touch?use('pause'):p.keyboard.press('Escape')
  const fire=()=>touch?use('fire'):p.mouse.click(640,360)
  const check=state=>inspect(p,mode,state)
  const snap=async state=>{await p.waitForTimeout(365);await p.screenshot({path:dir+'/'+mode+'-'+state+'.png'})}
  const ammo=text=>p.waitForFunction(t=>document.querySelector('#ammo').textContent.includes(t),text)
  const navigate=async url=>{await p.goto(url);await p.waitForSelector('main button[data-a=start], main button[data-a=continue]')}
  await navigate(prod+'?preview=10')
  assert.equal(await p.evaluate(()=>('__THREE_GAME_TEST_HOOKS__' in window)||('__THREE_GAME_DIAGNOSTICS__' in window)),false)
  await use('start')
  await use('classic')
  assert.match(await p.locator('h2').innerText(),/Đợt 1 ·/)
  await check('preparation')
  for(const n of ['2','3','1']){
   await key(n)
   assert.equal(await el(n).getAttribute('aria-pressed'),'true')
   if(n==='3')assert.match(await el(n).innerText(),/✓ Cung Thiên Long I/)
  }
  if(!touch){
   await p.locator('#showcase').focus()
   await p.keyboard.press('ArrowLeft')
   await p.keyboard.press('Home')
  }
  await p.locator('[data-view=reset]').click()
  await use('next')
  await ammo('30 / 30')
  await check('combat')
  await snap('combat')
  assert.equal((await campaign(p)).weapon,0)
  await fire()
  await ammo('29 / 30')
  await key('r')
  await ammo('Nạp')
  await key('2')
  await ammo('Pháo Linh Lực I')
  await key('3')
  await ammo('Cung Thiên Long I')
  await key('1')
  await ammo('30 / 30')
  if(touch){
   await use('zoom')
   await p.waitForSelector('[data-a=zoom][aria-pressed=true]')
   await use('zoom')
   await p.waitForSelector('[data-a=zoom][aria-pressed=false]')
  }
  for(const cast of ['q','e']){
   await key(cast)
   await p.waitForSelector('[data-a='+cast+'] span:not(:empty)')
  }
  await check('spells')
  await pause()
  await el('resume').waitFor()
  const frozen=await p.locator('#mana span').textContent()
  await check('pause')
  await snap(touch?'pause':'live-pause')
  await use('settings')
  await check('settings')
  await p.locator('input[data-pref=reduced]').check()
  if(touch)await use('settings');else await p.keyboard.press('Escape')
  await el('resume').waitFor()
  assert.equal(await p.locator('#mana span').textContent(),frozen)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.tmqSettings).reduced),true)
  await use('resume')
  await p.waitForSelector('#hud.still:visible')
  await pause();await use('restart')
  await el('next').waitFor()
  await use('menu')
  await el('continue').waitFor()
  pass(mode+' · build, chọn vũ khí, bắn, nạp, đổi, dùng hai phép, tạm dừng, thiết lập, tiếp tục, chơi lại, về nhà')
  if(touch){
   mode='landscape'
   await p.setViewportSize({width:812,height:375})
  }
  const save={version:2,intermission:false,earned:0,wave:10,hp:1,mana:100,gold:1214,gems:3,
   level:1,weapon:2,tiers:[2,1,3],ranks:[1,1,1,1,1,1],picked:-1,cooldowns:[0,0]}
  await campaign(p,save)
  await navigate(prod)
  await use('continue')
  await check('boss-brief')
  await snap('briefing')
  await use('next')
  await ammo('Cung Thiên Long III')
  await p.waitForSelector('#bossBar:visible')
  await check('boss')
  await snap(touch?'combat':'boss-combat')
  await pause()
  await el('resume').waitFor()
  await check('pause-six-cards')
  await snap('six-cards')
  await use('resume')
  await p.waitForSelector('main.defeat',{timeout:45000})
  await check('defeat')
  await snap('lost')
  await use('continue')
  assert.match(await p.locator('h2').innerText(),/Đợt 10/)
  assert.match(await el('3').innerText(),/Cung Thiên Long III/)
  // A pre-P9 checkpoint starts with two ready spells and no purchased P11 ranks.
  assert.deepEqual(await campaign(p),{...save,cooldowns:[...save.cooldowns,0,0],ultimate:0,
   training:{walls:0,repair:0,mana:0,power:0,haste:0}})
  await use('menu')
  pass(mode+' · bản lưu đợt 10, sáu thẻ, thất thủ trong trận thật, thử lại vẫn giữ chỉ số và trang bị')
  await p.goto(dev+'?preview=10')
  await el('next').waitFor()
  if(!touch)await p.mouse.move(640,360)
  assert.match(await p.locator('h2').innerText(),/Đợt 10/)
  await check('preview')
  await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setState('last-stand'))
  await p.waitForSelector('#cross.weak')
  await fire()
  await p.waitForSelector('main.victory')
  await check('victory')
  await snap(touch?'victory':'victory-play')
  assert.equal(await el('continue').count(),0)
  await use('restart')
  await el('next').waitFor()
  await use('menu')
  pass(mode+' · phát cuối vào lõi rồng từ tình huống kiểm thử, hiện Đại thắng, chơi lại')
  if(touch){
   mode='touch'
   for(const [width,height] of [[390,664],[360,640],[320,568],[667,375],[844,390],[768,1024]]){
    await p.setViewportSize({width,height})
    for(const state of ['boss-brief','low-health','boss','pause','defeat','victory']){
     await p.evaluate(s=>{const h=window.__THREE_GAME_TEST_HOOKS__;h.setPausedForScreenshot(true);return h.setState(s)},state)
     await check(state)
     if(width===320&&['boss','boss-brief'].includes(state))await snap('small-'+state)
    }
   }
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 assert.deepEqual(report.layout.filter(d=>d.clipped.length||d.small.length||d.overlap.length||Math.max(...d.excess)>1),[])
 pass(report.layout.length+' bố cục, nút tối thiểu 44 px, không tràn màn hình, không có lỗi trình duyệt')
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
