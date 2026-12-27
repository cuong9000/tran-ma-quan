import * as T from 'three'
import type {Enemy} from './game'
import {aimHeight,creature} from './campaigns'
import {aimingFromShore} from './shore'

// A light hit checks the shoulders. Heavy hits also buckle the knees and
// rebound. Only an actual launch interrupts an attack in the simulation.
export function recoil(e:Enemy){
 if(e.struckAt===undefined||e.frozen||e.launch||e.hidden)return 0
 const age=e.age-e.struckAt
 const strength=e.shock??0
 const u=age/(.23+.26*strength)
 if(u<0||u>=1)return 0
 const kick=T.MathUtils.smoothstep(u,0,.16)*(1-T.MathUtils.smoothstep(u,.23,.76))
 const recover=Math.sin(Math.PI*T.MathUtils.smoothstep(u,.55,1))
 return (.36+.64*strength)*(kick-.19*recover)
}

export function applyImpulse(m:T.Group,e:Enemy){
 if(aimingFromShore(e)||e.launch)return
 const sign=e.uid%2?1:-1
 if(e.toss){
  const air=Math.sin(Math.PI*e.toss.age/e.toss.duration)
  m.rotation.x-=.19*e.toss.lift
  m.rotation.z+=sign*.32*air
 }
 const amount=recoil(e)
 if(!amount)return
 const hit=amount*(e.def.isBoss?.13:e.miniBoss||e.id==='bull_demon'?.37:1)*(1-(e.landing?.ramp??0))
 m.rotation.x-=hit*.183
 m.rotation.z+=hit*.083*sign
 if(e.def.lane==='land'){
  m.position.y-=Math.max(hit,0)*.089
  m.rotation.y+=hit*sign*.119
 }
}

// Three short, staggered gilded cuts peel away from the crown, leaving the
// centre of the target and its weak point clear. One depth-tested draw.
export function shockMarks(scene:T.Scene){
 const geometry=new T.OctahedronGeometry(1)
 const material=new T.MeshBasicMaterial({color:0xffdc88,toneMapped:false})
 const cuts=new T.InstancedMesh(geometry,material,48)
 cuts.name='stagger-shards'
 cuts.instanceMatrix.setUsage(T.DynamicDrawUsage)
 cuts.visible=cuts.frustumCulled=false
 scene.add(cuts)
 const joint=new T.Object3D(),color=new T.Color()
 return {
  get count(){return cuts.visible?cuts.count:0},
  update(enemies:readonly Enemy[],clear:boolean,low:boolean){
   cuts.count=0
   if(!clear)for(const e of enemies){
    if(e.hidden||e.reserve||e.frozen||!e.hp||e.launch||e.def.isBoss||e.def.lane==='sea'||e.z< -54)continue
    if(!e.toss&&((e.shock??0)<.53||e.struckAt===undefined))continue
    const t=e.toss?e.toss.age/e.toss.duration:(e.age-e.struckAt!)/.49
    if(t<0||t>=1)continue
    const r=creature(e)==='crawler'?1.05:e.def.lane==='sky'?1.42:.83
    const h=e.y+aimHeight(e)+r*.52
    for(let i=0;i<3;i++){
     const u=T.MathUtils.clamp((t-.043*i)*1.1,0,1),size=Math.sin(Math.PI*u)
     const a=e.uid*1.73+2.094*i+u*2.6
     const w=r*(.57+.62*u)
     joint.position.set(e.x+w*Math.cos(a),h+.46*u+.19*Math.sin(a),e.z+w*Math.sin(a))
     joint.rotation.set(.27*Math.sin(a),-a,.43+.8*u)
     joint.scale.set(.071*size,.226*size,.053*size)
     joint.updateMatrix()
     cuts.setColorAt(cuts.count,color.setRGB(2.6-u,1.8-u,.85-.71*u))
     cuts.setMatrixAt(cuts.count++,joint.matrix)
    }
    if(cuts.count>=(low?18:48))break
   }
   cuts.visible=cuts.count>0
   if(cuts.visible){cuts.instanceMatrix.needsUpdate=true;cuts.instanceColor!.needsUpdate=true}
  },
  dispose(){cuts.removeFromParent();cuts.dispose();geometry.dispose();material.dispose()}
 }
}
