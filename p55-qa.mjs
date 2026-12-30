import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/p55/'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const base=process.env.TMQ_URL||'http://127.0.0.1:5186/'
const cases=[
 ['desktop',1440,810,'vi','hai-long-quan'],
 ['phone',844,390,'en','son-mon'],
 ['portrait',390,844,'vi','u-minh-coc'],
 ['compact',667,375,'vi','ma-vuc'],
 ['tablet',1024,768,'en','thien-tien-dai'],
 ['small',568,320,'en','hai-long-quan']
]
const samples=[],errors=[]
try{
 for(const [name,width,height,language,pass] of cases){
  if(process.argv[2]&&!process.argv.slice(2).includes(name))continue
  const touch=name!=='desktop',quiet=name==='compact'
  const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:quiet?'reduce':'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,255))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(18000)
  await p.addInitScript(language=>{
   localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true}))
   localStorage.setItem('tmqLanguage',language)
  },language)
  const wait=t=>p.waitForTimeout(t)
  const btn=k=>p.locator('[data-a="'+k+'"]:visible').first()
  const hit=k=>touch?btn(k).tap():btn(k).click()
  const state=()=>p.evaluate(()=>{
   const {pendingCards,ranks,gold,gems,cardBreak,wave}=window.__THREE_GAME_DIAGNOSTICS__
   return {pendingCards,ranks,gold,gems,cardBreak,wave}
  })
  const capture=async label=>{
   const file=name+'-'+label
   const bytes=await p.screenshot({path:dir+file+'.jpg',quality:94})
   const data=await p.evaluate(()=>{
    const modal=document.querySelector('dialog[open]'),root=modal||document.querySelector('main.rewards')
    const issues=[]
    if(!root)throw Error('No reward UI')
    const elements=root.querySelectorAll(modal?'button,#rd-title,#rd-copy,#rd-change':'button,.rank,.detail b,.detail>span,.pick-mark,h2,.guidance,.camp .service small')
    for(const el of elements){
     const r=el.getBoundingClientRect(),name=el.dataset.a||el.textContent.trim().slice(0,20)
     if(!r.width||!r.height)continue
     // The 3D tilt and outside selection jewel intentionally project beyond
     // the fixed hit box. Check its visible text and the jewel independently.
     const raised=el.classList.contains('blessing')
     if(r.left< -2||r.top< -2||r.right>innerWidth+2||r.bottom>innerHeight+2||!raised&&el.scrollWidth>el.clientWidth+4&&el.clientWidth>0)
      issues.push([name,'bounds',Math.round(r.x),Math.round(r.y),Math.round(r.right),Math.round(r.bottom),el.scrollWidth,el.clientWidth])
     if(el.tagName==='BUTTON'&&!el.disabled&&(!el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))||r.height<43))
      issues.push([name,'blocked'])
    }
    return {issues,text:root.innerText,renderer:window.__THREE_GAME_DIAGNOSTICS__.renderer}
   })
   const part=await sharp(bytes).extract({left:Math.round(width*.26),top:Math.round(height*.25),width:Math.round(width*.44),height:Math.round(height*.35)}).toBuffer()
   const contrast=(await sharp(part).stats()).channels.slice(0,3).map(c=>Math.round(c.stdev))
   if(contrast.every(c=>c<12))data.issues.push('blank')
   if(language==='en'&&/[Đđạ-ỹưấ]/i.test(data.text))data.issues.push(['translation',data.text.split('\n').filter(s=>/[Đđạ-ỹưấ]/i.test(s))])
   if(data.issues.length){errors.push({file,issues:data.issues});console.log(file,data.issues)}
   samples.push({file,width,height,language,pass,quiet,contrast,...data,...await state()})
  }
  for(const set of ['attack','support']){
   await p.goto(base+'?preview=relics&set='+set+'&pass='+pass)
   await btn('claim').waitFor()
   await wait(810)
   const initial=await state()
   assert.equal(initial.pendingCards,1)
   const ids=await p.locator('.blessing').evaluateAll(l=>l.map(b=>Number(b.dataset.art)))
   assert.deepEqual(ids,set==='attack'?[0,1,2]:[3,4,5])
   await capture(set)
   for(const i of name==='desktop'||name==='phone'?[0,2,1]:[1]){
    const id=ids[i]
    if(touch)await hit('select-'+id)
    else await p.keyboard.press(String(i+1))
    assert.equal(await btn('select-'+id).getAttribute('aria-pressed'),'true')
    if(touch)await hit('relic-preview')
    else await p.keyboard.press('v')
    await p.locator('.relic-demo[open]').waitFor()
    await wait(id===1?935:660)
    await capture('effect-'+id)
    if(!touch){
     await p.keyboard.press('1')
     await p.keyboard.press('Escape')
    }else await hit('relic-close')
    await p.locator('.relic-demo').waitFor({state:'detached'})
    assert.equal(await btn('select-'+id).getAttribute('aria-pressed'),'true')
    assert.deepEqual(await state(),initial)
   }
   await hit('claim')
   await wait(1150)
   await capture(set+'-claimed')
   assert.equal(await p.locator('.blessing:disabled').count(),3)
   const after=await state()
   const ranks=[...initial.ranks];ranks[ids[1]]++
   assert.deepEqual(after,{...initial,pendingCards:0,ranks})
   await hit('training')
   await btn('branch-repair').waitFor()
   await hit('cards')
   await btn('relic-preview').waitFor()
   assert.equal(await p.locator('.blessing:disabled').count(),3)
   assert.equal(await btn('select-'+ids[1]).getAttribute('aria-pressed'),'true')
  }
  console.log(name,samples.length,errors.length)
  await p.close()
 }
}finally{
 await b.close()
 writeFileSync(dir+(process.argv[2]?'subset':'checks')+'.json',JSON.stringify({errors,samples},null,2))
}
assert.deepEqual(errors,[])
