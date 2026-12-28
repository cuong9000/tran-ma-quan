// Test both the fixed wave-6 confrontation and current paced campaigns.
import {battle,coreBundle} from './p31-sim.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const core=await import('data:text/javascript;base64,'+Buffer.from(await coreBundle()).toString('base64'))
const zones=['mountain','coast','grove','heaven','abyss']
const duels=[],campaigns=[]
const round=n=>Math.round(n*100)/100
for(const zone of zones){
 for(const id of Object.keys(core.summons)){
  const g=new core.Game()
  g.startPass(zone,37)
  g.wave=6;g.kills=g.plan.totals[5];g.next()
  g.update(zone==='coast'?16:10)
  assert.ok(g.command.issue(g,'attack'))
  assert.ok(g.command.summon(g,id))
  const s=g.command.active
  let max=0,first=0
  for(let i=0;i<302&&g.state==='combat'&&g.command.active;i++){
   g.update(.1)
   max=Math.max(max,s.threats.length)
   if(s.hurtAt>0&&!first)first=round(s.hurtAt)
   assert.ok(s.hp>=0&&s.hp<=s.maxHp)
  }
  assert.ok(max<=(id==='turtle'?6:4))
  assert.ok(!g.command.active||g.state!=='combat')
  duels.push({zone,id,age:round(s.age),hp:s.hp,max,first,skill:round(s.skillAt),end:g.command.departure?.reason??g.state})
 }
 const calls=[]
 let prior
 const row=battle(core,{zone,profile:'commander',seed:37,mode:'normal'},{paced:true,secondsLimit:1100,observe(g){
  const s=g.command.active
  if(s&&s!==prior){
   const at=round(g.run.seconds-s.age)
   if(calls.length)assert.ok(at-calls.at(-1).at>=44.99)
   calls.push({at,id:s.id})
  }
  if(prior&&!s)calls.at(-1).end=g.command.departure?.reason
  if(s)Object.assign(calls.at(-1),{age:round(s.age),hp:s.hp,skill:s.skillAt>=0})
  prior=s
 }})
 campaigns.push({zone,outcome:row.outcome,seconds:row.seconds,hp:row.hp,calls})
 console.log(zone,row.outcome,row.seconds,calls.length)
 assert.notEqual(row.outcome,'timeout')
}
const file='artifacts/p37'
mkdirSync(file,{recursive:true})
writeFileSync(file+'/sim.json',JSON.stringify({seed:37,duels,campaigns},null,2))
for(const end of ['expired','fallen','intermission'])console.log(end,duels.filter(d=>d.end===end).length)
assert.ok(duels.some(d=>d.end==='expired')&&duels.some(d=>d.end==='fallen'))
assert.ok(Object.keys(core.summons).every(id=>duels.some(d=>d.id===id&&d.skill>=0)))
