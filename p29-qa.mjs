// Paired gameplay captures use the same camera, simulation and combat clock.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const p30=process.argv.includes('--p30')
const before=!p30&&process.argv.includes('--before')
const label=before?'before':'after',dir=p30?'artifacts/p30/paired':'artifacts/p29/'+label
const runId=label+'-'+Date.now()
const shots=[
 ['mountain',1,9,16],['coast',1,9,13],['grove',1,9,15],['heaven',1,9,16],['abyss',1,9,16],
 ['mist',4,37,5,'mountain'],['dusk',4,94,13,'coast'],['night',10,71,7.5,'abyss']
]
mkdirSync(dir,{recursive:true})
const modes=['desktop','mobile']
const write=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2)+'\n')
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>shots.map(([state])=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'}))),artifacts:[dir+'/qa.json']})
const errors=[],results=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true,shake:false})),mobile)
  await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5190/')+'?pass=ma-vuc')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
  for(const [state,wave,seconds,age,zone=state] of shots){
   const d=await p.evaluate(async x=>{
    await window.__THREE_GAME_TEST_HOOKS__.p24Scene(x)
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    return window.__THREE_GAME_DIAGNOSTICS__
   },{zone,wave,seconds,age})
   const name=mode+'-'+state,screenshotPath=dir+'/'+name+'.png'
   const buf=await p.screenshot({path:screenshotPath})
   const stats=await sharp(buf).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const {calls,triangles,textures,geometries}=d.renderer
   const renderBudget={calls,triangles,textures,geometries,depth:d.depth}
   const row={mode,state,zone,wave,seconds,age,metrics,renderBudget,phase:d.phase,troops:d.troops,climate:d.climate,cinema:d.cinema}
   if(!before){
    const base=JSON.parse(readFileSync('artifacts/p29/'+(p30?'after':'before')+'/'+name+'.json','utf8'))
    if(p30)row.enemyDetail=d.enemyDetail
    assert.equal(d.troops,base.troops)
    row.delta={calls:calls-base.renderBudget.calls,triangles:triangles-base.renderBudget.triangles}
   }
   const ok=d.region===zone&&d.wave===wave&&d.phase==='combat'&&metrics.deviation>10&&metrics.colorEntropyBits>3&&!errors.length
   write(name,{...row,runId,requestedState:state,appliedState:state,screenshotPath,viewport,pageErrors:errors,consoleErrors:[],result:{ok,metrics}})
   results.push(row)
   console.log(name,ok?'OK':'FAIL',d.troops,calls,triangles,row.delta??'')
   assert.ok(ok)
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 write('qa',{runId,results,errors})
 await browser.close()
}
