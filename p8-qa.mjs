import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/'+JSON.parse(readFileSync('artifacts/p8.json')).runId
mkdirSync(dir,{recursive:true})
const report={checks:[],layout:[],mix:[],errors:[]}
function pass(s){console.log('PASS',s);report.checks.push(s)}

// Observe the native graph at its output, without invoking any game internals.
function probe(){
 const nodes=new WeakMap(),events=[],playing=new Set()
 let meter,master,music,effects
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(target,...args){
  nodes.set(this,target)
  if(this instanceof DynamicsCompressorNode&&target instanceof AudioDestinationNode){
   meter=this.context.createAnalyser()
   meter.fftSize=4096
   connect.call(this,meter)
  }
  return connect.call(this,target,...args)
 }
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){
  let channel=nodes.get(nodes.get(this))
  const pan=channel instanceof StereoPannerNode?channel.pan.value:0
  if(channel instanceof StereoPannerNode)channel=nodes.get(channel)
  master=nodes.get(channel)
  if(this.loop)music=channel
  else effects=channel
  const info={seconds:+this.buffer.duration.toFixed(2),loop:this.loop,pan:+pan.toFixed(3)}
  events.push(info)
  playing.add(info)
  this.addEventListener('ended',()=>playing.delete(info))
  return start.apply(this,args)
 }
 window.listen=()=>{
  const samples=new Float32Array(4096)
  meter?.getFloatTimeDomainData(samples)
  const rms=Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length)
  const gain=n=>n?+n.gain.value.toFixed(4):null
  return {state:meter?.context.state??'locked',rms:+rms.toFixed(7),volume:gain(master),
   music:gain(music),sfx:gain(effects),loops:[...playing].filter(e=>e.loop).map(e=>e.seconds),events}
 }
}

async function controls(page,mode){
 const info=await page.evaluate(()=>{
  const panel=document.querySelector('main section')
  const nodes=[...panel.querySelectorAll('button,input,select')]
  const problems=[]
  for(const el of nodes){
   const r=el.getBoundingClientRect(),name=el.dataset.a||el.dataset.pref
   const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
   if(r.width<43.9||r.height<43.9)problems.push(name+' too small')
   if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!el.contains(hit))problems.push(name+' clipped')
  }
  if(panel.scrollWidth-panel.clientWidth>1||panel.scrollHeight-panel.clientHeight>1)problems.push('overflow')
  return {width:innerWidth,height:innerHeight,targets:nodes.length,problems}
 })
 report.layout.push({mode,...info})
 assert.deepEqual(info.problems,[],JSON.stringify(info))
}

const prod='http://127.0.0.1:5195/',dev='http://127.0.0.1:5190/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
let server
try{
 server=await preview({preview:{host:'127.0.0.1',port:5195,strictPort:true}})
 for(const touch of [false,true]){
  const mode=touch?'touch':'desktop'
  const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:664}:{width:1280,height:720}})
  await p.addInitScript(probe)
  p.setDefaultTimeout(17000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/INVALID_OPERATION|feedback loop/i.test(m.text()))report.errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  const requested=new Set()
  p.on('request',r=>{if(r.url().endsWith('.wav'))requested.add(r.url().split('/').at(-1))})
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const field=k=>p.locator('[data-pref="'+k+'"]')
  const use=a=>button(a)[touch?'tap':'click']()
  const tap=k=>field(k)[touch?'tap':'click']()
  const key=k=>touch?use(k):p.keyboard.press(k)
  const pause=()=>touch?use('pause'):p.keyboard.press('Escape')
  const fire=()=>touch?use('fire'):p.mouse.click(640,360)
  const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
  const sample=async(name,delay=130)=>{
   await p.waitForTimeout(delay)
   const {events,...stats}=await p.evaluate(()=>window.listen())
   report.mix.push({mode,name,...stats,cues:events.length})
   return stats
  }
  const loop=async seconds=>{
   await p.waitForFunction(d=>{
    const {loops,rms}=window.listen()
    return loops.length===1&&loops[0]===d&&rms>.0005
   },seconds)
   const info=await sample('loop '+seconds,700)
   assert.deepEqual(info.loops,[seconds])
   assert.equal(info.state,'running')
   assert.ok(info.rms>.0001)
  }
  const cues=()=>p.evaluate(()=>window.listen().events.filter(e=>!e.loop))
  const checkCue=async(duration,act)=>{
   const before=(await cues()).length
   await act()
   await p.waitForFunction(([from,d])=>window.listen().events.filter(e=>!e.loop).slice(from).some(e=>e.seconds===d),[before,duration])
  }
  const mute=()=>touch?tap('muted'):p.keyboard.press('m')
  const home=async()=>{await p.goto(prod);await button('settings').waitFor()}
  await home()
  assert.equal(await p.evaluate(()=>'__THREE_GAME_TEST_HOOKS__' in window),false)
  assert.equal((await sample('before input')).state,'locked')
  assert.equal(requested.size,0)
  await controls(p,'home')
  await use('listen')
  await loop(30.8)
  assert.deepEqual([...requested],['lanterns.wav'])
  await use('mute')
  assert.equal((await sample('speaker off',320)).rms,0)
  await use('listen')
  await loop(30.8)
  pass(mode+' · first gesture only, no up-front WAV requests, speaker restores the same loop')

  if(touch)await use('settings')
  else{
   await button('settings').focus()
   await p.keyboard.press('Enter')
   assert.ok(await field('volume').evaluate(el=>document.activeElement===el))
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.waitForFunction(()=>document.querySelector('[data-pref=shake]').disabled)
   assert.equal(await field('shake').isChecked(),false)
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.waitForFunction(()=>document.querySelector('[data-pref=shake]').checked)
   await p.keyboard.press('Escape')
   assert.ok(await button('settings').evaluate(el=>document.activeElement===el))
   await use('settings')
   pass('Keyboard focus and system reduced motion override, previous choice restored')
  }
  await controls(p,'settings')
  await checkCue(.89,()=>use('test-sound'))
  await mute()
  assert.equal((await sample('mute during preview',310)).rms,0)
  assert.ok(await button('test-sound').isDisabled())
  if(!touch)await shot('muted')
  await mute()
  await field('volume').fill('.73')
  await field('music').fill('0')
  await field('sfx').fill('.4')
  const musicOff=await sample('music off',380)
  assert.equal(musicOff.volume,.73)
  assert.equal(musicOff.sfx,.4)
  assert.equal(musicOff.music,0)
  assert.equal(musicOff.rms,0)
  await checkCue(.89,()=>use('test-sound'))
  await p.waitForFunction(()=>window.listen().rms>.0001)
  await field('sfx').fill('0')
  assert.ok(await button('test-sound').isDisabled())
  await field('music').fill('.6')
  await loop(30.8)
  const quiet=await sample('effects off')
  assert.equal(quiet.music,.408)
  assert.equal(quiet.sfx,0)
  await tap('shake')
  await tap('reduced')
  assert.ok(await field('shake').isDisabled())
  await mute()
  await home()
  await use('settings')
  assert.ok(await field('muted').isChecked())
  assert.equal(await field('volume').inputValue(),'0.73')
  assert.ok(await field('reduced').isChecked())
  assert.equal((await sample('persisted mute')).rms,0)
  await tap('reduced')
  assert.equal(await field('shake').isChecked(),false)
  await use('reset-settings')
  assert.ok(await field('shake').isChecked())
  await tap('reduced')
  assert.equal(await field('shake').isChecked(),false)
  await tap('reduced')
  assert.ok(await field('shake').isChecked())
  assert.equal(await field('volume').inputValue(),'0.5')
  assert.equal(await field('sfx').inputValue(),'1')
  assert.equal(await field('music').inputValue(),'0.55')
  await loop(30.8)
  pass(mode+' · independent gains, mute and preview, storage, reduced motion, reset')
  if(touch){
   for(const [width,height] of [[320,568],[360,640],[375,812],[568,320],[667,375],[812,375],[844,390],[768,1024],[390,664]]){
    await p.setViewportSize({width,height})
    if(width===320||width===667)await shot(width===320?'small-settings':'landscape-settings')
    await controls(p,'options')
   }
  }
  await use('settings')
  await use('start')
  await use('classic')
  await use('next')
  await loop(32)
  assert.ok((await cues()).some(c=>c.seconds===.96))
  await checkCue(.23,fire)
  await checkCue(.48,()=>key('r'))
  await p.waitForFunction(()=>window.listen().events.some(e=>!e.loop&&e.seconds===.24))
  await key('2');await checkCue(1.4,fire)
  await key('3');await checkCue(.45,fire)
  await checkCue(.89,()=>key('q'))
  await checkCue(1.56,()=>key('e'))
  await pause()
  await button('resume').waitFor()
  assert.equal((await sample('paused')).music,.0825)
  await use('settings')
  await controls(p,'paused options')
  assert.equal((await sample('audition in pause')).music,.374)
  await mute()
  await use('settings')
  await use('resume')
  assert.equal((await sample('resume muted',250)).rms,0)
  await pause()
  await use('settings')
  await mute()
  await use('settings')
  await use('resume')
  await loop(32)
  assert.equal(await p.evaluate(()=>window.listen().events.filter(e=>e.loop&&e.seconds===32).length),1)
  await pause();await use('restart')
  await loop(30.8)
  pass(mode+' · 3 weapons, reload start and finish, both spells, paused mix, muted resume, restart')

  if(!touch){
   await p.goto(dev+'?preview=10')
   await use('next')
   await loop(30)
   await p.waitForFunction(()=>window.listen().events.some(e=>!e.loop&&e.seconds===1),undefined,{timeout:30000})
   await p.waitForFunction(()=>window.listen().events.filter(e=>!e.loop&&e.seconds===1.4).length>=2,undefined,{timeout:30000})
   await pause();await use('menu')
   await loop(30.8)
   pass('Dragon score, warning and impact, return to the hall')
   await p.mouse.move(640,360)
   await p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setState('last-stand'))
   await p.waitForSelector('#cross.weak')
   await checkCue(1,fire)
   await p.waitForSelector('main.victory')
   assert.deepEqual((await sample('victory',850)).loops,[])
   await use('restart')
   await loop(30.8)
   await checkCue(.94,()=>p.evaluate(()=>window.__THREE_GAME_TEST_HOOKS__.setState('defeat')))
   assert.deepEqual((await sample('defeat',850)).loops,[])
   pass('End sounds and loop cleanup on both results, restart from victory')
   await p.goto(dev+'?preview=4')
   await use('next')
   await loop(32)
   const directions=(await cues()).filter(c=>[.96,1.4].includes(c.seconds))
   report.approaches=directions
   assert.ok(directions.some(c=>c.seconds===.96&&c.pan<0))
   assert.ok(directions.some(c=>c.seconds===1.4&&c.pan>0))
   pass('Mixed wave · land and sea approach on opposite sides')
   const visibility=hidden=>p.evaluate(value=>{
    if(value)Object.defineProperty(document,'hidden',{configurable:true,value:true})
    else delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
   },hidden)
   await visibility(true)
   await button('resume').waitFor()
   await p.waitForFunction(()=>window.listen().state==='suspended')
   await visibility(false)
   await use('resume')
   await loop(32)
   pass('Simulated visibility change · pauses combat, suspends audio and resumes')
   await p.route('**/lanterns.wav',r=>r.fulfill({contentType:'audio/wav',body:'invalid wave'}))
   await home()
   await use('settings')
   await p.waitForFunction(()=>document.getElementById('audio-note')?.textContent.includes('Không tải'))
   await checkCue(.89,()=>use('test-sound'))
   await use('settings');await use('continue');await use('next')
   await loop(32)
   pass('Intentionally invalid hall music · notice, preview and combat remain functional')
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 pass(report.layout.length+' layouts and no runtime errors')
}finally{
 writeFileSync(dir+'/qa.json',JSON.stringify(report,null,2))
 await server?.close()
 await browser.close()
}
