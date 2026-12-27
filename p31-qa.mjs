// Run with the local Vite dev server. Exercise seeded planning, warning,
// timed deployment, a real input combo, soul absorption and optional quiet UI.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
const {omenPlan}=await server.ssrLoadModule('/src/director.ts')
await server.close()
const base=process.env.TMQ_URL??'http://127.0.0.1:5190/'
const dir='artifacts/p31/field'
mkdirSync(dir,{recursive:true})
const save=(name,o)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(o,null,2)+'\n')
const entries=[
 ['mountain','evolve',7],['coast','heavy',4],['grove','treasure',4],
 ['heaven','twins',8],['abyss','ancient',7],['coast','rescue',4],
 ['mountain','mist',4]
].map(([zone,effect,wave])=>{
 let seed=1
 while(seed<50000&&omenPlan(seed,zone,wave,[]).effect!==effect)seed++
 assert.ok(seed<50000)
 return {zone,effect,wave,seed}
})
const runId='p31-'+Date.now(),reports=[],errors=[]
const modes=['desktop','mobile','quiet']
const captures=modes.flatMap(mode=>entries.filter(t=>mode!=='quiet'||t.zone==='heaven')
 .flatMap(t=>(t.effect==='evolve'?['clue','reveal','souls']:['clue','reveal']).map(kind=>{
  const state=t.zone+'-'+t.effect+'-'+kind
  return {mode,state,report:dir+'/'+mode+'-'+state+'.json'}
 })))
save('manifest',{version:1,runId,captures,artifacts:[dir+'/qa.json']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const touch=mode!=='desktop',quiet=mode==='quiet'
  const viewport=quiet?{width:568,height:320}:touch?{width:844,height:390}:{width:1280,height:720}
  const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,reducedMotion:quiet?'reduce':'no-preference'})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',e=>{if(e.status()>=400)errors.push(e.url())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await page.addInitScript(({touch,quiet})=>localStorage.setItem('tmqSettings',JSON.stringify({quality:touch?0:1,muted:true,reduced:quiet,shake:false})),{touch,quiet})
  await page.goto(base)
  await page.waitForFunction(()=>!!window.__THREE_GAME_TEST_HOOKS__)
  await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
  const advance=async s=>page.evaluate(async s=>{
   window.__THREE_GAME_TEST_HOOKS__.advanceForScreenshot(s)
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },s)
  const click=key=>touch?page.locator('[data-a="'+key+'"]:visible').first().tap():page.keyboard.press(key)
  for(const {zone,effect,wave,seed} of entries){
   if(quiet&&zone!=='heaven')continue
   const a=await page.evaluate(({zone,seed,wave})=>window.__THREE_GAME_TEST_HOOKS__.p31Scene(zone,wave,seed),{zone,seed,wave})
   assert.equal(a?.effect,effect,JSON.stringify(a))
   const capture=async kind=>{
    const state=zone+'-'+effect+'-'+kind,name=mode+'-'+state
    const d=await page.evaluate(()=>{
     const n=document.querySelector('#hud .omen'),r=n.getBoundingClientRect()
     const {phase,omen,renderer,region,wave,run,kills,fortress}=window.__THREE_GAME_DIAGNOSTICS__
     return {phase,omen,renderer,region,wave,run,kills,fortress,text:n.innerText,box:[r.x,r.y,r.right,r.bottom],hidden:n.hidden}
    })
    const screenshotPath=dir+'/'+name+'.png'
    const buf=await page.screenshot({path:screenshotPath})
    const stats=await sharp(buf).stats()
    const [x,y,right,bottom]=d.box
    const ok=!d.hidden&&d.phase==='combat'&&d.region===zone&&d.omen.event?.effect===effect&&
     x>=-1&&y>=0&&right<=viewport.width+1&&bottom<=viewport.height&&stats.entropy>3&&
     (kind==='clue'?d.text.includes(a.clue)&&!d.omen.history.length:d.omen.history.at(-1)===effect)&&
     (kind!=='souls'||d.omen.tier>=1)&&!errors.length
    const record={runId,mode,state,viewport,seed,screenshotPath,result:{ok,entropy:stats.entropy},...d}
    save(name,record);reports.push(record)
    console.log(name,ok,d.text.replaceAll('\n',' '),d.box.map(Math.round))
    if(!ok)console.log(d.omen,errors)
   }
   await advance(a.warning*.63)
   await capture('clue')
   await advance(a.warning*.37+.63)
   await capture('reveal')
   if(effect==='evolve'){
    await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.p31Feed(16))
    await advance(.32)
    await capture('souls')
    await click('q');await click('e');await advance(.6)
    const mana=await page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.mana)
    assert.ok(mana<30)
   }
  }
  await page.close()
 }
 assert.equal(captures.length,reports.length)
 assert.equal(reports.filter(r=>!r.result.ok).length,0)
 assert.deepEqual(errors,[])
}finally{
 save('qa',{runId,errors,captured:reports.length,expected:captures.length,failed:reports.filter(r=>!r.result.ok).map(r=>r.screenshotPath)})
 await browser.close()
}
