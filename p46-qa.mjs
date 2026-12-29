// Start local Vite on 5173 before running. Uses a fresh Playwright profile.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const dir='artifacts/p46/',manifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
mkdirSync(dir+'checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],rows=[]
try{
 for(const [mode,width,height] of [['desktop',1440,810],['mobile',844,390]]){
  const mobile=mode==='mobile'
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  await page.routeWebSocket('**/*',()=>{})
  page.on('pageerror',err=>{console.log(err.message);errors.push(err.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,360));console.log(errors.at(-1))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.setDefaultTimeout(16000)
  await page.addInitScript(b=>{localStorage.setItem('tmqSettings',JSON.stringify({quality:b?0:1,muted:true}));localStorage.setItem('tmqLanguage',b?'en':'vi')},mobile)
  const act=async a=>{
   const el=page.locator('[data-a="'+a+'"]:visible').first()
   if(mobile)await el.tap()
   else await el.click()
  }
  async function capture(state){
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const row=await page.evaluate(()=>{
    const d=window.__THREE_GAME_DIAGNOSTICS__,panel=document.querySelector('.fort-panel')
    const over=Array.from(document.querySelectorAll('main.construction button,.fort-ability')).filter(o=>o.getClientRects().length&&o.scrollWidth>o.clientWidth+2).map(o=>o.innerText)
    return {renderer:d.renderer,defence:d.defence,lang:document.documentElement.lang,over,panelScroll:panel?panel.scrollHeight-panel.clientHeight:0,ability:document.querySelector('.fort-ability')?.innerText,foreign:document.documentElement.lang==='en'&&/[À-ỹ]/.test(document.querySelector('main.construction')?.innerText.replace(/[·→×]/g,'')??'')}
   })
   const buffer=await page.screenshot({type:'jpeg',quality:93,path:dir+mode+'-'+state+'.jpg'})
   await sharp(buffer).resize({width:Math.min(width,902)}).toFile(dir+'checks/'+mode+'-'+state+'.jpg')
   const stats=await sharp(buffer).stats()
   const info={runId:manifest.runId,mode,state:'p46-'+state,entropy:stats.entropy,...row}
   rows.push(info)
   writeFileSync(dir+'checks/'+mode+'-'+state+'.json',JSON.stringify(info,null,2))
   console.log(mode,state,row.panelScroll,row.over,row.ability,row.foreign,row.renderer.calls)
   assert(stats.entropy>3)
  }
  await page.goto('http://127.0.0.1:5173/?preview=towers')
  await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await page.locator('[data-a="site-0"]:visible').first().waitFor()
  await capture('preview')
  const preview=rows.at(-1).defence
  assert.equal(preview.orders,2)
  assert.deepEqual(preview.sites.map(s=>s.art),['arrow','thunder','flame','ice'])
  await act('site-1')
  await act('build-tower')
  await act('inspect')
  await act('build-tower')
  await capture('thunder')
  assert.equal(rows.at(-1).defence.sites[1].level,3)
  await page.goto('http://127.0.0.1:5173/?pass=son-mon')
  await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await page.evaluate(async()=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p24Scene({zone:'coast',wave:9,camp:true,trial:true,seconds:8,age:8})
  })
  await act('construct')
  if(mobile)await act('site-0')
  else await page.keyboard.press('1')
  await act('build-tower')
  await act('inspect')
  await act('build-tower')
  await act('inspect')
  await capture('upgrade')
  await act('build-tower')
  await act('change')
  await act('element-thunder')
  await capture('magic')
  if(mobile){
   await page.setViewportSize({width:390,height:844})
   await capture('portrait')
   await page.setViewportSize({width,height})
  }
  await act('element-flame')
  await capture('fire')
  await act('element-ice')
  await capture('ice')
  await act('overview')
  await act('construct')
  for(const [index,art] of ['thunder','flame','ice'].entries()){
   await act('site-'+(index+1))
   await act('build-tower')
   await act('change')
   await act('element-'+art)
   await act('attune-'+art)
   await act('overview')
   await act('construct')
  }
  await capture('overview')
  const d=rows.at(-1).defence
  assert.deepEqual(d.sites.map(p=>[p.art,p.level]),[['arrow',3],['thunder',1],['flame',1],['ice',1]])
  await act('cards')
  await act('next')
  for(const [state,yaw] of [['front',0],['east',-80],['west',80]]){
   const view=await page.evaluate(yaw=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.advanceForScreenshot(.25)
    return h.p42View({yaw,pitch:yaw?-12:-31.5})
   },yaw)
   await capture(state)
   assert.deepEqual(view.posts.map(p=>p.visible),[yaw>0,yaw<0])
  }
  if(!mobile){
   await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
   const motion=[]
   for(let i=0;i<22;i++){
    const frame=await page.screenshot({type:'jpeg',quality:84})
    const current=await page.evaluate(()=>({t:performance.now(),shots:window.__THREE_GAME_DIAGNOSTICS__.defence.shots}))
    motion.push({...current,bytes:frame.length})
    await sharp(frame).resize(640).jpeg({quality:85}).toFile(dir+'checks/frame-'+i+'.jpg')
   }
   writeFileSync(dir+'motion.json',JSON.stringify(motion,null,2))
   const photos=await Promise.all(motion.map((_,i)=>sharp(dir+'checks/frame-'+i+'.jpg').resize(864).raw().toBuffer()))
   await sharp(Buffer.concat(photos),{raw:{width:864,height:486*photos.length,channels:3,pageHeight:486}}).webp({quality:80,delay:motion.map((f,i)=>i?Math.round(Math.max(86,Math.min(280,f.t-motion[i-1].t))):120),loop:0}).toFile(dir+'motion.webp')
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 assert(manifest.captures.every(c=>rows.some(r=>r.mode===c.mode&&r.state===c.state)))
 assert(!rows.some(r=>r.over.length||r.panelScroll>1||r.foreign))
}finally{
 writeFileSync(dir+'qa.json',JSON.stringify({rows,errors},null,2))
 await browser.close()
}
