// node p34-qa.mjs with the dev server on 5173, after building to artifacts/p34/dist
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const dir='artifacts/p34',runId='p34-'+Date.now()
const dev=process.env.TMQ_URL??'http://127.0.0.1:5173/'
const modes={desktop:[1280,720],mobile:[844,390]}
const states=['briefing','active-play','regroup','second','camp','restored','boss','classic','production']
const captures=Object.keys(modes).flatMap(mode=>states.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})))
const save=(name,data)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(data,null,2)+'\n')
mkdirSync(dir,{recursive:true})
save('manifest',{version:1,runId,captures})
const results=[],errors=[]
const site=await preview({build:{outDir:dir+'/dist'},preview:{host:'127.0.0.1',port:4278,strictPort:true,open:false}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const [mode,[width,height]] of Object.entries(modes)){
  const mobile=mode==='mobile'
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(23000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:0,muted:true})))
  const button=a=>page.locator('[data-a="'+a+'"]:visible').first()
  const use=a=>button(a)[mobile?'tap':'click']()
  const diag=()=>page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const step=n=>page.evaluate(n=>window.__THREE_GAME_TEST_HOOKS__.p34Advance(n),n)
  const ammo=()=>page.locator('#ammo b').textContent()
  async function shoot(){
   await page.waitForFunction(()=>document.querySelector('#ammo b')?.textContent.includes('30 / 30'))
   if(mobile)await use('fire')
   else await page.mouse.click(width/2,height/2)
   await page.waitForFunction(()=>document.querySelector('#ammo b')?.textContent.includes('29 / 30'))
  }
  async function capture(state){
   await page.waitForTimeout(320)
   const name=mode+'-'+state
   const buf=await page.screenshot({path:dir+'/'+name+'.png'})
   const stat=await sharp(buf).extract({left:Math.floor(width*.3),top:Math.floor(height*.32),width:Math.floor(width*.4),height:Math.floor(height*.36)}).stats()
   const metrics=await page.evaluate(()=>{
    const wave=document.querySelector('#wave')
    const d=window.__THREE_GAME_DIAGNOSTICS__
    return {phase:d?.phase,wave:d?.wave,battle:d?.battle,seconds:d?.run?.seconds,ammo:d?.ammo,
     width:innerWidth,height:innerHeight,text:wave?.innerText,body:document.body.innerText.slice(0,500),
     overflow:wave?.scrollWidth-wave?.clientWidth,hooks:!!window.__THREE_GAME_TEST_HOOKS__}
   })
   const channels=stat.channels.slice(0,3).map(c=>Math.round(c.stdev))
   const report={runId,mode,state,...metrics,channels}
   results.push(report)
   save(name,report)
   console.log(name,metrics.phase,metrics.seconds,metrics.overflow,metrics.text?.replaceAll('\n',' '))
   assert.ok(Math.max(...channels)>4)
   assert.ok(metrics.overflow<=1)
   if(state==='production')assert.equal(metrics.hooks,false)
  }
  try{
   await page.goto(dev)
   await use('start')
   await button('next').waitFor()
   assert.match(await page.locator('.recipe').innerText(),/10–12/)
   await capture('briefing')
   await use('next')
   await shoot()
   await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
   const info=await diag()
   await step(10-info.battle.elapsed)
   await capture('active-play')
   const rest=await step(4)
   assert.ok(rest.rest>0)
   await capture('regroup')
   if(mobile)await use('pause')
   else await page.keyboard.press('Escape')
   await button('resume').waitFor()
   assert.equal((await step(7)).elapsed,rest.elapsed)
   await use('resume')
   await button('command').waitFor()
   assert.equal((await step(4)).round,2)
   await capture('second')
   assert.equal((await step(16)).wave,2)
   const camp=await step(95)
   assert.equal(camp.wave,3)
   assert.equal(camp.state,'intermission')
   await capture('camp')
   await page.reload()
   await use('continue')
   await page.locator('.workshop').waitFor()
   assert.equal((await diag()).wave,3)
   await use('next')
   await button('command').waitFor()
   await capture('restored')
   assert.equal((await diag()).wave,4)
   assert.equal((await diag()).battle.round,1)
   // Fixtures live only in this throwaway profile. The real camp above
   // stays unmodified until its reload and next wave have passed.
   async function fixture(classic){
    await page.evaluate(async old=>{
     const {checkpoint}=await import('/src/save.ts')
     const data=await checkpoint(undefined,'coast',true)
     data.hp=1000
     data.wave=old?3:9
     data.kills=old?36:440
     if(old)delete data.battle
     else data.run.seconds=520
     await checkpoint(data)
    },classic)
    await page.reload()
    await use('continue')
    await page.locator('.workshop').waitFor()
    await page.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setPausedForScreenshot(true))
    await use('next')
    await button('command').waitFor()
   }
   await fixture(false)
   const end=await step(88)
   assert.equal(end.wave,10)
   assert.equal(end.round,5)
   await capture('boss')
   assert.equal((await diag()).bossId,'hai_long_vuong')
   await fixture(true)
   await capture('classic')
   assert.equal((await diag()).wave,4)
   assert.equal((await diag()).battle,undefined)
   assert.equal(await page.locator('#wave.paced').count(),0)
   await page.goto(site.resolvedUrls.local[0])
   await use('start')
   await use('next')
   await shoot()
   await capture('production')
   assert.match(await page.locator('#wave').innerText(),/1\/3/)
   assert.equal(await ammo(),'29 / 30')
  }catch(e){
   errors.push(mode+': '+e.message)
   console.error(e)
   await page.screenshot({path:dir+'/'+mode+'-failure.png'}).catch(()=>{})
  }finally{await page.close()}
 }
}finally{
 save('qa',{runId,results,errors})
 await browser.close()
 await site.close()
}
assert.deepEqual(errors,[])
assert.equal(results.length,captures.length)
