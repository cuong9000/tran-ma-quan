import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {ThunderChain,stormEnd} from './storm'
import {createMagic} from './magic'

function setup(){
 const g=new Game()
 g.start('grove',true)
 g.next()
 const group=g.enemies.filter(e=>!e.hidden&&e.def.lane==='land').slice(0,7)
 for(const [i,e] of group.entries()){
  Object.assign(e,{x:[0,2,3,5,-4,1,1][i],y:i===5?18:1,z:-41,hp:500,maxHp:500,frozen:4})
 }
 const cast=()=>g.skill(1,e=>group.includes(e)&&e!==group[6],e=>Math.abs(e.x))
 return {g,group,cast}
}

test('E locks the sightline, then takes the nearest unvisited neighbour in three dimensions',()=>{
 const {g,group,cast}=setup()
 expect(cast()).toBe(true)
 expect(g.storm!.ids).toEqual(group.slice(0,5).map(e=>e.uid))
 expect(g.mana).toBe(50)
 expect(g.cooldowns[1]).toBe(24)
 expect(cast()).toBe(false)
 const events:number[]=[],leads:boolean[]=[]
 g.onStormHit=(e,first)=>{events.push(e.uid);leads.push(first)}
 g.update(.299)
 expect(events).toEqual([])
 for(let i=0;i<5;i++){
  g.update(i?.14:.001)
  expect(events).toEqual(g.storm!.ids.slice(0,i+1))
  expect(g.storm!.total).toBe(115*(i+1))
 }
 expect(leads).toEqual([true,false,false,false,false])
 expect(group.map(e=>e.hp)).toEqual([385,385,385,385,385,500,500])
 g.update(.94)
 expect(g.storm).toBeUndefined()
})

test('a moving lock follows its original enemy, lost targets cannot hand a strike to another unit',()=>{
 const {g,group,cast}=setup()
 cast()
 const [gone,hidden,runner,dead,other]=group
 gone.uid=90000;hidden.hidden=true;runner.x=36;dead.hp=0
 const visits:number[]=[]
 g.onStormHit=(e,first)=>{expect(first).toBe(visits.length===0);visits.push(e.uid)}
 g.update(.58)
 expect(g.storm!.nodes[2].x).toBe(36)
 hidden.hidden=false
 g.update(.4)
 expect(visits).toEqual([runner.uid,other.uid])
 expect(g.storm!.nodes.map(n=>n.missed)).toEqual([true,true,false,true,false])
 expect([gone.hp,hidden.hp,runner.hp,group[6].hp]).toEqual([500,500,385,500])
})

test('a failed cast never drains mana or starts cooldown',()=>{
 const {g,cast}=setup()
 expect(g.skill(1,()=>false)).toBe(false)
 expect(g.mana).toBe(100)
 g.mana=49
 expect(cast()).toBe(false)
 expect(g.cooldowns[1]).toBe(0)
 expect(g.storm).toBeUndefined()
})

test('one enemy is hit once, even across pause, switching weapons and a long frame',()=>{
 const {g,group:[e]}=setup()
 e.seals=1
 g.training.power=g.training.haste=1
 g.skill(1,t=>t===e)
 expect(g.cooldowns[1]).toBeCloseTo(21.6)
 g.update(.21);g.pause();g.update(6)
 expect(g.storm!.age).toBeCloseTo(.21)
 expect(e.hp).toBe(500)
 g.resume();g.switchWeapon(1);g.update(1.2)
 expect(e.hp).toBe(434)
 expect(g.storm!.hits).toBe(1)
 g.start('mountain',true)
 expect(g.storm).toBeUndefined()
 expect(g.cooldowns[1]).toBe(0)
})

test.each(['quota','boss'])('the first strike can win by %s and cancels all pending spells',reason=>{
 const {g,group:[e],cast}=setup()
 e.hp=1
 if(reason==='quota')g.kills=g.quota-1
 else e.def={...e.def,isBoss:true}
 g.ultimate=100
 expect(cast()).toBe(true)
 expect(g.skill(3)).toBe(true)
 const calls:number[]=[]
 g.onStormHit=t=>calls.push(t.uid)
 g.update(1)
 expect(g.state).toBe('victory')
 expect(calls).toEqual([e.uid])
 expect(g.storm).toBeUndefined()
 expect(g.rain).toBeUndefined()
 const gold=g.gold
 g.update(4)
 expect(g.gold).toBe(gold)
})

test('the original ten waves still discharge immediately into a visible target',()=>{
 const g=new Game()
 g.start('grove');g.wave=10;g.next()
 const first=g.enemies.find(e=>!e.hidden)!
 first.hp=first.maxHp=500
 expect(g.skill(1,e=>e===first)).toBe(true)
 expect(first.hp).toBe(385)
 expect(g.storm).toBeUndefined()
})

test('storm ribbons, glints and talismans share bounded buffers with frost and release cleanly',()=>{
 const {group}=setup()
 const chain=new ThunderChain(group)
 const root=new T.Group(),magic=createMagic(root,{uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(844,390)}})
 const bolt=root.getObjectByName('Thunder • forked channels') as T.Mesh
 const charm=root.getObjectByName('Thunder • talismans') as T.InstancedMesh
 const glints=root.getObjectByName('Spell • glints') as T.InstancedMesh
 const pos=bolt.geometry.getAttribute('position')
 const count=root.children.length
 for(const low of [true,false]){
  for(let n=0;n<24;n++)magic.cast(new T.Vector3(n,1,-30),true,false,false)
  for(let i=0;i<stormEnd*60;i++){
   chain.age=i/60
   magic.update(1/60,false,chain,low)
   if(i===19){
    expect(charm.count).toBe(4)
    expect(magic.stormSegments).toBeGreaterThan(0)
   }
   expect(magic.stormSegments*4).toBeLessThanOrEqual(pos.count)
   expect(glints.count).toBeLessThanOrEqual(glints.instanceMatrix.count)
   expect(charm.count).toBeLessThanOrEqual(4)
   expect(pos.array.every(Number.isFinite)).toBe(true)
  }
  expect(root.children.length).toBe(count)
  magic.update(0,true,chain,low)
  expect(magic.stormSegments).toBe(0)
  expect(root.children.every(c=>!c.visible)).toBe(true)
 }
 magic.dispose()
 expect(root.children).toHaveLength(0)
})
