import {chromium} from 'playwright'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p51/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const file=dir+'thanh-va-phep.webm'
const size={width:1152,height:648},events=[],errors=[]
let frames=0
try{
 const page=await browser.newPage({viewport:size})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await page.goto((process.env.TMQ_URL||'http://127.0.0.1:5186/')+'?preview=training')
 const click=a=>page.locator('[data-a="'+a+'"]:visible').first().click()
 const phase=n=>page.waitForFunction(t=>parseFloat(document.querySelector('.demonstration')?.style.getPropertyValue('--demo'))>=t,n)
 const mark=async name=>events.push({name,frames,...await page.evaluate(()=>{
  const {training,gold}=window.__THREE_GAME_DIAGNOSTICS__
  return {time:Math.round(performance.now()),gold,training,receipt:!!document.querySelector('.upgrade-success')}
 })})
 await phase(4)
 await page.screencast.start({path:file,size,onFrame:()=>frames++})
 await mark('overview')
 await page.waitForTimeout(900)
 await click('branch-power')
 for(const [name,n] of [['lightning',13],['fire',45],['swords',76],['end',95]]){
  await phase(n)
  await mark(name)
 }
 await click('train-power')
 await page.waitForTimeout(380)
 await mark('power-success')
 await page.locator('.upgrade-success').waitFor({state:'hidden'})
 await click('wide')
 await phase(29)
 await click('train-walls')
 await page.waitForTimeout(540)
 await mark('walls-success')
 await page.locator('.upgrade-success').waitFor({state:'hidden'})
 await mark('end')
 await page.waitForTimeout(420)
 await page.screencast.stop()
}finally{await browser.close()}
const bytes=statSync(file).size
writeFileSync(dir+'motion.json',JSON.stringify({size,frames,bytes,events,errors},null,2))
assert.deepEqual(errors,[])
assert(frames>25&&bytes>10000)
assert(events[5].receipt&&events[6].receipt&&!events[7].receipt)
assert.equal(events[0].gold-events[7].gold,200)
console.log({frames,bytes,seconds:(events[7].time-events[0].time)/1000})
