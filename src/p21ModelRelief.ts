import * as T from 'three'
import type {Forge,Point} from './meshForge'

// Inactive hearts sit behind the independent golden weak mesh. The stone is
// one indexed, domed cabochon in the existing energy batch. Different cuts
// break up the reflection around each facet even in unlit, low quality mode.
type Cut='onyx'|'jade'|'azure'|'garnet'
const palettes={
 onyx:[0x351227,0xc76441,0x661529,0xe73612,0x6e172a,0x120918],
 jade:[0x0b3547,0x9ced9e,0x14795c,0x8bf04a,0x16a774,0x021937],
 azure:[0x0c2e63,0xb2ffff,0x0c739f,0x48edff,0x2660b9,0x130b42],
 garnet:[0x661937,0xff998a,0x700c32,0xff401e,0xcd0a35,0x2c0733],
}
export function iris(f:Forge,[x,y,z]:Point,r:number,d:number,cut:Cut){
 const n=20,xyz=[],uv=[],colors=[],indices=[]
 const hues=palettes[cut]
 const radii=[1,.93,.78,.59,.38,.24]
 const curve=[0,.25,.55,.78,.91,.962]
 const rgb=new T.Color()
 for(let j=0;j<radii.length;j++)for(let i=0;i<n;i++){
  const a=(i+(j%2)*.5)*2*Math.PI/n
  const pupil=j===5
  const u=Math.cos(a)*radii[j]*(pupil?.55:1),v=Math.sin(a)*radii[j]*(pupil?1.3:1)
  xyz.push(x+r*u,y+r*v,z+d*curve[j])
  uv.push(.5+.5*u,.5+.5*v)
  rgb.setHex(hues[j]).multiplyScalar(.81+(i%2)*.28-v*.31)
  if(!pupil&&j>1){
   const glint=Math.max(0,1-5*((u+.34)**2+(v-.49)**2))
   rgb.addScalar(1.6*glint**3)
  }
  colors.push(rgb.r,rgb.g,rgb.b)
  const a0=j*n+i,b=j*n+(i+1)%n
  if(j)indices.push(a0-n,b-n,a0,a0,b-n,b)
  if(pupil)indices.push(a0,b,radii.length*n)
 }
 xyz.push(x,y,z+d);uv.push(.5,.5)
 rgb.setHex(hues[5]);colors.push(rgb.r,rgb.g,rgb.b)
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 f.add(g,0xffffff,1)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}
