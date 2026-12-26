// Rebuild with the same pixelfx checkout and MIT license as pack-spirit.mjs.
// Use the bright release, then the tumbling snowflakes, without the actor.
import {renderFrames,loadEffect} from '../pixelfx/tools/lib/fxlib.mjs'
import sharp from 'sharp'

const {w,h,frames}=renderFrames(await loadEffect('ice/snowflake-burst'),{actor:false})
const side=112,tiles=[]
for(let i=0;i<16;i++){
 const frame=frames[9+i*3]
 const input=await sharp(Buffer.from(frame.clear),{raw:{width:w,height:h,channels:4}})
  .resize(side-4,side-4,{fit:'contain',background:'#00000000'}).png().toBuffer()
 tiles.push({input,left:2+i%4*side,top:2+Math.floor(i/4)*side})
}
await sharp({create:{width:4*side,height:4*side,channels:4,background:'#00000000'}})
 .composite(tiles).webp({lossless:true}).toFile('public/frost.webp')
