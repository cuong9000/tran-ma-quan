// node p45-qa.mjs (with Vite running), then node p45-qa.mjs --release after the build.
// The static bundle starts from a camp written through the development UI.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const release=process.argv.includes('--release'),quick=process.argv.includes('--quick')
const dest='artifacts/p45/',dir=release||quick?dest+'checks/':dest
mkdirSync(dir,{recursive:true})
const server=release?await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4277,strictPort:true,open:false}}):null
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const rows=[],errors=[]
const checkpoint=data=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('hai-long-quan',1)
 open.onerror=()=>reject(open.error)
 open.onsuccess=()=>{
  const db=open.result,tx=db.transaction('campaign',data?'readwrite':'readonly')
  const store=tx.objectStore('campaign'),key='coast-unified',req=data?store.put(data,key):store.get(key)
  tx.oncomplete=()=>{db.close();resolve(req.result)}
  tx.onabort=()=>reject(tx.error)
 }
})
try{
 for(const [mode,width,height] of [['desktop',1440,810],['mobile',844,390]]){
  const mobile=mode==='mobile'
  const page=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,500));console.log(errors.at(-1))}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await page.routeWebSocket('**/*',()=>{})
  page.setDefaultTimeout(12500)
  await page.addInitScript(q=>localStorage.setItem('tmqSettings',JSON.stringify({quality:q,muted:true})),mobile?0:1)
  await page.goto('http://127.0.0.1:'+(release?4277:5173)+'/')
  const action=async name=>{
   const target=page.locator('[data-a="'+name+'"]:visible').first()
   if(mobile)await target.tap()
   else await target.click()
  }
  const shot=async name=>{
   if(await page.locator('.fort-pin').count())await page.locator('.fort-pin').first().waitFor({state:'visible'})
   await page.waitForTimeout(560)
   const item=await page.evaluate(()=>{
    const diag=window.__THREE_GAME_DIAGNOSTICS__,problem=[]
    const visible=[...document.querySelectorAll('main.construction button, .fort-bank, .wing, .fort-title')].filter(b=>b.getClientRects().length)
    const vi=/[àáâãèéêìíòóôõùúýăđĩũơưạ-ỹ]/iu
    for(const el of visible){
     const r=el.getBoundingClientRect()
     // Title flourishes protrude intentionally. Check the text itself against the plaque.
     const overflow=el.matches('.fort-title')?[...el.children].some(n=>n.getBoundingClientRect().width>el.clientWidth):el.scrollWidth>el.clientWidth+2
     if(overflow||r.left<-.5||r.right>innerWidth+.5||r.height<43.8&&el.tagName==='BUTTON')
      problem.push([el.dataset.a??el.className,'size',el.clientWidth,el.scrollWidth,r.height])
     if(el.matches('.wing,.fort-pin,.fort-title'))for(const btn of visible){
      if(!btn.matches('.fort-nav button,.return,.fort-bank'))continue
      const other=btn.getBoundingClientRect()
      if(r.left<other.right&&r.right>other.left&&r.top<other.bottom&&r.bottom>other.top)problem.push([el.textContent,btn.textContent,'overlap'])
     }
    }
    const sheet=document.querySelector('.fort-panel')
    const foreign=[]
    if(document.documentElement.lang==='en')for(const node of document.querySelectorAll('main.construction *')){
     for(const str of [node.title,node.getAttribute('aria-label'),...Array.from(node.childNodes,n=>n.nodeType===3?n.textContent:'')])if(str&&vi.test(str))foreign.push(str)
    }
    return {renderer:diag?.renderer,orders:diag?.defence.orders,scroll:sheet?sheet.scrollHeight-sheet.clientHeight:0,foreign,problem}
   })
   rows.push({mode,name,...item})
   if(item.problem.length||item.foreign.length||item.scroll>1)console.log(mode,name,item.scroll,item.foreign,item.problem)
   await page.screenshot({path:dir+mode+'-'+name+'.jpg',quality:92})
  }
  await page.locator('[data-a=start]:visible').first().waitFor()
  if(release){
   assert.equal(await page.evaluate(()=>!!window.__THREE_GAME_TEST_HOOKS__),false)
   await page.evaluate(checkpoint,JSON.parse(readFileSync(dest+'camp.json','utf8')))
   await page.reload()
   await action('continue')
   await action('construct')
  }else{
   await page.evaluate(async()=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone:'coast',wave:6,seconds:5,age:5,trial:true,camp:true})
   })
   await action('construct')
   await shot('empty')
   if(mobile)await action('site-0')
   else await page.keyboard.press('1')
   await action('build-tower')
   await action('overview')
   await action('site-3')
   await action('choose-ward')
   await shot('ward')
   await action('build-ward')
   await action('overview')
   const saved=await page.evaluate(checkpoint)
   assert.equal(saved.fortifications.sites[3].art,'ward')
   if(!mobile&&!quick)writeFileSync(dest+'camp.json',JSON.stringify(saved,null,2))
  }
  await shot('overview')
  await action('site-0')
  await shot('upgrade')
  await action('inspect')
  await action('inspect')
  await action('build-tower')
  await action('change')
  await action('element-thunder')
  await shot('magic')
  await action('attune-thunder')
  await action('overview')
  await action('construct')
  await action('site-2')
  await action('build-tower')
  await action('change')
  await action('element-thunder')
  await action('attune-thunder')
  const saved=await page.evaluate(checkpoint)
  assert.equal(saved.command.spent,32)
  assert.deepEqual(saved.fortifications.sites.map(s=>s&&s.art),['thunder',null,'thunder','ward'])
  assert.equal(saved.fortifications.sites[0].level,2)
  await page.reload()
  await page.locator('[data-lang=en]').click()
  await action('continue')
  await action('construct')
  await shot('reload')
  await action('site-0')
  assert.equal(await page.locator('.fort-panel .seal').isDisabled(),true)
  await shot('spent')
  await action('change')
  await shot('english')
  if(mobile){
   for(const [x,y,key] of [[568,320,'compact'],[390,844,'portrait']]){
    await page.setViewportSize({width:x,height:y})
    await shot(key+'-magic')
    await action('detail')
    await shot(key+'-upgrade')
    await action('overview')
    await shot(key)
    await action('site-0')
    await action('change')
   }
   await page.setViewportSize({width,height})
  }
  await action('overview')
  await action('cards')
  await action('next')
  await page.locator('#wave:visible').filter({hasText:/Wave 7/i}).waitFor()
  await shot('combat')
  if(!release&&!quick){
   for(const zone of ['grove','abyss','heaven','mountain']){
    await page.evaluate(async zone=>{
     const h=window.__THREE_GAME_TEST_HOOKS__
     h.setPausedForScreenshot(true)
     await h.p24Scene({zone,wave:9,seconds:5,age:5,trial:true,camp:true})
    },zone)
    await action('construct')
    for(let j=0;j<4;j++){
     await action('site-'+j)
     await action('build-tower')
     await action('overview')
    }
    await shot(zone)
   }
  }
  console.log(mode,'verified independent sites, preview, shared unlock, camp reload and wave 7')
  await page.close()
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(rows.filter(r=>r.problem.length||r.foreign.length).map(r=>r.name),[])
}finally{
 writeFileSync((quick?dir:dest)+(release?'release':'qa')+'.json',JSON.stringify({errors,rows},null,2))
 await b.close()
 await server?.close()
}
