import * as T from 'three'
import {immortalHead} from './immortalHead'

// Horizontal skull sections: height in the albedo, cheek radius, centre,
// front and back. Both heads face local +X, like the rest of the rig.
type Ring=[number,number,number,number,number]
const feline:Ring[]=[
 [.045,.02,-.11,-.09,-.13],[.09,.25,-.09,.16,-.35],[.17,.38,-.06,.29,-.45],
 [.29,.49,-.04,.39,-.52],[.355,.53,-.02,.46,-.53],[.415,.56,0,.46,-.54],
 [.485,.59,0,.48,-.54],[.56,.60,0,.56,-.53],[.63,.59,0,.68,-.52],
 [.675,.575,0,.71,-.48],[.71,.54,0,.68,-.45],[.747,.51,-.01,.59,-.42],
 [.77,.465,-.025,.48,-.41],[.82,.375,-.12,.24,-.37],[.86,.22,-.18,.03,-.31],
 [.87,.015,-.18,-.16,-.2]
]
function tigerHead(){
 const rows=feline,n=56
 const positions:number[]=[],uv:number[]=[],index:number[]=[]
 const bell=(x:number)=>Math.exp(-x*x)
 for(const [j,[v,w,mid,front,back]] of rows.entries()){
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a),z=w*s
   const span=1.34
   const u=Math.abs(z)/span
   const eye=bell((u-.155)/.074)*bell((v-.412)/.048)
   const nose=bell(u/.112)*bell((v-.637)/.118)
   const muzzle=bell((u-.116)/.102)*bell((v-.667)/.095)
   const ridge=bell(u/.065)*bell((v-.49)/.12)
   const depth=.055*nose+.048*ridge-.09*eye+.05*muzzle-.16*bell((u-.31)/.113)*bell((v-.69)/.14)
   const x=mid+(c>0?(front-mid+depth)*c:(mid-back)*c)
   positions.push(x,(.5-v)*1.24,z)
   // Keep the eyes only on the front; the nape samples fur or hair.
   uv.push(c>=0?.5-z/span:.5-Math.sign(s)*w/span,1-(c>=0?v:v*.7+.08))
   if(j){
    const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
    index.push(p,q,p+n,q,q+n,p+n)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return g
}

export function guardianFaces(group:T.Group,space:T.Matrix4){
 const heads=new Map<boolean,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>()
 const pose=new T.Object3D()
 const awakening={value:0}
 function face(cat:boolean,x:number,y:number,z:number,yaw:number,tilt:number,power=0,portrait=false){
  awakening.value=power
  let obj=heads.get(cat)
  if(!obj){
   const mat=new T.MeshStandardMaterial({color:cat?0xd2ceca:0xd29b7e,roughness:cat?.9:.69})
   if(typeof document!=='undefined'){
    mat.map=new T.TextureLoader().load(cat?'/guardian-fur.webp':'/immortal-face.webp',()=>{group.userData.loaded=true})
    mat.map.colorSpace=T.SRGBColorSpace
    mat.color.setHex(0xffffff)
    mat.customProgramCacheKey=()=>cat?'guardian-feline':'guardian-immortal'
    if(!cat)mat.onBeforeCompile=shader=>{
     shader.uniforms.awakening=awakening
     shader.fragmentShader='uniform float awakening;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 iris=vec2(abs(vMapUv.x-.5)-.158,1.-vMapUv.y-.401)*vec2(34.,41.);
      float pupil=1.-smoothstep(.72,1.,length(iris));
      roughnessFactor-=.38*pupil;
     `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.23,.18,.16);
      outgoingLight+=vec3(.08,.5,.64)*pupil*awakening*.65;
      outgoingLight+=vec3(.72,.89,.95)*(1.-smoothstep(.03,.19,length(iris-vec2(.21,-.25))));
      #include <opaque_fragment>`)
    }
    else mat.onBeforeCompile=shader=>{
     shader.uniforms.awakening=awakening
     shader.fragmentShader='uniform float awakening;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 uv=vec2(abs(vMapUv.x-.5),1.-vMapUv.y);
      vec2 iris=(uv-vec2(.152,.41))*vec2(29.,38.);
      float eye=1.-smoothstep(.77,1.04,length(iris));
      float nose=1.-smoothstep(.054,.093,length(uv-vec2(0.,.655)));
      roughnessFactor-=.61*max(eye,nose);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.19,.81,1.42),eye);
     `).replace('#include <opaque_fragment>',`
      vec2 brow=abs(uv-vec2(0.,.267))*vec2(1.22,1.);
      float diamond=abs(brow.x+brow.y-.064);
      float mark=1.-smoothstep(.003,.009,min(diamond,length(brow)*.46));
      outgoingLight+=vec3(.14,.72,1.)*eye*(.14+2.8*awakening);
      outgoingLight+=vec3(1.,.55,.09)*mark*awakening*2.7;
      outgoingLight+=vec3(.97,1.,1.)*(1.-smoothstep(.06,.24,length(iris+vec2(.34,.38))));
      #include <opaque_fragment>`)
    }
   }
   obj=new T.Mesh(cat?tigerHead():immortalHead(portrait),mat)
   obj.name=cat?'Bạch Hổ · đầu':'Kiếm Tiên · đầu'
   obj.matrixAutoUpdate=false
   group.add(obj);heads.set(cat,obj)
  }
  pose.position.set(x,y,z)
  pose.rotation.set(0,yaw,tilt,'YXZ')
  pose.updateMatrix()
  obj.matrix.multiplyMatrices(space,pose.matrix)
  obj.visible=obj.matrixWorldNeedsUpdate=true
 }
 return {face,begin(){for(const obj of heads.values())obj.visible=false},
  dispose(){
   for(const obj of heads.values()){
    obj.removeFromParent()
    obj.geometry.dispose();obj.material.map?.dispose();obj.material.dispose()
   }
   heads.clear()
  }}
}
