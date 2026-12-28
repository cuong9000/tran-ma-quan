import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/p40',before=process.argv.includes('--before'),label=before?'before':'after'
const pairs=[['dragon','coast',7.83],['tiger','grove',14.78],['phoenix','heaven',8.21],['turtle','abyss',24],['immortal','mountain',11.31]]
const results=[],errors=[],runId='p40-'+Date.now()
const modes=before?['mobile']:['mobile','desktop']
mkdirSync(dir,{recursive:true})
const save=(key,obj)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(obj,null,2)+'\n')
const manifest=modes.flatMap(mode=>['inspect','portrait',...pairs.map(([id])=>id)].map(state=>({mode,state,report:dir+'/'+label+'-'+mode+'-'+state+'.json'})))
save('manifest-'+label,{version:1,runId,captures:manifest})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile'
  const page=await b.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile})
  page.setDefaultTimeout(14000)
  await page.routeWebSocket('**/*',()=>{})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
  await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
  await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const gpu=await page.evaluate(async()=>{
   const url=(await (await fetch('/src/guardianModels.ts')).text()).match(/from\s*["']([^"']*\/three\.js[^"']*)["']/)[1]
   const T=await import(url)
   const old=T.Mesh.prototype.onBeforeRender
   const gl=document.querySelector('canvas').getContext('webgl2')
   const d=gl.getExtension('WEBGL_debug_renderer_info')
   // Attribute the largest draws to their actual geometry. Instrument only
   // one frozen frame, independently of the timed production preview.
   T.Mesh.prototype.onBeforeRender=function(...args){
    if(window.measuring){
     const g=args[3],count=this.isInstancedMesh?this.count:1
     const n=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3
     window.measuring.push({name:this.name||this.parent?.name||g.type,n,count,total:n*count,geo:g.id})
    }
    old.apply(this,args)
   }
   return d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  })
  const wait=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const use=async a=>{await page.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']();await wait()}
  const open=async()=>{
   if(mobile)await use('command')
   else await page.keyboard.press('c')
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.open&&!document.pointerLockElement)
   await wait()
  }
  async function shot(state){
   await wait()
   const key=[label,mode,state].join('-')
   const {renderer,zone,active,top,phase,age,clock}=await page.evaluate(async()=>{
    window.measuring=[]
    await new Promise(r=>requestAnimationFrame(()=>r()))
    const top=window.measuring.sort((a,b)=>b.total-a.total).slice(0,18)
    window.measuring=null
    const d=window.__THREE_GAME_DIAGNOSTICS__
    const s=d.command.active
    return {renderer:d.renderer,zone:d.region,phase:d.phase,active:s?.id,age:s?.age,clock:d.run.seconds,top}
   })
   const channels=(await sharp(await page.screenshot({path:dir+'/'+key+'.png'})).stats()).channels.map(c=>Math.round(c.stdev))
   assert.ok(Math.max(...channels)>10)
   const row={mode,state,zone,renderer,active,age,phase,clock,channels,top,gpu,runId}
   console.log(key,renderer.triangles,renderer.calls,age)
   save(key,row);results.push(row)
   return row
  }
  for(const [i,[id,zone,time]] of pairs.entries()){
   await page.evaluate(async zone=>{
    if(document.pointerLockElement)await new Promise(resolve=>{
     document.addEventListener('pointerlockchange',resolve,{once:true});document.exitPointerLock()
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone,wave:6,age:zone==='coast'?16:10,seconds:37,trial:true})
   },zone)
   await wait();await open()
   if(i===0){
    await use('inspect-immortal')
    await page.waitForTimeout(410)
    const first=await shot('inspect')
    await use('guardian-zoom')
    const second=await shot('portrait')
    assert.equal(first.clock,second.clock)
    await use('guardian-zoom')
   }
   await use('order-attack');await page.waitForTimeout(260);await open()
   if(mobile){await use('inspect-'+id);await use('summon-'+id)}
   else await page.keyboard.press(String(i+1))
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active)
   if(await page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='paused'))await use('resume')
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
   await page.evaluate(t=>window.__THREE_GAME_TEST_HOOKS__.p34Advance(t),time)
   const row=await shot(id)
   assert.equal(row.active,id)
   assert.ok(Math.abs(row.age-time)<.001)
  }
  await page.close()
 }
 assert.equal(results.length,manifest.length)
 assert.deepEqual(errors,[])
}finally{save('profile-'+label,{runId,results,errors});await b.close()}
