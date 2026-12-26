import {expect,test} from 'vitest'
import {Game} from './game'
import {boltGoal,rapidCount} from './repeater'
import {weaponMotion} from './weaponMotion'
import {weaponModel} from './models'
import type {Mesh,MeshStandardMaterial} from 'three'

function drill(assault=true){
 const g=new Game()
 g.start('coast',assault)
 g.next()
 g.mana=10
 const e=g.enemies.find(t=>!t.hidden&&!t.launch)!
 Object.assign(e,{hp:5000,maxHp:5000,frozen:30})
 function shoot(hit=true){
  expect(g.fire()).toBe(true)
  const mana=g.mana
  if(hit)expect(g.hit(e,0,false)).toBeGreaterThan(0)
  return g.mana-mana
 }
 function fill(n=boltGoal){
  for(let i=0;i<n;i++){
   expect(shoot()).toBe(0)
   g.update(.2)
  }
 }
 return {g,e,shoot,fill}
}

test('five direct hits unlock exactly ten faster rounds, each still costs one bolt',()=>{
 const {g,shoot,fill}=drill()
 fill()
 expect([g.ammo,g.boltCharge,g.rapidLeft]).toEqual([25,0,10])
 for(let i=0;i<rapidCount;i++){
  expect(shoot()).toBeCloseTo(1)
  expect(g.rapidLeft).toBe(9-i)
  expect(g.fireWait).toBeCloseTo(.125)
  expect(g.fire()).toBe(false)
  g.update(.125)
 }
 expect([g.ammo,g.boltCharge,g.rapidLeft]).toEqual([15,0,0])
 expect(shoot()).toBe(0)
 expect(g.fireWait).toBeCloseTo(.2)
 expect(g.boltCharge).toBe(1)
})

test('a missed or invalid shot cannot recover mana or charge again from a later impact',()=>{
 const {g,e,shoot,fill}=drill()
 for(let i=0;i<5;i++)g.hit(e,0,false)
 expect(g.boltCharge).toBe(0)
 shoot(false)
 g.update(.2)
 g.hit(e,0,false)
 expect(g.boltCharge).toBe(0)
 shoot()
 g.hit(e,0,false)
 expect(g.boltCharge).toBe(1)
 g.update(.2)
 expect(g.fire()).toBe(true)
 e.hidden=true
 expect(g.hit(e,0,false)).toBe(0)
 e.hidden=false
 g.hit(e,0,false)
 expect(g.boltCharge).toBe(1)
 g.update(.2)
 fill(4)
 expect(shoot(false)).toBe(0)
 expect(g.rapidLeft).toBe(9)
 g.update(.125)
 expect(shoot()).toBeCloseTo(1)
})

test('pause, manual reload and switching away preserve earned rounds without lending the boost to other weapons',()=>{
 const {g,e,fill,shoot}=drill()
 fill(4)
 g.switchWeapon(2)
 const mana=g.mana
 expect(g.fire()).toBe(true)
 g.hit(e,2,false)
 expect([g.mana,g.boltCharge]).toEqual([mana,4])
 g.switchWeapon(0)
 fill(1)
 shoot()
 g.reload()
 expect(g.reloadLeft).toBe(2)
 g.pause()
 g.update(8)
 expect(g.fire()).toBe(false)
 expect([g.reloadLeft,g.rapidLeft]).toEqual([2,9])
 g.resume()
 g.switchWeapon(1)
 g.update(2)
 g.switchWeapon(0)
 expect(g.ammo).toBe(30)
 expect(shoot()).toBeCloseTo(1)
 expect(g.rapidLeft).toBe(8)
 g.start('heaven',true)
 expect([g.boltCharge,g.rapidLeft]).toEqual([0,0])
})

test('the last round of a magazine can trigger rapid fire through the automatic reload',()=>{
 const {g,shoot,fill}=drill()
 for(let i=0;i<25;i++){shoot(false);g.update(.2)}
 fill()
 expect([g.ammo,g.rapidLeft]).toEqual([0,10])
 expect(g.fire()).toBe(false)
 g.update(1.8)
 expect(shoot()).toBeCloseTo(1)
 expect(g.ammo).toBe(29)
})

test('at full mana the charge still works and never overfills the current training cap',()=>{
 const {g,shoot,fill}=drill()
 g.training.mana=2
 g.mana=g.maxMana
 fill()
 expect(shoot()).toBe(0)
 expect(g.mana).toBe(140)
 g.update(.125)
 g.mana=139.75
 expect(shoot()).toBe(.25)
 expect(g.mana).toBe(140)
})

test.each([10,30,60])('held fire at %i fps stays within one frame of its cadence without banking idle time',fps=>{
 const {g,e,fill}=drill()
 fill()
 g.update(1)
 const shots:number[]=[]
 for(let t=0;t<2*fps;t++){
  if(g.fire(true)){
   shots.push(t/fps)
   g.hit(e,0,false)
  }
  if(shots.length===11)break
  g.update(1/fps)
 }
 expect(shots).toHaveLength(11)
 for(let i=0;i<shots.length;i++){
  expect(shots[i]).toBeGreaterThanOrEqual(i*.125-1e-8)
  expect(shots[i]-i*.125).toBeLessThan(1/fps+1e-8)
 }
})

test('ten-wave crossbow keeps base cadence and never earns rapid bolts or mana',()=>{
 const {g,shoot}=drill(false)
 for(let i=0;i<15;i++){
  expect(shoot()).toBe(0)
  expect(g.fireWait).toBe(.2)
  g.update(.2)
 }
 expect([g.rapidLeft,g.boltCharge]).toEqual([0,0])
})

test('repeating crossbow rig follows the shortened interval and resets its jade on a new run',()=>{
 const {g,fill,shoot}=drill()
 const guns=[0,1,2].map(weaponModel),animate=weaponMotion(guns)
 const inlay=guns[0].getObjectByName('jade') as Mesh
 const color=(inlay.material as MeshStandardMaterial).emissive
 const base=color.getHex()
 fill()
 shoot()
 animate(g,false)
 expect(color.getHex()).not.toBe(base)
 g.update(.016)
 animate(g,false)
 expect(guns[0].getObjectByName('latch')!.position.z).toBeLessThan(-300)
 g.update(.109)
 animate(g,false)
 expect(guns[0].getObjectByName('bolt')!.visible).toBe(true)
 expect(guns[0].getObjectByName('latch')!.position.z).toBeCloseTo(0)
 g.start('coast',false)
 animate(g,true)
 expect(color.getHex()).toBe(base)
})
