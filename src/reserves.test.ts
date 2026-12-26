import {expect,test} from 'vitest'
import {Raycaster,Scene,Vector3,InstancedMesh} from 'three'
import {columns,capacity} from './reserves'
import {reserveModels} from './reserveModels'
import {Game,type Enemy} from './game'

const sectors=Object.keys(columns) as Array<keyof typeof columns>
function start(sector:keyof typeof columns){
 const game=new Game()
 game.start(sector,true)
 game.next()
 return game
}
const position=(e:Enemy)=>new Vector3(e.x,e.y,e.z)

test.each(sectors)('%s fields real reserves with bounded rows and an unbroken path into combat',sector=>{
 const g=start(sector)
 const troops=g.enemies.filter(e=>e.reserve)
 const plan=columns[sector]
 expect(troops).toHaveLength(capacity(sector))
 expect(troops.every(e=>e.id===plan.id&&e.z<=-90)).toBe(true)
 const first=troops.reduce((a,b)=>a.z>=b.z?a:b)
 const {uid}=first
 const hit=g.hit(first,0,false)
 expect(hit).toBeGreaterThan(0)
 const hp=first.hp
 const before=position(first)
 g.pause()
 g.update(2)
 g.resume()
 expect(g.skill(0)).toBe(true)
 g.update(.7)
 expect(position(first)).toEqual(before)
 let dispatched=false
 for(let t=0;t<350;t++){
  const p=position(first)
  g.update(.05)
  expect(position(first).distanceTo(p)).toBeLessThan(1.12)
  if(!first.reserve){
   expect(first.uid).toBe(uid)
   expect(first.hp).toBe(hp)
   if(sector!=='coast')expect(first.x*before.x).toBeGreaterThan(0)
   dispatched=true
   if(!first.arrival)break
  }
 }
 expect(dispatched).toBe(true)
 expect(first.arrival).toBeUndefined()
 expect(first.z).toBeGreaterThan(-66)
 const rear=g.enemies.filter(e=>e.reserve)
 expect(rear.length).toBeLessThanOrEqual(capacity(sector))
 for(let col=0;col<plan.files;col++){
  const file=rear.filter(e=>e.reserve!.file===col)
  expect(file.length).toBeLessThanOrEqual(plan.rows)
  for(let i=1;i<file.length;i++)expect(file[i-1].z-file[i].z).toBeGreaterThanOrEqual(plan.spacing-.01)
 }
 const ships=g.enemies.filter(e=>e.id.endsWith('ship')&&!e.reserve)
 expect(new Set(ships.map(e=>e.track)).size).toBe(ships.length)
})

test.each(sectors)('%s counts long-range kills and replenishes only during continuous defence',sector=>{
 const g=start(sector)
 const target=g.enemies.find(e=>e.reserve)!
 const uid=target.uid
 for(let i=0;target.hp&&i<6;i++)g.hit(target,2,false)
 expect(g.kills).toBe(1)
 g.update(2.7)
 expect(g.enemies.some(e=>e.uid===uid)).toBe(false)
 expect(g.enemies.filter(e=>e.reserve)).toHaveLength(capacity(sector))
 expect(g.enemies.some(e=>e.reserve&&e.z< -125)).toBe(true)
 g.start(sector,false)
 g.next()
 g.update(12)
 expect(g.enemies.every(e=>!e.reserve)).toBe(true)
})

test('far models hit the nearest visible geometry and leave no invisible targets on a map switch',()=>{
 const scene=new Scene()
 const layer=reserveModels(scene)
 const origin=new Vector3(0,7,0)
 for(const sector of sectors){
  const g=start(sector)
  g.update(7)
  layer.update(g.enemies,false)
  const list=scene.children.filter((m):m is InstancedMesh=>m instanceof InstancedMesh&&m.count>0)
  expect(list.length).toBeLessThanOrEqual(2)
  expect(list[0].count).toBe(g.enemies.filter(e=>e.reserve).length)
  const enemy=g.enemies.find(e=>e.reserve)!
  const aim=position(enemy)
  aim.y+=sector==='coast'?5:sector==='heaven'?2:1.66
  const ray=new Raycaster(origin,aim.sub(origin).normalize(),0,150)
  expect(layer.trace(ray,150)?.enemy.reserve).toBeDefined()
  expect(layer.trace(ray,12)).toBeUndefined()
  layer.update([],false)
  expect(layer.trace(ray,150)).toBeUndefined()
  expect(list.every(m=>!m.count)).toBe(true)
 }
 layer.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each(sectors)('%s fallen reserves finish their animation without blocking a second shot',sector=>{
 const g=start(sector)
 const e=g.enemies.find(t=>t.reserve)!
 const scene=new Scene(),layer=reserveModels(scene)
 layer.update([e],false,0)
 const batch=scene.children[0] as InstancedMesh
 const origin=new Vector3(0,7,0)
 const aim=position(e)
 aim.y+=sector==='coast'?5:sector==='heaven'?2:1.66
 const ray=new Raycaster(origin,aim.sub(origin).normalize(),0,155)
 expect(layer.trace(ray,155)?.enemy).toBe(e)
 const frontline=g.enemies.find(t=>!t.reserve)!
 while(e.hp>0)g.hit(e,2,false)
 layer.update([frontline],false,.1)
 expect(batch.count).toBe(1)
 expect(layer.trace(ray,155)).toBeUndefined()
 layer.update([frontline],false,2.2)
 expect(batch.count).toBe(0)
 layer.dispose()
})
