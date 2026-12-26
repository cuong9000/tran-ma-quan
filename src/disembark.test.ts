import {expect,test} from 'vitest'
import {Game,frostDuration,type Enemy} from './game'
import {cargoLabel,cargoSize} from './landing'
import * as T from 'three'
import {junk} from './junk'
import {lowerRamp,marine} from './marines'
import {unitRanks} from './unitRanks'
import {rider} from './rider'
import {pose} from './actors'
import {beachEye,gangway,rampStart} from './shore'
import {replay,start,impact,end} from '../ops/shipwreckReplay'
import {regionalWave} from './regionalAssault'

function launch(wave:number){
 const g=new Game()
 g.startPass('coast')
 g.wave=wave
 g.next()
 return g
}

test('each ship lands its own guards, archers and riders in formation across all ten waves',()=>{
 for(let wave=1;wave<=10;wave++){
  const g=launch(wave)
  const ships=g.enemies.filter(e=>e.landing).map(e=>({track:e.track,passengers:[...e.landing!.passengers]}))
  const {open,packets}=regionalWave('coast',wave)
  const expected:string[]=[]
  for(let row=0;row<ships.length*cargoSize/2;row++){
   const ids=row?packets[(row-1)%packets.length]:open
   expected.push(ids.find(id=>id==='archer'||id==='cavalry')??'infantry','infantry')
  }
  expect(ships.flatMap(e=>e.passengers).sort()).toEqual(expected.sort())
  let closest=Infinity,why=''
  for(let n=0;n<30*(wave===1?24:16);n++){
   g.update(1/30)
   const army=g.enemies.filter(e=>e.beach)
   for(let i=0;i<army.length;i++)for(let j=0;j<i;j++){
    const a=army[i],b=army[j]
    const d=(a.x-b.x)**2+(a.z-b.z)**2
    if(d>=closest)continue
    closest=d
    const describe=(e:Enemy)=>[e.id,e.track,e.x.toFixed(2),e.z.toFixed(2)]
    why=[wave,(n/30).toFixed(2),describe(a),describe(b)].join(' / ')
   }
  }
  const landed=g.enemies.filter(e=>e.beach)
  for(const e of ships){
   const {passengers}=e
   expect(passengers).toHaveLength(cargoSize)
   expect(passengers.slice(2)).not.toContain('cavalry')
   expect(landed.filter(a=>Math.round(a.track/4)===e.track).map(a=>a.id)).toEqual(passengers)
  }
  expect(Math.sqrt(closest),why).toBeGreaterThan(1.1)
 }
})

test('freezing one ship, losing a neighbour and changing wave do not reroll passengers',()=>{
 const g=launch(3)
 const [a,b]=g.enemies.filter(e=>e.landing)
 const load=a.landing!,ids=[...load.passengers]
 expect(cargoLabel(load)).toBe('8 lính (2 kỵ binh, 1 cung thủ)')
 a.frozen=2
 while(b.hp)g.hit(b,1,false)
 g.wave=4
 g.update(4)
 expect(a.landing!.remaining).toBe(8)
 g.update(2.3)
 expect(cargoLabel(load)).toBe('6 lính (1 cung thủ)')
 g.update(4)
 expect(g.enemies.filter(e=>e.beach&&Math.abs(e.track)<2).map(e=>e.id)).toEqual(ids)
 expect(cargoLabel(load)).toBe('Thuyền trống')
})

test('two mounted seats hand off at the bow without changing pose or leaving ghost targets',()=>{
 const g=launch(3)
 const hull=g.enemies.find(e=>e.landing&&e.track===0)!
 const load=hull.landing!,m=junk(true,true)
 const draw=(step:number)=>{
  load.step=step
  lowerRamp(m,load)
  m.updateMatrixWorld()
 }
 const batch=(name:string)=>m.getObjectByName(name) as T.InstancedMesh
 const seat=(name:string)=>m.getObjectByName('deck-horse-'+name) as T.Mesh
 const position=(mesh:T.InstancedMesh,index:number)=>{
  const matrix=new T.Matrix4()
  mesh.getMatrixAt(index,matrix)
  return new T.Vector3().setFromMatrixPosition(matrix.premultiply(mesh.matrixWorld))
 }
 m.position.z=-rampStart-gangway.bow
 load.ramp=1
 draw(.5)
 const left=seat('left'),right=seat('right')
 const riders=[left,right]
 expect(left.geometry).toBe(right.geometry)
 expect(left.morphTargetInfluences!.some(w=>w>0)).toBe(true)
 expect([batch('deck').count,batch('deck-bows').count,batch('deck-legs').count]).toEqual([5,1,12])
 draw(1)
 const next=position(batch('deck'),0),bow=position(batch('deck-bows'),0)
 for(const [i,seat] of riders.entries()){
  const side=2*i-1
  const model=rider()
  const e={...hull,id:'cavalry',landing:undefined,track:1.5*side,x:side*gangway.file,y:gangway.deck,z:-rampStart,heading:0,beach:true}
  pose(model,e,false)
  model.updateMatrixWorld()
  expect(new T.Vector3().setFromMatrixPosition(seat.matrixWorld).distanceTo(model.position)).toBeLessThan(.0001)
  expect(Math.sign(seat.matrixWorld.determinant())).toBe(Math.sign(model.matrixWorld.determinant()))
  expect(seat.morphTargetInfluences!.every(w=>w===0)).toBe(true)
  e.z+=gangway.run/2
  pose(model,e,false)
  expect(Math.tan(model.rotation.x)).toBeCloseTo((gangway.deck+gangway.wade)/gangway.run)
 }
 load.remaining-=2
 draw(0)
 expect(position(batch('deck'),0).distanceTo(next)).toBeLessThan(.0001)
 expect(position(batch('deck-bows'),0).distanceTo(bow)).toBeLessThan(.0001)
 expect(riders.every(h=>!h.visible&&!h.layers.mask)).toBe(true)
 load.remaining=0
 draw(0)
 expect([batch('deck').count,batch('deck-bows').count,batch('deck-legs').count]).toEqual([0,0,0])
 load.remaining=8
 draw(0)
 expect(riders.every(h=>h.visible&&h.layers.mask===1)).toBe(true)
})

test('aiming at either mounted file hits the same surface as its rendered instances',()=>{
 const g=launch(3)
 g.update(6.5)
 const pair=g.enemies.filter(e=>e.beach&&e.id==='cavalry'&&Math.abs(e.track)<2)
 expect(pair).toHaveLength(2)
 const scene=new T.Scene(),ranks=unitRanks(scene)
 const models=pair.map(e=>{
  const m=rider()
  pose(m,e,false)
  m.updateMatrixWorld()
  ranks.add(m,e)
  return m
 })
 scene.updateMatrixWorld()
 const eye=new T.Vector3(0,beachEye,0)
 for(const m of models){
  const pos=m.localToWorld(new T.Vector3(0,1.37,0))
  const ray=new T.Raycaster(eye,pos.sub(eye).normalize())
  const direct=ray.intersectObject(m,true)[0]
  const rendered=ray.intersectObjects(scene.children,false)[0]
  expect(direct).toBeDefined()
  expect(rendered.point.distanceTo(direct.point)).toBeLessThan(.001)
 }
 ranks.clear()
 expect(scene.children.every(b=>(b as T.InstancedMesh).count===0)).toBe(true)
 ranks.dispose()
 expect(scene.children).toHaveLength(0)
})

test('frost holds the bow at full draw and instanced archers release independently',()=>{
 const g=launch(2)
 g.update(7.2)
 const a=g.enemies.find(e=>e.id==='archer'&&Math.abs(e.track)<2)!
 for(let n=0;n<960&&(!a.critical||a.attack>.818);n++)g.update(1/120)
 const rig=marine(true),body=rig.getObjectByName('body') as T.Mesh
 const weights=body.morphTargetInfluences!
 pose(rig,a,false)
 expect(weights[0]).toBeCloseTo(1)
 expect(g.skill(0)).toBe(true)
 g.update(.4)
 pose(rig,a,false)
 expect(weights[0]).toBeCloseTo(1)
 const scene=new T.Scene(),ranks=unitRanks(scene)
 rig.updateMatrixWorld()
 ranks.add(rig,a)
 g.update(frostDuration-.4+.15)
 pose(rig,a,false)
 expect(weights[1]).toBeCloseTo(1)
 rig.updateMatrixWorld()
 ranks.add(rig,a)
 const batch=scene.children.find(b=>(b as T.Mesh).geometry===body.geometry) as T.InstancedMesh
 expect(batch.count).toBe(2)
 batch.getMorphAt(0,body)
 expect(weights[0]).toBeCloseTo(1)
 batch.getMorphAt(1,body)
 expect(weights[1]).toBeCloseTo(1)
 ranks.dispose()
})

test('the archer replay follows a complete volley in landscape and portrait',()=>{
 const clip=replay(new T.Scene(),new T.Group(),{uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(1280,720)}})
 for(const aspect of [16/9,390/844]){
  clip.reset('cung-thu')
  let seenDraw=false,seenRelease=false
  for(let n=0;n<120&&clip.time<end;n++){
   const army=clip.frame(.085,aspect,aspect<1)
   const a=army.find(e=>e.id==='archer'&&Math.abs(e.track)<2)!
   for(const y of [.4,1.85]){
    const p=new T.Vector3(a.x,a.y+y,a.z).project(clip.camera)
    expect(Math.max(Math.abs(p.x),Math.abs(p.y))).toBeLessThan(.75)
   }
   if(a.z!==-25||!a.critical)continue
   if(a.attack>.72&&a.attack<1)seenDraw=true
   if(seenDraw&&a.attack<.72&&clip.volley)seenRelease=true
  }
  expect(seenRelease).toBe(true)
  expect(clip.wood).toBe(0)
 }
})

test('the cavalry replay keeps both riders in frame from boarding to the wall, then switches back',()=>{
 const scene=new T.Scene(),layer=new T.Group()
 const clip=replay(scene,layer,{uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(1280,720)}})
 for(const aspect of [16/9,390/844]){
  clip.reset('do-bo')
  let atWall=0
  for(let n=0;n<120&&clip.time<end;n++){
   const army=clip.frame(.085,aspect,aspect<1)
   const riders=army.filter(e=>e.beach&&e.id==='cavalry'&&Math.abs(e.track)<2)
   if(clip.time>impact)expect(riders).toHaveLength(2)
   for(const horse of riders){
    const p=new T.Vector3(horse.x,horse.y+1.8,horse.z).project(clip.camera)
    expect(Math.max(Math.abs(p.x),Math.abs(p.y)),String(clip.time)).toBeLessThan(.78)
    if(horse.z===-12)atWall++
   }
  }
  expect(atWall).toBeGreaterThan(0)
  expect(clip.wood).toBe(0)
  clip.reset('thuyen-chim')
  expect(clip.time).toBe(start)
  clip.frame(0,aspect,false)
  expect(scene.getObjectByName('cavalry')).toBeUndefined()
 }
})
