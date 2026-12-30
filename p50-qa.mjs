import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const production=process.argv.includes('--production')
const root=process.env.TMQ_URL||(production?'http://127.0.0.1:4186/':'http://127.0.0.1:5186/')
const dir='artifacts/p50/'
const ids=['dragon','tiger','phoenix','turtle','immortal']
const passes=['hai-long-quan','son-mon','u-minh-coc','thien-tien-dai','ma-vuc']
const rows=[],errors=[]
const quick=process.argv.includes('--quick')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
mkdirSync(dir,{recursive:true})
try{
 for(const [mode,width,height,touch,lang] of [
  ['desktop',1440,810,false,'vi'],['phone',844,390,true,'vi'],
  ['en',1280,720,false,'en'],['compact',667,375,true,'en'],['portrait',390,844,true,'vi']
 ]){
  if(production&&mode!=='desktop'&&mode!=='phone')continue
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(24000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(({touch,lang})=>{
   localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:touch?0:1}))
   localStorage.setItem('tmqLanguage',lang)
  },{lang,touch})
  const press=async a=>{const b=p.locator('[data-a="'+a+'"]:visible').first();await (touch?b.tap():b.click())}
  const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
  const shot=async file=>{
   await settle()
   await p.screenshot({path:dir+mode+'-'+file+'.jpg',type:'jpeg',quality:91})
  }
  const drag=async()=>{
   const el=p.locator('#showcase')
   const rect=await el.boundingBox()
   const x=Math.round(rect.x+rect.width*.43),y=Math.round(rect.y+rect.height*.42)
   const start=await el.screenshot()
   if(touch){
    const cdp=await p.context().newCDPSession(p)
    const send=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y}]})
    await send('touchStart',0);await send('touchMove',25)
    assert(await el.evaluate(e=>e.classList.contains('holding')))
    await send('touchMove',95);await send('touchEnd',0)
    await cdp.detach()
   }else{
    await p.mouse.move(x,y);await p.mouse.down()
    await p.mouse.move(x+120,y+32,{steps:5})
    assert(await el.evaluate(e=>e.classList.contains('holding')))
    await p.mouse.up()
   }
   await settle()
   assert(!await el.evaluate(e=>e.classList.contains('holding')))
   assert(!start.equals(await el.screenshot()))
  }
  const check=async label=>{
   await settle()
   const item=await p.evaluate(()=>{
    const main=document.querySelector('main')
    const crop=[]
    const keys=['.cel-hud','.cel-hero','.cel-steps','.cel-tactic','.cel-tabs','.cel-guard','.cel-spirits','.cel-decide','.cel-title','.cel-portrait','.cel-tagline','button','.cel-band','.cel-spells','.guardian-info','.guardian-stage','.cel-drag','.mode-picker']
    for(const e of main.querySelectorAll(keys.join(','))){
     const b=e.getBoundingClientRect()
     if(!b.width||!b.height)continue
     const tag=e.dataset.a||e.className
     if(b.x< -1||b.right>innerWidth+1||b.top< -1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+3||e.scrollHeight>e.clientHeight+3)
      crop.push([tag,Math.round(b.width),Math.round(b.height),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
     if(e.tagName==='BUTTON'&&!e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))crop.push([tag,'blocked'])
    }
    return {crop,preview:main.querySelectorAll('.cel-portrait').length,reset:!!main.querySelector('[data-view=reset]'),region:document.querySelector('canvas').dataset.region,weapon:main.querySelector('.cel-tab[aria-pressed=true]')?.dataset.a}
   })
   rows.push({mode,label,...item})
   console.log(mode,label,item.region,item.weapon,JSON.stringify(item.crop))
   assert.equal(item.reset,false)
   if(label!=='inspect')assert.equal(item.preview,5)
  }
  if(production){
   await p.goto(root)
   await press('arsenal')
   for(let i=0;i<3;i++){
    await press('weapon-'+i);await press('tier-5')
    assert.equal(await p.locator('.tiers img').evaluateAll(img=>img.filter(i=>i.src.startsWith('data:image')).length),5)
   }
   await shot('arsenal')
   await drag()
   await press('equip')
   await press('home')
   await press('map')
   await press('region-1')
   await press('start')
   await p.locator('.cel-tabs').waitFor()
   assert.equal(await p.locator('.cel-tab[aria-pressed=true]').getAttribute('data-a'),'3')
   assert(!await p.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__))
   await check('production')
   await drag()
   await p.locator('.cel-help summary').click()
   await p.locator('.cel-help[open]').waitFor()
   await p.keyboard.press('Escape')
   assert.equal(await p.locator('.cel-help[open]').count(),0)
   await press('preview-immortal')
   await p.locator('.guardian-stage[data-guardian=immortal]').waitFor()
   await press('guardian-skill')
   await press('command-close')
   await press('next')
   await p.locator('#hud:visible').waitFor()
   await shot('release-battle')
   await (touch?press('command'):p.keyboard.press('c'))
   await p.locator('.command-sheet:not(.guardian-preview) .call-guardian').waitFor()
   await press('command-close')
   await p.close()
   continue
  }
  if(!quick&&(mode==='desktop'||mode==='phone')){
   await p.goto(root+'?preview=forge')
   await p.locator('[data-a=forge]:visible,#showcase').first().waitFor()
   if(await p.locator('[data-a=forge]:visible').count())await press('forge')
   await p.locator('#showcase').waitFor()
   for(let i=0;i<3;i++)await press('weapon-'+i)
   assert.equal(await p.locator('[data-view=reset]').count(),0)
   await shot('forge')
   await drag()
  }
  for(const pass of passes.slice(0,!quick&&mode==='desktop'?5:1)){
   await p.goto(root+'?pass='+pass)
   await p.locator('.cel-tabs').waitFor()
   await p.evaluate(()=>document.fonts.ready)
   await check(pass)
   await shot(pass)
   if(quick||pass!==passes[0])continue
   for(const n of ['2','3','1']){
    await press(n)
    await p.locator('.cel-tabs button[data-a="'+n+'"][aria-pressed=true]').waitFor()
    if(mode==='desktop'||mode==='phone')await shot('weapon-'+n)
   }
   await press('trial-nightmare')
   const start=await p.evaluate(()=>JSON.stringify(localStorage))
   await press('preview-dragon')
   await p.locator('.guardian-preview').waitFor()
   await check('inspect')
   for(const [i,id] of ids.entries()){
    if(i)await (touch?press('inspect-'+id):p.keyboard.press(String(i+1)))
    await p.locator('.guardian-stage[data-guardian="'+id+'"]').waitFor()
    assert.equal(await p.locator('[data-a^=summon-],[data-a^=order-]').count(),0)
    await press('guardian-skill')
    await press('guardian-art')
    if(i===2)await shot('phoenix')
   }
   await press('guardian-zoom')
   await (touch?press('command-close'):p.keyboard.press('Escape'))
   await p.locator('[data-a=trial-nightmare][aria-pressed=true]').waitFor()
   assert.equal(await p.locator('.cel-tabs [aria-pressed=true]').getAttribute('data-a'),'1')
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),start)
   await check('back')
   await press('next')
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.phase==='combat')
   await shot('battle')
   await (touch?press('command'):p.keyboard.press('c'))
   await p.locator('.command-sheet:not(.guardian-preview) .call-guardian').waitFor()
   await press('command-close')
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(rows.filter(r=>r.crop.length),[])
}finally{
 writeFileSync(dir+(production?'release.json':'report.json'),JSON.stringify({rows,errors},null,2))
 await browser.close()
}
