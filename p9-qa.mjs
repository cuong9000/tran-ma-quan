import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p9.json')).runId
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const server=await preview({preview:{host:'127.0.0.1',port:5196,strictPort:true}})
const report={passed:[],errors:[]}
try{
 for(const touch of [false,true]){
  const p=await browser.newPage({isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:664}:{width:1280,height:720}})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  const press=a=>p.locator('[data-a="'+a+'"]:visible').first()[touch?'tap':'click']()
  for(const k of ['f','g']){
   await p.goto('http://127.0.0.1:5196/')
   await press(k==='g'?'continue':'start')
   if(k==='f')await press('classic')
   await press('next')
   await p.waitForSelector('#hud:visible')
   await p.waitForTimeout(2850)
   if(touch)await press(k)
   else await p.keyboard.press(k)
   await p.waitForSelector('[data-a='+k+'] span:not(:empty)')
   await p.waitForSelector('#combo:visible',{timeout:7000})
   const combo=await p.locator('#combo').innerText()
   const mana=Number(await p.locator('#mana').getAttribute('aria-valuenow'))
   assert.ok(mana<(k==='f'?48:33))
   if(touch)await press('pause')
   else await p.keyboard.press('Escape')
   await press('resume')
   report.passed.push({touch,k,mana,combo})
   console.log('PASS',touch,k,mana,combo)
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await server.close();await browser.close()
}
