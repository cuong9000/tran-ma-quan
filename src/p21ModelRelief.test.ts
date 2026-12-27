import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {pose} from './actors'
import {enemyModel} from './models'
import {Forge} from './meshForge'
import {iris} from './p21ModelRelief'

test.each(['garnet','azure','onyx','jade'] as const)('the %s cabochon is convex, front-facing, and has no weak collision tag',cut=>{
 const f=new Forge()
 iris(f,[0,0,0],1,.3,cut)
 const model=f.finish()
 expect(model.children.map(m=>m.name)).toEqual(['energy'])
 const mesh=model.children[0] as T.Mesh
 const {position,color,normal}=mesh.geometry.attributes
 expect(position.count).toBe(color.count)
 expect(normal.array.every(Number.isFinite)).toBe(true)
 expect(Math.min(...Array.from({length:normal.count},(_,i)=>normal.getZ(i)))).toBeGreaterThan(0)
 const depth=(x:number)=>new T.Raycaster(new T.Vector3(x,.02,1),new T.Vector3(0,0,-1))
  .intersectObject(mesh)[0].point.z
 expect(depth(0)).toBeGreaterThan(depth(.76))
 expect(depth(.76)).toBeGreaterThan(depth(.972))
 mesh.geometry.dispose()
})

test.each(['demon_emperor','sky_phoenix','mountain_king','hai_long_vuong','grove_lord'])(
 '%s retains unobstructed gold targeting and reuses the sculpted geometry',id=>{
  const a=enemyModel(id),b=enemyModel(id)
  const meshes=(m:T.Group)=>{
   const parts:T.Mesh[]=[]
   m.traverse(n=>{if(n instanceof T.Mesh)parts.push(n)})
   return parts
  }
  const first=meshes(a),second=meshes(b)
  expect(first.filter(m=>m.name==='weak')).toHaveLength(1)
  expect(first.every((m,i)=>m.geometry===second[i].geometry)).toBe(true)
  expect(first.every(m=>m.geometry.getAttribute('position').array.every(Number.isFinite))).toBe(true)
  a.position.set(0,1,-40)
  a.updateMatrixWorld()
  const target=a.getObjectByName('weak')!
  const eye=new T.Vector3(0,7,0)
  const aim=new T.Box3().setFromObject(target).getCenter(new T.Vector3())
  const direct=new T.Raycaster(eye,aim.sub(eye).normalize()).intersectObject(a,true)
  expect(direct[0].object).toBe(target)
 })

test('the phoenix fans its outer feathers behind the wing beat and settles on reduced motion',()=>{
 const game=new Game()
 game.start('heaven')
 game.wave=10
 game.next()
 const boss=game.enemies.find(e=>e.id==='sky_phoenix')!
 const m=enemyModel(boss.id)
 const wing=m.getObjectByName('wing1')!
 const wrist=wing.getObjectByName('primaries')!
 const other=m.getObjectByName('wing-1')!.getObjectByName('primaries')!
 expect((wrist.children[0] as T.Mesh).geometry).toBe((other.children[0] as T.Mesh).geometry)
 pose(m,boss,false)
 const start=wrist.rotation.z
 game.update(.55)
 pose(m,boss,false)
 expect(wrist.rotation.z).not.toBeCloseTo(start)
 expect(wrist.rotation.z).toBeCloseTo(other.rotation.z)
 pose(m,boss,true)
 expect(wrist.rotation.z).toBe(0)
 expect(wrist.rotation.y).toBe(0)
})
