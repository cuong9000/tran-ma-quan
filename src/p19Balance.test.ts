import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {type Campaign} from './campaigns'
import {campaigns,finalWave} from './pass'
import {migrate,restore,snapshot} from './save'
import {recall,summonsList} from './command'

// Timed combat simulation. The marksman can see every lane, but must
// still wait for the cannon, its magazine, range and all spell costs.
function defend(id:Campaign,commanding=false,firstSummon=0){
 const g=new Game()
 // Fixed event draw for the marksman benchmark. The separate P31 simulation varies seeds.
 g.startPass(id,3107)
 g.next(300)
 g.switchWeapon(1)
 let fired=0,lastWave=0,firstBoss=-1,peak=0,finalDamage=0
 const camps:number[]=[]
 const income:number[]=[],health:number[]=[]
 let purse=0,calls=0,calledAt=-Infinity
 const stats:number[]=[]
 const priority=(e:Enemy)=>e.z+(e.id==='abyss_ward'?220:e.def.isBoss?125:0)
 for(let tick=0;tick<4800;tick++){
  if(g.state==='intermission'){
   camps.push(g.wave)
   income.push(g.gold-purse)
   health.push(g.hp)
   while(g.pendingCards){
    const pick=g.offers.find(i=>i===1||i===4||i===0)??g.offers[0]
    expect(g.pickCard(pick)).toBe(true)
   }
   g.evolve(1)
   if(commanding){
    expect(g.garrison.build(g,g.wave===3?'tower':'ward')).toBe(true)
    if(g.wave===3)expect(g.command.attune(g,'ice')).toBe(true)
    if(g.wave===6)expect(g.command.attune(g,'blades')).toBe(true)
   }
   g.train('walls')
   g.upgrade()
   while(g.hp+80<g.maxHp&&g.repair()){ /* pay for repairs with spare gold */ }
   purse=g.gold
   const saved=snapshot(g,0)
   const copy=new Game()
   copy.start(id)
   restore(copy,migrate(JSON.parse(JSON.stringify(saved)))!)
   expect(snapshot(copy,0)).toEqual(saved)
   copy.next(300)
   expect(copy.wave).toBe(g.wave+1)
   expect(copy.hp).toBe(g.hp)
   expect(copy.stats(1)).toEqual(g.stats(1))
   if(g.wave===9){
    copy.update(250)
    expect(copy.state).toBe('defeat')
   }
   g.next(300)
  }
  if(g.state!=='combat')break
  if(lastWave!==g.wave){
   if(commanding)expect(g.command.issue(g,g.wave%2?'defend':'attack')).toBe(true)
   stats.push(Math.round(g.run.seconds))
   lastWave=g.wave
  }
  const before=g.hp
  g.update(.1)
  if(g.wave===10)finalDamage+=before-g.hp
  if(g.state!=='combat'||tick<100)continue
  peak=Math.max(peak,g.enemies.length)
  const range=g.stats(1).range
  let target:Enemy|undefined
  for(const e of g.enemies){
   if(e.def.isBoss&&firstBoss<0)firstBoss=g.run.seconds
   if(!e.hidden&&Math.hypot(e.x,e.z)<range&&(!target||priority(e)>priority(target)))target=e
  }
  if(!target)continue
  if(commanding&&g.wave>=4&&!g.command.cooldown&&g.command.souls(g)>=68){
   expect(g.run.seconds-calledAt).toBeGreaterThanOrEqual(recall-1e-7)
   expect(g.command.summon(g,summonsList[(firstSummon+calls)%summonsList.length])).toBe(true)
   calledAt=g.run.seconds
   calls++
  }
  if(g.ultimate>=100)g.skill(3)
  else if(g.mana>=65)g.skill(2)
  if(g.fire(true)&&++fired%4)g.hit(target,1,target.weak)
 }
 expect(firstBoss).toBeGreaterThan(0)
 return {camps,income,health,purse,state:g.state,boss:g.bossSlain,elapsed:Math.round(g.run.seconds),bossTime:Math.round(g.run.seconds-firstBoss),peak,kills:g.kills,hp:g.hp,finalDamage,stats,calls}
}

test.each(Object.keys(campaigns) as Campaign[])('%s · P25 combined arms over ten waves',id=>{
 // The 45s cooldown outlasts several short legacy waves. Rotate the
 // opening summon across complete runs to still exercise all five allies.
 let covered=0
 while(covered<summonsList.length){
  const run=defend(id,true,covered)
  expect(run.camps).toEqual([3,6,9])
  expect(run.stats).toHaveLength(finalWave)
  expect(run.calls).toBeGreaterThanOrEqual(2)
  expect(run.state).toBe('victory')
  expect(run.hp).toBeGreaterThan(0)
  expect(run.boss||run.kills>=campaigns[id].totals[finalWave]).toBe(true)
  covered+=run.calls
 }
 expect(covered).toBeGreaterThanOrEqual(5)
},20000)

// Isolate pressure by starting fresh without purchases or survivors.
function pressure(id:Campaign,wave:number){
 const g=new Game()
 g.startPass(id,3107)
 g.wave=wave
 g.next(300)
 let first=0,peak=0
 for(let tick=0;tick<3000&&g.state==='combat';tick++){
  g.update(.1)
  if(g.hp<g.maxHp&&!first)first=Math.round(g.run.seconds)
  peak=Math.max(peak,g.enemies.filter(e=>!e.reserve&&!e.launch).length)
 }
 expect(g.state).toBe('defeat')
 return {first,peak,fall:Math.round(g.run.seconds)}
}

test.each(Object.keys(campaigns) as Campaign[])('%s · ten waves, camp upgrades, retry and final boss',id=>{
 const start=pressure(id,1),end=pressure(id,finalWave)
 const marksman=defend(id)
 console.log(JSON.stringify({id,start,end,marksman}))
 expect(marksman.state).toBe('victory')
 expect(marksman.camps).toEqual([3,6,9])
 // This loadout can pay for repairs and still has a budget constraint.
 expect(marksman.income[0]).toBeGreaterThanOrEqual(500)
 expect(marksman.income[0]).toBeLessThanOrEqual(700)
 expect(marksman.purse).toBeLessThan(1000)
 expect(marksman.hp).toBeGreaterThan(0)
 expect(marksman.boss||marksman.kills>=campaigns[id].totals[finalWave]).toBe(true)
 expect(marksman.stats).toHaveLength(finalWave)
 expect(marksman.bossTime).toBeGreaterThan(10)
 expect(start.fall).toBeGreaterThan(end.fall)
 expect(end.fall).toBeGreaterThanOrEqual(35)
 expect(end.fall).toBeLessThanOrEqual(60)
},15000)

test('only the phoenix volley inherits the final boss power in a ten-wave campaign',()=>{
 const g=new Game()
 g.startPass('heaven')
 g.wave=finalWave
 g.next()
 const damage=new Map<string,number>()
 g.onThreat=(kind,source)=>{
  if(kind!=='launch')return
  const blade=g.enemies.at(-1)!
  expect(blade.id).toBe('sky_blade')
  damage.set(source.id,blade.def.fortressDamage)
 }
 g.update(35)
 expect(damage.get('sky_phoenix')).toBe(12)
 expect(damage.get('sword_circle')).toBe(10)
})
