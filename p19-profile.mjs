// Profile the built game. Observe actual WebGL draws without shipping telemetry.
import {preview} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const label=process.argv.includes('--baseline')?'before':'after'
const siege=process.argv.includes('--p227')
const grove=siege||process.argv.includes('--p21')
const abyss=!grove&&process.argv.includes('--p20')
const dir=siege?'artifacts/p22/tuning/profile-'+label:grove?'artifacts/p21/profile-'+label:abyss?'artifacts/p20/profile':'artifacts/p19/profile-'+label
const state=grove?'grove':abyss?'abyss':'shore'
const url='http://127.0.0.1:4196/'
mkdirSync(dir,{recursive:true})
const write=(file,data)=>writeFileSync(dir+'/'+file+'.json',JSON.stringify(data,null,2)+'\n')
const modes=['desktop','mobile'],runId=label+'-'+Date.now()
const rows=[],errors=[]
write('manifest',{version:1,runId,captures:modes.map(mode=>({mode,state,report:dir+'/'+mode+'.json'})),artifacts:[dir+'/results.json']})
const site=await preview({preview:{port:4196,strictPort:true,host:'127.0.0.1'}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const pageErrors=[],consoleErrors=[]
  p.on('pageerror',e=>pageErrors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  await p.addInitScript(mobile=>{
   localStorage.setItem('tmqSettings',JSON.stringify({quality:mobile?0:1,muted:true,shake:false}))
   const proto=WebGL2RenderingContext.prototype
   const draws={calls:0,triangles:0},live={buffers:0,textures:0}
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const draw=proto[name]
    proto[name]=function(...args){
     const count=args[name.includes('Arrays')?2:1]
     const n=name.endsWith('Instanced')?args.at(-1):1
     if(n&&count){draws.calls++;if(args[0]===this.TRIANGLES)draws.triangles+=count*n/3}
     return draw.apply(this,args)
    }
   }
   for(const type of ['Texture','Buffer']){
    const key=type.toLowerCase()+'s',seen=new WeakSet()
    const create=proto['create'+type],drop=proto['delete'+type]
    proto['create'+type]=function(...args){
     const obj=create.apply(this,args)
     if(obj){seen.add(obj);live[key]++}
     return obj
    }
    proto['delete'+type]=function(obj){if(seen.delete(obj))live[key]--;return drop.call(this,obj)}
   }
   let last=0,t=0
   window.samples=[]
   function record(now){
    if(document.querySelector('#hud.unified:not([hidden])')){
     const dt=last?now-last:0
     t+=Math.min(100,dt)
     if(t>=15500&&t<19700&&draws.calls)window.samples.push({dt,...draws,...live})
     window.elapsed=t
     last=now
    }
    draws.calls=draws.triangles=0
    requestAnimationFrame(record)
   }
   requestAnimationFrame(record)
  },mobile)
  if(abyss){
   // Fail the first attempt, then use the dialog's reload button to boot
   // the real production build in the same tab without a test-only URL.
   await p.addInitScript(()=>{
    if(sessionStorage.getItem('testedNoGL'))return
    sessionStorage.setItem('testedNoGL','1')
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     return type==='webgl2'?null:get.call(this,type,...args)
    }
   })
  }
  await p.goto(url)
  if(abyss){
   assert.match(await p.locator('dialog[open] #recovery-title').innerText(),/WebGL 2/)
   await p.locator('#recovery-reload')[mobile?'tap':'click']()
  }
  const click=id=>p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
  for(const id of ['map',grove?'region-2':abyss?'region-4':'region-1','start','2','next'])await click(id)
  await p.waitForFunction(()=>window.elapsed>=16400,null,{timeout:120000})
  const screenshotPath=dir+'/'+mode+'.png'
  const stats=await sharp(await p.screenshot({path:screenshotPath})).resize(240,135).png().toBuffer().then(b=>sharp(b).stats())
  await p.waitForFunction(()=>window.elapsed>=19700)
  const {samples,gpu,region,debug,size}=await p.evaluate(()=>{
   const canvas=document.querySelector('canvas.battle-view'),gl=canvas.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {samples:window.samples,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',region:canvas.dataset.region,
    debug:!!(window.__THREE_GAME_TEST_HOOKS__||window.__THREE_GAME_DIAGNOSTICS__),size:[canvas.width,canvas.height]}
  })
  assert.equal(region,grove?'grove':abyss?'abyss':'coast')
  assert.equal(debug,false)
  assert.ok(samples.length>=20)
  const avg=key=>samples.reduce((s,x)=>s+x[key],0)/samples.length
  const peak=key=>Math.max(...samples.map(x=>x[key]))
  const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
  if(abyss){
   await p.evaluate(()=>document.querySelector('canvas.battle-view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
   assert.match(await p.locator('#recovery-checkpoint[data-ready=true]').innerText(),/Ma Vực chưa có mốc lưu/)
  }
  const result={ok:metrics.colorEntropyBits>3&&metrics.deviation>12&&!pageErrors.length&&!consoleErrors.length,metrics}
  const row={mode,size,gpu,frames:samples.length,fps:+(1000/avg('dt')).toFixed(1),meanMs:+avg('dt').toFixed(2),
   p95Ms:+samples.map(x=>x.dt).sort((a,b)=>a-b)[Math.floor(.95*samples.length)].toFixed(2),
   calls:peak('calls'),triangles:peak('triangles'),textures:peak('textures'),buffers:peak('buffers')}
  if(abyss)Object.assign(row,{region,debug,reloadedFromNoGL:true,lossWithoutSave:true})
  rows.push(row)
  errors.push(...pageErrors,...consoleErrors)
  write(mode,{runId,state,requestedState:state,appliedState:state,viewport,screenshotPath,...row,pageErrors,consoleErrors,result})
  console.log(row,errors.slice(0,2))
  assert.ok(result.ok)
  await p.close()
 }
}finally{write('results',{runId,rows,errors});await browser?.close();await site.close()}
