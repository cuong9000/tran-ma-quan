import {chromium} from 'playwright'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p53/'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const file=dir+'noi-thanh.webm'
const size={width:1152,height:648},events=[],errors=[]
let frames=0
try{
 const page=await browser.newPage({viewport:size})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await page.goto((process.env.TMQ_URL||'http://127.0.0.1:5186/')+'?preview=city')
 const click=a=>page.locator('[data-a="'+a+'"]:visible').first().click()
 const phase=n=>page.waitForFunction(t=>parseFloat(document.querySelector('.demonstration')?.style.getPropertyValue('--demo'))>=t,n)
 const mark=async name=>events.push({name,frames,...await page.evaluate(()=>{
  const {training,gold}=window.__THREE_GAME_DIAGNOSTICS__
  return {time:Math.round(performance.now()),gold,training,receipt:!!document.querySelector('.upgrade-success')}
 })})
 await page.locator('[data-site=power]').waitFor()
 await page.waitForTimeout(800)
 await page.screencast.start({path:file,size,onFrame:()=>frames++})
 await mark('overview')
 const buy=async(id,name)=>{
  await click('train-'+id)
  const banner=page.locator('.upgrade-success')
  await banner.waitFor()
  await page.waitForTimeout(850)
  await mark(name)
  await banner.waitFor({state:'hidden'})
  await page.waitForTimeout(440)
 }
 const overview=async()=>{
  await click('wide')
  await page.waitForTimeout(1000)
 }
 await page.waitForTimeout(900)
 await click('branch-mana')
 await phase(58)
 await mark('pagoda-preview')
 await buy('mana','pagoda')
 await overview()
 await click('branch-repair')
 await phase(52)
 await mark('smithy-preview')
 for(const level of [1,2,3])await buy('repair','smithy-'+level)
 await overview()
 await click('citypost-0')
 await page.waitForTimeout(1150)
 await click('build-tower')
 await page.waitForTimeout(1160)
 await mark('tower')
 await click('overview')
 await page.waitForTimeout(1100)
 await click('cards')
 await page.locator('.city-pad.occupied').waitFor()
 await page.waitForTimeout(840)
 await click('preview-dragon')
 await page.locator('.guardian-preview').waitFor()
 await page.waitForTimeout(800)
 await click('guardian-skill')
 await page.waitForTimeout(2100)
 await mark('guardian')
 await click('command-close')
 await page.locator('.city-sanctum').waitFor()
 await page.waitForTimeout(950)
 await mark('end')
 await page.waitForTimeout(300)
 await page.screencast.stop()
}finally{await browser.close()}
const bytes=statSync(file).size
writeFileSync(dir+'motion.json',JSON.stringify({size,frames,bytes,events,errors},null,2))
assert.deepEqual(errors,[])
assert(frames>25&&bytes>10000)
const payments=events.filter(e=>e.receipt)
assert.deepEqual(payments.map(e=>e.gold),[2920,2860,2760,2620])
assert.deepEqual(events.at(-1).training,{walls:0,mana:1,repair:3,power:0,haste:0})
assert.equal(events.at(-1).gold,2620)
assert(!events.at(-1).receipt)
console.log({frames,bytes,seconds:(events.at(-1).time-events[0].time)/1000})
