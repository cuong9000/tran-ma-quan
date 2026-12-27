import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

// Exercise the dist entry point, menu and real inputs with no debug shortcuts.
const phase=['p32','p31','p30','p29','p25','p24'].find(name=>process.argv.includes('--'+name))
const dir=phase?'artifacts/'+phase+'/production':process.argv.includes('--p227')?'artifacts/p22/tuning/production':'artifacts/p22/production'
mkdirSync(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:4190,strictPort:true}})
const result={profiles:[],errors:[]}
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 for(const mobile of [false,true]){
  const mode=mobile?'mobile':'desktop'
  const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
  const use=id=>p.locator('[data-a="'+id+'"]:visible').first()[mobile?'tap':'click']()
  await p.goto('http://127.0.0.1:4190/')
  for(const action of ['map','region-1','start'])await use(action)
  if(phase==='p32'){
   const trial=mobile?'nightmare':'calamity'
   await use('trial-'+trial)
   assert.equal(await p.locator('.trials [aria-pressed=true]').getAttribute('data-a'),'trial-'+trial)
  }
  await use('next')
  await p.locator('#hud.unified:visible').waitFor()
  const details=await p.evaluate(()=>({
   region:document.querySelector('canvas').dataset.region,
   debug:!!(window.__THREE_GAME_TEST_HOOKS__||window.__THREE_GAME_DIAGNOSTICS__),
   reduced:matchMedia('(prefers-reduced-motion: reduce)').matches
  }))
  assert.deepEqual(details,{region:'coast',debug:false,reduced:mobile})
  for(const key of ['q','e'])await (mobile?use(key):p.keyboard.press(key))
  await p.waitForFunction(()=>document.querySelector('#target').textContent.includes('Băng Lôi'),undefined,{timeout:15000})
  const reaction=await p.locator('#target').innerText()
  if(phase==='p32'||phase==='p31'||phase==='p30'||phase==='p29'||phase==='p25'){
   if(mobile)await use('command')
   else await p.keyboard.press('c')
   await p.locator('main.command-view:visible').waitFor()
   assert.equal(await p.locator('[data-a^="summon-"]:visible').count(),5)
   await p.screenshot({path:dir+'/'+mode+'-command.png'})
   await use('order-attack')
   await p.locator('#hud.unified:visible').waitFor()
   assert.equal(await p.locator('.command-toggle span').textContent(),'Tiến công')
  }
  await p.screenshot({path:dir+'/'+mode+'.png'})
  result.profiles.push({mode,viewport,...details,reaction})
  console.log(mode,details,reaction)
  await p.close()
 }
 assert.deepEqual(result.errors,[])
}finally{
 writeFileSync(dir+'/results.json',JSON.stringify(result,null,2)+'\n')
 await browser?.close()
 await server.close()
}
