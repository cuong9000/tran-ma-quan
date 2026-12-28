import * as T from 'three'
import {GateBatch,dice,weatherStone} from './gateLand'

export function gateBridge(granite:T.Texture,glow:T.Texture){
 const root=new T.Group()
 // A level, wide stone viaduct between the fortress gate and the near shore.
 const stone=new GateBatch(),trim=new GateBatch(),fire=new GateBatch(),rng=dice(79)
 const archStone=new T.BoxGeometry(),lampRoof=new T.ConeGeometry(.43,.32,4).rotateY(Math.PI/4)
 const glowMat=new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,opacity:.8,color:0xffa437,depthWrite:false,toneMapped:false})
 const count=7,span=7,road=6.35
 const p=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
 const red=0x7d2617,brass=0xe6a043
 for(let i=0;i<=count;i++){
  const z=i*span
  for(let j=0;j<7;j++){
   const half=Math.max(0,j-3)*.18
   stone.block(j===1||j===6?0x695b52:0x54515a,0,.35+j*.78,z,4.15,.78,1.58+half,0,.7+rng()*.56)
  }
  stone.block(0x4b4850,0,.19,z,4.85,.72,2.32)
  stone.block(0x777275,0,.6,z,4.72,.2,2.07)
  if(i===count)break
  stone.block(0x434249,0,5.79,z+span*.5,4.04,.78,span)
  for(let j=0;j<10;j++){
   for(let k=0;k<3;k++)stone.block(0x8d837d,(k-1)*1.39,road-.12,z+(j+.5)*.7,1.376,.24,.685,0,.62+.49*rng())
  }
  for(const sign of [-1,1]){
   // Voussoirs trace the inner vault and its contrasting outer rim.
   for(let j=0;j<15;j++){
    const a=(j+.5)*Math.PI/15
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2-a)
    stone.put(archStone,0x878077,sign*1.066,2.72+2.82*Math.sin(a),z+3.5+2.82*Math.cos(a),2.17,.71,.628,q,.55+.52*rng())
   }
   stone.block(0xb9a682,sign*1.99,6.13,z+3.5,.55,.27,7)
   stone.block(0x5d4433,sign*2,5.93,z+3.5,.43,.19,7)
   for(let j=0;j<4;j++){
    const x=sign*1.87,at=z+j*1.75
    stone.block(0x97785c,x,6.68,at,.25,1.02,.25)
    stone.block(0xd6ae74,x,7.22,at,.33,.12,.33)
    if(j===0){
     trim.post(0x55302a,x,7.72,at,.082,1.1)
     trim.block(0x3f211d,x,8.1,at,.48,.1,.48)
     fire.block(0xffb242,x,8.4,at,.32,.55,.32)
     for(const s of [-1,1])for(const b of [-1,1])trim.post(0x693520,x+s*.17,8.4,at+b*.17,.023,.62)
     trim.block(0x472d22,x,8.71,at,.58,.11,.58)
     trim.put(lampRoof,0x403833,x,8.91,at,1,1,1)
     trim.orb(brass,x,9.11,at,.09)
     for(const y of [8.18,8.56])trim.block(0x6c311e,x,y,at,.384,.024,.384)
     for(const s of [-1,1])trim.post(0xa06120,x+s*.085,8.34,at+.169,.006,.42)
     const light=new T.Sprite(glowMat)
     light.position.set(x-.12,8.4,at+.33)
     light.scale.set(1.66,1.9,1);light.layers.set(1)
     root.add(light)
    }else trim.orb(brass,x,7.38,at,.14)
    for(let k=0;k<3;k++)trim.block(red,x,6.69,at+(k+.5)*1.75/3,.057,.48,.063)
   }
   for(const [h,w,c] of [[6.48,.17,red],[7,.12,red],[7.09,.058,brass]]){
    trim.span(c,p(sign*1.87,h,z),p(sign*1.87,h,z+7),w)
   }
  }
 }
 const base=stone.mesh() as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 weatherStone(base,granite,2.95)
 // Contact shading along the rail posts and soft pools of amber lamplight.
 base.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deck=position;')
  s.fragmentShader='varying vec3 deck;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 lamp=vec2(abs(deck.x)-1.87,mod(deck.z+3.5,7.)-3.5);
  float occlusion=length(vec2(lamp.x,mod(deck.z+.875,1.75)-.875));
  diffuseColor.rgb*=mix(.34,1.,smoothstep(.02,.83,occlusion));
  diffuseColor.rgb+=vec3(.2,.063,.009)*exp(-dot(lamp,lamp))*smoothstep(5.95,6.6,deck.y);
  `)
 }
 const rails=trim.mesh()
 rails.layers.set(1)
 root.add(base,rails,fire.mesh(new T.MeshBasicMaterial({color:0xffdf88,toneMapped:false})))
 root.position.set(15,0,-28.7)
 root.rotation.y=-.216
 return root
}
