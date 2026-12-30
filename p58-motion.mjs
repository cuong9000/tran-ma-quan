import {chromium} from 'playwright'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p58/',size={width:1152,height:648}
mkdirSync(dir,{recursive:true})
const path=dir+'ngu-vuong.webm',errors=[],events=[]
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let frames=0
try{
 const p=await b.newPage({viewport:size})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.routeWebSocket('**/*',()=>{})
 await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:1})))
 await p.goto((process.env.TMQ_URL||'http://127.0.0.1:5186/')+'?pass=son-mon')
 await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
 for(const zone of ['coast','mountain','grove','heaven','abyss','coast']){
  const interrupt=events.length===5
  await p.evaluate(async ({zone,interrupt})=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   h.setPausedForScreenshot(true)
   await h.p22Scene({zone,form:3,integrity:1,seed:58,entry:zone==='mountain'?6.4:4.5,ritual:interrupt?1:.62})
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },{zone,interrupt})
  if(!events.length)await p.screencast.start({path,size,onFrame:()=>frames++})
  const start=frames
  const sample=await p.evaluate(async interrupt=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   const frames=[]
   const next=()=>new Promise(r=>requestAnimationFrame(r))
   const start=await next()
   h.setPausedForScreenshot(false)
   for(;;){
    const ms=await next()-start
    const {phase,simTime,invocation,ritual,renderer}=window.__THREE_GAME_DIAGNOSTICS__
    frames.push({ms:Math.round(ms),t:+simTime.toFixed(3),stage:invocation.stage,
     left:ritual?.left,flash:ritual?.flash,calls:renderer.calls,triangles:renderer.triangles})
    if(phase!=='combat'||!ritual||ms>24000||ritual.left===0&&ritual.flash===0)break
    if(interrupt&&ritual.left>0&&ritual.left<1.25){
     h.setPausedForScreenshot(true)
     h.p58Hit()
     h.setPausedForScreenshot(false)
    }
   }
   h.setPausedForScreenshot(true)
   return frames
  },interrupt)
  console.log(zone,sample.length,start,frames,[...new Set(sample.map(s=>s.stage))])
  events.push({zone,interrupt,start,end:frames,sample})
 }
 await p.screencast.stop()
}finally{await b.close()}
const bytes=statSync(path).size
writeFileSync(dir+'motion.json',JSON.stringify({size,events,frames,bytes,errors},null,1)+'\n')
assert.deepEqual(errors,[])
assert(frames>80&&bytes>50000)
for(const {sample,interrupt} of events){
 assert.ok(sample.some(f=>f.stage==='ritual'))
 assert.ok(sample.some(f=>f.stage===(interrupt?'break':'release')))
 assert.equal(sample.at(-1).flash,0)
}
console.log({bytes,frames})
