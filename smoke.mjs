import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [false,true]){
const p=await browser.newPage({viewport:{width:mobile?812:960,height:mobile?375:540},hasTouch:mobile,isMobile:mobile})
p.setDefaultTimeout(8000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text()+' '+m.location().url)})
await p.goto('http://127.0.0.1:5190')
const click=a=>p.locator('[data-a="'+a+'"]').first()[mobile?'tap':'click']()
await p.waitForSelector('[data-a=start]')
if(!mobile)await p.screenshot({path:'menu.png'})
await click('start');await click('classic');await click('next')
await p.waitForSelector('#ammo:not(:empty)')
if(mobile)await click('fire')
else {await p.mouse.down();await p.mouse.up()}
await p.waitForTimeout(650)
console.log(await p.locator('#hud').innerText(),errors)
await p.screenshot({path:mobile?'touch.png':'battle.png'})
assert.match(await p.locator('#ammo').innerText(),/29/)
assert.match(await p.locator('#hit').textContent(),/18/)
if(mobile)await click('pause')
else await p.keyboard.press('Escape')
await p.waitForSelector('[data-a=resume]')
await click('resume')
await p.reload()
await p.waitForSelector('[data-a=continue]')
assert.deepEqual(errors,[])
await p.close()
}
}finally{await browser.close()}
