// Same opening and same orders for each ally, no player fire.
import {coreBundle} from './p31-sim.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const core=await import('data:text/javascript;base64,'+Buffer.from(await coreBundle()).toString('base64'))
const zones=['mountain','coast','grove','heaven','abyss']
const results=[]
for(const zone of zones)for(const id of Object.keys(core.summons)){
 const g=new core.Game()
 g.startCampaign(zone,39)
 g.wave=6;g.kills=200;g.garrison.tower=1;g.next(400)
 g.update(zone==='coast'?16:10)
 g.command.issue(g,'attack')
 assert.ok(g.command.summon(g,id))
 const s=g.command.active
 const strikes=[]
 let health=0,shield=0,first=0
 for(let i=0;i<905&&g.command.active&&g.state==='combat';i++){
  g.update(1/30)
  if(!first&&s.hp<s.maxHp)first=s.age
  if(s.skillAt>=0&&!health)health=s.hp
  shield=Math.max(shield,s.shield)
  if(s.pulse===0)strikes.push({uid:s.targetUid,name:s.target,age:s.age,splashes:s.splashes?.length??0})
  assert.ok(s.hp>=0&&s.hp<=s.maxHp)
 }
 assert.ok(strikes.length>0)
 const row={zone,id,first,at:s.skillAt,health,shield,counter:s.counter?.length,end:g.command.departure?.reason??g.state,age:s.age,strikes}
 results.push(row)
 console.log(zone,id,'skill',row.at.toFixed(2),row.end,s.age.toFixed(2),strikes.length)
}
for(const id of Object.keys(core.summons))assert.ok(results.some(r=>r.id===id&&r.at>=0),id)
mkdirSync('artifacts/p39',{recursive:true})
writeFileSync('artifacts/p39/sim.json',JSON.stringify({seed:39,results},null,2)+'\n')
