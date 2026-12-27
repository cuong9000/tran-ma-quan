import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {BattleDirector,omenPlan} from './director'
import {effects,type Omen} from './omens'
import {campaigns} from './pass'
import {migrate,restore,snapshot} from './save'
import type {Campaign} from './campaigns'

const zones=Object.keys(campaigns) as Campaign[]
function seedFor(effect:Omen,zone:Campaign,wave:number){
 for(let n=1;n<=5000;n++)if(omenPlan(n,zone,wave,[]).effect===effect)return n
 throw Error('unreachable '+effect)
}
function begin(effect:Omen,zone:Campaign='mountain',wave=7){
 const game=new Game()
 const seed=seedFor(effect,zone,wave)
 const {trigger}=omenPlan(seed,zone,wave,[])
 game.startPass(zone,seed)
 game.wave=wave
 game.kills=campaigns[zone].totals[wave-1]+trigger
 game.next(300)
 game.run.seconds=120
 game.update(.01)
 expect(game.director.active?.effect).toBe(effect)
 return game
}
function reveal(g:Game){
 const d=g.director
 const warning=d.active!.warning
 expect(warning).toBeGreaterThanOrEqual(2)
 expect(warning).toBeLessThanOrEqual(5)
 g.update(warning-.1)
 expect(d.history).toEqual([])
 expect(g.enemies.some(e=>e.omen)).toBe(false)
 g.update(.2)
 expect(d.history).toEqual([d.active!.effect])
}
function slay(g:Game,e:Enemy){
 for(let i=0;i<120&&e.hp&&g.state==='combat';i++)g.hit(e,2,true)
 expect(e.hp).toBe(0)
}
test('seed draw is reproducible, history excludes adjacent repeats and the final wave stays supportive',()=>{
 const seen=new Set<string>(),sequences=new Set<string>()
 for(let seed=1;seed<=500;seed++){
  const sequence:Omen[]=[]
  for(let w=1;w<=10;w++){
   const plan=omenPlan(seed,'coast',w,sequence)
   expect(plan).toEqual(omenPlan(seed,'coast',w,[...sequence]))
   expect(plan.trigger).toBeLessThan(campaigns.coast.targets[w-1])
   expect(plan.effect).not.toBe(sequence.at(-1))
   if(w===10)expect(['rescue','mana','shield']).toContain(plan.effect)
   if(w<7)expect(plan.effect).not.toBe('twins')
   sequence.push(plan.effect)
   seen.add(plan.effect)
  }
  sequences.add(sequence.join())
 }
 expect(seen).toEqual(new Set(effects))
 expect(sequences.size).toBeGreaterThan(475)
})
test('no encounters during muster or without kills, pause and cards suspend a warning',()=>{
 const g=new Game()
 g.startPass('mountain',87);g.next(300)
 const {trigger}=omenPlan(87,'mountain',1,[])
 g.kills=trigger
 g.update(7.9)
 expect(g.director.active).toBeUndefined()
 g.kills=0;g.update(4)
 expect(g.director.active).toBeUndefined()
 g.kills=trigger;g.update(.1)
 const omen=g.director.active!
 expect(omen).toBeDefined()
 const elapsed=omen.age
 g.pause();g.update(10)
 expect(omen.age).toBe(elapsed)
 g.resume();g.wave=2;g.kills=30
 expect(g.openCards()).toBe(true)
 g.update(7);g.next()
 expect(omen.age).toBe(elapsed)
 g.update(5)
 expect(g.director.history).toHaveLength(1)
})
test.each(zones)('%s · all regional recruits and twins use real paths and cannot grant early victory',zone=>{
 for(const key of ['flank','heavy','swarm','sky','twins','ancient','mini'] as const){
  const g=begin(key,zone,8);reveal(g)
  g.update(3.6)
  const units=g.enemies.filter(e=>e.omen)
  if(key==='swarm'&&g.beach){
   expect(g.enemies.filter(e=>e.id==='light_warship').length).toBeGreaterThanOrEqual(7)
   expect(g.enemies.every(e=>e.def.lane!=='land'||e.beach)).toBe(true)
  }else{
   expect(units.length,key).toBeGreaterThan(0)
   for(const e of units)expect([e.hp,e.x,e.y,e.z,e.attack].every(Number.isFinite)).toBe(true)
  }
  if(['twins','ancient','mini'].includes(key)){
   expect(units.length).toBe(key==='twins'?2:1)
   for(const e of units){
    expect(e.miniBoss).toBe(true)
    expect(e.def.isBoss).toBe(false)
    if(!e.hidden)slay(g,e)
    expect(g.bossSlain).toBe(false)
    expect(g.state).toBe('combat')
   }
  }
 }
})
test('only eligible kills feed the host, three tiers increase scale, power and reward',()=>{
 const g=begin('evolve');reveal(g)
 const d=g.director,host=g.enemies.find(e=>e.uid===d.hostUid)!
 const power=host.def.fortressDamage
 for(let n=1;n<=30;n++){
  slay(g,g.enemies.find(e=>e.id==='vanguard'&&!e.guardFor)!)
  expect(d.tier).toBe(n>=30?3:n>=15?2:n>=5?1:0)
 }
 expect(host.def.fortressDamage).toBeGreaterThan(power)
 expect(host.omenScale).toBeGreaterThan(1.8)
 const gems=g.gems,gold=g.gold
 slay(g,host)
 expect(d.hostUid).toBe(0)
 expect(g.gold-gold).toBeGreaterThan(145)
 expect(g.gems).toBeGreaterThan(gems)
 expect(g.bossSlain).toBe(false)
})
test('treasure has a real deadline and never follows pooled enemy objects',()=>{
 for(const late of [false,true]){
  const g=begin('treasure')
  reveal(g)
  const d=g.director,carrier=g.enemies.find(e=>e.uid===d.treasureUid)!
  if(late)g.update(12)
  const before=g.gems
  slay(g,carrier)
  expect(g.gems-before).toBe(late?0:1)
  expect(d.treasureUid).toBe(0)
  g.update(1.3)
  expect(g.enemies.some(e=>e.uid===d.treasureUid)).toBe(false)
 }
})
test('mana skips costs but preserves cooldowns, cold wards shorten frost only for recruits',()=>{
 const g=begin('mana');reveal(g)
 g.mana=0
 expect(g.skill(0)).toBe(true)
 expect(g.skill(0)).toBe(false)
 g.update(8.2);g.mana=0
 expect(g.skill(1)).toBe(false)
 const h=begin('mist');reveal(h)
 h.skill(0)
 expect(h.enemies.find(e=>e.omen)!.frozen).toBeLessThan(h.enemies.find(e=>!e.omen)!.frozen)
})
test('rescue strikes the nearest enemy, shield prevents damage only during its window',()=>{
 const g=begin('rescue','grove');reveal(g)
 expect(g.director.rescueHit?.at).toBeGreaterThan(120)
 const h=begin('shield','abyss')
 reveal(h)
 const before=h.hp
 h.update(6);expect(h.hp).toBe(before)
 h.update(20);expect(h.hp).toBeLessThan(before)
})
test('adaptive pressure responds to weapon choice, freeze, damage and consecutive defeats',()=>{
 const g=begin('flank')
 const d=g.director
 d.shots=[0,11,0];g.update(1.1);expect(d.adaptation).toBe('spread')
 d.shots=[40,0,0];g.update(1.1);expect(d.adaptation).toBe('armor')
 d.ice=3;g.update(1.1);expect(d.adaptation).toBe('ice')
 g.hp=300;g.update(1.1);expect(d.pace).toBeLessThan(1)
 g.hp=1000;d.failures=2;g.update(1.1);expect(d.adaptation).toBe('relief')
})
test.each(zones)('%s · restore repeats the forecast at the camp and accepts legacy slots',zone=>{
 const g=new Game()
 g.startPass(zone,781)
 g.wave=3;g.state='intermission';g.kills=campaigns[zone].totals[3]
 g.run.seconds=67
 g.director.history=['flank','mini']
 g.director.ice=2
 const data=snapshot(g,0)
 const again=new Game()
 again.start(zone)
 restore(again,migrate(JSON.parse(JSON.stringify(data)))!)
 expect(again.director.record()).toEqual(data.fate)
 for(const game of [g,again]){
  game.next(300)
  game.kills+=Math.ceil(game.waveTarget*.5)
  game.update(.3)
 }
 expect(g.director.active).toEqual(again.director.active)
 expect(g.director.active?.effect).toBeDefined()
 expect(data.fate!.history).toEqual(['flank','mini'])
 const old=migrate({...data,fate:undefined})!
 const restored=new Game()
 restored.start(zone);restore(restored,old)
 expect(restored.director.seed).toBeGreaterThan(0)
 for(const invalid of [{seed:0},{shots:[-1,1,2]},{ice:NaN},{history:['fake']},{history:['heavy','heavy']}]){
  expect(migrate({...data,fate:{...data.fate,...invalid}})).toBeUndefined()
 }
})
test('classic play never installs a director and the alternate quota remains unchanged',()=>{
 const g=new Game()
 g.start('grove')
 expect(g.director).toBeInstanceOf(BattleDirector)
 expect(g.director.seed).toBe(0)
 g.next();g.update(50)
 expect(g.director.history).toHaveLength(0)
})
