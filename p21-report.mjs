// Summarise only matching game states, and stop before generating a
// gallery if any manifest contains a previous attempt or an empty frame.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const dir='artifacts/p21/'
const read=path=>JSON.parse(readFileSync(path+'.json','utf8'))
const report={captures:0,regions:[],groups:{}}
for(const id of ['profile-before','profile-after','regions','mountain','recovery','landing','motion']){
 const manifest=read(dir+id+'/manifest')
 const qa=read(dir+id+'/'+(id.startsWith('profile')?'results':'qa'))
 assert.deepEqual(qa.errors,[])
 if(qa.runId)assert.equal(qa.runId,manifest.runId)
 for(const shot of manifest.captures){
  const row=JSON.parse(readFileSync(shot.report,'utf8'))
  assert.equal(row.runId,manifest.runId,shot.report)
  assert.equal(row.mode,shot.mode)
  assert.equal(row.state,shot.state)
  assert.ok(row.result.ok,shot.report)
  report.captures++
 }
 report.groups[id]={runId:manifest.runId,captures:manifest.captures.length}
}
const captures=[]
for(const id of ['mountain','coast','grove','heaven','abyss']){
 const camp=id==='mountain'?'mountain':'regions'
 const entry={id}
 const runs=read(dir+camp+'/qa').runs.filter(row=>(row.id??'mountain')===id)
 assert.deepEqual(runs.map(r=>r.via).sort(),['boss','quota'])
 for(const mode of ['desktop','mobile']){
  const path=camp+'/'+mode+'-'+(id==='mountain'?'king':id+'-boss')
  const [prev,now]=[20,21].map(v=>read('artifacts/p'+v+'/'+path))
  assert.equal(now.wave,10)
  assert.equal(now.phase,'combat')
  assert.equal(now.region,id)
  assert.ok(now.renderer.calls<300)
  assert.equal(now.bossId,prev.bossId)
  assert.equal(now.troops,prev.troops)
  entry[mode]={troops:now.troops,draws:[prev.renderer.calls,now.renderer.calls],
   triangles:[prev.renderer.triangles,now.renderer.triangles]}
  if(mode==='desktop')captures.push(now.screenshotPath)
 }
 report.regions.push(entry)
 console.log(id,entry)
}
writeFileSync(dir+'report.json',JSON.stringify(report,null,2)+'\n')
async function gallery(paths,file,cols){
 const grid=await Promise.all(paths.map(async(path,i)=>({
  input:await sharp(path).resize(640,360).png().toBuffer(),left:644*(i%cols),top:364*Math.floor(i/cols)
 })))
 await sharp({create:{width:cols*644-4,height:Math.ceil(grid.length/cols)*364-4,channels:3,background:'#171627'}})
  .composite(grid).jpeg({quality:91}).toFile(dir+file+'.jpg')
}
await gallery([...captures,dir+'motion/desktop-fire-grove.png'],'battles',2)
await gallery(['frost-coast','storm-abyss','fire-coast','rain-abyss'].map(id=>dir+'motion/desktop-'+id+'.png'),'spells',2)
console.log(report.captures,'captures checked')
