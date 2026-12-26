// Run with pixelfx 5294518ce7c72e48b6100a744596e0acf57f2826 checked out beside this repo.
// Only the baked atlas and license are shipped. Atlas slots are shared by all five regions.
import {renderFrames,loadEffect} from '../pixelfx/tools/lib/fxlib.mjs'
import {copyFile} from 'node:fs/promises'
import sharp from 'sharp'

const size=96,cols=8,tiles=[]
for(const [id,count,begin,end] of [
 ['arcane/spell-charge',24,0,48],
 ['melee/sword-slash',16,0,18],
 ['arcane/mana-burst',24,8,49],
]){
 const {w,h,frames}=renderFrames(await loadEffect(id),{actor:false})
 for(let i=0;i<count;i++){
  const frame=frames[Math.floor(begin+(end-begin)*i/count)]
  const input=await sharp(Buffer.from(frame.clear),{raw:{width:w,height:h,channels:4}})
   .resize(size-4,size-4,{fit:'fill'}).png().toBuffer()
  tiles.push({input,left:2+tiles.length%cols*size,top:2+Math.floor(tiles.length/cols)*size})
 }
}
await sharp({create:{width:size*cols,height:size*cols,channels:4,background:'#00000000'}})
 .composite(tiles).webp({lossless:true}).toFile('public/spirit.webp')
await copyFile('../pixelfx/LICENSE','public/pixelfx-LICENSE.txt')
