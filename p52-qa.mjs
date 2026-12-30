import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='artifacts/p52/'
mkdirSync(out,{recursive:true})
const base=process.env.TMQ_URL||'http://127.0.0.1:5186/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],checks=[]
const quick=process.argv.includes('--quick')
try{
 for(const [mode,width,height,touch,lang,reduced] of [
  ['portrait',390,844,true,'en',false],['phone',844,390,true,'vi',false],
  ['desktop',1440,810,false,'vi',false],['compact',667,375,true,'en',true],['tablet',1024,768,true,'vi',false]
 ]){
  if(quick&&!['desktop','phone'].includes(mode))continue
  if(process.env.ONLY&&mode!==process.env.ONLY)continue
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference'})
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,280));errors.push(m.text().slice(0,300))}})
  await p.addInitScript(({lang,touch})=>{
   localStorage.setItem('tmqLanguage',lang)
   localStorage.setItem('tmqSettings',JSON.stringify({quality:touch&&innerWidth<720?0:1,muted:true}))
  },{lang,touch})
  const el=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const hit=async a=>touch?el(a).tap():el(a).click()
  const state=()=>p.evaluate(()=>{const d=window.__THREE_GAME_DIAGNOSTICS__;return {gold:d.gold,training:d.training,renderer:d.renderer}})
  const shot=async name=>{
   await p.screenshot({path:out+mode+'-'+name+'.jpg',type:'jpeg',quality:93})
   const issues=await p.evaluate(()=>{
    const bad=[]
    for(const n of document.querySelectorAll('main.training button,.training-info,.training-stat,.upgrade-success,.branch>span')){
     const r=n.getBoundingClientRect()
     if(!r.width||!r.height)continue
     if(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||n.scrollWidth>n.clientWidth+3)bad.push([n.dataset.a||n.className,'overflow',n.scrollWidth-n.clientWidth])
     if(n.tagName==='BUTTON'&&(!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.height<43))bad.push([n.dataset.a,'blocked/short'])
    }
    const wide=document.querySelector('.wide')?.getBoundingClientRect()
    const note=document.getElementById('note')?.getBoundingClientRect()
    if(wide&&note&&note.left<wide.right&&note.right>wide.left&&note.top<wide.bottom&&note.bottom>wide.top)
     bad.push(['wide','overlap with note'])
    return bad
   })
   if(issues.length){errors.push({mode,name,issues});console.log(mode,name,issues)}
  }
  const wait=async percent=>{
   if(reduced)return p.waitForTimeout(450)
   await p.waitForFunction(n=>parseFloat(document.querySelector('.demonstration')?.style.getPropertyValue('--demo'))>=n,percent)
  }
  await p.goto(base+'?preview=training')
  await p.locator('#training-view').waitFor()
  await p.waitForTimeout(900)
  await shot('overview')
  const start=await state()
  console.log(mode,JSON.stringify(start))
  const checkWing=mode==='desktop'||mode==='phone'
  if(checkWing){
   // Use the left stretch of masonry, entirely outside the five HTML controls.
   const x=Math.floor(width*.23),y=Math.floor(height*.876)
   assert(await p.evaluate(([x,y])=>!document.elementFromPoint(x,y).closest('[data-a]'),[x,y]))
   if(touch)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await p.locator('.training-info[data-branch=walls]').waitFor()
   assert.equal((await state()).gold,start.gold)
   await hit('wide')
   await p.waitForTimeout(850)
  }
  if(touch)await hit('branch-power')
  else await p.keyboard.press('4')
  await wait(14)
  await shot('power')
  if(mode==='desktop'&&!quick){
   await wait(46)
   await shot('fire')
   await wait(79)
   await shot('swords')
  }

  assert.deepEqual((await state()).training,start.training)
  assert.equal((await state()).gold,start.gold)
  await hit('train-power')
  const success=p.locator('.upgrade-success')
  await success.waitFor()
  await p.waitForTimeout(1130)
  await shot('success')
  const after=await state()
  assert.equal(start.gold-after.gold,100)
  assert.equal(after.training.power,1)
  assert.match(await success.innerText(),/100%.*115%/)
  if(quick){await p.close();continue}
  await success.waitFor({state:'hidden'})
  for(const id of ['mana','repair','haste','walls']){
   await hit('wide');await p.waitForTimeout(825)
   await hit('branch-'+id)
   await wait(29)
   await shot(id)
  }
  if(touch)await hit('wide')
  else await p.keyboard.press('Escape')
  assert(!await el('wide').count());await p.waitForTimeout(820)
  assert.equal((await state()).gold,after.gold)
  if(mode==='desktop'||mode==='phone'){
   await hit('branch-repair')
   for(let i=0;i<3;i++)await hit('train-repair')
   await p.waitForTimeout(1850)
   await shot('max')
   assert.equal((await state()).training.repair,3)
   assert.equal(await el('train-repair').count(),0)
   await hit('wide');await p.waitForTimeout(850)
   await hit('branch-mana')
   assert(await el('train-mana').isDisabled())
   assert.equal(await p.locator('.upgrade-success').count(),0)
   await wait(21)
   await shot('insufficient')
  }
  await hit('cards')
  await p.locator('main.rewards').waitFor()
  checks.push({mode,width,height,touch,lang,reduced,checkWing,start,after})
  await p.close()
 }
}finally{
 await browser.close()
 if(!quick)writeFileSync(out+'checks.json',JSON.stringify({checks,errors},null,2))
}
assert.deepEqual(errors,[])
