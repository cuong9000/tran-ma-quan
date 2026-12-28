// Browser acceptance pass. The Vite fixture only sets up a battle. Menu,
// rotation, orders and summoning are driven with keyboard and pointer input.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const out='artifacts/p37',runId='p37-'+Date.now()
const scenes=[['dragon','mountain',32],['tiger','grove',26],['phoenix','coast',30],['turtle','abyss',22],['immortal','heaven',20]]
const sizes={desktop:[1366,768],mobile:[844,390],portrait:[360,740],small:[640,360],tablet:[768,1024]}
const report={runId,errors:[],results:[]}
mkdirSync(out,{recursive:true})
const save=(name,data)=>writeFileSync(out+'/'+name+'.json',JSON.stringify(data,null,2)+'\n')
const captures=Object.keys(sizes).flatMap(mode=>['command',...(['desktop','mobile'].includes(mode)?
 ['empty','rotated','cooldown','reduced','tiger-zoom','wounded','recall','survival','fallen',...scenes.flatMap(([id])=>[id+'-view',id+'-skill',id])]:[])].map(state=>({mode,state,report:out+'/'+mode+'-'+state+'.json'})))
save('manifest',{version:1,runId,captures,artifacts:[out+'/qa.json']})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of ['desktop','mobile']){
  const mobile=mode==='mobile'
  const page=await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:{width:sizes[mode][0],height:sizes[mode][1]}})
  const errors=report.errors
  await page.routeWebSocket('**/*',()=>{}) // don't reload the fixture on Vite HMR
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:2,muted:true})),mobile)
  await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
  await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const hook=(k,v)=>page.evaluate(([key,value])=>window.__THREE_GAME_TEST_HOOKS__[key](value),[k,v])
  const diag=()=>page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const wait=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const use=async a=>{
   await page.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
   await wait()
  }
  const open=async()=>{
   if(mobile)await use('command')
   else{await page.keyboard.press('c');await wait()}
   assert.equal((await diag()).command.open,true)
  }
  async function capture(state,layout=mode){
   if(state==='empty'){
    await page.evaluate(()=>Promise.all(['guardian-hall','guardian-portraits','guardian-skin','guardian-fur','guardian-coat'].map(name=>{
     const img=new Image();img.src='/'+name+'.webp';return img.decode()
    })))
   }
   const name=layout+'-'+state,screenshotPath=out+'/'+name+'.png'
   const d=await diag()
   const stats=await sharp(await page.screenshot({path:screenshotPath})).stats()
   const metrics={deviation:stats.channels[0].stdev,colorEntropyBits:stats.entropy}
   const geometry=await page.evaluate(()=>{
    const issues=[]
    if(document.querySelector('main.command-view')){
     const s=document.querySelector('main section')
     for(const el of [s,...s.querySelectorAll('.command-sheet button,.guardian-info,.command-sheet,.spirits strong,.tactics small')]){
      if(!el.offsetWidth)continue
      if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push([el.className||el.dataset.a||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
      if(el.tagName==='BUTTON'&&Math.min(el.offsetHeight,el.offsetWidth)<44)issues.push(['size',el.dataset.a])
     }
    }
    return issues
   })
   const result={ok:metrics.deviation>10&&metrics.colorEntropyBits>3&&!errors.length&&!geometry.length,metrics}
   const row={runId,mode:layout,state,requestedState:state,appliedState:state,screenshotPath,viewport:page.viewportSize(),
    zone:d.region,phase:d.phase,command:d.command,renderer:d.renderer,geometry,result,pageErrors:errors,consoleErrors:errors}
   save(name,row)
   report.results.push(row)
   console.log(name,result.ok?'OK':'CHECK',geometry,d.renderer.calls,d.renderer.triangles)
   return d
  }
  await hook('setPausedForScreenshot',true)
  const prepare=async (zone,wave=6)=>{
   if(!mobile)await page.evaluate(()=>document.exitPointerLock())
   await hook('p24Scene',{zone,wave,age:zone==='coast'?16:10,seconds:37})
   await wait()
  }
  await prepare('mountain',1)
  const battleWidth=await page.locator('canvas').evaluate(el=>el.width)
  await open()
  await capture('empty')
  assert.ok(await page.locator('.call-guardian').isDisabled())
  if(mobile)await use('inspect-immortal')
  else await page.keyboard.press('5')
  assert.ok(await page.locator('[data-a="summon-immortal"]').isDisabled())
  assert.equal((await diag()).command.souls,0)
  await use('command-close')
  assert.equal(await page.locator('canvas').evaluate(el=>el.width),battleWidth)
  for(const [index,[id,zone,price]] of scenes.entries()){
   await prepare(zone)
   const before=await diag()
   await open()
   if(id==='tiger'){
    await use('order-focus')
    await open()
   }
   if(!index){
    await capture('command')
    if(mobile)for(const layout of ['small','portrait','tablet',mode]){
     const [width,height]=sizes[layout]
     await page.setViewportSize({width,height})
     await wait()
     if(layout!==mode)await capture('command',layout)
    }
    await use('order-attack')
    assert.equal((await diag()).command.order,'attack')
    await open()
    await use('order-focus')
    assert.equal((await diag()).command.order,'focus')
    await open()
   }
   await use('inspect-'+id)
   assert.equal((await diag()).command.souls,before.command.souls)
   assert.equal((await diag()).run.seconds,before.run.seconds)
   assert.ok(await page.locator('[data-a="summon-'+id+'"]').isEnabled())
   await capture(id+'-view')
   if(id==='tiger'){
    await use('guardian-zoom')
    assert.equal(await page.locator('[data-a=guardian-zoom]').getAttribute('aria-pressed'),'true')
    await capture('tiger-zoom')
    await use('guardian-zoom')
   }
   await use('guardian-skill')
   await hook('advanceForScreenshot',.69)
   await wait()
   assert.equal(await page.locator('[data-a=guardian-skill]').getAttribute('aria-pressed'),'true')
   await capture(id+'-skill')
   await hook('advanceForScreenshot',1.12)
   await wait()
   assert.equal(await page.locator('[data-a=guardian-skill]').getAttribute('aria-pressed'),'false')
   assert.equal((await diag()).command.souls,before.command.souls)
   assert.equal((await diag()).run.seconds,before.run.seconds)
   if(!index){
    const stage=page.locator('.guardian-stage')
    const {x,y,width,height}=await stage.boundingBox()
    const px=x+width*.32,py=y+height*.5
    if(mobile){
     const client=await page.context().newCDPSession(page)
     for(const [type,dx] of [['touchStart',0],['touchMove',108],['touchEnd',null]]){
      await client.send('Input.dispatchTouchEvent',{type,touchPoints:dx===null?[]:[{x:px+dx,y:py}]})
     }
     await client.detach()
    }else{
     await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px+182,py+10,{steps:5});await page.mouse.up()
    }
    await wait()
    assert.ok(!await stage.evaluate(el=>el.classList.contains('holding')))
    await capture('rotated')
    const difference=await sharp(out+'/'+mode+'-rotated.png').composite([{input:out+'/'+mode+'-dragon-view.png',blend:'difference'}]).png().toBuffer()
    const stats=await sharp(difference).stats()
    assert.ok(stats.channels[0].mean>1,'drag must actually rotate the model')
    await stage.press('Home')
   }
   if(mobile)await use('summon-'+id)
   else{await page.keyboard.press(String(index+1));await wait()}
   assert.equal((await diag()).command.souls,before.command.souls-price)
   await hook('advanceForScreenshot',.68);await wait()
   const d=await capture(id)
   assert.equal(d.command.active?.id,id)
   assert.ok(d.command.active.strikes>0)
   assert.ok(await page.locator('.guardian-timer').isVisible())
   if(!index){
    await open()
    await capture('cooldown')
    await use('inspect-tiger')
    assert.ok(await page.locator('.call-guardian').isDisabled())
    await use('order-attack')
    await hook('advanceForScreenshot',2.4)
    await wait()
    assert.equal((await diag()).command.order,'attack')
    await open()
    const bank=(await diag()).command.souls
    if(mobile)await use('withdraw')
    else{await page.keyboard.press('r');await wait()}
    await hook('advanceForScreenshot',.32)
    await wait()
    const withdrawn=await capture('recall')
    assert.equal(withdrawn.command.exit,'recalled')
    assert.ok(!withdrawn.command.active&&withdrawn.command.cooldown>40)
    assert.equal(withdrawn.command.souls,bank)
   }
  }
  await prepare('heaven')
  await open()
  await use('order-attack')
  await open()
  await use('inspect-phoenix')
  await use('summon-phoenix')
  const advance=async seconds=>{await hook('advanceForScreenshot',seconds);await wait();return (await diag()).command}
  const wounded=await advance(3.4)
  assert.ok(wounded.active.hp>0&&wounded.active.hp<wounded.active.maxHp)
  await capture('wounded')
  assert.equal(await page.locator('.ally-health').isVisible(),true)
  let status=wounded
  while(status.active&&status.active.skillAt<0&&status.active.age<18)status=await advance(.41)
  assert.ok(status.active?.skillAt>0&&status.active.hp===490)
  await capture('survival')
  while(status.active&&status.active.age<26)status=await advance(.27)
  assert.equal(status.exit,'fallen')
  assert.ok(!status.active&&status.cooldown>15)
  await capture('fallen')
  assert.equal(await page.locator('.ally-health').isVisible(),false)
  await page.emulateMedia({reducedMotion:'reduce'})
  await prepare('mountain')
  await open()
  await use('inspect-turtle')
  await wait()
  const stage=page.locator('.guardian-stage')
  const still=await stage.screenshot()
  await stage.press('ArrowRight')
  await wait()
  assert.notDeepEqual(still,await stage.screenshot())
  await use('summon-turtle')
  await hook('advanceForScreenshot',.8);await wait()
  await capture('reduced')
  assert.equal((await diag()).command.active.id,'turtle')
  await page.close()
 }
 assert.deepEqual(report.errors,[])
 assert.ok(report.results.every(r=>r.result.ok))
}finally{save('qa',report);await browser.close()}
