// node p34-sim.mjs --zone all --profiles regular,commander --mode normal --runs 2 --seed 34 --name timing
// Reuse the P31/P32 aiming, spell, purchase and command policies without running its batch launcher.
import {battle,coreBundle} from './p31-sim.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const {values:args}=parseArgs({options:Object.fromEntries(
 ['zone','profiles','mode','runs','seed','name'].map(k=>[k,{type:'string'}]))})
function select(key,allowed,fallback='all'){
 const s=args[key]??fallback
 if(s==='all')return allowed
 const items=s.split(',')
 assert.ok(items.every(x=>allowed.includes(x)),key+' must be all or a comma-separated subset of '+allowed)
 return [...new Set(items)]
}
const zones=select('zone',['mountain','coast','grove','heaven','abyss'])
const profiles=select('profiles',['beginner','regular','artillery','commander'],'regular')
const modes=select('mode',['normal','nightmare','calamity'],'normal')
const runs=Number(args.runs??1),seed=Number(args.seed??34),name=args.name??'quick'
assert.ok(/^[a-z0-9_-]+$/i.test(name),'Invalid report name')
assert.ok(Number.isSafeInteger(runs)&&runs>0&&Number.isSafeInteger(seed)&&seed>0&&seed+runs-1<=0xffffffff,'Invalid runs or seed')
const limit=1100
const round=x=>Math.round(x*100)/100
const code=await coreBundle()
const key=createHash('sha256').update(code).update(readFileSync(new URL('./p31-sim.mjs',import.meta.url))).digest('hex').slice(0,20)
const core=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))

function simulate(id){
 let start=0,prior=0,active
 const waves=[]
 function snapshot(g){
  active.totalKills=g.kills
  active.kills=g.kills-prior
  active.hp=g.hp
  active.gold=g.gold
  active.gems=g.gems
  active.seconds=round(g.run.seconds-start)
  active.state=g.state
 }
 const observe=g=>{
  assert.ok(g.battle)
  if(active?.wave!==g.wave){
   if(active){
    assert.equal(g.wave,active.wave+1)
    // Attribute the threshold-crossing kill to the outgoing wave. Leave camp snapshots pre-purchase.
    if(active.state!=='intermission')snapshot(g)
    prior=active.totalKills
   }
   start=g.run.seconds
   active={wave:g.wave,rounds:0}
   waves.push(active)
  }
  active.rounds=Math.max(active.rounds,g.battle?.round??0)
  snapshot(g)
 }
 const result=battle(core,id,{paced:true,observe,secondsLimit:limit})
 if(result.outcome==='quota')result.outcome='defended'
 return {...result,gold:active.gold,gems:active.gems,waves}
}
const rows=[]
for(const mode of modes)for(const zone of zones)for(const profile of profiles)for(let n=0;n<runs;n++){
 const id={zone,mode,profile,seed:seed+n}
 try{
  const r=simulate(id)
  rows.push(r)
  console.log(zone,profile,mode,id.seed,r.outcome,r.seconds+'s',r.hp+'hp',r.kills+'k',r.gold+'g',r.waves.map(w=>Math.round(w.seconds)).join('/'))
  if(r.outcome==='timeout')process.exitCode=1
 }catch(e){
  const error=String(e.stack??e).replace(/data:text\/javascript;base64,[\w+/=]+/g,'p34-bot')
  rows.push({...id,outcome:'error',error})
  console.error(id,error.slice(0,900))
  process.exitCode=1
 }
}
const times=rows.filter(r=>['quota','boss','defended'].includes(r.outcome)).map(r=>r.seconds).sort((a,b)=>a-b)
const wins=times.length
const summary={runs:rows.length,wins,medianWinSeconds:wins?round((times[(wins-1)>>1]+times[wins>>1])/2):null,
 inTarget:times.filter(t=>t>=600&&t<=720).length,losses:rows.filter(r=>r.outcome==='loss').length}
const file='artifacts/p34/sim-'+name+'.json'
mkdirSync('artifacts/p34',{recursive:true})
writeFileSync(file,JSON.stringify({key,limit,summary,rows},null,2)+'\n')
console.log(file,JSON.stringify(summary))
