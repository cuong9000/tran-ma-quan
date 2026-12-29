import {expect,test} from 'vitest'
import {Game} from './game'
import type {Campaign} from './campaigns'
import {campaigns} from './pass'
import {migrate,restore,snapshot} from './save'

function camp(wave=6,zone:Campaign='mountain'){
 const g=new Game()
 g.startPass(zone,45)
 g.wave=wave
 g.kills=campaigns[zone].totals[wave]
 g.state='intermission'
 return g
}

function reload(data:unknown){
 const copy=new Game()
 copy.start()
 restore(copy,migrate(JSON.parse(JSON.stringify(data)))!)
 return copy
}

test('three camps earn six shared orders, with three ranks per site and no replacement',()=>{
 const g=camp(3),d=g.garrison
 expect(d.orders(g)).toBe(2)
 for(const i of [-1,.5,4,NaN])expect(d.build(g,'tower',i)).toBe(false)
 expect(d.build(g,'tower',1)).toBe(true)
 expect(d.build(g,'ward',1)).toBe(false)
 expect(d.build(g,'tower',0)).toBe(true)
 expect(d.build(g,'tower',3)).toBe(false)
 g.wave=6
 expect(d.orders(g)).toBe(2)
 d.build(g,'tower',1)
 g.wave=9
 expect(d.orders(g)).toBe(3)
 expect(d.build(g,'tower',1)).toBe(true)
 expect(d.build(g,'tower',1)).toBe(false)
 expect(d.build(g,'ward',2)).toBe(true)
 expect(d.build(g,'tower',3)).toBe(true)
 expect(d.orders(g)).toBe(0)
 expect(d.sites.map(s=>s?.level)).toEqual([1,3,1,1])
 g.startPass('coast')
 expect(g.garrison.sites).toEqual([null,null,null,null])
})

test.each(Object.keys(campaigns) as Campaign[])('%s · both wings and art costs survive reloads independently',zone=>{
 const g=camp(9,zone),d=g.garrison,c=g.command
 const balance=c.souls(g)
 for(const index of [0,2,1])d.build(g,'tower',index)
 d.build(g,'ward',3)
 for(const index of [3,-1,9,.2])expect(c.attune(g,'ice',index)).toBe(false)
 expect(c.souls(g)).toBe(balance)
 expect(c.attune(g,'ice',0)).toBe(true)
 expect(c.attune(g,'ice',2)).toBe(true)
 expect(c.attune(g,'flame',0)).toBe(true)
 expect(c.attune(g,'lotus',3)).toBe(true)
 expect(c.souls(g)).toBe(balance-28-32-36)
 const checkpoint=snapshot(g,0)
 d.build(g,'tower',0)
 expect(d.sites[0]?.level).toBe(2)
 const copy=reload(checkpoint)
 expect(copy.garrison.orders(copy)).toBe(2)
 expect(copy.garrison.sites.map(s=>s?.art)).toEqual(['flame','arrow','ice','lotus'])
 expect(copy.garrison.sites[0]?.level).toBe(1)
 expect(copy.command.attune(copy,'flame',1)).toBe(true)
 expect(copy.command.souls(copy)).toBe(balance-96)
 expect(checkpoint.fortifications!.sites![1]?.art).toBe('arrow')
 expect(copy.garrison.build(copy,'tower',2)).toBe(true)
 expect(copy.garrison.build(copy,'tower',0)).toBe(true)
 expect(reload(snapshot(copy,0)).garrison.sites).toEqual(copy.garrison.sites)
 copy.next()
 expect(copy.command.attune(copy,'arrow',0)).toBe(false)
 expect(copy.garrison.shield).toBe(36)
})

test('a pre-site camp migrates exactly one shared tower and one ward, preserving learned arts and remaining budget',()=>{
 const g=camp(9)
 g.garrison.build(g,'tower')
 g.garrison.build(g,'tower')
 g.garrison.build(g,'ward')
 g.command.attune(g,'thunder')
 g.command.attune(g,'blades')
 const legacy={...snapshot(g,0),fortifications:{tower:2,ward:1}}
 const copy=reload(legacy)
 expect(copy.garrison.sites).toEqual([{kind:'tower',level:2,art:'thunder'},null,null,{kind:'ward',level:1,art:'blades'}])
 expect(copy.garrison.orders(copy)).toBe(3)
 expect(copy.command.souls(copy)).toBe(g.command.souls(g))
 expect(reload(snapshot(copy,0)).garrison.sites).toEqual(copy.garrison.sites)
})

test('invalid camp layouts cannot overbuild, mix art families, or equip an unpaid art',()=>{
 const g=camp(3),v=snapshot(g,0)
 const tower={kind:'tower',level:1,art:'arrow'}
 function record(sites:unknown,total=1){
  return migrate({...v,fortifications:{tower:total,ward:0,sites}})
 }
 for(const invalid of [
  null,[],[tower,null,null],[null,null,null,null],[tower,null,null,null,null],
  [undefined,tower,null,null],[{...tower,kind:'archer'},null,null,null],
  ...['ice','lotus','ward','__proto__',null].map(art=>[{...tower,art},null,null,null])
 ])expect(record(invalid)).toBeUndefined()
 expect(record([tower,null,tower,tower],3)).toBeUndefined()
 expect(record([{...tower,level:0},null,null,null],0)).toBeUndefined()
 expect(record([tower,null,null,tower],2)).toBeDefined()
 g.wave=9
 expect(migrate({...snapshot(g,0),fortifications:{
  tower:4,ward:0,sites:[{...tower,level:4},null,null,null]
 }})).toBeUndefined()
})

test('a player with no souls cannot assign a paid element, and quick card intermissions do not allow purchases',()=>{
 const g=camp(3)
 g.kills=0
 expect(g.garrison.build(g,'tower',3)).toBe(true)
 expect(g.command.attune(g,'ice',3)).toBe(false)
 expect(g.garrison.sites[3]?.art).toBe('arrow')
 g.cardBreak=true
 g.kills=100
 expect(g.garrison.build(g,'ward',1)).toBe(false)
 expect(g.command.attune(g,'flame',3)).toBe(false)
})

test('left and right fire distinct projectiles simultaneously and keep their own damage and element',()=>{
 const g=camp(),d=g.garrison
 d.build(g,'tower',1)
 d.build(g,'tower',3)
 d.build(g,'tower',3)
 g.command.attune(g,'ice',1)
 g.command.attune(g,'flame',3)
 g.next()
 const [left,right]=g.enemies.filter(e=>!e.hidden&&!e.reserve&&!e.launch)
 g.enemies=[left,right]
 Object.assign(left,{x:-18,z:-38})
 Object.assign(right,{x:12,z:-10})
 const hits=new Map<number,number>()
 const update=(dt:number)=>d.update(g,dt,(_,e,power)=>hits.set(e.uid,power))
 update(.6)
 update(.11)
 expect(d.volleys.map(v=>[v.site,v.side,v.art,v.uid])).toEqual([[1,-1,'ice',left.uid],[3,1,'flame',right.uid]])
 update(.3)
 expect(hits.get(left.uid)).toBe(18)
 expect(hits.get(right.uid)).toBe(36)
 expect(left.frozen).toBe(0)
 expect(left.slowed).toBe(1.2)
 expect(right.frozen).toBe(0)
 expect(g.command.towerImpacts.map(p=>p.art).sort()).toEqual(['flame','ice'])
 g.command.update(g,1,()=>{})
 expect(g.command.towerImpacts).toHaveLength(0)
})

test('all four towers can engage separate units, sharing a single direct hit every two seconds against a lone focused boss',()=>{
 const g=camp(9),d=g.garrison
 for(let i=0;i<4;i++)d.build(g,'tower',i)
 g.next()
 const boss=g.enemies.find(e=>e.def.isBoss)!
 const crowd=g.enemies.filter(e=>e!==boss&&!e.hidden&&!e.reserve&&!e.launch).slice(0,3)
 g.enemies=[boss,...crowd]
 g.enemies.forEach((e,i)=>Object.assign(e,{x:(i-2)*4,z:-18,hidden:false,reserve:false,launch:undefined}))
 expect(g.command.issue(g,'focus',boss)).toBe(true)
 const fired:{side:number,frame:number}[]=[]
 for(let frame=0;frame<600;frame++){
  d.update(g,.01,()=>{})
  const newShots=d.volleys.filter(v=>v.tower&&v.age===.01)
  if(frame===69){
   expect(new Set(newShots.map(v=>v.uid)).size).toBe(4)
   g.enemies=[boss]
  }
  for(const v of newShots)if(v.uid===boss.uid)fired.push({side:v.side,frame})
 }
 expect(fired.map(p=>p.frame)).toEqual([69,269,469])
 expect(new Set(fired.map(p=>p.side)).size).toBe(2)
})

test('lotus and blades share a pulse, capping summed power for each element at rank III',()=>{
 const g=camp(9),d=g.garrison
 for(const i of [0,0,1,1,2,3])d.build(g,'ward',i)
 g.command.attune(g,'lotus',0)
 g.command.attune(g,'lotus',1)
 g.command.attune(g,'blades',3)
 expect(d.maxShield).toBe(3*36+2*24)
 g.next()
 for(const e of g.enemies){e.x=1;e.z=-28}
 const hits:number[]=[]
 const pulse=(dt:number)=>g.command.update(g,dt,(_,e,p)=>hits.push(p))
 g.hp=g.maxHp-100
 pulse(.01)
 expect(g.hp).toBe(g.maxHp-64)
 expect(hits).toEqual(Array(6).fill(22))
 pulse(13.9)
 expect(hits).toHaveLength(6)
 pulse(.1)
 expect(hits).toHaveLength(12)
 expect(g.hp).toBe(g.maxHp-28)
})
