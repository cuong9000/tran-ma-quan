import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {wardOrder,DefensePlan} from './defensePlan'
import {formations} from './command'
import {spiritWard,wardSlot} from './spiritWard'
import {defenceFx} from './defenceFx'
import {arrayFx} from './arrayFx'
import {english} from './i18n'

function camp(){
 const g=new Game()
 g.startCampaign('mountain',39)
 g.wave=6;g.kills=200;g.state='intermission'
 g.garrison.build(g,'ward',0)
 return g
}

test('three translated cards, stable prices, no debit until confirmation, unlock once',()=>{
 const g=camp(),plan=new DefensePlan()
 const enter=(...steps:string[])=>steps.forEach(a=>plan.handle(a,g))
 const html=()=>plan.html(g,'')
 const initial=g.command.souls(g)
 enter('arts','site-0')
 expect(plan.choosing).toBe(true)
 const deck=html()
 expect([...deck.matchAll(/data-a="element-(\w+)"/g)].map(m=>m[1])).toEqual(wardOrder)
 expect(deck.match(/36<\/b>/g)).toHaveLength(2)
 for(const {name,info} of Object.values(formations)){
  expect(deck).toContain(name)
  expect(deck).toContain(info)
  expect(english(info)).not.toMatch(/[À-ỹ]/)
 }
 enter('element-blades','change','element-lotus','detail')
 expect(plan.choosing).toBe(false)
 expect(g.command.souls(g)).toBe(initial)
 expect(g.garrison.sites[0]?.art).toBe('ward')
 enter('change','element-lotus','attune-lotus','change')
 expect(html().match(/36<\/b>/g)).toHaveLength(1)
 enter('element-ward','attune-ward','change','element-lotus','attune-lotus')
 expect(g.command.souls(g)).toBe(initial-36)
 const poor=camp()
 poor.kills=0
 plan.reset(true);plan.select(poor,0)
 plan.handle('element-blades',poor)
 expect(plan.html(poor,'')).toContain('Thiếu 36 Ma Hồn')
 expect(plan.handle('attune-blades',poor)).toBe(false)
})

test.each(wardOrder)('%s keeps its octagonal footprint, height split and distinct ranks',art=>{
 const sizes=[]
 for(let level=1;level<=3;level++){
  const ward=spiritWard(art,level)
  ward.update(0,true,false)
  const [body,crown]=ward.root.children
  const bounds=(o:T.Object3D)=>new T.Box3().setFromObject(o,true)
  const {x,y,z}=bounds(body).getSize(new T.Vector3())
  const scale=1+.15*(level-1)
  expect(y).toBeCloseTo(2*scale,3)
  expect(crown.position.y).toBeCloseTo(y,3)
  expect(bounds(crown).max.y/scale).toBeCloseTo(5,1)
  sizes.push([x,z])
  if(art==='blades'){
   expect(ward.swords).toHaveLength(6)
   expect(ward.swords.filter(s=>s.position.x<0)).toHaveLength(3)
   expect(ward.swords.every(s=>new T.Vector3(0,1,0).applyQuaternion(s.quaternion).y>.87)).toBe(true)
   expect(!!ward.root.getObjectByName('six-blade-seal')).toBe(level===3)
  }
  if(art==='ward')expect(!!ward.root.getObjectByName('vault-honeycomb')).toBe(level===3)
  if(art==='lotus')expect(ward.root.getObjectByName('Golden shield halo')!.visible).toBe(level===3)
  for(const low of [true,false])for(const age of [0,.31,.71,1.4,Infinity]){
   ward.update(7,false,low,age)
   ward.root.updateMatrixWorld(true)
   ward.root.traverse(o=>expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true))
  }
  ward.dispose()
 }
 expect(sizes[0]).toEqual(sizes[1])
 expect(sizes[0]).toEqual(sizes[2])
})

test('preview replacement releases old geometry and quiet mode holds its pose',()=>{
 const host=new T.Group(),slot=wardSlot(host)
 const ward=slot.show('ward',3),dome=ward.root.getObjectByName('restoring-vault')!
 expect(slot.show('ward',3)).toBe(ward)
 ward.update(.1,false,false,.1)
 expect(dome.scale.y).toBeLessThan(.14)
 ward.update(1.4,false,false,1.4)
 expect(dome.scale.y).toBeCloseTo(1)
 ward.update(.2,true,false,.2)
 expect(dome.scale.y).toBeCloseTo(1)
 let freed=0
 ward.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.addEventListener('dispose',()=>freed++)})
 const next=slot.show('lotus',2)
 expect(freed).toBeGreaterThan(0)
 expect(host.children).toEqual([next.root])
 next.update(.7,false,false,.7)
 expect(next.root.getObjectByName('Emerald healing streams')!.visible).toBe(true)
 next.update(.7,true,false,.7)
 expect(next.root.getObjectByName('Emerald healing streams')!.visible).toBe(false)
 slot.clear()
 expect(host.children).toHaveLength(0)
})

test('shield release follows first blocked hit, never the independent sword beat',()=>{
 const g=camp(),d=g.garrison,c=g.command
 d.build(g,'ward',1);c.attune(g,'blades',1);c.attune(g,'ward',0)
 g.next()
 const scene=new T.Scene(),fx=arrayFx(scene)
 const beat=()=>{
  fx.update(g,true,false,false)
  return (scene.children[0].children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.uniforms.beat.value
 }
 for(const e of g.enemies)e.z=-30
 const noop=()=>{}
 c.update(g,.01,noop)
 expect(c.swordTargets).toHaveLength(6)
 expect(beat().z).toBe(0)
 c.update(g,3,noop)
 d.absorb(12)
 expect(beat().z).toBe(0)
 d.update(g,11,noop);c.update(g,11,noop)
 expect(c.fieldAge).toBe(0)
 expect(beat().z).toBe(0)
 expect(d.shield).toBe(d.maxShield-12)
 d.absorb(2);d.update(g,2.99,noop)
 expect(beat().y).toBeCloseTo(1)
 d.update(g,.01,noop)
 expect(d.shieldAge).toBe(0)
 expect(d.shield).toBe(d.maxShield)
 expect(beat().z).toBe(1)
 fx.dispose()
})

test('six pooled contacts stay in place after the targets move, and reduced motion suppresses trails',()=>{
 const g=camp(),c=g.command,d=g.garrison
 d.build(g,'ward',3)
 for(const i of [0,3])c.attune(g,'blades',i)
 g.next()
 for(const e of g.enemies)e.z=-30
 const contacts:number[]=[]
 c.update(g,.01,(_,e)=>{contacts.push(e.uid);e.z=-120})
 expect(new Set(contacts).size).toBe(6)
 expect(c.swordTargets.map(p=>p.z)).toEqual(Array(6).fill(-30))
 const scene=new T.Scene(),fx=defenceFx(scene,new T.PerspectiveCamera())
 c.update(g,.39,()=>{})
 for(const low of [true,false]){
  fx.update(g,false,false,low)
  const band=scene.getObjectByName('shot-wake') as T.InstancedMesh
  const blades=scene.getObjectByName('shot-blades') as T.InstancedMesh
  expect(blades.count).toBe(6)
  expect(band.count).toBe(6*(low?5:9))
  expect(band.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  fx.update(g,false,true,low)
  expect(band.count).toBe(0)
 }
 for(const e of g.enemies)e.z=-120
 c.update(g,13.61,()=>{})
 expect(c.swordTargets).toHaveLength(0)
 fx.dispose()
})
