// Run after starting Vite on port 5173. Compare actual purchases and both
// first-person views. No changes to the user's own save or browser profile.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p48/',manifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
const temp=dir+'checks/'+manifest.runId+'/'
mkdirSync(temp,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const pageErrors=[],consoleErrors=[],network=[],rows=[]
const quick=process.argv.includes('--quick')
try{
 for(const mode of quick?['desktop']:['desktop','mobile']){
  const mobile=mode==='mobile'
  const viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text().slice(0,440));console.log(consoleErrors.at(-1))}})
  p.on('pageerror',e=>{pageErrors.push(e.message);console.log(e.message)})
  p.on('response',r=>{if(r.status()>=400)network.push(r.url())})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(q=>localStorage.setItem('tmqSettings',JSON.stringify({quality:q,muted:true})),mobile?0:1)
  await p.goto('http://127.0.0.1:5173/?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  for(const zone of quick?['coast','mountain']:['coast','mountain','grove','heaven','abyss']){
   const arts=zone==='mountain'?['arrow','lotus','ward','ice']:['thunder','lotus','blades','flame']
   await p.evaluate(async({zone,arts})=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone,wave:9,seconds:8,age:8,trial:true,camp:true})
    const act=(...actions)=>{
     for(const name of actions){
      const el=document.querySelector('main [data-a="'+name+'"]:enabled')
      if(!el)throw Error('Missing '+name+' '+document.querySelector('main').innerText)
      el.click()
     }
    }
    act('construct')
    for(const [i,art] of arts.entries()){
     const kind=i===0||i===3?'tower':'ward'
     act('site-'+i,'choose-'+kind,'build-'+kind)
     if(i===1||i===3)act('inspect','build-'+kind)
     if(!['arrow','ward'].includes(art))act('change','element-'+art,'attune-'+art)
     act('overview','construct')
    }
   },{zone,arts})
   async function snap(key,view){
    const state=zone+'-'+key,stem=mode+'-'+state
    const entry=manifest.captures.find(r=>r.mode===mode&&r.state===state)
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const data=await p.evaluate(()=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__
     return {zone:d.region,mode:d.phase,pads:d.defence.sites,renderer:d.renderer,pins:document.querySelectorAll('.fort-pin.built').length}
    })
    assert.equal(data.zone,zone)
    assert.deepEqual(data.pads.map(p=>p.art),arts)
    assert.equal(data.mode,key==='plan'?'intermission':'combat')
    const current=data.pins===4?'plan':view.posts[0].visible?'west':view.posts[1].visible?'east':'front'
    const screenshotPath=(entry?dir:temp)+stem+'.jpg'
    const bytes=await p.screenshot({path:screenshotPath,quality:92,type:'jpeg'})
    const {entropy}=await sharp(bytes).stats()
    const row={runId:manifest.runId,mode,state,requestedState:state,appliedState:zone+'-'+current,screenshotPath,...viewport,data,view,pageErrors,consoleErrors,result:{ok:entropy>3,metrics:{imageEntropy:entropy}}}
    if(entry)writeFileSync(entry.report,JSON.stringify(row,null,2))
    if(!mobile)await sharp(bytes).resize(820).toFile(temp+stem+'-small.jpg')
    rows.push(row)
    if(view)assert.deepEqual(view.posts.map(post=>post.visible),[key==='west',key==='east'])
    assert(row.result.ok)
    assert.equal(row.appliedState,state)
   }
   if(zone==='coast')await snap('plan')
   await p.evaluate(()=>{
    document.querySelector('main [data-a=cards]').click()
    document.querySelector('main [data-a=next]').click()
    window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(3)
   })
   for(const [key,yaw] of [['front',0],['west',84],['east',-84]]){
    const pitch=yaw?(zone==='coast'?-12:-3):(zone==='coast'?-31.5:zone==='heaven'?10:-5)
    const view=await p.evaluate(v=>window.__THREE_GAME_TEST_HOOKS__.p42View(v),{yaw,pitch})
    await snap(key,view)
    if(zone==='coast'&&key==='west'){
     await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.p42View({yaw:85,pitch:-21}))
     await p.screenshot({path:dir+mode+'-stairs.jpg',type:'jpeg',quality:93})
    }
   }
   console.log(mode,zone,'ok')
  }
  await p.close()
 }
 assert.deepEqual([...pageErrors,...consoleErrors,...network],[])
 if(!quick){
  const tiles=[]
  for(const [key,left,top,width] of [['plan',0,0,1440],['west',0,812,719],['east',721,812,719]]){
   tiles.push({left,top,input:await sharp(dir+'desktop-coast-'+key+'.jpg').resize(width).toBuffer()})
  }
  await sharp({create:{width:1440,height:1217,channels:3,background:'#e6bb73'}}).composite(tiles).jpeg({quality:93}).toFile(dir+'comparison.jpg')
 }
}finally{
 writeFileSync((quick?temp:dir)+'qa.json',JSON.stringify({rows,pageErrors,consoleErrors,network},null,2))
 await browser.close()
}
