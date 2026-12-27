// Check the encoded WebM files with the browser decoder, independent of the game.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'

const p21=process.argv.includes('--p21')
const dir=p21?'artifacts/p21/':'artifacts/p19/'
const motion=p21?['motion/phoenix']:['motion/landing','motion/thuyen-chim','motion/do-bo','motion/cung-thu']
const files=[...motion,
 'regions/coast','mountain/victory','regions/grove','regions/heaven','regions/abyss']
const browser=await chromium.launch({channel:'chrome'})
const results=[]
try{
 const page=await browser.newPage()
 for(const name of files){
  const file=readFileSync(dir+name+'.webm')
  const result=await page.evaluate(async base64=>{
   const video=document.createElement('video')
   video.muted=true
   video.src='data:video/webm;base64,'+base64
   const done=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Timed out decoding video')),20000)
    video.onended=()=>{clearTimeout(timer);resolve()}
    video.onerror=()=>{clearTimeout(timer);reject(Error(video.error.message))}
   })
   video.playbackRate=3
   await video.play()
   await done
   return {duration:+video.currentTime.toFixed(2),width:video.videoWidth,height:video.videoHeight,
    frames:video.getVideoPlaybackQuality().totalVideoFrames}
  },file.toString('base64'))
  results.push({name,...result})
  console.log(name,result.duration,result.frames)
  assert.ok(result.frames>=30&&result.duration>(name==='motion/phoenix'?4:6)&&result.duration<30&&result.width>=900)
 }
}finally{
 writeFileSync(dir+'playback.json',JSON.stringify(results,null,2)+'\n')
 await browser.close()
}
