import * as T from 'three'
import {fieldHeight,type Campaign} from './campaigns'
import type {Enemy} from './game'
import {sandHeight,shoreDepth} from './shore'

const enamel={coast:0x317d92,mountain:0xaa2c19,grove:0x78ca80,heaven:0x64ddf3,abyss:0xed381a}
const capacity=24
type Remnant={x:number,y:number,z:number,start:number,angle:number,heavy:boolean,dye:number,ice:boolean}

// Small plates and broken weapons stay on the battlefield after the original
// model has been returned to the pool. Nothing here can participate in hits.
export function relics(scene:T.Scene){
 const surface=new T.MeshStandardMaterial({roughness:.49,metalness:.38})
 const debris=new T.InstancedMesh(new T.OctahedronGeometry(1),surface,capacity*8)
 debris.name='fallen-armour'
 debris.frustumCulled=false
 debris.visible=false
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(debris)
 const o=new T.Object3D(),color=new T.Color(),list:Remnant[]=[]
 function put(x:number,y:number,z:number,yaw:number,roll:number,w:number,h:number,d:number,tint:number){
  o.position.set(x,y,z)
  o.rotation.set(0,yaw,roll,'YXZ')
  o.scale.set(w,h,d)
  o.updateMatrix()
  debris.setColorAt(debris.count,color.setHex(tint))
  debris.setMatrixAt(debris.count++,o.matrix)
 }
 return {
  get count(){return list.length},
  hit(e:Enemy,region:Campaign,time:number){
   if(e.z> -6||e.z< -78||e.def.lane==='sea'||region==='coast'&&e.z<=-shoreDepth)return
   const heavy=!!(e.miniBoss||e.def.isBoss||e.id==='bull_demon'||e.id==='catapult'||e.id==='siege_ram')
   // Space out simultaneous impacts from an area attack.
   if(!heavy&&list.some(r=>(r.x-e.x)**2+(r.z-e.z)**2<3.5))return
   const air=e.def.lane==='sky'
   const y=region==='coast'?sandHeight(e.z):region==='mountain'?fieldHeight(-e.z):1
   const drop=air?Math.sqrt(Math.max(0,(e.y-y)/(e.y+8))):0
   if(list.length===capacity)list.shift()
   list.push({x:e.x+(e.uid%2?1:-1)*2.2*Math.sin(Math.PI*.84*drop),y,
    z:e.z+(air?3.8*drop:-.44),start:time+(air?1.45*drop:heavy?.86:.51),
    angle:e.uid*2.4,heavy,dye:enamel[region],ice:e.frozen>0})
  },
  update(time:number,low:boolean,clear:boolean){
   if(clear)list.length=0
   const limit=low?12:capacity
   if(list.length>limit)list.splice(0,list.length-limit)
   debris.count=0
   for(let i=list.length-1;i>=0;i--){
    const r=list[i],t=time-r.start
    if(t>14){list.splice(i,1);continue}
    if(t<0)continue
    const size=(r.heavy?1.65:1)*(1-T.MathUtils.smoothstep(t,11,14))
    const u=Math.min(1,t/.72),travel=u*(2-u)
    const {x,y,z,angle:a}=r
    // One half-buried blade with a brass guard. Chips make a smaller,
    // second bounce before settling flush against the ground.
    const roll=-.18-.97*travel,offset=size*.55
    const h=y+.21*size+1.6*u*(1-u)
    put(x,h,z,a,roll,.1*size,1.04*size,.06*size,0x96a2ac)
    put(x-Math.sin(roll)*Math.cos(a)*offset,h+Math.cos(roll)*offset,
     z+Math.sin(roll)*Math.sin(a)*offset,a,roll,.36*size,.085*size,.094*size,0xe89b3e)
    for(let j=0;j<(low?3:6);j++){
     const phase=a+j*2.4,s=Math.min(1,t/(.39+j*.05)),k=Math.max(0,(s-.72)/.28)
     const lift=s<.72?6*s*(.72-s):.42*k*(1-k)
     const distance=size*(.41+.16*j)*s*(2-s)
     put(x+Math.cos(phase)*distance,y+size*(.084+lift),z+Math.sin(phase)*distance,
      phase,(1-s)*5,.24*size,.11*size,.38*size,r.ice?0x83eaff:j%3===0?r.dye:j%3===1?0xa6713c:0x393441)
    }
   }
   debris.visible=debris.count>0
   if(debris.visible){
    debris.instanceMatrix.needsUpdate=true
    debris.instanceColor!.needsUpdate=true
   }
  },
  dispose(){
   debris.removeFromParent()
   debris.geometry.dispose()
   surface.dispose()
   debris.dispose()
   list.length=0
  }
 }
}
