import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const dir='artifacts/p40',errors=[]
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:840}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+dir+'/index.html')
 const view=p.locator('canvas')
 await view.waitFor({timeout:5000})
 await p.waitForTimeout(750)
 await p.screenshot({path:dir+'/gallery.png'})
 const a=await view.screenshot()
 await p.locator('#angles button').last().click()
 assert.ok(!a.equals(await view.screenshot()))
 const box=await view.boundingBox()
 await p.mouse.move(box.x+90,box.y+130)
 await p.mouse.down()
 await p.mouse.move(box.x+180,box.y+150,{steps:8})
 await p.mouse.up()
 assert.equal(await p.locator('#angles button[aria-pressed=true]').count(),0)
 for(const btn of await p.locator('#compareBtns button,#zones button').all()){
  await btn.click()
  assert.equal(await btn.getAttribute('aria-pressed'),'true')
  await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
 }
 await p.setViewportSize({width:390,height:844})
 await p.locator('#angles button').first().click()
 await p.evaluate(()=>scrollTo(0,0))
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.screenshot({path:dir+'/gallery-mobile.png'})
 assert.deepEqual(errors,[])
 writeFileSync(dir+'/gallery.json',JSON.stringify({angles:true,drag:true,zones:5,errors},null,2)+'\n')
}finally{await b.close()}
