import {expect,test,vi} from 'vitest'
import {Game} from './game'
import {trialIds,type Trial,type Elite,type Tactic} from './challenge'
import {campaigns} from './pass'
import {omenPlan} from './director'
import {snapshot,migrate,restore} from './save'
import {keepBest,readBest} from './honours'
import {suggestedSpell,lesson,retryTip} from './tutor'
import {awaken,counter} from './ascension'

function fight(mode:Trial='normal',wave=1,seed=102){
 const g=new Game()
 g.startPass('mountain',seed,mode)
 g.wave=wave;g.kills=campaigns.mountain.totals[wave-1]
 g.next(300)
 return g
}

test('opening ward helps an active defender in the first three waves only',()=>{
 const g=fight()
 const c=g.challenge
 expect(c.incoming(g,100)).toBe(100)
 g.run.hits=1;g.run.shots=2
 for(g.wave=1;g.wave<=3;g.wave++){
  c.assess(g)
  expect(c.incoming(g,100)).toBe(72)
 }
 c.assess(g)
 expect(c.incoming(g,100)).toBe(100)
})

test('pace and HP change pressure without altering units already in play',()=>{
 const g=fight('normal',7)
 const e=g.enemies[0],before=e.hp
 Object.assign(g.run,{hits:54,shots:62,seconds:72})
 const c=g.challenge
 c.assess(g)
 expect(c.intensity).toBe('veteran')
 expect(c.pace).toBeGreaterThan(1)
 expect(c.rare).toBeGreaterThan(c.rules.rare)
 g.hp=250;c.assess(g)
 expect(c.intensity).toBe('steady')
 g.run.seconds=310;c.assess(g)
 expect(c.intensity).toBe('learning')
 expect(c.incoming(g,100)).toBeLessThan(100)
 expect(e.hp).toBe(before)
})

test('second defeat adds one seven-second rally per leg, not per pause or card',()=>{
 const g=fight('nightmare',4)
 g.hp=350;g.run.hits=1;g.run.shots=2;g.mana=0
 const c=g.challenge
 g.director.failures=1;c.assess(g)
 expect(c.incoming(g,100)).toBeGreaterThan(0)
 g.director.failures=2;c.assess(g)
 expect(c.incoming(g,100)).toBe(0)
 expect(g.mana).toBe(g.maxMana)
 g.pause();g.update(40);g.resume()
 expect(g.openCards()).toBe(true)
 g.update(40);g.next()
 expect(c.wardLeft(g)).toBeCloseTo(7)
 g.run.seconds+=7.1
 expect(c.incoming(g,100)).toBeGreaterThan(0)
 g.state='intermission';g.wave=6;g.kills=campaigns.mountain.totals[6];g.next()
 expect(c.incoming(g,100)).toBe(0)
})

test('coach waits for a legal spell and yields to warnings, then retires known skills',()=>{
 const g=fight()
 expect(suggestedSpell(g)).toBe(-1)
 g.update(8.7)
 expect(suggestedSpell(g)).toBe(2)
 expect(lesson(2,true).title).toContain('Hỏa')
 expect(lesson(2,false).title).toContain('F')
 g.ultimate=100
 expect(suggestedSpell(g)).toBe(3)
 g.director.hostUid=32
 expect(suggestedSpell(g)).toBe(-1)
 g.director.hostUid=0
 expect(g.skill(2)).toBe(true)
 expect(g.challenge.casts).toBe(4)
 expect(retryTip(g)).toContain('Vạn Kiếm')
 expect(g.skill(3)).toBe(true)
 expect(g.challenge.casts).toBe(12)
 expect(suggestedSpell(g)).toBe(-1)
})

test('rare rolls scale, keep cooldown exclusions, and never replace support at the boss',()=>{
 const counts=trialIds.map(m=>{
  const g=fight(m,7)
  let rare=0
  for(let seed=1;seed<=500;seed++){
   const key=omenPlan(seed,'coast',7,['ancient'],g.challenge.rare).effect
   expect(key).not.toBe('ancient')
   if(key==='twins')rare++
   expect(['shield','mana','rescue']).toContain(omenPlan(seed,'coast',10,[],g.challenge.rare).effect)
  }
  return rare
 })
 expect(counts[0]).toBeLessThan(counts[1])
 expect(counts[1]).toBeLessThan(counts[2])
})

function elite(art:Elite){
 const g=fight('calamity',5)
 for(let i=1;i<100;i++){
  g.director.seed=i
  const e=g.eventUnit('blood_hawk',-1,0)!
  if(g.challenge.promote(g,e)===art)return {g,e}
 }
 throw Error(art)
}
test('elite arts have distinct counters and drop their rewards once',()=>{
 const {g,e}=elite('barrier')
 expect(g.challenge.mitigate(e,100)).toBe(35)
 expect(g.challenge.mitigate(e,100)).toBe(35)
 expect(g.challenge.mitigate(e,100)).toBe(100)
 const uid=e.uid
 g.assistEvent(e,99999)
 expect(g.challenge.elites).toBe(1)
 expect(g.gems).toBe(1)
 expect(g.gold).toBeGreaterThanOrEqual(50)
 const next=g.eventUnit('blood_hawk',1,0)!
 expect(next.uid).not.toBe(uid)
 expect(next.elite).toBeUndefined()
 const m=elite('mend')
 m.g.assistEvent(m.e,Math.ceil(m.e.hp*.65))
 const hp=m.e.hp
 m.g.challenge.tick(m.e,2.9)
 expect(m.e.hp).toBe(hp)
 m.g.challenge.tick(m.e,.2)
 expect(m.e.hp).toBeGreaterThan(hp)
 const f=elite('fury')
 const power=f.e.def.fortressDamage
 f.g.skill(0);f.g.challenge.tick(f.e,.1);f.g.challenge.tick(f.e,.1)
 expect(f.e.def.fortressDamage).toBe(power/2)
})

test('boss plan depends on seed, changes the ritual, and still permits a counter',()=>{
 const seen=new Set<Tactic>()
 for(let seed=1;seed<=40&&seen.size<3;seed++){
  const g=fight('normal',10,seed),boss=g.enemies.find(e=>e.def.isBoss)!
  const tactic=boss.strategy!
  expect(fight('normal',10,seed).enemies.find(e=>e.def.isBoss)!.strategy).toBe(tactic)
  seen.add(tactic)
  boss.phase=1;boss.hp=1200
  expect(awaken(boss,.1)).toBe('begin')
  if(tactic==='iron'){
   expect(g.challenge.mitigate(boss,100)).toBe(55)
   expect(counter(boss,4)).toBe(true)
   expect(g.challenge.mitigate(boss,100)).toBe(100)
   continue
  }
  const n=g.enemies.length
  g.challenge.ritual(g,boss)
  if(tactic==='drain')expect(boss.hp).toBeGreaterThan(1200)
  else expect(g.enemies).toHaveLength(n+2)
 }
 expect(seen.size).toBe(3)
})

test.each(trialIds)('reward, restore and legacy migration · %s',mode=>{
 const g=fight(mode,3)
 const c=g.challenge
 g.kills=campaigns.mountain.totals[3]-1
 g.assistEvent(g.enemies.find(e=>e.id==='vanguard')!,9999)
 g.update(.05)
 expect(g.state).toBe('intermission')
 expect(c.bonus).toBe(c.rules.bonus)
 expect(g.gems).toBe(1+c.rules.jade)
 const saved=snapshot(g,0)
 const copy=new Game();copy.start()
 restore(copy,migrate(saved)!)
 expect(copy.challenge.record()).toEqual(c.record())
 expect(migrate({...saved,challenge:{...saved.challenge,mode:'invalid'}})).toBeUndefined()
 expect(migrate({...saved,challenge:{...saved.challenge,casts:16}})).toBeUndefined()
 const old=new Game();old.start();restore(old,migrate({...saved,challenge:undefined})!)
 expect(old.challenge.mode).toBe('normal')
 const f=fight(mode,10)
 const boss=f.enemies.find(e=>e.def.isBoss)!
 f.assistEvent(boss,99999)
 expect(f.state).toBe('victory')
 expect(f.challenge.bonus).toBe(f.challenge.rules.bonus+150)
 const gold=f.gold
 f.update(1)
 expect(f.gold).toBe(gold)
})

test('personal best is independent for each trial and the normal key stays compatible',()=>{
 const db=new Map<string,string>()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>db.get(k),setItem:(k:string,v:string)=>db.set(k,v)})
 try{
  for(const [i,mode] of trialIds.entries()){
   const g=fight(mode,10)
   g.state='victory';g.run.seconds=170+i
   expect(keepBest(g)).toBe(true)
   expect(readBest(g.campaign,mode)?.seconds).toBe(170+i)
  }
  expect(db.size).toBe(3)
  expect(db.has('tmqHonours.v1.mountain')).toBe(true)
 }finally{vi.unstubAllGlobals()}
})
