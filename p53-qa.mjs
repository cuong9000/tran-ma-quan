import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const dir='artifacts/p53/'
mkdirSync(dir,{recursive:true})
const base=process.env.TMQ_URL||'http://127.0.0.1:5186/'
const cases=[
 ['phone',844,390,'hai-long-quan','vi'],
 ['portrait',390,844,'ma-vuc','en'],
 ['desktop',1440,810,'thien-tien-dai','vi'],
 ['compact',667,375,'son-mon','en'],
 ['tablet',1024,768,'u-minh-coc','vi']
]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],samples=[]
try{
 for(const [id,width,height,pass,lang] of cases){
  if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
  const quiet=id==='compact',touch=id!=='desktop'
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:quiet?'reduce':'no-preference'})
  p.setDefaultTimeout(16000)
  p.on('pageerror',e=>{console.error(e.stack.slice(0,400));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(({lang,quiet})=>{
   localStorage.setItem('tmqSettings',JSON.stringify({quality:quiet?0:1,muted:true}))
   localStorage.setItem('tmqLanguage',lang)
  },{lang,quiet})
  const delay=t=>p.waitForTimeout(t)
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const hit=a=>touch?button(a).tap():button(a).click()
  const state=()=>p.evaluate(()=>{
   const {gold,training,renderer}=window.__THREE_GAME_DIAGNOSTICS__
   return {gold,training,renderer}
  })
  const capture=async (name,wait=800)=>{
   await delay(wait)
   const file=dir+id+'-'+name+'.jpg'
   const bytes=await p.screenshot({path:file,quality:93})
   const s=await state()
   const crop=await sharp(bytes).extract({left:Math.floor(width*.18),top:Math.floor(height*.31),width:Math.floor(width*.47),height:Math.floor(height*.31)}).toBuffer()
   const deviation=(await sharp(crop).stats()).channels.slice(0,3).map(c=>Math.round(c.stdev))
   const issues=await p.evaluate(()=>{
    const issues=[]
    const q='main.training button, .site-label, .city-sanctum span, .city-pad b, .fort-pin, .training-info, .upgrade-success'
    for(const el of document.querySelectorAll(q)){
     const r=el.getBoundingClientRect()
     if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue
     const name=el.dataset.a||el.className||el.innerText
     if(r.left< -2||r.top< -2||r.right>innerWidth+2||r.bottom>innerHeight+2||el.scrollWidth>el.clientWidth+5)issues.push([name,'overflow',Math.round(r.left),Math.round(r.top),Math.round(r.right)])
     const owner=el.closest('button')
     if(owner&&(!owner.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))||owner.getBoundingClientRect().height<43))issues.push([name,'blocked/short'])
    }
    return issues
   })
   if(!deviation.some(n=>n>15))issues.push('blank')
   if(issues.length){errors.push({id,name,issues});console.log(id,name,issues)}
   samples.push({id,name,width,height,lang,quiet,pass,deviation,...s})
  }
  await p.goto(base+'?preview=city&built=1&pass='+pass)
  await p.locator('.city-sanctum').waitFor()
  await capture('city')
  console.log(id,(await state()).renderer)
  assert.equal((await state()).gold,900)
  assert.equal(await p.locator('.city-pad.occupied').count(),4)
  if(touch)await hit('preview-dragon')
  else await p.keyboard.press('6')
  await p.locator('.guardian-preview').waitFor()
  assert.equal(await p.locator('[data-a^="summon-"]').count(),0)
  const spirits=p.locator('.spirits button')
  assert.equal(await spirits.count(),5)
  if(touch)await spirits.nth(3).tap()
  else await p.keyboard.press('4')
  assert.equal(await spirits.nth(3).getAttribute('aria-pressed'),'true')
  await hit('guardian-skill')
  await capture('guardian',520)
  if(touch){
   await hit('command-close')
   await hit('branch-repair')
  }else{
   for(const muted of [false,true]){
    await p.keyboard.press('m')
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tmqSettings')).muted),muted)
   }
   await p.keyboard.press('Escape')
   await p.keyboard.press('2')
   await p.locator('.training-info[data-branch="repair"]').waitFor()
   await button('wide').focus()
   await p.keyboard.press('Enter')
   await button('branch-repair').waitFor()
   await delay(400)
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.a),'branch-repair')
   await p.keyboard.press('Enter')
  }
  await capture('smithy')
  await hit('cityforge')
  await p.locator('#showcase').waitFor()
  await hit('cards')
  await hit('citypost-1')
  await capture('ward')
  await hit('change')
  await p.locator('.ward-deck').waitFor()
  await hit('detail')
  await hit('overview')
  await capture('front')
  await hit('cards')
  await hit('branch-walls')
  await capture('gate')
  await hit('cityfort')
  await p.locator('.fort-nav').waitFor()
  await hit('cards')
  await p.locator('.city-sanctum').waitFor()
  assert.equal((await state()).gold,900)
  if(id==='desktop'||id==='phone'||quiet){
   await p.goto(base+'?preview=city&pass='+pass)
   await p.locator('.city-sanctum').waitFor()
   await capture('foundations')
   await hit('citypost-2')
   await hit('choose-ward')
   await hit('build-ward')
   await hit('overview')
   await hit('cards')
   await p.locator('.city-sanctum').waitFor()
   assert.equal(await p.locator('.city-pad.occupied').count(),1)
   assert.equal(await button('citypost-2').innerText(),'I')
   await hit('branch-repair')
   await capture('plan',1080)
   await hit('train-repair')
   await capture('assembly',705)
   await capture('finished',1130)
   await hit('train-repair');await hit('train-repair')
   await hit('wide')
   await p.locator('.city-sanctum').waitFor()
   const last=await state()
   assert.equal(last.gold,2700)
   assert.equal(last.training.repair,3)
   assert.equal(await p.locator('.site-plus').count(),3)
   assert.equal(await p.locator('.upgrade-success').count(),0)
  }
  await hit('cards')
  await p.locator('main.rewards').waitFor()
  await p.close()
 }
}finally{
 await browser.close()
 writeFileSync(dir+(process.argv[2]?'subset':'checks')+'.json',JSON.stringify({errors,samples},null,2))
}
assert.deepEqual(errors,[])
