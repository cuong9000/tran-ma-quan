// Run after beach-qa.mjs and npm run build. The clip is served from the dev server.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const v=await preview({preview:{port:4190,strictPort:true,host:'127.0.0.1'}})
let b
try{
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 async function verifyClip(name){
 const clip=await b.newPage()
 await clip.goto(new URL('artifacts/beach/'+name,process.env.TMQ_URL??'http://127.0.0.1:5190/').href)
 const {framesheet,...playback}=await clip.evaluate(async name=>{
  const close=name!=='landing.webm'
  const volley=name==='broadside.webm'
  const video=document.querySelector('video')
  video.muted=true
  await video.play()
  const canvas=document.createElement('canvas')
  canvas.width=320;canvas.height=180
  const c=canvas.getContext('2d')
  const strip=document.createElement('canvas')
  strip.width=960;strip.height=810
  const frames=strip.getContext('2d')
  const checks=[]
  for(const t of (volley?[1.9,2.5,3.5,4.15,5.4,6.8]:close?[2.6,3.7,4.3,5.5,7.3,8.7]:[.5,3.6,5.5,8.7])){
   const start=performance.now()
   while(video.currentTime<t&&!video.ended&&performance.now()-start<12000)await new Promise(done=>setTimeout(done,110))
   if(video.currentTime<t)throw Error('Incomplete clip')
   c.drawImage(video,0,0,320,180)
   if(close)frames.drawImage(video,checks.length%2*480,Math.floor(checks.length/2)*270,480,270)
   const d=c.getImageData(0,0,320,180).data
   let min=255,max=0,sum=0
   for(let j=0;j<d.length;j+=4){min=Math.min(min,d[j]);max=Math.max(max,d[j]);sum+=d[j]}
   checks.push({t,min,max,sum})
  }
  return {width:video.videoWidth,height:video.videoHeight,checks,frames:video.getVideoPlaybackQuality().totalVideoFrames,
   framesheet:close?strip.toDataURL('image/png').split(',')[1]:null}
 },name)
 console.log(name,playback)
 assert.ok(playback.checks.every(e=>e.max-e.min>100))
 assert.equal(new Set(playback.checks.map(e=>e.sum)).size,playback.checks.length)
 if(framesheet)writeFileSync('artifacts/beach/'+(name==='broadside.webm'?'broadside':'gangway')+'.png',Buffer.from(framesheet,'base64'))
 await clip.close()
 return playback
 }
 const result={playback:await verifyClip('landing.webm'),close:await verifyClip('landing-close.webm'),volley:await verifyClip('broadside.webm'),profiles:[],errors:[]}
 for(const mobile of [false,true]){
  const p=await b.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile})
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())})
  const use=a=>p.locator('[data-a="'+a+'"]:visible').first()[mobile?'tap':'click']()
  await p.goto('http://127.0.0.1:4190/')
  await use('map');await use('region-1');await use('start')
  await use('2');await use('next')
  await p.locator('#hud.unified:visible').waitFor()
  await p.waitForFunction(()=>document.querySelector('#alert').innerText.includes('đổ bộ'),undefined,{timeout:48000})
  const info=await p.evaluate(()=>({region:document.querySelector('canvas').dataset.region,hasDebug:!!(window.__THREE_GAME_DIAGNOSTICS__||window.__THREE_GAME_TEST_HOOKS__),wave:document.querySelector('#wave strong').textContent,msg:document.querySelector('#alert').innerText,ammo:document.querySelector('#ammo b').innerText}))
  assert.equal(info.hasDebug,false)
  assert.equal(info.region,'coast')
  if(mobile)await use('fire')
  else{await p.mouse.down();await p.mouse.up()}
  await p.waitForTimeout(1300)
  info.after=await p.locator('#ammo b').innerText()
  assert.ok(parseInt(info.after)<parseInt(info.ammo))
  await p.waitForFunction(()=>document.querySelector('#alert').innerText.includes('Hỏa Châu'),undefined,{timeout:48000})
  info.volley=await p.locator('#alert').innerText()
  if(mobile)await use('q')
  else await p.keyboard.press('q')
  await p.waitForFunction(()=>document.querySelector('#alert').innerText.includes('bị đóng băng'))
  info.frost=await p.locator('#alert').innerText()
  result.profiles.push({mobile,...info})
  console.log(mobile,info)
  await p.close()
 }
 assert.deepEqual(result.errors,[])
 writeFileSync('artifacts/beach/production.json',JSON.stringify(result,null,2))
}finally{await b?.close();await v.close()}
