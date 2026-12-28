// Paired encounters and supported campaign runs. Omit --before on the tuned game.
import {battle,coreBundle} from './p31-sim.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const core=await import('data:text/javascript;base64,'+Buffer.from(await coreBundle()).toString('base64'))
const dir='artifacts/p40',version=process.argv.includes('--before')?'before':'after'
const zones=['mountain','coast','grove','heaven','abyss']
const ids=Object.keys(core.summons),modes=['normal','nightmare','calamity']
const round=x=>Math.round(x*100)/100
const save=(key,rows)=>writeFileSync(dir+'/'+key+'-'+version+'.json',JSON.stringify(rows,null,1)+'\n')
mkdirSync(dir,{recursive:true})
function drill(zone,mode,seed,id,order){
 const g=new core.Game()
 g.startCampaign(zone,seed,mode)
 g.wave=6;g.kills=200;g.garrison.tower=1;g.next(400)
 g.update(zone==='coast'?16:10)
 const c=g.command
 const lock=()=>c.candidate(g,e=>e.x**2+e.z**2-(e.def.isBoss?1e6:0))
 const target=order==='focus'?lock():undefined
 assert.ok(c.issue(g,order,target))
 if(id)assert.ok(c.summon(g,id))
 const s=c.active,start=g.hp,initial=g.kills
 // On wave 6 the ward is absent. Only the guardian deals damage in
 // command.update. Count actual HP loss after defense and overkill.
 let damage=0,kills=0
 const update=c.update.bind(c)
 c.update=(game,dt)=>update(game,dt,(_,e,power)=>{
  const n=g.kills
  damage+=g.damage(e,power)
  kills+=g.kills-n
 })
 for(let i=0;i<900&&g.state==='combat';i++){
  if(i%15===0&&order==='focus'&&c.active&&c.order!=='focus'){
   const e=lock()
   if(e)c.issue(g,order,e)
  }
  g.update(1/30)
 }
 assert.ok(!s||s.hp>=0&&s.age<=30.01&&s.strikes>0)
 return {zone,mode,seed,id,order,age:round(s?.age??0),end:c.active?g.state:s?(s.hp?'expired':'fallen'):'none',
  skill:s?.skillAt>=0,hp:s?.hp??0,damage,kills,wallLoss:start-g.hp,allKills:g.kills-initial,state:g.state}
}
const rows=[]
for(const mode of modes)for(const seed of [39,73,127])for(const zone of zones){
 rows.push(drill(zone,mode,seed,null,'defend'))
 for(const id of ids)for(const order of ['attack','defend','focus'])rows.push(drill(zone,mode,seed,id,order))
}
save('drills',rows)
for(const id of ids){
 const a=rows.filter(r=>r.id===id)
 const avg=k=>round(a.reduce((sum,r)=>sum+r[k],0)/a.length)
 console.log(id,a.length,avg('age'),a.filter(r=>r.skill).length,avg('damage'),avg('wallLoss'))
}
if(!process.argv.includes('--campaign'))process.exit(0)
const campaigns=[]
for(const mode of modes)for(const seed of [39,73])for(const zone of zones){
 for(const id of [null,...ids]){
  const casts=[]
  let last
  const result=battle(core,{zone,profile:'commander',seed,mode},{paced:true,secondsLimit:1200,guardian:id,observe(g){
   const s=g.command.active
   if(s&&s!==last){
    assert.equal(s.id,id)
    casts.push({at:round(g.run.seconds-s.age),wave:g.wave})
   }
   if(last)Object.assign(casts.at(-1),{age:round(last.age),skill:last.skillAt>=0,hp:last.hp})
   last=s
  }})
  assert.notEqual(result.outcome,'timeout')
  const {outcome,wave,seconds,hp,kills,shots,hits}=result
  campaigns.push({zone,mode,seed,id,outcome,wave,seconds,hp,kills,shots,hits,casts})
 }
 console.log(mode,seed,zone,campaigns.length)
 save('campaigns',campaigns)
}
