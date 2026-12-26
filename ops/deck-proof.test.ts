// Run separately with vitest run ops/deck-proof.test.ts. A CPU depth buffer
// checks the actual posed triangles without a browser. The background and
// lighting are deliberately simple, not a substitute for a WebGL capture.
import {expect,test} from 'vitest'
import * as T from 'three'
import sharp from 'sharp'
import {replay} from './shipwreckReplay'
import {shoreDepth,sandHeight} from '../src/shore'

const width=1600,height=900
function draw(scene:T.Scene,camera:T.PerspectiveCamera){
 const image=new Uint8Array(width*height*3),depth=new Float64Array(width*height).fill(1)
 const lens=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const p=new T.Vector3(),normal=new T.Vector3(),color=new T.Color(),white=new T.Color(.89,.97,1)
 const sun=new T.Vector3(.7,.8,.55).normalize()
 const byte=(x:number)=>Math.min(255,Math.round(255*Math.sqrt(Math.max(0,x))))
 const cam=camera.position
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x
  p.set((x+.5)*2/width-1,1-(y+.5)*2/height,0).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld)
  if(p.y>=-.01){image.set([202,218,230],i*3);continue}
  const d=-cam.y/p.y
  const u=cam.x+d*p.x,v=cam.z+d*p.z
  const wave=Math.sin(u*1.4+v*17+Math.sin(3*u-v*12))+Math.sin(v*6+u*.8+Math.sin(u*2+v*4))
  const line=shoreDepth+v+.11*wave+.38*Math.sin(.72*u)
  const k=.5+.5*Math.sin(91*x+Math.sin(31*y+x*17))
  const foam=Math.max(0,1-Math.abs(line+.17))*(.58+.42*k)
  const light=Math.min(1,Math.max(0,1+line/19))
  if(line>0)color.setRGB(.46,.307,.231).multiplyScalar((.8+k*.24)*(.57+.43*Math.min(1,line/5)))
  else color.setRGB(.041+.084*light,.122+.19*light,.21+.19*light).multiplyScalar(.85+.11*wave+.17*k)
  color.lerp(white,foam)
  image[3*i]=byte(color.r);image[3*i+1]=byte(color.g);image[3*i+2]=byte(color.b)
  p.multiplyScalar((sandHeight(v)-cam.y)/p.y).add(cam).applyMatrix4(lens)
  depth[i]=p.z
 }
 scene.updateMatrixWorld()
 const matrix=new T.Matrix4(),transform=new T.Matrix4(),norm=new T.Matrix3(),instance=new T.Matrix4()
 let fragments=0
 scene.traverseVisible(object=>{
  if(!(object instanceof T.Mesh)||object.material.isShaderMaterial)return
  const geo=object.geometry,attr=geo.attributes,index=geo.index?.array
  const data=new Float64Array(attr.position.count*6)
  const batch=object instanceof T.InstancedMesh?object:undefined
  const model=batch?.morphTexture?new T.Mesh(geo,object.material):object
  for(let j=0;j<(batch?.count??1);j++){
   matrix.copy(object.matrixWorld)
   if(batch){batch.getMatrixAt(j,instance);matrix.multiply(instance)}
   if(batch?.morphTexture)batch.getMorphAt(j,model)
   norm.getNormalMatrix(matrix)
   transform.multiplyMatrices(lens,matrix)
   for(let q=0;q<attr.position.count;q++){
    model.getVertexPosition(q,p).applyMatrix4(transform)
    normal.fromBufferAttribute(attr.normal,q).applyNormalMatrix(norm)
    const shade=.57+.68*Math.max(0,normal.dot(sun))+.16*normal.y
    if(attr.color)color.fromBufferAttribute(attr.color,q)
    else if(batch?.instanceColor)color.fromBufferAttribute(batch.instanceColor,j)
    else color.setHex(0x4d3630)
    const o=q*6
    data[o]=(p.x+1)*width/2;data[o+1]=(1-p.y)*height/2;data[o+2]=p.z
    data[o+3]=byte(color.r*shade);data[o+4]=byte(color.g*shade);data[o+5]=byte(color.b*shade)
   }
   for(let q=0;q<(index?.length??attr.position.count);q+=3){
    const a=6*(index?.[q]??q),b=6*(index?.[q+1]??q+1),c=6*(index?.[q+2]??q+2)
    if(data[a+2]>=1||data[b+2]>=1||data[c+2]>=1)continue
    const ax=data[a],ay=data[a+1],bx=data[b],by=data[b+1],cx=data[c],cy=data[c+1]
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(Math.abs(det)<1e-7)continue
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(width-1,Math.max(ax,bx,cx))
    const t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(height-1,Math.max(ay,by,cy))
    for(let row=t;row<=bottom;row++)for(let col=l;col<=r;col++){
     const u=((by-cy)*(col-cx)+(cx-bx)*(row-cy))/det
     const v=((cy-ay)*(col-cx)+(ax-cx)*(row-cy))/det,w=1-u-v
     if(u<0||v<0||w<0)continue
     const i=row*width+col,z=u*data[a+2]+v*data[b+2]+w*data[c+2]
     if(z>=depth[i])continue
     depth[i]=z;fragments++
     for(let k=3;k<6;k++)image[i*3+k-3]=u*data[a+k]+v*data[b+k]+w*data[c+k]
    }
   }
  }
 })
 expect(fragments).toBeGreaterThan(10000)
 return sharp(image,{raw:{width,height,channels:3}}).resize(width/2).png().toBuffer()
}

type Frame={input:Awaited<ReturnType<typeof draw>>,left:number,top:number}
test('inspect mounted and ranged troops through the actual third landing',async()=>{
 const scene=new T.Scene()
 const clip=replay(scene,new T.Group(),{uDepth:{value:null},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(width,height)},uHasDepth:{value:0}})
 clip.reset('do-bo')
 const frames:Frame[]=[]
 for(const [i,at] of [11.25,12.25,13.58,15.64].entries()){
  while(at-clip.time>1e-6)clip.frame(Math.min(at-clip.time,1/30),width/height,false)
  const cam=clip.camera.clone()
  if(i<3){
   cam.position.set(i===0?-8:6,8,-29)
   cam.lookAt(0,i===0?3:2,i===0?-44.7:-40.5)
   cam.fov=i===2?31:35
   cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
  }
  frames.push({input:await draw(scene,cam),left:(i%2)*(width/2+4),top:(i>>1)*(height/2+4)})
 }
 await sharp({create:{width:width+4,height:height+4,channels:3,background:'#10202b'}})
  .composite(frames).png().toFile('artifacts/beach/landing-party.png')
},45000)

test('inspect the front archer before and through the volley',async()=>{
 const scene=new T.Scene(),layer=new T.Group()
 const clip=replay(scene,layer,{uDepth:{value:null},uNear:{value:.05},uFar:{value:550},uScreen:{value:new T.Vector2(width,height)},uHasDepth:{value:0}})
 scene.add(layer)
 clip.reset('cung-thu')
 const frames:Frame[]=[]
 let ready=false
 for(let n=0;n<285;n++){
  const army=clip.frame(1/30,width/height,false)
  const a=army.find(e=>e.id==='archer'&&Math.abs(e.track)<2)!
  if(!ready&&a.z===-25)ready=true
  const i=frames.length
  if(!(i===0&&n===46||i===1&&ready&&a.attack<.836||i===2&&a.attack<.6||i===3&&n>=237&&clip.volley))continue
  const input=await draw(scene,clip.camera)
  frames.push({input,left:(i%2)*(width/2+4),top:(i>>1)*(height/2+4)})
  if(frames.length===4)break
 }
 expect(frames.length).toBe(4)
 await sharp({create:{width:width+4,height:height+4,channels:3,background:'#10202b'}})
  .composite(frames).png().toFile('artifacts/beach/archers.png')
},45000)
