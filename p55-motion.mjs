import {chromium} from 'playwright'
import {mkdirSync,statSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p55/',size={width:1152,height:648}
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const events=[],errors=[],path=dir+'phap-bao.webm'
let frames=0
try{
 const p=await b.newPage({viewport:size})
 p.setDefaultTimeout(17000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
 await p.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
 const press=a=>button(a).click()
 const wait=ms=>p.waitForTimeout(ms)
 const mark=async name=>{
  const detail=await p.evaluate(()=>{
   const {pendingCards,ranks,gold,renderer}=window.__THREE_GAME_DIAGNOSTICS__
   return {time:Math.round(performance.now()),pendingCards,ranks,gold,calls:renderer.calls,triangles:renderer.triangles}
  })
  events.push({name,frames,...detail})
  return detail
 }
 const doubleClaim=async()=>{
  const r=await button('claim').boundingBox()
  await p.mouse.dblclick(r.x+r.width/2,r.y+r.height/2,{delay:30})
  assert(await p.locator('.decision .seal').isDisabled())
 }
 const url=(process.env.TMQ_URL||'http://127.0.0.1:5186/')+'?preview=relics&queue=1'
 await p.goto(url)
 await button('select-2').waitFor()
 await wait(800)
 // Go to the weapon screen during absorption. Returning should render just
 // the new hand with exactly the resting draw count, not an old flight.
 await press('claim')
 await press('forge')
 await p.locator('#showcase').waitFor()
 await press('cards')
 await button('select-3').waitFor()
 await wait(175)
 const returned=await mark('back-from-forge')
 await wait(1230)
 const settled=await mark('settled')
 assert.equal(returned.calls,settled.calls)
 assert.equal(returned.pendingCards,1)
 await p.reload()
 await button('select-2').waitFor()
 await p.screencast.start({path,size,onFrame:()=>frames++})
 await mark('arrival')
 await wait(1460)
 await press('select-0')
 await wait(1240)
 await press('select-1')
 await wait(840)
 await press('relic-preview')
 await wait(2180)
 await p.keyboard.press('Escape')
 await wait(640)
 await press('select-2')
 await wait(1250)
 await mark('selected-fire')
 await doubleClaim()
 await wait(225)
 await mark('absorb-fire')
 await p.screenshot({path:dir+'flight.jpg',quality:94})
 await wait(1360)
 const next=await mark('next-hand')
 assert.equal(next.pendingCards,1)
 assert.equal(next.ranks[2],3)
 await press('select-3')
 await wait(1250)
 await press('relic-preview')
 await wait(2200)
 await press('relic-close')
 await wait(660)
 await press('select-5')
 await wait(1370)
 await doubleClaim()
 await wait(218)
 const peak=await mark('absorb-spring')
 await wait(1500)
 const end=await mark('received')
 assert.equal(end.pendingCards,0)
 assert.deepEqual(end.ranks,[0,1,3,0,0,2])
 assert.equal(end.gold,530)
 assert(peak.calls>end.calls)
 assert.equal(await p.locator('.deck.claimed').count(),1)
 await p.screencast.stop()
}finally{await b.close()}
const bytes=statSync(path).size
writeFileSync(dir+'motion.json',JSON.stringify({size,frames,bytes,events,errors},null,2))
assert.deepEqual(errors,[])
assert(frames>48&&bytes>20000)
console.log({frames,bytes,elapsed:(events.at(-1).time-events[2].time)/1000})
