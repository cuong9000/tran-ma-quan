// Standalone P45 demo, opened in a new browser context with campaign writes disabled.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p45/'
mkdirSync(dir+'checks',{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const viewport={width:1280,height:720}
 const page=await browser.newPage({viewport,recordVideo:{dir:dir+'checks',size:viewport}})
 await page.routeWebSocket('**/*',()=>{})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const video=page.video()
 await page.addInitScript(()=>localStorage.setItem('tmqSettings',JSON.stringify({quality:1,muted:true})))
 await page.goto('http://127.0.0.1:5173/?preview=defenses')
 page.setDefaultTimeout(9500)
 await page.locator('.fort-pin').first().waitFor()
 const act=async (a,ms=900)=>{
  await page.locator('[data-a="'+a+'"]:visible').first().click()
  await page.waitForTimeout(ms)
 }
 const shot=async name=>page.screenshot({path:dir+'checks/'+name+'.jpg',quality:92})
 await page.waitForTimeout(1100)
 const start=await shot('demo')
 assert.equal(await page.locator('.fort-bank').innerText().then(s=>s.includes('84')),true)
 await page.waitForTimeout(450)
 assert.ok(!start.equals(await shot('moving')))
 await act('site-0',1050)
 await act('inspect',750)
 await act('inspect',500)
 await act('build-tower',1150)
 await act('change',640)
 await act('element-ice',860)
 await act('attune-ice',590)
 await act('overview',820)
 await act('construct',270)
 await act('site-2',950)
 await shot('inner')
 await act('choose-ward',800)
 await act('build-ward',750)
 await act('change',600)
 await act('element-lotus',780)
 await act('attune-lotus',520)
 await act('overview',880)
 await act('construct',1050)
 await shot('demo-placed')
 assert.deepEqual(await page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.defence.sites.map(s=>s?.art??null)),['ice',null,'lotus','ward'])
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForTimeout(600)
 const still=await shot('quiet')
 await page.waitForTimeout(550)
 assert.ok(still.equals(await shot('quiet-again')),'quiet frame mismatch')
 assert.deepEqual(errors,[])
 await page.close()
 await video.saveAs(dir+'fortifications.webm')
 console.log('P45 preview, motion, construction, attunement and reduced motion passed.')
}finally{await browser.close()}
