import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/'+JSON.parse(readFileSync(process.argv[2]||'artifacts/p1.json')).runId
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({viewport:{width:960,height:540},recordVideo:{dir,size:{width:960,height:540}}})
 const p=await context.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>localStorage.tmqSettings=JSON.stringify({quality:2}))
 await p.goto('http://127.0.0.1:5190')
 await p.waitForSelector('[data-a=start]')
 await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setState('active-play'))
 const metrics={}
 for(const [name,key,delay] of [['before','',400],['ice','q',325],['bolt','e',95],['after','',1850]]){
 if(key)await p.keyboard.press(key)
 await p.waitForTimeout(delay)
 await p.screenshot({path:dir+'/'+name+'.png'})
 metrics[name]=await p.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__.renderer)
 }
 await p.keyboard.press('Escape')
 await p.click('[data-a=restart]')
 await p.waitForSelector('[data-a=next]')
 await context.close()
 await p.video().saveAs(dir+'/effects.webm')
 await p.video().delete()
 console.log(metrics,errors)
 writeFileSync(dir+'/effects.json',JSON.stringify({metrics,errors},null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
