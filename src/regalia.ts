import * as T from 'three'
import type {Enemy} from './game'
import type {Campaign} from './campaigns'
import {ritualTime} from './ascension'

// Spine, enamel faces and two fluted gilt edges share a single mesh. The
// anchor remains behind the vulnerable core so these purely decorative
// limbs never block a shot. One pair unfolds at a time from the shoulders.
function quill(){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const rows=[[0,.06,0],[.14,.29,.04],[.31,.19,.055],[.6,.136,.105],[.84,.09,.192],[1,.003,.29]]
 rows.forEach(([y,w,bend],row)=>{
  for(const fraction of [-1,-.74,0,.74,1]){
   const edge=Math.abs(fraction)
   vertices.push(w*fraction,y,bend+w*(1-edge)*.8)
   colors.push(...(edge===1?[1.9,2.1,3.4]:edge===0?[1.51,1.36,1.35]:[.37,.34,.35]))
  }
  if(row)for(let i=0;i<4;i++){
   const j=(row-1)*5+i
   indices.push(j,j+1,j+5,j+5,j+1,j+6)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
const regiments={
 mountain:{radius:4.9,height:3.1,start:.53,fan:1.11,hue:0xb33117,tip:0xffcc55},
 coast:{radius:9.7,height:7.3,start:.21,fan:1.62,hue:0x00c8d4,tip:0xf4e8a2},
 grove:{radius:6.4,height:5.7,start:.44,fan:2.55,hue:0x7ed724,tip:0xeb74fa},
 heaven:{radius:7.3,height:0,start:1.44,fan:1.51,hue:0xf65918,tip:0xffdb5a},
 abyss:{radius:7.8,height:7.2,start:.14,fan:1.86,hue:0xab1859,tip:0xff882b}
}

export function regalia(scene:T.Scene){
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false})
 const mesh=new T.InstancedMesh(quill(),mat,48)
 mesh.frustumCulled=false
 mesh.name='ascendant-crest'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.visible=false
 scene.add(mesh)
 const vane=new T.Object3D(),tint=new T.Color(),base=new T.Color(),tip=new T.Color()
 return {
  get count(){return mesh.count},
  update(e:Enemy|undefined,zone:Campaign,reduced:boolean,low:boolean){
   mesh.count=0
   mesh.visible=false
   const a=e?.awakening
   if(!e||!a||e.hp<=0||e.hidden)return
   const {radius:r,height,start,fan,hue,tip:light}=regiments[zone]
   const n=low?5:8
   const t=reduced?2:a.age
   const rage=a.phase===2
   const pulse=a.left>0?1-a.left/ritualTime(a.phase):0
   const flash=a.broken?0:Math.min(1,a.flash*1.5)
   const spin=reduced?0:.055*Math.sin(2.3*t)+flash*.22
   const lift=e.frozen?0:pulse*.24
   base.setHex(e.frozen?0x40acfd:hue)
   tip.setHex(e.frozen?0xdfffff:light)
   for(const s of [-1,1])for(let j=0;j<(rage?3:2);j++)for(let i=0;i<n;i++){
    const f=i/(n-1)
    const open=rage&&j<2?1:T.MathUtils.smoothstep(t-f*.25,0,.68)
    if(!open)continue
    const angle=start+fan*f+spin+j*.084
    const extension=(.5+.25*j+(rage?.12:0)+lift)*open
    const span=r*(.44+.1*j+.08*Math.cos(i*Math.PI))*(1+flash*.23)
    const length=r*extension*(1.08-.26*f)*(i%2?.88:1)
    vane.position.set(e.x+s*span*Math.sin(angle),e.y+height+span*Math.cos(angle),e.z-r*(.29+.18*j))
    vane.rotation.set(-.4+.21*j+lift,s*(zone==='coast'?.66:.27),-s*(angle-.38*(1-open)),'ZXY')
    vane.scale.set(length*(zone==='grove'?.88:.52),length,length*.43)
    vane.updateMatrix()
    tint.copy(base).lerp(tip,j===0||i%3===0?.74:.11).multiplyScalar(.83+lift*2.8+flash*.8)
    mesh.setMatrixAt(mesh.count,vane.matrix)
    mesh.setColorAt(mesh.count++,tint)
   }
   mesh.visible=mesh.count>0
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  },
  dispose(){
   mesh.removeFromParent()
   mesh.geometry.dispose()
   mat.dispose()
   mesh.dispose()
  }
 }
}
