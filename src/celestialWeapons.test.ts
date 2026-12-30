import {expect,test} from 'vitest'
import * as T from 'three'
import {weaponModel} from './models'
import {weaponMotion} from './weaponMotion'
import {displayDetails,finishPreview} from './forgeDetails'
import {Game} from './game'

test('all three shared weapons keep the centre sight clear, with a bounded number of draw batches',()=>{
 const guns=[0,1,2].map(weaponModel),move=weaponMotion(guns)
 const game=new Game()
 game.start()
 game.next()
 const centre=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
 for(const [i,gun] of guns.entries()){
  game.weapon=i
  move(game,false)
  gun.updateMatrixWorld(true)
  expect(centre.intersectObject(gun,true)).toHaveLength(0)
  const bounds=new T.Box3().setFromObject(gun)
  expect(bounds.max.z).toBeLessThan(0)
  expect(bounds.min.z).toBeLessThan(-1)
  let batches=0
  gun.traverse(part=>{
   if(!(part instanceof T.Mesh))return
   batches++
   expect(part.geometry.attributes.position.count).toBeGreaterThan(0)
  })
  expect(batches).toBeLessThanOrEqual(14)
 }
})

test('the rear bolt magazine stays in inspection space, and finishing display copies leaves combat colours intact',()=>{
 const gun=weaponModel(0)
 const stock=gun.getObjectByName('lacquer') as T.Mesh
 const colours=stock.geometry.attributes.color
 const display=gun.clone()
 finishPreview(display,0)
 display.add(displayDetails(0))
 expect((display.getObjectByName('lacquer') as T.Mesh).geometry.attributes.color).not.toBe(colours)
 expect(stock.geometry.attributes.color).toBe(colours)
 expect(new T.Box3().setFromObject(display).max.y).toBeGreaterThan(0)
 expect(new T.Box3().setFromObject(gun).max.y).toBeLessThan(0)
})
