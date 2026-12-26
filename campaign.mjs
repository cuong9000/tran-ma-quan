// Playwright-only acceleration. No test hooks in the shipped app.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const mountain=process.argv.includes('--son-mon')
const grove=process.argv.includes('--u-minh-coc')
const heaven=process.argv.includes('--thien-tien-dai')
const abyss=process.argv.includes('--ma-vuc')
const region=abyss?'region-4':heaven?'region-3':grove?'region-2':mountain?'region-0':'region-1'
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
 if(mountain||grove||heaven||abyss){
  await click('map')
  await click(region)
 }
 await click('start')
 await click('classic')
 assert.equal(await page.evaluate(()=>window.sim.campaign),abyss?'abyss':heaven?'heaven':grove?'grove':mountain?'mountain':'coast')
 for(let i=1;i<=10;i++){
 await click('next')
 await page.waitForFunction(n=>window.sim.wave===n&&window.sim.state==='combat',i)
 await page.evaluate(()=>window.sim.update(window.sim.musterLeft+(window.sim.mountain?11.65:6)))
 await page.waitForTimeout(370)
 if([4,10].includes(i))await page.screenshot({path:(abyss?'artifacts/p16/':heaven?'artifacts/p15/':grove?'artifacts/p14/':mountain?'son-mon-':'')+'wave-'+i+'.png'})
 await page.evaluate(useTactics=>{
 const g=window.sim
 for(let t=0;t<3000&&g.state==='combat';t++){
 if(g.abyss){
  const enemies=g.enemies.filter(e=>Math.hypot(e.x,e.y-7,e.z)<=g.stats(0).range)
  const target=enemies.find(e=>e.id==='abyss_ward')||enemies.find(e=>e.weak&&e.critical&&e.def.isBoss)||
    enemies.find(e=>e.critical)||enemies.sort((a,b)=>b.z-a.z)[0]
  if(target&&g.fire())g.hit(target,0,target.weak)
 }else if(g.heaven){
  const enemies=g.enemies.filter(e=>Math.hypot(e.x,e.y-7,e.z)<=g.stats(0).range)
  const target=enemies.find(e=>e.launch)||enemies.find(e=>e.weak&&e.blades)||
   enemies.find(e=>e.weak)||enemies.sort((a,b)=>a.attack-b.attack)[0]
  if(target&&g.fire())g.hit(target,0,target.weak)
 }else if(g.grove){
  const visible=g.enemies.filter(e=>!e.hidden&&Math.hypot(e.x,e.y-7,e.z)<=g.stats(0).range)
  const target=visible.find(e=>e.weak)||visible.find(e=>e.id==='shade')||visible.sort((a,b)=>b.z-a.z)[0]
  if(target&&g.fire())g.hit(target,0,target.weak)
 }else if(useTactics){
  const enemies=g.enemies.filter(e=>!e.hidden&&Math.hypot(e.x,e.z)<=90)
  const front=enemies.filter(e=>e.id==='vanguard').sort((a,b)=>b.z-a.z)
  const urgent=enemies.find(e=>e.launch)||enemies.find(e=>e.weak&&e.critical)
  const priority=enemies.find(e=>e.id!=='vanguard'&&!e.def.isBoss)
  const target=urgent||priority||front[0]||enemies[0]
  if(front.length>15&&front[0].z>-24&&!g.cooldowns[2]&&g.mana>=65)g.skill(2,undefined,e=>Math.hypot(e.x,e.z+23))
  if(g.ultimate>=100&&!g.cooldowns[3])g.skill(3)
  if(target&&target.hp){
   // Hit the densest part of approaching formations with the cannon.
   g.switchWeapon(1)
   if(!urgent&&front.length>4&&front[0].hp&&g.fire())g.hit(front[0],1,false)
   else{
    g.switchWeapon(0)
    if(g.fire())g.hit(target,0,target.weak)
   }
  }
 }else{
  const e=g.enemies.find(e=>!e.hidden)
  if(e&&g.fire())g.hit(e,0,false)
 }
 g.update(.1)
 }
 },mountain&&!process.argv.includes('--basic'))
 await page.waitForSelector('main:not([hidden])',{timeout:i===10?15000:5000})
 if(i<10)await page.waitForSelector('[data-a=next]',{timeout:5000})
 if(i<10){
 if(await page.evaluate(()=>window.sim.hp<=850&&window.sim.gold>=100))await click('repair')
 if(await page.evaluate(()=>window.sim.gold>=window.sim.upgradeCost))await click('upgrade')
 }
 console.log(i,await page.locator('h2').innerText(),await page.evaluate(()=>window.sim.hp),'HP')
 }
 assert.match(await page.locator('h2').innerText(),/Đại thắng/)
 if(mountain)assert.match(await page.locator('.result-banner').innerText(),/Thiết Giáp Vương/)
 if(grove)assert.match(await page.locator('.result-banner').innerText(),/Mộc Yêu Vương/)
 if(heaven)assert.match(await page.locator('.result-banner').innerText(),/Thiên Hỏa Phượng/)
 if(abyss)assert.match(await page.locator('.result-banner').innerText(),/Ma Đế/)
 await click('menu')
 await page.reload()
 await page.waitForSelector('main [data-a=start]')
 await click('map')
 assert.equal(await page.locator('.map-pin[aria-pressed=true]').getAttribute('data-a'),region)
 assert.equal(await page.locator('.stages .won').count(),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
