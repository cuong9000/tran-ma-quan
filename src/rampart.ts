import type * as T from 'three'
import type {Campaign} from './campaigns'

// Foundations are on the transverse walls beside the gate. Even on wide
// screens the roofs stay outside the forward view, without a yaw toggle.
// The top face of the plinth is the origin of both the pavilion and the gun.
export const ramparts:Record<Campaign,{x:number,y:number,z:number,angle:number,stone:number,cap:number}>={
 coast:{x:21.6,y:13.8,z:-2.48,angle:1.42,stone:0x536071,cap:0x929eab},
 mountain:{x:15.9,y:5.65,z:-3.12,angle:1.28,stone:0x645d5c,cap:0xa19787},
 grove:{x:16.25,y:4.65,z:-3.10,angle:1.28,stone:0x425a55,cap:0x7c9380},
 heaven:{x:17.6,y:5.08,z:-2.7,angle:1.34,stone:0x789aa3,cap:0xc7ddd5},
 abyss:{x:16.2,y:4.75,z:-3.10,angle:1.28,stone:0x433848,cap:0x796169}
}

// Keep the projectile's horizontal line of fire independent of the player's aim.
export function rampartPosition(zone:Campaign,index:number){
 const {x,y,z,angle}=ramparts[zone],s=index<2?-1:1
 if(index===0||index===3)return {x:s*x,y,z}
 const offset=zone==='coast'?2.38:1.94,along=Math.cos(angle),across=Math.sin(angle)
 return {x:s*(x+offset*along-5.66*across),y:y+.72,z:z+5.66*along+offset*across}
}

// Only clear fragments between an aimed target and the camera. Dithering
// keeps depth testing for the remaining tiles, armour and battlements.
export function sightWindow(group:T.Object3D,sight?:T.Vector3){
 if(!sight)return
 const visited=new Set<T.Material>()
 function mask(material:T.Material){
  if(visited.has(material))return
  visited.add(material)
  material.customProgramCacheKey=()=> 'rampart-sight'
  material.onBeforeCompile=shader=>{
   shader.uniforms.uSight={value:sight}
   shader.fragmentShader='uniform vec3 uSight;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `$&
    if(uSight.z*gl_FragCoord.w>1.){
     vec2 offset=(gl_FragCoord.xy-.5*uSight.xy)/max(uSight.y,1.);
     float visibility=smoothstep(.044,.125,length(offset));
     if(visibility<1. && visibility<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;
    }`)
  }
 }
 group.traverse(o=>{
  const mesh=o as T.Mesh
  if(!mesh.isMesh)return
  if(Array.isArray(mesh.material))mesh.material.forEach(mask)
  else mask(mesh.material)
 })
}
