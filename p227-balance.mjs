// A controlled sensitivity test. Every profile makes the same purchases and
// prioritises the same targets. Vary misses, not the damage of a landed hit.
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const baseline=process.argv.includes('--baseline')
const modules=['assault.ts','game.ts','regionalAssault.ts','balance.json']
const server=await createServer({
 configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},
 plugins:baseline?[{name:'previous-encounters',enforce:'pre',load(id){
  const name=modules.find(file=>id.endsWith('/src/'+file))
  if(name)return execFileSync('git',['show','9dab2c8:src/'+name],{encoding:'utf8'})
 }}]:[]
})
try{
 const {Game}=await server.ssrLoadModule('/src/game.ts')
 const {campaigns}=await server.ssrLoadModule('/src/pass.ts')
 const rows=[]
 function run(zone,missEvery){
  const g=new Game(),camps=[],waves=[],events=[]
  g.onRitual=(e,kind)=>events.push([kind,e.phase,Math.round(g.run.seconds*10)/10])
  g.startPass(zone)
  g.next(300)
  g.switchWeapon(1)
  const score=e=>e.z+(e.id==='abyss_ward'?220:e.def.isBoss?125:0)
  let shots=0,hits=0,damage=0,peak=0,lastKill=0,drought=0
  for(let tick=0;tick<4800;tick++){
   if(g.state==='intermission'){
    while(g.pendingCards)assert.ok(g.pickCard(g.offers.find(i=>[1,4,0].includes(i))??g.offers[0]))
    const arrival=g.hp
    g.evolve(1);g.train('walls');g.upgrade()
    while(g.hp+80<g.maxHp&&g.repair()){}
    camps.push({wave:g.wave,arrival,hp:g.hp,gold:g.gold})
    g.next(300)
   }
   if(g.state!=='combat')break
   if(waves.length<g.wave)waves.push(+g.run.seconds.toFixed(1))
   const hp=g.hp,kills=g.kills
   g.update(.1)
   if(g.wave===10)damage+=hp-g.hp
   peak=Math.max(peak,g.enemies.length)
   if(g.state==='combat'&&tick>=100){
    let target
    const range=g.stats(1).range
    for(const e of g.enemies)if(!e.hidden&&Math.hypot(e.x,e.z)<range&&(!target||score(e)>score(target)))target=e
    if(target){
     if(g.ultimate>=100)g.skill(3)
     else if(g.mana>=65)g.skill(2)
     if(g.fire(true)&&++shots%missEvery){hits++;g.hit(target,1,target.weak)}
    }
   }
   if(kills!==g.kills){
    if(lastKill)drought=Math.max(drought,g.run.seconds-lastKill)
    lastKill=g.run.seconds
   }
  }
  const seconds=+g.run.seconds.toFixed(1)
  const result={zone,missEvery,shots,hits,wave:g.wave,state:g.state,seconds,peak,waves,camps,events,
   bossSeconds:waves[9]===undefined?0:+(seconds-waves[9]).toFixed(1),damage,hp:g.hp,kills:g.kills,
   longestKillGap:+drought.toFixed(1),boss:g.bossSlain,reactions:g.elements.hits}
  console.log(zone,missEvery,g.state,g.wave,seconds,result.bossSeconds,g.hp,damage,g.bossSlain?'boss':g.state==='victory'?'quota':'-')
  return result
 }
 for(const zone of Object.keys(campaigns))for(const freq of [5,4,3,2])rows.push(run(zone,freq))
 const dir='artifacts/p22/tuning'
 mkdirSync(dir,{recursive:true})
 writeFileSync(dir+'/balance-'+(baseline?'before':'after')+'.json',JSON.stringify(rows,null,2)+'\n')
 for(const row of rows){
  assert.ok(['defeat','victory'].includes(row.state))
  if(row.missEvery>=4){
   assert.equal(row.state,'victory',row.zone)
   assert.deepEqual(row.camps.map(c=>c.wave),[3,6,9])
  }
 }
}finally{await server.close()}
