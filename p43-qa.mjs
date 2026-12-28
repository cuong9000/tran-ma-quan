import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p43',before=process.argv.includes('--before'),release=process.argv.includes('--release')
const errors=[],rows=[]
mkdirSync(dir,{recursive:true})
const server=release?await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4277,strictPort:true,open:false}}):null
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mobile of [false,true]){
  const mode=mobile?'mobile':'desktop'
  const viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(12000)
  await p.routeWebSocket('**/*',()=>{})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:0,muted:true})))
  await p.goto(release?'http://127.0.0.1:4277/':'http://127.0.0.1:5173/')
  await p.locator('[data-a=start]:visible').first().waitFor()
  const shot=async name=>p.screenshot({
   path:dir+'/'+mode+'-'+name+(before?'.png':'.jpg'),animations:'disabled',
   ...(before?{}:{quality:90})
  })
  if(before){await shot('before');await p.close();continue}
  const press=async selector=>{
   const button=p.locator(selector+':visible').first()
   if(mobile)await button.tap({timeout:6500})
   else await button.click({timeout:6500})
  }
  const action=a=>press('[data-a="'+a+'"]')
  const toggle=lang=>press('[data-lang="'+lang+'"]')
  const check=async (name,capture=false,expected='en')=>{
   const row=await p.evaluate(()=>{
    const vi=/[àáâãèéêìíòóôõùúýăđĩũơưạ-ỹ]/iu
    const attrs=['title','aria-label','aria-description','aria-valuetext','alt','placeholder']
    const left=[]
    for(const el of document.body.querySelectorAll('*')){
     if(el.closest('[translate=no],script,style')||!el.getClientRects().length)continue
     for(const v of [...attrs.map(a=>el.getAttribute(a)),...Array.from(el.childNodes,n=>n.nodeType===3?n.textContent:null)]){
      if(v&&vi.test(v))left.push(v.trim())
     }
    }
    const switches=Array.from(document.querySelectorAll('[data-lang]')).filter(b=>b.getClientRects().length)
    const selected=switches.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.lang)
    const lang=document.documentElement.lang
    return {switches:switches.length,selected,lang,title:document.title,remaining:lang==='en'?[...new Set(left)]:[],content:document.body.innerText.slice(0,120)}
   })
   const home=name.startsWith('home-')||name==='reload'
   assert.equal(row.switches,home?2:0,name)
   assert.deepEqual(row.selected,home?[expected]:[],name)
   assert.equal(row.lang,expected)
   assert.equal(row.title,expected==='vi'?'Trấn Ma Quan • Hải Long Quan':'Demonhold • Sea Dragon Pass')
   if(home){
    const heading=p.locator('.home-menu h1')
    const logo=heading.locator('img:visible')
    assert.equal(await logo.count(),1)
    await logo.evaluate(img=>img.decode())
    const src=expected==='vi'?'title.webp':'title-en.webp'
    assert.equal(await logo.getAttribute('alt'),expected==='vi'?'Trấn Ma Quan':'Demonhold')
    assert.equal(await logo.getAttribute('lang'),expected)
    assert.equal(await logo.evaluate(img=>new URL(img.currentSrc).pathname),'/'+src)
    const subtitle=heading.locator('span:visible')
    assert.equal(await subtitle.count(),1)
    assert.equal(await subtitle.getAttribute('lang'),expected==='vi'?'en':'vi')
    row.subtitle=await subtitle.innerText()
    assert.equal(row.subtitle,expected==='vi'?'DEMONHOLD':'TRẤN MA QUAN')
    const label=await subtitle.boundingBox()
    const play=await p.locator('.home-menu .gate-action').boundingBox()
    assert.ok(label.y+label.height<=play.y,'subtitle clears play button '+mode+' '+name)
    row.logo=src
    assert.equal(await heading.evaluate(h=>h.scrollWidth<=h.clientWidth+1),true,'title fits '+mode+' '+name)
   }
   if(!home)assert.equal(await p.locator('main:not([hidden]) [data-lang],#hud [data-lang]').count(),0)
   if(expected==='en'&&row.remaining.length)console.log(mode,name,row.remaining)
   if(capture)await shot(name)
   rows.push({mode,name,...row})
   writeFileSync(dir+'/'+(release?'release':'qa')+'.json',JSON.stringify({rows,errors},null,2))
  }
  await check('home-vi',true,'vi')
  await toggle('en')
  await check('home-en',true)
  await toggle('vi')
  await check('home-restored',false,'vi')
  assert.equal(await p.locator('[data-a=start]').first().textContent(),'Xuất trận')
  await toggle('en')
  assert.equal(await p.locator('[data-a=start]').first().innerText().then(x=>x.toLowerCase()),'deploy')
  await p.reload()
  await p.locator('[data-a=start]:visible').first().waitFor()
  await check('reload')
  await action('settings')
  await check('settings',true)
  await p.keyboard.press('l')
  await check('settings-locked')
  await action('settings')
  await action('map')
  for(let j=0;j<5;j++){await action('region-'+j);await check('map-'+j,j===1)}
  await action('region-1')
  await action('home')
  await action('arsenal')
  for(let j=0;j<3;j++){await action('weapon-'+j);await check('arsenal-'+j,j===1)}
  await action('home')
  await action('start')
  await p.locator('[data-a=next]:visible').first().waitFor()
  await check('briefing',true)
  for(const trial of ['nightmare','calamity','normal']){
   await action('trial-'+trial)
   await check('briefing-'+trial)
  }
  await action('next')
  await p.locator('#hud:visible').waitFor()
  await p.waitForTimeout(450)
  await check('combat',true)
  if(mobile)await action('pause')
  else await p.keyboard.press('Escape')
  await p.locator('[data-a=resume]:visible').waitFor({timeout:5500})
  await check('pause',true)
  const pauseStats=()=>p.locator('.truce-stats').innerText()
  const stats=await pauseStats()
  await action('settings')
  await check('paused-settings')
  await action('settings')
  assert.equal(await pauseStats(),stats)
  await action('resume')
  await p.locator('#hud:visible').waitFor()
  await p.keyboard.press('l')
  await check('combat-locked')
  if(mobile)await action('command')
  else await p.keyboard.press('c')
  await p.locator('[data-a=command-close]:visible').waitFor({timeout:5000})
  for(const key of await p.locator('[data-a^="inspect-"]').evaluateAll(els=>els.map(el=>el.dataset.a))){
   await action(key)
   await check(key,key==='inspect-dragon')
  }
  await action('command-close')
  if(mobile)await action('pause')
  else await p.keyboard.press('Escape')
  await action('menu')
  await check('home-return')
  await toggle('vi')
  await check('home-return-vi',false,'vi')
  await action('start')
  await p.locator('[data-a=next]:visible').first().waitFor()
  await check('briefing-restored',false,'vi')
  assert.match(await p.locator('[data-a=next]').first().textContent(),/Vào trận/)
  await action('menu')
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await toggle('en')
   await check('home-portrait',true)
   await action('settings')
   await check('settings-portrait',true)
   await action('settings')
   await toggle('vi')
   await p.setViewportSize(viewport)
  }
  await p.reload()
  await p.locator('.home [data-lang=vi]:visible').waitFor()
  await check('home-reload-vi',false,'vi')
  await toggle('en')
  if(!release){
   await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
   for(const state of ['home-save','victory','defeat']){
    await p.evaluate(state=>window.__THREE_GAME_TEST_HOOKS__.setState(state),state)
    await check(state,true)
   }
   for(const zone of ['coast','mountain','grove','heaven','abyss']){
    await p.evaluate(zone=>window.__THREE_GAME_TEST_HOOKS__.p41Boss(zone),zone)
    await check(zone+'-boss',zone==='grove')
    await p.evaluate(zone=>window.__THREE_GAME_TEST_HOOKS__.p24Scene({zone,wave:3,seconds:5,age:5,trial:true,camp:true}),zone)
    await check(zone+'-camp',zone==='mountain')
   }
  }
  await p.close()
 }
 console.log('Checked',rows.length,'screens')
 assert.deepEqual(errors,[])
 assert.deepEqual([...new Set(rows.filter(row=>row.lang==='en').flatMap(row=>row.remaining))],[])
}finally{
 await browser.close()
 await server?.close()
}
