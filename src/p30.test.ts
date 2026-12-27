import {expect,test} from 'vitest'
import * as T from 'three'
import {Game,type Enemy} from './game'
import {pose,Departures} from './actors'
import {applyImpulse,recoil,shockMarks} from './wound'
import {marine,boardingParty} from './marines'
import {rankLod} from './rankLod'
import {unitRanks} from './unitRanks'
import {legion} from './legion'
import {launch,stepArc} from './convergence'
import {dress} from './spiritSurface'
import {enemyModel} from './models'
import {adornBoss,animateBoss} from './bossRegalia'

function shore(){
 const g=new Game()
 g.startPass('coast');g.next();g.update(17)
 const e=g.enemies.find(t=>t.beach&&t.id==='infantry'&&t.z> -30)!
 expect(e).toBeDefined()
 return {g,e}
}

test('low ship crews keep the same seats and two roles with fewer distant facets',()=>{
 const full=boardingParty(),low=boardingParty(true)
 for(const role of ['deck','deck-bows']){
  const a=full.getObjectByName(role) as T.InstancedMesh
  const b=low.getObjectByName(role) as T.InstancedMesh
  expect(b.instanceMatrix.count).toBe(a.instanceMatrix.count)
  expect(b.geometry.index!.count).toBeLessThan(a.geometry.index!.count*.35)
  expect(b.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
 }
})

test('a tiny archer still draws a real morphing bow before attacking',()=>{
 const scene=new T.Scene(),ranks=unitRanks(scene),camera=new T.PerspectiveCamera(62,2,.1,180)
 const model=marine(true),body=model.getObjectByName('body') as T.Mesh
 const {e}=shore()
 const archer={...e,id:'archer',critical:false,stop:37,z:-37}
 const draw=()=>{
  pose(model,archer,false)
  model.updateMatrixWorld()
  ranks.clear(camera,undefined,256)
  ranks.add(model,archer)
  return scene.children.find(n=>n.visible&&(n as T.Mesh).geometry===body.geometry) as T.InstancedMesh|undefined
 }
 expect(draw()).toBeUndefined()
 expect(scene.children.some(n=>n.visible)).toBe(true)
 archer.critical=true;archer.attack=.82
 expect(draw()?.morphTexture).toBeTruthy()
 expect(body.morphTargetInfluences![0]).toBeGreaterThan(0)
 archer.attack=.65
 expect(draw()?.morphTexture).toBeTruthy()
 expect(body.morphTargetInfluences![1]).toBeGreaterThan(0)
 ranks.dispose()
})

test('actual damage drives a reversible jolt without moving the simulation or restarting cooldowns',()=>{
 const {g,e}=shore()
 const hp=e.hp
 const pos=[e.x,e.y,e.z,e.attack]
 g.hit(e,0,false)
 expect(e.struckAt).toBe(e.age)
 expect(e.hp).toBeLessThan(hp)
 const mesh=marine(false)
 e.age+=.085
 const frame=()=>{pose(mesh,e,false);applyImpulse(mesh,e);return mesh.rotation.toArray()}
 expect(recoil(e)).toBeGreaterThan(.25)
 const once=frame()
 expect(frame()).toEqual(once)
 expect([e.x,e.y,e.z,e.attack]).toEqual(pos)
 e.frozen=.5
 expect(recoil(e)).toBe(0)
 e.frozen=0
 e.age+=.6
 expect(recoil(e)).toBe(0)
 expect(frame()).not.toEqual(once)
})

test('a released archer and a flying body share a clock but a nocked arrow never moves off its aim',()=>{
 const {e}=shore()
 const archer={...e,id:'archer',critical:true,stop:12,z:-12,shock:1,struckAt:e.age-.12}
 const bow=marine(true)
 pose(bow,archer,false)
 const prev=bow.rotation.toArray()
 applyImpulse(bow,archer)
 expect(bow.rotation.toArray()).toEqual(prev)
 const foot=marine(false)
 launch(e,1);stepArc(e,.15)
 pose(foot,e,false)
 const tilt=foot.rotation.z
 applyImpulse(foot,e)
 expect(foot.rotation.z).not.toBe(tilt)
 stepArc(e,2)
 expect(e.toss).toBeUndefined()
})

test('heavy shock has bounded gilded shards, hides on freeze, and clears on reduced motion',()=>{
 const {e}=shore(),scene=new T.Scene(),marks=shockMarks(scene)
 const crowd=Array.from({length:200},(_,uid)=>({...e,uid,shock:.9,struckAt:e.age-.15}))
 marks.update(crowd,false,false)
 expect(marks.count).toBe(48)
 expect((scene.children[0] as T.InstancedMesh).instanceMatrix.array.every(Number.isFinite)).toBe(true)
 marks.update(crowd,false,true)
 expect(marks.count).toBe(18)
 marks.update(crowd,true,true)
 expect(marks.count).toBe(0)
 marks.update([{...crowd[0],frozen:1},{...crowd[1],hp:0},{...crowd[2],age:e.age+1}],false,false)
 expect(marks.count).toBe(0)
 marks.dispose()
 expect(scene.children).toHaveLength(0)
})

test.each([false,true])('a fallen rank settles above the sand and is bounded, released and immune to pooled record reuse, low=%s',low=>{
 const {e}=shore(),pool:T.Group[]=[]
 const deaths=new Departures(m=>pool.push(m),true)
 for(let i=0;i<10;i++){
  const m=marine(false)
  const u={...e,x:i*2,uid:i,hp:0,z:-13}
  m.userData.enemy=u
  pose(m,u,false)
  deaths.retire(m,u.uid,0,true,true)
  u.hp=50;u.uid+=500
 }
 const seen:number[]=[]
 const draw=(m:T.Group,u:Enemy)=>{seen.push(u.uid);expect(u.hp).toBe(0);expect(m.position.y).toBeGreaterThan(.8)}
 deaths.update(1.5,false,draw,low)
 expect(seen.length).toBe(low?2:6)
 expect(seen.every(id=>id<10)).toBe(true)
 const first=seen.slice()
 seen.length=0;deaths.update(1.5,false,draw,low)
 expect(seen).toEqual(first)
 deaths.update(4.1,false,undefined,low)
 expect(deaths.bodies).toBe(low?0:6)
 deaths.update(9.1,false,undefined,low)
 expect(pool).toHaveLength(10)
 expect(deaths.bodies).toBe(0)
})

test('submerged and off-field kills skip remains, retry clears the land corpse',()=>{
 const {e}=shore()
 const recycle:T.Group[]=[]
 const deaths=new Departures(m=>recycle.push(m),true)
 for(const z of [-48,-3,-15]){
  const m=marine(false)
  m.userData.enemy={...e,hp:0,z}
  m.position.z=z
  deaths.retire(m,e.uid,0,true,true)
 }
 expect(deaths.bodies).toBe(1)
 deaths.update(.01,true)
 expect(deaths.bodies).toBe(0)
 expect(recycle).toHaveLength(3)
})

test('low dragon LOD retains seven gills on each side and restores the original pair without extra draws',()=>{
 const game=new Game()
 game.start('coast');game.wave=10;game.next()
 const e=game.enemies.find(t=>t.id==='hai_long_vuong')!
 const m=enemyModel(e.id)
 adornBoss(m,e.id)
 const plates:T.Mesh[]=[]
 m.traverse(n=>{if(n instanceof T.Mesh&&n.userData.ornament)plates.push(n)})
 const full=plates[0].geometry
 animateBoss(m,e,false,true)
 expect(plates.length).toBe(2)
 expect(plates[0].geometry.index!.count).toBeLessThan(full.index!.count*.5)
 expect(plates[0].geometry).toBe(plates[1].geometry)
 animateBoss(m,e,true,false)
 expect(plates[0].geometry).toBe(full)
})

test('the distant proxy preserves seams, shares buffers, prevents LOD chatter and never replaces a core or a morph target',()=>{
 const detail=rankLod(),source=new T.SphereGeometry(1,96,64)
 const part=new T.Mesh(source)
 const far=detail.select(part,30)
 expect(far.index!.count).toBeLessThan(source.index!.count*.55)
 expect(far.attributes.position.array.every(Number.isFinite)).toBe(true)
 expect(detail.select(part,44)).toBe(far)
 expect(detail.select(part,51)).toBe(source)
 expect(detail.select(part,44)).toBe(source)
 expect(detail.select(part.clone(),21)).toBe(far)
 part.name='weak'
 expect(detail.select(part,18)).toBe(source)
 expect(part.geometry).toBe(source)
 const bow=marine(true).getObjectByName('body') as T.Mesh
 expect(detail.select(bow,8)).toBe(bow.geometry)
 let released=0
 far.addEventListener('dispose',()=>released++)
 detail.dispose()
 expect(released).toBe(1)
})

test('a 500-unit formation uses two distant draws and no more than 70,000 triangles, with a separate death snapshot',()=>{
 const game=new Game(),scene=new T.Scene()
 game.start('mountain');game.next()
 const base=game.enemies.find(t=>t.id==='vanguard')!
 const pack=legion(scene)
 const camera=new T.PerspectiveCamera(49,16/9,.05,550)
 camera.position.set(0,7,0);camera.lookAt(0,2,-37);camera.updateMatrixWorld()
 const army=Array.from({length:500},(_,i)=>({...base,uid:i+1,x:(i%25-12)*3.4,y:1,z:-80-4*Math.floor(i/25)}))
 pack.update(army,0,false,false,camera,720)
 const batches=scene.children.filter((b):b is T.InstancedMesh=>b instanceof T.InstancedMesh&&b.count>0)
 const triangles=batches.reduce((n,b)=>n+b.count*b.geometry.index!.count/3,0)
 expect(batches).toHaveLength(2)
 expect(pack.counts.far).toBe(500)
 expect(triangles).toBeLessThanOrEqual(70000)
 console.log('500 distant crawlers',triangles,'triangles')
 army[0].hp=0
 pack.down(army[0],1)
 army[0].uid=900;army[0].hp=40
 pack.update(army,1.15,false,false,camera,720)
 expect(pack.counts.falling).toBe(1)
 pack.update(army,1.9,false,false,camera,720)
 expect(pack.counts.falling).toBe(0)
 pack.dispose()
 expect(scene.children).toHaveLength(0)
})

test('all three crawler tiers can coexist, only the nearest arm winds up and the attack is reproducible',()=>{
 const game=new Game(),scene=new T.Scene(),camera=new T.PerspectiveCamera(49,16/9,.05,550)
 game.start('mountain');game.next()
 const pack=legion(scene)
 const base=game.enemies.find(t=>t.id==='vanguard')!
 const units=[-13,-50,-90].map((z,i)=>({...base,z,y:1,x:0,uid:i+1,age:1,critical:true,attack:.33}))
 camera.position.y=6;camera.lookAt(0,0,-30);camera.updateMatrixWorld()
 const frame=(reduced=false)=>{
  pack.update(units,2,reduced,false,camera,720)
  return (scene.children as T.InstancedMesh[]).filter(m=>m.count).flatMap(m=>Array.from(m.instanceMatrix.array.slice(0,16)))
 }
 const wind=frame()
 expect(pack.counts).toMatchObject({near:1,mid:1,far:1})
 const still=frame(true)
 units[0].attack=.03
 expect(frame()).not.toEqual(wind)
 expect(frame(true)).toEqual(still)
 pack.dispose()
})

test('organic fur keeps its own roughness, ranked geometry is disposable across regions',()=>{
 const m=enemyModel('wolf'),scene=new T.Scene(),units=unitRanks(scene)
 const fur:T.Mesh[]=[]
 m.traverse(n=>{if(n instanceof T.Mesh&&n.material.userData.organic)fur.push(n)})
 expect(fur.length).toBeGreaterThan(0)
 const coat=fur[0].material
 dress(m,'wolf')
 expect(fur[0].material).toBe(coat)
 m.position.z=-100;m.updateMatrixWorld()
 const camera=new T.PerspectiveCamera()
 const e={id:'cavalry',hp:1,field:true} as Enemy
 for(let i=0;i<2;i++){
  units.clear(camera,undefined,400)
  units.add(m,e)
  expect(scene.children.length).toBeGreaterThan(0)
  units.dispose()
  expect(scene.children.length).toBe(0)
 }
})
