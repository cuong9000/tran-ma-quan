import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],qa={errors}
try{
 const p=await browser.newPage({viewport:{width:960,height:540},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const url=process.env.TMQ_URL??'http://127.0.0.1:5190/'
 const hook=(method,v)=>p.evaluate(([m,x])=>window.__THREE_GAME_TEST_HOOKS__[m](x),[method,v])
 const read=async()=>p.evaluate(async()=>{
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const {omen,wave,phase,kills}=window.__THREE_GAME_DIAGNOSTICS__
  return {phase,wave,kills,seed:omen.seed,history:omen.history}
 })
 const boot=async()=>{
  await p.goto(url)
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  await hook('setPausedForScreenshot',true)
 }
 const tap=id=>p.locator('[data-a="'+id+'"]:visible').first().tap()
 await boot()
 await tap('map');await tap('region-0');await tap('start');await tap('next')
 const initial=await read()
 // Set up a partial second wave with the random seed from the actual menu.
 // Allow a complete reveal before accelerating the remaining kills.
 await p.evaluate(seed=>window.__THREE_GAME_TEST_HOOKS__.p31Scene('mountain',2,seed),initial.seed)
 await hook('advanceForScreenshot',5)
 await hook('passObjective','wave')
 await hook('passObjective','wave')
 qa.before=await read()
 assert.equal(qa.before.phase,'intermission')
 assert.equal(qa.before.wave,3)
 assert.ok(qa.before.history.length>0)
 qa.record=await p.evaluate(async()=>{
  const {checkpoint}=await import('/src/save.ts')
  return (await checkpoint(undefined,'mountain',true)).fate
 })
 assert.equal(qa.before.seed,qa.record.seed)
 await boot()
 await tap('continue')
 await p.locator('main.workshop:visible').waitFor()
 qa.after=await read()
 assert.deepEqual(qa.after,qa.before)
 qa.forecasts=await p.evaluate(async()=>{
  const {checkpoint,restore}=await import('/src/save.ts'),{Game}=await import('/src/game.ts')
  const record=await checkpoint(undefined,'mountain',true)
  const sample=()=>{
   const g=new Game()
   g.start('mountain');restore(g,record);g.next(300)
   for(let i=0;i<30;i++){
    const e=g.enemies.find(e=>e.id==='vanguard')
    g.hit(e,2,true)
    g.update(.1)
    if(g.director.active)return g.director.active
   }
  }
  return [sample(),sample()]
 })
 assert.ok(qa.forecasts[0])
 assert.deepEqual(qa.forecasts[0],qa.forecasts[1])
 await boot()
 await tap('map');await tap('region-0');await tap('raid')
 await tap('next')
 qa.fresh=await read()
 assert.notEqual(qa.before.seed,qa.fresh.seed)
 assert.equal(qa.fresh.wave,1)
 assert.deepEqual(errors,[])
 console.log(qa)
}finally{
 writeFileSync('artifacts/p31/checkpoint.json',JSON.stringify(qa,null,2)+'\n')
 await browser.close()
}
