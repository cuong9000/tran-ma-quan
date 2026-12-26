import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const label=process.argv[2]||'p17',quality=Number(process.argv[3]??1)
const dir='artifacts/p17'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:5187,strictPort:true}})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(quality=>{
  localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true}))
  const gl=WebGL2RenderingContext.prototype
  let calls=0,triangles=0,instances=0
  for(const method of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced']){
   const original=gl[method]
   gl[method]=function(...args){
    calls++
    if(args[0]===4){
     const n=method.includes('Instanced')?args.at(-1):1
     triangles+=n*args[method.startsWith('drawArrays')?2:1]/3
     instances=Math.max(instances,n)
    }
    return original.apply(this,args)
   }
  }
  window.measure=()=>{
   const sample={calls,triangles,instances}
   calls=triangles=instances=0
   return sample
  }
 },quality)
 await p.goto('http://127.0.0.1:5187')
 const click=id=>p.locator('[data-a="'+id+'"]:visible').first().click()
 for(const id of ['map','region-0','start','next'])await click(id)
 await p.waitForSelector('#hud.assault:visible')
 const report=await p.evaluate(async()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  const frames=[]
  let last,start
  await new Promise(resolve=>{
   function sample(t){
    const {calls,triangles,instances}=window.measure()
    start??=t
    if(t-start>2000)frames.push([t-last,calls,triangles,instances])
    last=t
    if(t-start>=16000)resolve()
    else requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  const q=(i,u)=>frames.map(row=>row[i]).sort((a,b)=>a-b)[Math.floor(frames.length*u)]
  return {gpu,frames:frames.length,avgFPS:+(1000*frames.length/frames.reduce((s,v)=>s+v[0],0)).toFixed(1),
    medianMs:+q(0,.5).toFixed(2),p95Ms:+q(0,.95).toFixed(2),medianCalls:q(1,.5),medianTriangles:Math.round(q(2,.5)),maxInstances:q(3,.999),heap:performance.memory?.usedJSHeapSize}
 })
 console.log(label,quality,report,errors)
 assert.deepEqual(errors,[])
 writeFileSync(dir+'/'+label+'-'+quality+'.json',JSON.stringify({label,quality,viewport:[1280,720],...report,errors},null,2))
}finally{await browser.close();await server.close()}
