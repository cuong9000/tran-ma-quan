// Run against Vite in a disposable Chrome profile. The preview only sets up
// the first level. All upgrades and purchases below use the actual controls.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p47/',manifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
const checks=dir+'checks/'+manifest.runId+'/'
mkdirSync(checks,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const pageErrors=[],consoleErrors=[],rows=[],network=[]
const ready=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
const diagnostics=()=>window.__THREE_GAME_DIAGNOSTICS__
async function play(mode){
 const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1536,height:1024}
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
 await p.routeWebSocket('**/*',()=>{})
 p.on('pageerror',e=>{pageErrors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text().slice(0,500));console.log(consoleErrors.at(-1))}})
 p.on('response',r=>{if(r.status()>=400)network.push(r.url())})
 p.setDefaultTimeout(18000)
 await p.addInitScript(b=>{
  localStorage.setItem('tmqSettings',JSON.stringify({quality:b?0:1,muted:true}))
  localStorage.setItem('tmqLanguage',b?'en':'vi')
 },mobile)
 const controls=a=>p.locator('main [data-a="'+a+'"]:visible').first()
 const act=async(...args)=>{
  for(const a of args)if(a.startsWith('key:'))await p.keyboard.press(a.slice(4))
  else if(mobile)await controls(a).tap()
  else await controls(a).click()
 }
 async function capture(key){
  await p.evaluate(ready)
  const row=await p.evaluate(async()=>{
   const d=window.__THREE_GAME_DIAGNOSTICS__
   const visible=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length>0)
   const panel=visible('.fort-panel')[0],cards=visible('.ward-card')
   const over=visible('main.construction button, .ward-copy>*, .fort-ability').filter(o=>o.scrollWidth>o.clientWidth+2||o.scrollHeight>o.clientHeight+2).map(o=>o.innerText)
   const text=document.querySelector('main.construction')?.innerText??''
   const scene=cards.length===3?'cards':panel?'detail':visible('button.fort-pin').length===4?'overview':d.phase
   const boxes=cards.map(c=>c.getBoundingClientRect().toJSON())
   const gl=document.querySelector('canvas'),canvas=document.createElement('canvas')
   canvas.width=160;canvas.height=100
   const ctx=canvas.getContext('2d')
   await new Promise(r=>requestAnimationFrame(()=>{ctx.drawImage(gl,0,0,160,100);r()}))
   const pixels=ctx.getImageData(0,0,160,100).data
   const counts=new Map(),lum=[]
   let edges=0,sum=0,squares=0,active=0
   for(let i=0;i<pixels.length;i+=4){
    const l=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]
    if((i%640&&Math.abs(l-lum.at(-1))>28)||(i>=640&&Math.abs(l-lum.at(-160))>28))edges++
    sum+=l;squares+=l*l;active+=Number(l>20);lum.push(l)
    const index=(pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4)
    counts.set(index,1+(counts.get(index)??0))
   }
   const entropy=-[...counts.values()].reduce((a,n)=>a+n/16000*Math.log2(n/16000),0)
   return {scene,text,boxes,edgeDensity:edges/16000,contrast:Math.sqrt(squares/16000-(sum/16000)**2),nonBlack:active/16000,renderer:d.renderer,defence:d.defence,souls:d.command.souls,lang:document.documentElement.lang,
    over,panelScroll:panel?panel.scrollHeight-panel.clientHeight:0,foreign:document.documentElement.lang==='en'&&/[À-ỹ]/.test(text.replace(/[·→×]/g,'')),entropy}
  })
  const screenshotPath=dir+mode+'-'+key+'.jpg'
  const image=await p.screenshot({type:'jpeg',quality:95,path:screenshotPath})
  await sharp(image).resize({width:Math.min(p.viewportSize().width,960)}).toFile(checks+mode+'-'+key+'.jpg')
  console.log(mode,key,row.scene,row.defence.sites.map(a=>a?.art),row.souls,'scroll',row.panelScroll,row.over,'EN?',row.foreign,'entropy',row.entropy.toFixed(2))
  const state='p47-'+key,slot=manifest.captures.find(c=>c.mode===mode&&c.state===state)
  const {width,height}=p.viewportSize()
  let observed=row.scene
  if(observed==='cards'){
   const rank=row.defence.sites[0].level
   if(rank<3)observed='rank'+rank
   else if(width<height)observed='portrait'
  }
  const report={runId:manifest.runId,mode,state,requestedState:state,appliedState:'p47-'+observed,width,height,screenshotPath,pageErrors,consoleErrors,
    result:{ok:row.entropy>1.6,metrics:{colorEntropyBits:row.entropy,edgeDensity:row.edgeDensity,luminance:{contrast:row.contrast},nonBlack:row.nonBlack}},...row}
  if(slot)writeFileSync(slot.report,JSON.stringify(report,null,2))
  rows.push(report)
  assert.equal(report.appliedState,state)
  assert(report.result.ok)
  return row
 }
 try{
  await p.goto('http://127.0.0.1:5173/?preview=wards'+(mobile?'':'-1'))
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await controls('element-ward').waitFor()
  await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
  if(!mobile){
   await capture('rank1')
   await act('key:Escape','build-ward','change')
   await capture('rank2')
   await act('detail','build-ward','change')
  }
  const first=await capture('cards')
  assert(first.boxes.every(b=>b.width>=44&&b.height>=44&&b.x>=0&&b.right<=viewport.width&&b.y>=0&&b.bottom<=viewport.height))
  assert(first.text.includes('36'))
  if(!mobile)assert.equal(first.text.split(/\s+/).join(' '),'Hộ Thành Khiên hồi sau 14 giây Chọn Kiếm Trận Mỗi 14 giây đánh 6 địch 36 Liên Hoa Tăng 50% khiên, hồi máu thành 36')
  if(mobile){
   await p.setViewportSize({width:390,height:844})
   await capture('portrait')
   await act('element-lotus','change')
   await p.setViewportSize(viewport)
  }
  await act(mobile?'element-blades':'key:2')
  const preview=await capture('detail')
  assert.equal(preview.souls,first.souls)
  assert.equal(preview.defence.sites[0].art,'ward')
  await act('attune-blades','change')
  await p.evaluate(ready)
  assert.equal((await p.evaluate(diagnostics)).command.souls,first.souls-36)
  assert(!(await controls('element-blades').innerText()).includes('36'))
  await act('element-ward','attune-ward','change','element-blades','attune-blades','overview','construct')
  await act('site-1','choose-ward','build-ward','inspect','build-ward','change','element-lotus','attune-lotus','overview','construct')
  await act('site-3','choose-ward','build-ward','overview')
  const map=await capture('overview')
  assert.equal(map.souls,first.souls-72)
  assert.deepEqual(map.defence.sites.map(s=>s&&[s.art,s.level]),[['blades',3],['lotus',2],null,['ward',1]])
  await act('cards','next')
  if(!mobile)await p.setViewportSize({width:1366,height:768})
  await p.evaluate(()=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.advanceForScreenshot(5);h.advanceForScreenshot(5);h.advanceForScreenshot(3.52)
   h.p42View({yaw:79,pitch:-10})
  })
  const battle=await capture('combat')
  console.log('pre-strike',battle.defence.fieldAge,battle.defence.contacts)
  if(!mobile){
   const frames=[],log=[]
   await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(false))
   for(let i=0;i<19;i++){
    const img=await p.screenshot({type:'jpeg',quality:89})
    const d=await p.evaluate(diagnostics)
    log.push([d.simTime,d.defence.fieldAge,d.defence.contacts,d.defence.shieldAge])
    const frame=await sharp(img).resize(864,486).raw().toBuffer()
    frames.push(frame)
    await sharp(img).resize(440).toFile(checks+'frame-'+i+'.jpg')
   }
   await sharp(Buffer.concat(frames),{raw:{width:864,height:486*frames.length,channels:3,pageHeight:486}})
    .webp({quality:82,delay:130,loop:0}).toFile(dir+'motion.webp')
   assert(log.some(([,age,count])=>count===6&&age>.14&&age<.83))
   console.log('motion',log[0],log.at(-1),Math.max(...log.map(l=>l[2])))
   writeFileSync(dir+'motion.json',JSON.stringify(log))
   const strips=await Promise.all(['rank1','rank2','cards'].map(async(key,i)=>({
    input:await sharp(dir+'desktop-'+key+'.jpg').extract({left:0,top:18,width:1536,height:690}).resize(1080).toBuffer(),top:i*486,left:0
   })))
   await sharp({create:{width:1080,height:1458,channels:3,background:'#070f1d'}}).composite(strips).jpeg({quality:95}).toFile(dir+'ranks.jpg')
  }
 }catch(e){
  console.log((await p.locator('main').innerText()).slice(0,520))
  await p.screenshot({path:checks+'issue-'+mode+'.jpg'})
  throw e
 }finally{await p.close()}
}
try{
 for(const mode of ['desktop','mobile'])await play(mode)
 assert.deepEqual([...pageErrors,...consoleErrors,...network],[])
 assert(manifest.captures.every(c=>rows.some(r=>r.mode===c.mode&&r.state===c.state)))
 assert(!rows.some(r=>r.over.length||r.panelScroll>1||r.foreign))
}finally{
 writeFileSync(dir+'qa.json',JSON.stringify({rows,pageErrors,consoleErrors,network},null,2))
 await browser.close()
}
