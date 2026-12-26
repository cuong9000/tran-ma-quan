import {expect,test} from 'vitest'
import {InstancedMesh,Matrix4,Vector3} from 'three'
import {junk} from './junk'
import {cargoSize,type Landing} from './landing'
import {lowerRamp} from './marines'
import {gangway,rampStart,rampTip} from './shore'

function carrier(){
 const model=junk(true,true)
 model.position.z=-rampStart-gangway.bow
 const load:Landing={phase:'unload',passengers:Array(cargoSize).fill('infantry'),remaining:cargoSize,ramp:1,wait:0,step:1}
 const crew=model.getObjectByName('deck') as InstancedMesh
 const legs=model.getObjectByName('deck-legs') as InstancedMesh
 const draw=(reduced=false)=>{
  lowerRamp(model,load,reduced)
  model.updateMatrixWorld()
 }
 const local=(mesh:InstancedMesh,index:number)=>{
  const matrix=new Matrix4()
  mesh.getMatrixAt(index,matrix)
  return matrix
 }
 const at=(index:number)=>new Vector3().setFromMatrixPosition(local(crew,index).premultiply(crew.matrixWorld))
 draw()
 return {model,load,crew,legs,draw,local,at}
}

test('the front row and plank meet the simulated bow and waterline',()=>{
 const {model,at}=carrier()
 const plank=model.getObjectByName('gangway')!
 const start=plank.localToWorld(new Vector3(0,.065,0))
 const tip=plank.children[1]
 const end=tip.localToWorld(new Vector3(0,.065,tip.position.z))
 expect(start.z).toBeCloseTo(-rampStart)
 expect(start.y).toBeCloseTo(gangway.deck)
 expect(end.z).toBeCloseTo(-rampTip)
 expect(end.y).toBeCloseTo(-gangway.wade)
 for(let i=0;i<2;i++){
  const p=at(i)
  expect(p.x).toBeCloseTo(i?gangway.file:-gangway.file)
  expect(p.z).toBeCloseTo(start.z)
  expect(p.y).toBeCloseTo(start.y)
 }
})

test('the queue advances one row without snapping or retaining ghost boots on the empty deck',()=>{
 const {load,crew,legs,draw,at,local}=carrier()
 const next=at(2)
 load.remaining-=2
 load.step=0
 draw()
 expect(at(0).distanceTo(next)).toBeLessThan(.0001)
 const idle=local(legs,0)
 load.step=.25
 draw()
 expect(at(0).z).toBeGreaterThan(next.z)
 const walking=local(legs,0)
 expect(walking.elements[6]).not.toBeCloseTo(idle.elements[6])
 draw(true)
 expect(local(legs,0).elements[6]).toBeCloseTo(idle.elements[6])
 load.remaining=0
 draw()
 expect([crew.count,legs.count]).toEqual([0,0])
})
