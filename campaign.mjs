// Playwright-only acceleration. No test hooks in the shipped app.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/src/main.ts*',async route=>{
 const r=await route.fetch()
 await route.fulfill({response:r,body:(await r.text())+'\nwindow.sim=game;'})
 })
 await page.goto('http://127.0.0.1:5190')
 const click=id=>page.locator('[data-a="'+id+'"]').first().click({timeout:6000})
 await click('start')
 for(let i=1;i<=10;i++){
 await click('next')
 await page.waitForFunction(n=>window.sim.wave===n&&window.sim.state==='combat',i)
 await page.evaluate(()=>window.sim.update(6))
 await page.waitForTimeout(370)
 if([4,10].includes(i))await page.screenshot({path:'wave-'+i+'.png'})
 await page.evaluate(()=>{
 const g=window.sim
 for(let t=0;t<3000&&g.state==='combat';t++){
 const e=g.enemies.find(e=>!e.hidden)
 if(e&&g.fire())g.hit(e,0,false)
 g.update(.1)
 }
 })
 await page.waitForSelector('main:not([hidden])',{timeout:5000})
 if(i<10)await page.waitForSelector('[data-a=next]',{timeout:5000})
 if(i<10){
 if(await page.evaluate(()=>window.sim.hp<=850&&window.sim.gold>=100))await click('repair')
 if(await page.evaluate(()=>window.sim.gold>=window.sim.upgradeCost))await click('upgrade')
 }
 console.log(i,await page.locator('h2').innerText())
 }
 assert.match(await page.locator('h2').innerText(),/Đại thắng/)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
