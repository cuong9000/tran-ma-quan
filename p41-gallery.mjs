import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const folder='artifacts/p41/'
const read=file=>JSON.parse(readFileSync(folder+file+'.json','utf8'))
const errors=[],views=new Set()
const profiles=['before','after','live'].map(pass=>{
 const m=read('manifest-'+pass),profile=read('profile-'+pass)
 assert.equal(m.runId,profile.runId)
 assert.deepEqual(profile.errors,[])
 assert.equal(m.captures.length,pass==='after'?10:5)
 for(const c of m.captures){
  const row=profile.rows.find(r=>r.mode===c.mode&&r.state===c.state)
  assert.equal(row.runId,m.runId)
  assert.deepEqual(row,JSON.parse(readFileSync(c.report,'utf8')))
 }
 return profile.rows
})
const baseline=profiles[0],after=profiles[1],live=profiles[2]
const rows=read('campaigns')
assert.equal(rows.length,240)
assert.equal(new Set(rows.map(r=>[r.zone,r.seed,r.tactic].join('/'))).size,240)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1280,height:810}})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(new URL(folder+'index.html',process.env.TMQ_URL??'http://127.0.0.1:5173/').href)
 await p.locator('#stats b').waitFor({timeout:8000})
 for(const [i,r] of read('summary').filter(r=>r.zone==='all').entries()){
  const group=rows.filter(row=>row.tactic===r.tactic)
  const cells=await p.locator('tbody tr').nth(i).locator('td').allInnerTexts()
  assert.equal(cells[1],group.filter(row=>row.outcome==='quota').length+' / '+group.length)
  assert.equal(cells[2],String(group.filter(row=>row.firstBoss!==null).length))
  assert.equal(cells[3],r.seconds===null?'—':r.seconds.toFixed(2).replace('.',',')+' giây')
 }
 for(const row of after){
  const {mode,state,lock}=row
  const before=baseline.find(r=>r.state===state),run=live.find(r=>r.state===state)
  assert.ok(run.seen&&run.strikes>=2)
  await p.selectOption('#view','lock')
  await p.selectOption('#mode',mode)
  await p.locator('[data-zone="'+state+'"]').click()
  const text=await p.locator('#stats').innerText()
  for(const n of [before.peak,after.find(r=>r.state===state&&r.mode==='mobile').peak,run.fps]){
   assert.ok(text.includes(n.toLocaleString('vi-VN')))
  }
  assert.ok(text.includes(lock.target))
  for(const key of ['lock','target','after','impact','before']){
   if(key==='before'&&mode==='desktop')continue
   await p.selectOption('#view',key)
   const image=await p.locator('#shot').evaluate(async el=>{
    await el.decode()
    return {src:el.src,width:el.naturalWidth,height:el.naturalHeight}
   })
   assert.equal(image.width,mode==='mobile'?844:1440)
   assert.equal(image.height,mode==='mobile'?390:810)
   views.add(image.src)
  }
 }
 assert.equal(views.size,45)
 await p.locator('[data-zone="mountain"]').click()
 await p.selectOption('#view','lock')
 await p.selectOption('#mode','desktop')
 for(const [width,height] of [[1280,810],[390,844],[320,640]]){
  await p.setViewportSize({width,height})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(width!==320)await p.screenshot({path:folder+'checks/gallery-'+width+'.png',fullPage:true})
 }
 assert.deepEqual(errors,[])
 console.log('45 screenshots, three viewport sizes, campaign table and capture identifiers verified')
 writeFileSync(folder+'gallery.json',JSON.stringify({runs:profiles.map(rows=>rows[0].runId),views:views.size,errors},null,2)+'\n')
}finally{await browser.close()}
