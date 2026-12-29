import {expect,test} from 'vitest'
import {Game,type Enemy} from './game'
import {campaigns} from './pass'
import {rampartPosition} from './rampart'
import {towerStep} from './towerSkills'
import type {Tower} from './command'

function ready(art:Tower,level:number,site=0){
 const g=new Game()
 g.startPass('mountain',46)
 g.wave=6
 g.kills=campaigns.mountain.totals[g.wave]
 g.state='intermission'
 for(let i=0;i<level;i++)expect(g.garrison.build(g,'tower',site)).toBe(true)
 expect(g.command.attune(g,art,site)).toBe(true)
 g.next()
 const first=g.enemies.find(e=>!e.reserve&&!e.hidden&&!e.launch)!
 const units=Array.from({length:7},(_,i)=>({...first,hp:120,maxHp:120,uid:12340+i,x:-5,y:1,z:-20-i*3}))
 g.enemies=units
 expect(g.command.issue(g,'focus',units[0])).toBe(true)
 const hits:number[][]=[]
 const hit=(_:Game,e:Enemy,n:number)=>{hits.push([e.uid-units[0].uid,n])}
 const step=(dt:number)=>g.garrison.update(g,dt,hit)
 const shoot=()=>{
  step(.6);step(.11)
  const shots=g.garrison.volleys.slice()
  expect(shots.every(s=>s.level===level&&s.site===site&&s.art===art)).toBe(true)
  step(.3)
  return shots
 }
 return {g,units,hits,shoot,hit}
}

test.each([1,2])('crossbow %i keeps one target reservation across all active rails',level=>{
 const {shoot,hits}=ready('arrow',level)
 const volleys=shoot()
 expect(volleys.map(v=>v.rail)).toEqual(level===1?[undefined]:[-1,1])
 expect(hits).toEqual(level===1?[[0,18]]:[[0,18],[0,18]])
})

test.each([0,1,2,3])('crossbow III shoots through 3 additional bodies in line from pad %i',site=>{
 const {g,units,shoot,hits}=ready('arrow',3,site)
 const origin=rampartPosition(g.campaign,site)
 units.forEach(e=>e.x=origin.x)
 units[1].x+=4
 units[2].z=-13
 units[3].hidden=true
 shoot()
 expect(hits).toEqual([[0,54],[4,27],[5,27],[6,27]])
 const points=g.command.towerImpact?.splashes
 units[4].x=900
 expect(points?.map(o=>o.x)).toEqual(Array(3).fill(origin.x))
})

test.each([1,2,3])('lightning %i separates one hit, chained jumps and a fixed-area strike',level=>{
 const {g,shoot,units,hits}=ready('thunder',level)
 if(level===2)units.forEach((e,i)=>e.z=-20-i*23)
 if(level===3){
  units[2].reserve={} as Enemy['reserve']
  units[6].z=-46
 }
 shoot()
 const expected=level===1?[[0,18]]:level===2?[[0,36],[1,23],[2,23]]:[[0,54],[1,35],[3,35],[4,35],[5,35]]
 expect(hits).toEqual(expected)
 const impact=g.command.towerImpact!
 expect(impact.radius).toBe(level===3?24:undefined)
 expect(impact.splashes?.length??0).toBe(expected.length-1)
})

test('fire I is a single projectile without splash, burning or a persistent zone',()=>{
 const {g,shoot,hits,units}=ready('flame',1)
 shoot()
 expect(hits).toEqual([[0,18]])
 expect(g.garrison.fires).toHaveLength(0)
 expect(units[0].towerBurn).toBeUndefined()
})

test('fire II follows one UID for three ticks and keeps the player burn independent',()=>{
 const {g,shoot,hits,hit,units}=ready('flame',2)
 const playerBurn=units[0].burn={ticks:2,left:.25,weapon:2}
 shoot()
 units[0].z-=35
 expect(units[0].towerBurn).toBe(1.5)
 g.garrison.effects.update(g,.499,hit)
 expect(hits).toEqual([[0,36]])
 g.garrison.effects.update(g,.001,hit)
 g.garrison.effects.update(g,1.5,hit)
 expect(hits).toEqual([[0,36],[0,6],[0,6],[0,6]])
 expect(units[0].towerBurn).toBeUndefined()
 expect(units[0].burn).toBe(playerBurn)
})
test('a fire II burn never jumps to a recycled fighter',()=>{
 const {g,shoot,hits,hit,units}=ready('flame',2)
 shoot()
 units[0].uid++
 g.garrison.effects.update(g,1.5,hit)
 expect(hits).toEqual([[0,36]])
})
test('fire III is stationary, reevaluates occupants every pulse and expires at two seconds',()=>{
 const {g,shoot,hits,hit,units}=ready('flame',3)
 shoot()
 expect(g.garrison.fires).toMatchObject([{z:-20,radius:9,age:0,duration:2}])
 expect(hits).toEqual([[0,54]])
 units.forEach(e=>e.z=-40)
 units[5].z=-23
 g.garrison.effects.update(g,.5,hit)
 units[5].z=-40
 units[2].z=-20
 g.garrison.effects.update(g,1.5,hit)
 expect(hits).toEqual([[0,54],[5,7],[2,7],[2,7],[2,7]])
 expect(g.garrison.fires).toHaveLength(0)
})

test.each([1,2,3])('ice %i separates slow clocks from frost and limits control on bosses',level=>{
 const {g,shoot,hits,units}=ready('ice',level)
 units[1].def={...units[1].def,isBoss:true}
 shoot()
 expect(hits).toEqual([[0,18*level]])
 expect(units.map(e=>e.frozen)).toEqual(level===3?[1.2,.42,1.2,1.2,0,0,0]:Array(7).fill(0))
 expect(units.map(e=>e.slowed??0)).toEqual(level===1?[1.2,0,0,0,0,0,0]:level===2?[1.2,.42,1.2,1.2,0,0,0]:Array(7).fill(0))
 expect(g.command.towerImpact?.splashes?.length??0).toBe(level===1?0:3)
 if(level===3)return
 expect(towerStep(units[0],.7)).toBeCloseTo(.35)
 expect(towerStep(units[0],.6)).toBeCloseTo(.35)
 expect(units[0].slowed).toBeUndefined()
})

test('the real simulation slows movement, leaves freeze and burn clocks alone and pauses tower effects',()=>{
 const {g,units,shoot}=ready('ice',1)
 shoot()
 const unit=units[0],age=unit.age
 unit.burn={ticks:2,left:.4,weapon:2}
 g.update(.2)
 expect(unit.age-age).toBeCloseTo(.1)
 expect(unit.burn?.left).toBeCloseTo(.2)
 const left=unit.slowed
 g.pause()
 g.update(20)
 expect(unit.slowed).toBe(left)
 g.resume()
 unit.frozen=2
 g.update(.1)
 expect(unit.frozen).toBeCloseTo(1.9)
 expect(unit.age-age).toBeCloseTo(.1)
})

test('Hỏa III fields pause with the combat clock and are cleared when departing camp',()=>{
 const {g,shoot}=ready('flame',3)
 shoot()
 g.update(.22)
 g.pause()
 g.update(3)
 expect(g.garrison.fires[0].age).toBeCloseTo(.22)
 g.resume()
 g.garrison.depart(g.enemies)
 expect(g.garrison.fires).toHaveLength(0)
})
