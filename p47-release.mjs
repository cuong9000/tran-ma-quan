// Load the existing P45 camp on an isolated production preview. No dev hooks.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const flanks=process.argv.includes('--flanks')
const dir=flanks?'artifacts/p48/':'artifacts/p47/'
mkdirSync(dir+'checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:4277,strictPort:true,open:false}})
const checkpoint=data=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('hai-long-quan',1)
 open.onerror=()=>reject(open.error)
 open.onsuccess=()=>{
  const db=open.result,tx=db.transaction('campaign',data?'readwrite':'readonly')
  const store=tx.objectStore('campaign'),key='coast-unified'
  const req=data?store.put(data,key):store.get(key)
  tx.oncomplete=()=>{db.close();resolve(req.result)}
  tx.onabort=()=>reject(tx.error)
 }
})
const errors=[],rows=[]
try{
 for(const mobile of [false,true]){
  const mode=mobile?'mobile':'desktop'
  const viewport=mobile?{width:844,height:390}:{width:1440,height:810}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
  page.setDefaultTimeout(15000)
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(settings=>localStorage.setItem('tmqSettings',JSON.stringify(settings)),
   {quality:mobile?0:1,muted:true,sensitivity:flanks&&!mobile?1.5:1})
  const target=a=>page.locator('[data-a="'+a+'"]:visible').first()
  async function act(...names){
   for(const name of names)if(mobile)await target(name).tap()
   else await target(name).click()
  }
  async function shot(name){
   await page.waitForTimeout(600)
   const view=await page.evaluate(()=>{
    const buttons=Array.from(document.querySelectorAll('main.construction button')).filter(b=>b.getClientRects().length)
    const overflow=buttons.filter(el=>{
     const rect=el.getBoundingClientRect()
     return rect.left<-.5||rect.right>innerWidth+.5||rect.height<43.8||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2
    }).map(b=>b.dataset.a)
    return {overflow,cards:Array.from(document.querySelectorAll('.ward-card'),el=>el.innerText),width:innerWidth,height:innerHeight}
   })
   await page.screenshot({path:dir+'checks/release-'+mode+'-'+name+'.jpg',type:'jpeg',quality:92})
   rows.push({mode,name,...view})
   console.log(mode,name,view.overflow)
   return view
  }
  await page.goto('http://127.0.0.1:4277/')
  await target('start').waitFor()
  assert.equal(await page.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__),false)
  await page.evaluate(checkpoint,JSON.parse(readFileSync('artifacts/p45/camp.json','utf8')))
  await page.reload()
  await act('continue','construct','site-3','build-ward','inspect','build-ward','change')
  const deck=await shot('cards')
  assert.equal(deck.cards.length,3)
  assert(deck.cards[0].includes('Hộ Thành'))
  assert(deck.cards[1].includes('36'))
  if(mobile)for(const [width,height] of [[568,320],[390,844],[844,390]]){
   await page.setViewportSize({width,height})
   await shot('resize-'+width)
  }
  await act('element-lotus')
  await shot('confirm')
  await act('attune-lotus','overview')
  const save=await page.evaluate(checkpoint)
  assert.equal(save.fortifications.sites[3].art,'lotus')
  assert.equal(save.fortifications.sites[3].level,3)
  assert.equal(save.command.spent,36)
  await page.reload()
  await page.locator('[data-lang=en]').click()
  await act('continue','construct','arts','site-3')
  const reload=await shot('reload')
  assert(reload.cards[2].includes('Select'))
  assert(reload.cards[1].includes('36'))
  await act('element-blades','attune-blades','overview','cards','next')
  await page.locator('#wave:visible').filter({hasText:/Wave 7/i}).waitFor()
  await shot('wave7')
  if(flanks){
   if(mobile){
    const c=await page.context().newCDPSession(page)
    for(const [type,x,y] of [['touchStart',260,188],['touchMove',700,114],['touchEnd',0,0]]){
     await c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
    }
   }else{
    // Start at the two aim limits to discard the mouse delta left by Next.
    await page.mouse.move(0,0)
    await page.mouse.move(0,809,{steps:3})
    await page.mouse.move(1300,809,{steps:5})
    await page.mouse.move(1300,468,{steps:3})
   }
   await shot('rank3')
   const ready=await page.evaluate(checkpoint)
   assert.equal(ready.fortifications.sites[3].art,'blades')
   assert.equal(ready.fortifications.sites[3].level,3)
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(rows.filter(row=>row.overflow.length),[])
}finally{
 writeFileSync(dir+'release.json',JSON.stringify({rows,errors},null,2))
 await browser.close()
 await server.close()
}
