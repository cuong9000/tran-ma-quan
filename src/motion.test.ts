import {test,expect} from 'vitest'
import * as T from 'three'
import {weaponModel,enemyModel} from './models'
import {weaponMotion} from './weaponMotion'
import {Game} from './game'
import {Departures,pose} from './actors'

test('the bolt leaves the rail, the latch returns, and reduced effects keep a stable sightline',()=>{
 const g=new Game()
 g.start();g.next()
 const guns=[0,1,2].map(weaponModel)
 const animate=weaponMotion(guns)
 const sled=guns[0].getObjectByName('latch')!,bolt=guns[0].getObjectByName('bolt')!
 expect(g.fire()).toBe(true)
 g.update(.025)
 animate(g,false)
 expect(sled.position.z).toBeLessThan(-300)
 expect(bolt.position.z).toBeLessThan(-300)
 g.update(.06)
 animate(g,false)
 expect(bolt.visible).toBe(false)
 g.update(.12)
 animate(g,false)
 expect(sled.position.z).toBeCloseTo(0)
 expect(bolt.visible).toBe(true)
 g.reload()
 g.update(.5)
 animate(g,true)
 expect(guns[0].rotation.z).toBe(0)
 expect(bolt.visible).toBe(false)
 g.update(2)
 animate(g,false)
 expect(bolt.visible).toBe(true)
 expect(g.ammo).toBe(30)
})

test('a sinking model finishes independently of the live target and can be reused',()=>{
 const g=new Game()
 g.start();g.wave=4;g.next()
 const e=g.enemies.find(item=>item.id==='light_warship')!
 const model=enemyModel(e.id)
 model.name=e.id; model.userData.enemy=e
 pose(model,e,false)
 const recycled:T.Group[]=[]
 const sinking=new Departures(m=>recycled.push(m))
 while(e.hp)g.hit(e,1,false)
 expect(g.hit(e,0,false)).toBe(0)
 sinking.retire(model,e.uid,10,true)
 sinking.update(11,false)
 expect(model.position.y).toBeLessThan(-1)
 expect(recycled).toHaveLength(0)
 sinking.update(12.4,false)
 expect(recycled).toEqual([model])
 g.update(4.25)
 const other=g.enemies.find(item=>item.id==='light_warship')!
 pose(model,other,false)
 expect(model.position.y).toBeCloseTo(other.y)
 expect(Math.abs(model.rotation.z)).toBeLessThan(.04)
})
