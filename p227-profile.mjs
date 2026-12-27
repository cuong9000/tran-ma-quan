// Compare identical end-of-campaign poses independently of frame rate.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const base='artifacts/p22/tuning',before=process.argv.includes('--baseline')
const dir=base+(before?'/boss-before':'/boss-after'),runId='boss-'+Date.now()
const zones=['mountain','coast','grove','heaven','abyss']
const modes=['desktop','mobile']
mkdirSync(dir,{recursive:true})
const write=(id,row)=>writeFileSync(dir+'/'+id+'.json',JSON.stringify(row,null,2)+'\n')
write('manifest',{version:1,runId,captures:modes.flatMap(mode=>zones.map(state=>({
 mode,state,report:dir+'/'+mode+'-'+state+'.json'
}))),artifacts:[dir+'/results.json']})
// Replay the previous renderer against the current simulation. Read only
// the rendering modules from Git, without touching the working tree.
const revision='9dab2c8'
const files=['legion','unitRanks','meshForge','models','marines','abyssModels','skyModels']
const reference=before?await createServer({
 configFile:false,server:{host:'127.0.0.1',port:5194,strictPort:true,hmr:false,watch:null},
 cacheDir:'node_modules/.vite-p227',
 plugins:[{name:'previous-renderer',enforce:'pre',load(id){
  const name=files.find(file=>id.endsWith('/src/'+file+'.ts'))
  if(name)return execFileSync('git',['show',revision+':src/'+name+'.ts'],{encoding:'utf8'})
 }}]
}):undefined
let browser
const rows=[],errors=[]
try{
 await reference?.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 for(const mode of modes){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile})
  const consoleErrors=[],pageErrors=[]
  p.on('pageerror',e=>pageErrors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true,shake:false})),mobile)
  await p.goto(before?'http://127.0.0.1:5194/':process.env.TMQ_URL??'http://127.0.0.1:5190/')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  for(const zone of zones){
   const name=mode+'-'+zone,screenshotPath=dir+'/'+name+'.png'
   const row=await p.evaluate(async zone=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    const applied=await h.p22Scene({zone,form:3,integrity:.49})
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    const d=window.__THREE_GAME_DIAGNOSTICS__
    return {applied,zone:d.region,phase:d.phase,form:d.ritual?.phase,boss:d.bossId,troops:d.troops,
     renderer:d.renderer,groups:h.drawGroups()}
   },zone)
   const png=await p.screenshot({path:screenshotPath})
   const stats=await sharp(png).stats()
   const metrics={colorEntropyBits:stats.entropy,deviation:stats.channels[0].stdev}
   const lead=Object.entries(row.groups).sort((a,b)=>b[1].tris-a[1].tris).slice(0,5)
   console.log(name,row.renderer.calls,row.renderer.triangles,lead.map(([id,v])=>id+'='+Math.round(v.tris/1000)+'k').join(' '))
   const result={ok:row.applied===zone&&row.zone===zone&&row.phase==='combat'&&row.form===2&&
    !consoleErrors.length&&!pageErrors.length&&stats.entropy>3&&metrics.deviation>10,metrics}
   const entry={runId,mode,state:zone,requestedState:zone,appliedState:row.applied,viewport,...row,result,pageErrors,consoleErrors,screenshotPath}
   if(!before){
    const old=JSON.parse(readFileSync(base+'/boss-before/'+name+'.json'))
    assert.deepEqual([row.boss,row.troops,row.form],[old.boss,old.troops,old.form])
    const rgb=async input=>sharp(input).removeAlpha().raw().toBuffer()
    const [a,b]=await Promise.all([rgb(old.screenshotPath),rgb(png)])
    assert.equal(a.length,b.length)
    entry.meanPixelError=+(b.reduce((total,v,i)=>total+Math.abs(v-a[i]),0)/b.length).toFixed(4)
    entry.previous=old.renderer
    assert.ok(entry.meanPixelError<2,name+' needs a visual review')
    assert.ok(row.renderer.triangles<=old.renderer.triangles&&row.renderer.calls<=old.renderer.calls,name+' render budget regressed')
   }
   write(name,entry)
   rows.push(entry)
   if(!result.ok)errors.push({name,consoleErrors,pageErrors})
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{write('results',{runId,errors,rows,revision});await browser?.close();await reference?.close()}
