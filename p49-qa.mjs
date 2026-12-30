import {chromium} from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const baseline=process.argv.includes('--before'),dir='artifacts/p49/'
const modes=baseline?['desktop']:['desktop','mobile']
const zones=['coast','mountain','grove','heaven','abyss']
const ids=['dragon','tiger','phoenix','turtle','immortal']
const runId='guardians-'+Date.now(),temp=dir+'checks/'+runId+'/'
const dest=baseline?temp:dir
mkdirSync(temp,{recursive:true})
const report=(file,record)=>writeFileSync(file,JSON.stringify(record,null,1)+'\n')
const captures=modes.flatMap(mode=>zones.map(state=>({mode,state,report:temp+mode+'-'+state+'.json'})))
report(dest+'manifest.json',{version:1,runId,captures})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const pageErrors=[],consoleErrors=[],network=[],rows=[]
try{
 for(const mode of modes){
  const mobile=mode==='mobile'
  const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>{pageErrors.push(e.message);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text().slice(0,280))})
  p.on('response',r=>{if(r.status()>=400)network.push(r.url())})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(q=>localStorage.setItem('tmqSettings',JSON.stringify({quality:q,muted:true})),mobile?0:1)
  await p.goto('http://127.0.0.1:5173/?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const use=async(a,k)=>{
   if(!mobile&&k)await p.keyboard.press(k)
   else await p.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
  }
  const tiles=[]
  for(const [i,zone] of zones.entries()){
   const state=zone,stem=mode+'-'+zone
   await p.evaluate(async zone=>{
    if(document.pointerLockElement)await new Promise(resolve=>{
     document.addEventListener('pointerlockchange',resolve,{once:true})
     document.exitPointerLock()
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone,trial:true,wave:4,age:zone==='coast'?15:8,seconds:8})
    h.p42View({yaw:0,pitch:({coast:-31.5,mountain:0,grove:-8,heaven:10,abyss:-4})[zone]})
   },zone)
   await wait()
   assert.equal(await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.phase),'combat')
   await use('command','c')
   await p.locator('.command-sheet').waitFor()
   const choices=await p.locator('.spirits button').evaluateAll(items=>items.map(e=>e.dataset.a.slice(8)))
   assert.deepEqual(choices,ids)
   const id=baseline?'dragon':ids[(i+(mobile?2:0))%5]
   await use('inspect-'+id)
   await wait()
   if(!baseline)await p.screenshot({type:'jpeg',quality:87,path:temp+stem+'-command.jpg'})
   await use('summon-'+id,String(ids.indexOf(id)+1))
   await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.command.active)
   const frames=[]
   const times=baseline?[1.46]:[.26,.68,1.46,2.17]
   for(const t of times){
    await p.evaluate(dt=>window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(dt),t-(frames.at(-1)?.t??0))
    await wait()
    const info=await p.evaluate(()=>{
     const d=window.__THREE_GAME_DIAGNOSTICS__,s=d.command.active,m=document.querySelector('.ally-marker')
     return {region:d.region,id:s.id,age:s.age,duration:s.duration,strikes:s.strikes,position:s.position,hp:s.hp,target:s.target,
      marker:!m.hidden,order:d.command.order,life:document.querySelector('.ally-health').innerText,cooldown:d.command.cooldown}
    })
    assert.equal(info.id,id);assert.equal(info.region,zone);assert.equal(info.duration,30)
    const file=t===1.46?dest+stem+'.jpg':temp+stem+'-'+t+'.jpg'
    const jpg=await p.screenshot({type:'jpeg',quality:90,path:file})
    frames.push({t,...info})
    if(t===1.46){
     const {entropy}=await sharp(jpg).stats()
     assert(entropy>3)
     tiles.push({input:await sharp(jpg).resize(520).toBuffer(),top:i*(mobile?242:294),left:0})
     const record={runId,mode,state,requestedState:state,appliedState:info.region,screenshotPath:file,...viewport,pageErrors,consoleErrors,result:{ok:true,metrics:{imageEntropy:entropy}}}
     report(temp+stem+'.json',record)
    }
   }
   assert(frames.every(v=>v.marker&&v.hp>0&&v.life.includes('HP')))
   assert.equal(frames.at(-1).strikes,baseline?1:2)
   rows.push({mode,zone,id,frames})
   console.log(mode,zone,id,frames.map(v=>v.marker),frames.at(-1).strikes)
  }
  await sharp({create:{width:520,height:zones.length*(mobile?242:294),channels:3,background:'#cca851'}}).composite(tiles).jpeg({quality:91}).toFile(dest+mode+'.jpg')
  await p.close()
 }
 assert.deepEqual([...pageErrors,...consoleErrors,...network],[])
}finally{
 console.log(dest,consoleErrors,pageErrors,network)
 report(dest+'report.json',{rows,pageErrors,consoleErrors,network})
 await browser.close()
}
