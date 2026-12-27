import {describe,expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {campAfter,campaigns,finalWave} from './pass'
import {countsForVictory,fronts} from './assault'
import {restore,snapshot,migrate} from './save'
import {regionalWave} from './regionalAssault'

const scenarios=[
 {id:'coast',quota:200,mini:'sea_drake',boss:'hai_long_vuong',bossHp:3200},
 {id:'grove',quota:244,mini:'venom_bloom',boss:'grove_lord',bossHp:3200},
 {id:'heaven',quota:176,mini:'storm_hawk',boss:'sky_phoenix',bossHp:3500},
 {id:'abyss',quota:224,mini:'blood_marshal',boss:'demon_emperor',bossHp:4200}
] as const

type Region=typeof scenarios[number]['id']
function start(id:Region){
 const game=new Game()
 // No allied rescue strikes in this sequence. Wards must survive until
 // the test explicitly targets them. Rescue is covered by director.test.
 game.startPass(id,3108)
 game.next()
 return game
}

function slay(game:Game,e:Enemy){
 for(let i=0;i<200&&e.hp>0&&game.state==='combat';i++)game.hit(e,2,true)
 expect(e.hp).toBe(0)
}
function finish(game:Game){
 const wave=game.wave
 for(let i=0;i<200&&wave===game.wave&&game.state==='combat';i++){
  const target=game.enemies.find(e=>!e.def.isBoss&&!e.miniBoss&&countsForVictory(e)&&!e.hidden)
  if(target)slay(game,target)
  else game.update(1)
 }
 game.update(0)
}
describe.each(scenarios)('$id · full campaign',({id,quota,mini,boss,bossHp})=>{
 test('initial formation holds, then approaches, refills and eventually breaks an undefended gate',()=>{
  const g=start(id)
  expect(g.quota).toBe(quota)
  expect(g.bossName).toBeTruthy()
  expect(g.enemies.every(e=>e.z<=-79)).toBe(true)
  expect(g.enemies.some(e=>!!e.reserve)).toBe(true)
  const initial=g.enemies.map(e=>[e.uid,e.x,e.y,e.z,e.attack])
  g.update(4)
  g.pause()
  g.update(7)
  g.resume()
  g.update(4)
  expect(g.enemies.map(e=>[e.uid,e.x,e.y,e.z,e.attack])).toEqual(initial)
  const unit=g.enemies[0],depth=unit.z
  g.update(.5)
  expect(unit.z).toBeGreaterThan(depth)
  const oldUid=Math.max(...g.enemies.map(e=>e.uid))
  slay(g,g.enemies.find(e=>e.reserve)!)
  g.update(4)
  expect(g.enemies.some(e=>e.uid>oldUid)).toBe(true)
  g.update(500)
  expect(g.hp).toBe(0)
  expect(g.state).toBe('defeat')
 })
 test('ten waves share survivors, a unique scheduled mini-boss, camps and a quota win',()=>{
  const g=start(id)
  g.update(8)
  const {targets,totals}=campaigns[id]
  expect(totals.length).toBe(11)
  expect(g.bossAt).toBe(quota-targets[9])
  for(let wave=1;wave<=finalWave;wave++){
   expect(g.wave).toBe(wave)
   expect(g.kills).toBe(totals[wave-1])
   expect(g.waveTarget).toBe(targets[wave-1])
   expect(g.pendingCards).toBe(wave-1)
   expect(g.musterLeft).toBe(0)
   expect(g.enemies.filter(e=>e.def.isBoss).map(e=>e.id)).toEqual(wave===10?[boss]:[])
   const special=g.enemies.find(e=>e.miniBoss&&!e.omen)
   expect(special?.id).toBe(wave===5?mini:undefined)
   if(special){
    expect(special.def.isBoss).toBe(false)
    if(id==='abyss'){
     expect(special.stop).toBeGreaterThan(30)
     expect(special.track).toBeGreaterThan(2)
    }
    slay(g,special)
    expect(g.bossSlain).toBe(false)
    expect(g.state).toBe('combat')
    g.update(3)
    expect(g.enemies.some(e=>e.miniBoss&&!e.omen)).toBe(false)
   }
   if(id==='abyss'){
    const wards=g.enemies.filter(e=>e.id==='abyss_ward')
    expect(wards.length).toBe(wave<4?0:wave<7?1:2)
    if(wave===10){
     const before=g.kills
     const emperor=g.enemies.find(e=>e.id===boss)!
     expect(emperor.seals).toBe(2)
     for(const w of wards)slay(g,w)
     expect(g.kills).toBe(before)
     expect(emperor.seals).toBe(0)
    }
   }
   const survivor=g.enemies.at(-1)!,uid=survivor.uid
   finish(g)
   expect(g.kills).toBe(totals[wave])
   if(wave===1)expect(g.enemies.some(e=>e.uid===uid)).toBe(true)
   if(campAfter(wave)){
    expect(g.state).toBe('intermission')
    const before=g.enemies.map(e=>e.uid)
    g.update(35)
    g.next()
    expect(g.enemies.slice(0,before.length).map(e=>e.uid)).toEqual(before)
   }
  }
  expect(g.bossSlain).toBe(false)
  expect(g.state).toBe('victory')
  expect(g.remaining).toBe(0)
  expect(g.enemies).toHaveLength(0)
 })
 test('restoring each camp uses regional counters and killing the final boss wins immediately',()=>{
  const g=start(id)
  g.update(8)
  for(let wave=1;wave<finalWave;wave++){
   finish(g)
   if(!campAfter(wave))continue
   expect(g.train('walls')).toBe(true)
   expect(g.pickCard(g.offers[0])).toBe(true)
   const data=snapshot(g,0)
   expect(migrate({...data,kills:g.kills-1})).toBeUndefined()
   expect(migrate({...data,kills:campaigns[id].totals[wave+1]})).toBeUndefined()
   const valid=migrate(JSON.parse(JSON.stringify(data)))!
   expect(valid).toEqual(data)
   g.start(id)
   restore(g,valid)
   expect(g.assault&&g.unified).toBe(true)
   expect(g.campaign).toBe(id)
   expect(g.pendingCards).toBe(wave-wave/3)
   g.next()
   expect(g.wave).toBe(wave+1)
   expect(g.musterLeft).toBe(0)
   expect(g.waveKills).toBe(0)
   expect(g.enemies.some(e=>e.reserve)).toBe(true)
  }
  const king=g.enemies.find(e=>e.id===boss)!
  expect(king.hp).toBe(bossHp)
  for(const ward of g.enemies.filter(e=>e.id==='abyss_ward'))slay(g,ward)
  slay(g,king)
  expect(g.kills).toBeLessThan(g.quota)
  expect(g.bossSlain).toBe(true)
  expect(g.state).toBe('victory')
  g.start(id,true)
  g.next()
  expect([g.unified,g.wave,g.kills,g.quota]).toEqual([false,1,0,fronts[id].quota])
 })
 test('no unannounced unit in wave one, with new threats later',()=>{
  const g=start(id)
  const opening=regionalWave(id,1)
  expect(g.enemies.every(e=>e.reserve||opening.packets[0].includes(e.id))).toBe(true)
  expect(regionalWave(id,5).mini?.id).toBe(mini)
  expect(regionalWave(id,9).packets.length).toBeGreaterThan(opening.packets.length)
 })
 test('live firing cadence with misses, spells and purchases reaches a victory',()=>{
  const g=start(id)
  let shots=0
  g.switchWeapon(1)
  for(let n=0;n<4200;n++){
   if(g.state==='intermission'){
    for(let i=0;i<9&&g.pendingCards;i++){
     const pick=g.offers.find(n=>n===1||n===4||n===0)??g.offers[0]
     expect(g.pickCard(pick)).toBe(true)
    }
    if(g.maxHp-g.hp>100)g.repair()
    g.evolve(1)
    g.train('walls')
    g.upgrade()
    while(g.hp+80<g.maxHp&&g.repair()){ /* spend spare gold */ }
    g.next()
   }
   if(g.state!=='combat')break
   g.update(.1)
   if(n<90)continue
   const priority=(e:Enemy)=>e.z+(e.id==='abyss_ward'?50:0)
   const range=g.stats(1).range
   const target=g.enemies.filter(e=>!e.hidden&&Math.hypot(e.x,e.z)<range).sort((a,b)=>priority(b)-priority(a))[0]
   if(!target)continue
   if(g.ultimate>=100)g.skill(3)
   else if(g.mana>=65)g.skill(2)
   if(g.fire(true)&&++shots%4)g.hit(target,1,target.weak)
  }
  expect(g.state).toBe('victory')
  expect(g.hp).toBeGreaterThan(0)
  expect(g.wave).toBe(10)
  expect(g.bossSlain||g.kills===quota).toBe(true)
 })
})
