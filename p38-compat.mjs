// Run the historical save/load code in memory. Never switch branches or touch player storage.
import {build} from 'vite'
import {execFileSync} from 'node:child_process'
import {relative,resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const versions={P29:'f879eb77af4fc0f6bf8f9921f0aaf0c0e6f1d3ec',P33:'55b78d6df883e4f2d24e324686d08080e567fff9'}
function sources(ref){
 const paths=execFileSync('git',['ls-tree','-r','--name-only',ref,'src','tran-ma-quan-spec/specs'],{encoding:'utf8'})
  .trim().split(/\r?\n/).filter(path=>/\.(ts|json)$/.test(path)&&!path.endsWith('.test.ts'))
 const raw=execFileSync('git',['cat-file','--batch'],{input:paths.map(path=>ref+':'+path+'\n').join(''),maxBuffer:12*1024*1024})
 let start=0
 return new Map(paths.map(path=>{
  const end=raw.indexOf(10,start)
  const size=Number(raw.toString('utf8',start,end).split(' ')[2])
  assert.ok(Number.isSafeInteger(size),path)
  start=end+1+size+1
  return [path,raw.toString('utf8',end+1,start-1)]
 }))
}
async function rules(ref){
 const files=ref?sources(ref):null
 const virtual='p38-save-entry.ts'
 const result=await build({configFile:false,logLevel:'error',plugins:[{name:'save-source',enforce:'pre',
  resolveId(id){
   if(id.endsWith(virtual))return '\0'+virtual
  },
  load(id){
   if(id==='\0'+virtual)return "export {Game} from '/src/game.ts';export {snapshot,migrate,restore} from '/src/save.ts';export {campaigns} from '/src/pass.ts'"
   if(!files)return
   const path=relative(resolve('.'),id).replaceAll('\\','/')
   if(!/^(src|tran-ma-quan-spec)\//.test(path))return
   if(!files.has(path))throw Error('File not in '+ref+': '+path)
   return files.get(path)
  }
 }],build:{ssr:virtual,write:false,minify:false,copyPublicDir:false,target:'es2022'}})
 const chunks=result.output.filter(o=>o.type==='chunk')
 assert.equal(chunks.length,1)
 return import('data:text/javascript;base64,'+Buffer.from(chunks[0].code).toString('base64'))
}
const current=await rules(),cases=[]
const reload=(code,zone,data)=>{
 const g=new code.Game()
 g.start(zone)
 const parsed=code.migrate(JSON.parse(JSON.stringify(data)))
 assert.ok(parsed)
 const earned=code.restore(g,parsed)
 return {g,data:code.snapshot(g,earned)}
}
const fields=['wave','hp','level','gold','gems','mana','weapon','tiers','ranks','picked','cooldowns','training','ultimate','earned','kills','run','fortifications','campaign','challenge']
for(const [name,ref] of Object.entries(versions)){
 const old=await rules(ref)
 for(const zone of Object.keys(old.campaigns))for(const wave of [3,6,9])for(const age of [5,12]){
  const g=new old.Game()
  g.startPass(zone,38)
  g.wave=wave;g.kills=old.campaigns[zone].totals[wave]
  g.state='combat';g.musterLeft=0;g.run.seconds=wave*60-age
  g.hp=701;g.gold=347;g.gems=18;g.mana=72;g.weapon=1;g.tiers=[2,3,1]
  g.garrison.tower=1;g.cooldowns=[7,3,24,12]
  assert.ok(g.command.summon(g,'dragon'))
  g.run.seconds+=age
  g.command.update(g,age,()=>{})
  g.state='intermission'
  const prior=old.snapshot(g,47)
  const a=reload(current,zone,prior)
  const b=reload(current,zone,a.data)
  const back=reload(old,zone,b.data)
  for(const x of [a,b,back]){
   for(const key of fields)if(key in prior)assert.deepEqual(x.data[key],prior[key],key)
   assert.equal(x.g.command.cooldown,16-age)
   const s=x.g.command.active
   assert.equal(s?s.duration-s.age:0,Math.max(0,10-age))
   assert.equal(x.g.command.souls(x.g),g.command.souls(g))
  }
  cases.push({from:name,zone,wave,age,active:!!b.g.command.active,cooldown:b.g.command.cooldown,back:true})
 }
 console.log(name,cases.filter(x=>x.from===name).length,'round trips')
}
mkdirSync('artifacts/p38',{recursive:true})
writeFileSync('artifacts/p38/compat.json',JSON.stringify({versions,fields,cases},null,2)+'\n')
