import * as T from 'three'
import type {Game,Enemy} from './game'
import type {DepthUniforms} from './post'
import {aimHeight} from './campaigns'
import {ramparts,sightWindow} from './rampart'

// Derive all damage from health so repairs and camp saves need no FX data.
export function fortressStage(hp:number,max:number){
 const ratio=hp/Math.max(1,max)
 return ratio<=0?4:ratio<=.25?3:ratio<=.5?2:ratio<=.75?1:0
}

const colors={
 cannon:0xffae43,fire:0xff5218,storm:0xbf67ff,
 swords:0x54ffdb,frost:0x75daff,boss:0xff3621
}
type Impact=keyof typeof colors
const sides=[-1,1]
const smooth=T.MathUtils.smoothstep
const cap=0x5c657c,brass=0xb06b2d,gold=0xffcf6f,black=0x191728
const acceleration=15
const slots=10
const noise=`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float grain(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
             mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }`

function stoneSurface(){
 return new T.ShaderMaterial({
  uniforms:{damage:{value:0}},
  vertexShader:`
   attribute vec2 patina;
   varying vec2 st,wear,span;
   varying vec3 dye;
   void main(){
    st=uv;wear=patina;
    vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    span=vec2(abs(normal.x)>.5?dims.z:dims.x,abs(normal.y)>.5?dims.z:dims.y);
    dye=instanceColor*(.8+.6*normal.y+.18*normal.z+.09*normal.x);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:noise+`
   varying vec2 st,wear,span;
   varying vec3 dye;
   uniform float damage;
   void main(){
    vec2 tile=st;
    vec2 unit=span;
    if(max(span.x,span.y)>2.1){
     vec2 count=max(vec2(1.),floor(span/vec2(1.03,.49)+.5));
     unit/=count;
     tile*=count;
     tile.x+=.5*mod(floor(tile.y)+floor(wear.y),2.);
    }
    vec2 seed=floor(tile)+wear.y;
    vec2 q=st*span+wear.y;
    vec2 d=min(fract(tile),1.-fract(tile))*unit;
    float grainA=grain(q*5.);
    float a=min(d.x,d.y)+.018*(grainA-.5);
    float lip=smoothstep(.0,.028,a);
    float bevel=(1.-smoothstep(.012,.042,d.y))*step(.5,fract(tile.y))*lip;
    float rough=(grainA-.5)*.28+(grain(q*32.)-.5)*.25;
    float tone=.81+hash(seed)*.32;
    vec3 rgb=dye*(.32+.68*lip+rough)*tone;
    rgb+=.15*vec3(1.,.88,.73)*bevel;
    if(wear.x>.5 && damage>.5){
     // Bifurcating fault across each damaged block with an incandescent seam.
     float x=st.x-.51+.31*(grain(vec2(wear.y,st.y*4.))-.5)+.06*(grain(q*22.)-.5);
     float y=st.y-.57+.24*(grain(q*4.)-.5);
     float vein=min(abs(x),max(-x,abs(y-x*.63)));
     float width=.012+.007*damage;
     float heat=smoothstep(1.,3.,damage);
     rgb*=.78+.22*smoothstep(.0,.13,vein);
     rgb=mix(rgb,vec3(.014,.006,.016),1.-smoothstep(width,width+.009,vein));
     rgb+=vec3(1.,.113,.01)*heat*(.66*exp(-vein*61.)+.25*exp(-vein*6.));
    }
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
   }`
 })
}

function cinderSurface(depth?:DepthUniforms){
 return new T.ShaderMaterial({
  uniforms:{...depth,clock:{value:0}},
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   attribute vec2 pulse;
   varying vec2 st,age;
   varying vec3 flame;
   void main(){
    st=uv;age=pulse;flame=instanceColor;
    vec4 p=modelViewMatrix*instanceMatrix[3];
    p.xy+=vec2(instanceMatrix[0].x,instanceMatrix[1].y)*position.xy;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:noise+`
   varying vec2 st,age;
   varying vec3 flame;
   uniform float clock;
   ${depth?`
    uniform sampler2D uDepth;
    uniform vec2 uScreen;
    uniform float uNear,uFar,uHasDepth;
    float eye(float z){return uNear*uFar/max(.0001,uFar-(uFar-uNear)*z);}
   `:''}
   void main(){
    // Base, torn tongues and lifted hot sparks follow the opposing rise
    // and cooling beats in the PixelFX fire/torch study.
    float t=clock*2.7+age.y;
    vec2 p=vec2(st.x*2.-1.,st.y);
    vec2 q=p*vec2(3.,5.)-vec2(0.,t);
    float curl=grain(q*.67)-.5;
    p.x+=p.y*curl*.95;
    float teeth=grain(q*vec2(2.8,1.3))*.23+grain(q*.89)*.33;
    float f=.53+teeth-length(vec2(p.x,p.y*1.17));
    float outer=smoothstep(-.065,.026,f);
    float lava=smoothstep(.04,.45,f);
    vec3 rgb=mix(flame*.25,flame*2.27,lava);
    rgb=mix(rgb,vec3(3.4,2.31,1.24),smoothstep(.48,.72,f));
    float a=outer*age.x*smoothstep(.01,.19,p.y)*(1.-smoothstep(.81,.99,p.y))*(1.-smoothstep(.74,1.,abs(st.x*2.-1.)));
    ${depth?`
     if(uHasDepth>.5){
      float back=eye(texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r);
      a*=smoothstep(0.,max(.014,back*.007),back-eye(gl_FragCoord.z));
     }
    `:''}
    gl_FragColor=vec4(rgb,a);
    #include <colorspace_fragment>
   }`
 })
}

export function fortressFx(scene:T.Scene,post?:{root:T.Group,depth:DepthUniforms},sight?:T.Vector3){
 const blocks=new T.InstancedMesh(new T.BoxGeometry(),stoneSurface(),384)
 const chips=new T.InstancedMesh(new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial({toneMapped:false}),slots*18+48)
 const flames=new T.InstancedMesh(new T.PlaneGeometry(),cinderSurface(post?.depth),slots+6)
 const patina=new T.InstancedBufferAttribute(new Float32Array(blocks.instanceMatrix.count*2),2)
 const pulse=new T.InstancedBufferAttribute(new Float32Array((slots+6)*2),2)
 blocks.geometry.setAttribute('patina',patina.setUsage(T.DynamicDrawUsage))
 flames.geometry.setAttribute('pulse',pulse.setUsage(T.DynamicDrawUsage))
 const batches=[blocks,chips,flames]
 for(const b of batches){
  b.frustumCulled=b.visible=false
  b.name='fortress'
  b.instanceMatrix.setUsage(T.DynamicDrawUsage)
  b.setColorAt(0,new T.Color())
  b.instanceColor!.setUsage(T.DynamicDrawUsage)
  b.count=0
 }
 scene.add(blocks,chips)
 sightWindow(blocks,sight)
 ;(post?.root??scene).add(flames)
 const particles=Array.from({length:slots},()=>({
  age:1,power:0,x:0,y:0,z:0,id:0,kind:'cannon' as Impact
 }))
 const o=new T.Object3D(),color=new T.Color(),pos=new T.Vector3()
 const wallMatrix=new T.Matrix4()
 let current=0,clock=0,stage=0,previous=-1,thresholdAge=1,transition=0,active=0
 let previousArea:Game['campaign']|undefined
 let coarse=false
 function block(x:number,y:number,z:number,w:number,h:number,d:number,hue:number,lean=0,crack=false,yaw=0){
  o.position.set(x,y,z)
  o.scale.set(w,h,d)
  o.rotation.set(0,yaw,lean,'YXZ')
  o.updateMatrix()
  blocks.setMatrixAt(blocks.count,o.matrix.premultiply(wallMatrix))
  blocks.setColorAt(blocks.count,color.setHex(hue))
  patina.setXY(blocks.count++,crack?1:0,Math.abs(x*63.1+y*12.4))
 }
 function flame(p:T.Vector3,w:number,h:number,intensity:number,seed:number,hue:number){
  o.position.copy(p)
  o.scale.set(w,h,1)
  o.rotation.set(0,0,0)
  o.updateMatrix()
  flames.setMatrixAt(flames.count,o.matrix)
  flames.setColorAt(flames.count,color.setHex(hue))
  pulse.setXY(flames.count++,intensity,seed)
 }
 function chip(x:number,y:number,z:number,w:number,h:number,rot:number,hue:number,light:number,local=false){
  o.position.set(x,y,z);o.scale.set(w,h,w*.74)
  o.rotation.set(.33*rot,.5*rot,rot)
  o.updateMatrix()
  if(local)o.matrix.premultiply(wallMatrix)
  chips.setColorAt(chips.count,color.setHex(hue).multiplyScalar(light))
  chips.setMatrixAt(chips.count++,o.matrix)
 }
 // Rebuild only when the actual masonry changes. The cap slabs sit flush
 // with the four posts of the pavilion. Local +Z runs back to the gate.
 function side(s:number,site:typeof ramparts.coast,rebuild:boolean,reduced:boolean,low:boolean){
  const {x,y,z,stone,cap}=site
  const first=s>0,fractured=stage>=1,broken=stage>=(first?2:3)
  const angle=-s*site.angle
  wallMatrix.makeRotationY(angle).setPosition(s*x,y,z)
  if(rebuild){
   block(0,-8,0,3.28,15.65,3.28,stone)
   for(let j=0;j<(low?2:7);j++){
    const row=-.52-.45*j
    // Offset joints, deep embrasures and overhanging corbels.
    const cols=3+j%2
    for(let i=0;i<cols;i++){
     const w=3.36/cols,notch=j===3&&i===1
     block((i+.5-cols/2)*w,row,0,w-.012,.44,notch?2.91:3.36,notch?black:stone,0,fractured&&j<3&&i%2===0)
    }
   }
   block(0,-.35,0,3.51,.17,3.51,black)
   block(0,-.276,0,3.54,.05,3.54,brass)
   block(0,-.144,0,3.63,.2,3.63,cap)
   block(0,-.04,0,3.55,.08,3.55,0x643a2a)
   if(!low)for(const a of sides){
    block(a*1.52,-1.31,1.6,.32,1.87,.32,stone)
    block(a*1.52,-.55,1.6,.39,.32,.39,cap)
    block(a*1.52,-.68,1.6,.41,.074,.41,brass)
   }
   const inward=-s*Math.PI/2
   for(const [offset,width,dye] of [[1.7,.66,brass],[1.75,.5,black],[1.8,.29,fractured?0xff8132:0x42d8bc]]){
    block(-s*offset,-1.33,0,width,width,.07,dye,.785,false,inward)
   }
   block(0,-2.01,0,3.49,.18,3.49,cap)
   block(0,-2.13,0,3.46,.064,3.46,brass)
  }
  wallMatrix.setPosition(s*x+Math.sin(angle)*1.81,y,z+Math.cos(angle)*1.81)
  const length=(x-3.85)/Math.sin(site.angle)-1.81
  const slab=length/12
  if(rebuild){
   block(0,-8.29,length/2,2.16,16,length,stone)
   for(const a of sides){
    block(a*1.04,-.43,length/2,.25,.13,length,black)
    block(a*1.04,-.35,length/2,.24,.043,length,brass)
   }
   if(low){
    block(0,-.21,length/2,2.36,.236,length,cap)
    for(const a of sides)block(a*1.01,.03,length/2,.36,.26,length,stone)
   }
   for(let i=0;i<12;i++){
    const d=(i+.5)*slab
    if(!low)block(0,-.21,d,2.36,.236,slab-.009,cap,0,fractured&&i%3===1)
    for(const a of sides){
     const u=a*1.01
     if(!low)block(u,.03,d,.36,.26,slab-.013,stone,0,fractured&&i%2===0)
     if(broken&&a===-s&&(i===1||stage===4&&i===2))continue
     if(low){block(u,.42,d,.41,.56,.85,cap,0,fractured&&i%2===1);continue}
     block(u,.38,d,.38,.47,.81,stone,0,fractured&&i%2===1)
     block(u,.64,d,.45,.1,.91,cap)
     block(u,.56,d,.41,.06,.86,brass)
     if(i<6){
      block(u,.36,d+.412,.18,.18,.029,black,.785)
      block(u,.36,d+.43,.112,.112,.023,brass,.785)
     }
    }
   }
  }
  if(reduced)return
  if(broken){
   for(let j=0;j<(low?2:3);j++){
    const rise=1.48+.35*Math.sin(clock*7+2.4*j+s)+.44*(j%2)
    pos.set(-s,.16+rise*.32,(1.25+j*.25)*slab).applyMatrix4(wallMatrix)
    flame(pos,.85,rise,.86,3*j+s,0xff5412)
   }
   for(let j=0;j<(low?4:10);j++){
    const u=(clock*(.82+.12*(j%4))+j*.383)%1
    chip(-s*(1+.27*Math.cos(4.2*j)+u*u*.54),.17+u*2,(1.25+j*.052)*slab,.026*(1-u),.061*(1-u),s*u,0xffb232,3*(1-u),true)
   }
  }
  const u=thresholdAge
  if(u<1&&(transition===1||transition===4||transition===(first?2:3))){
   for(let j=0;j<(low?6:12);j++){
    const a=j*2.4+s,d=.092*(1-u)*(1+j%4*.38)
    const dx=-s*(1.1+u*(1+.62*Math.cos(a)))
    const h=.6+u*(1.8+1.4*Math.sin(a))-5*u*u
    chip(dx,h,1.5*slab+.45*Math.sin(a)+u*.61,d,d*1.7,a+u*6,j%3?cap:gold,.98,true)
   }
  }
 }
 function reset(){
  for(const p of particles)p.age=1
  active=0;thresholdAge=1;clock=0
 }
 return {
  get stage(){return stage},
  get bursts(){return active},
  get masonry(){return blocks.count},
  get chips(){return chips.count},
  impact(e:Enemy,kind:Impact,power:number){
   const p=particles[current]
   current=(current+1)%slots
   p.age=0;p.power=T.MathUtils.clamp(power,0,1)
   p.id=e.uid;p.kind=kind;p.x=e.x;p.y=e.y+aimHeight(e)*.61;p.z=e.z
  },
  update(game:Game,dt:number,clear:boolean,reduced:boolean,low:boolean){
   chips.count=flames.count=0
   for(const b of batches)b.visible=false
   if(clear||!game.unified||game.state==='victory'||game.state==='menu'||game.state==='preparation'){
    reset();blocks.count=stage=0;previous=-1;previousArea=undefined;return
   }
   if(game.state==='paused'||game.state==='intermission')dt=0
   if(reduced||previousArea&&previousArea!==game.campaign)reset()
   stage=fortressStage(game.hp,game.maxHp)
   if(!reduced&&previous>=0&&previousArea===game.campaign&&stage>previous){
    thresholdAge=0;transition=stage
   }
   if(stage<previous)thresholdAge=1
   const rebuild=previous!==stage||previousArea!==game.campaign||coarse!==low
   if(rebuild)blocks.count=0
   previous=stage;previousArea=game.campaign;coarse=low
   clock+=dt
   thresholdAge=Math.min(1,thresholdAge+dt/.7)
   blocks.material.uniforms.damage.value=stage
   flames.material.uniforms.clock.value=clock
   for(const sign of sides)side(sign,ramparts[game.campaign],rebuild,reduced,low)
   active=0
   for(const p of particles){
    if(p.age>=1)continue
    p.age=Math.min(1,p.age+dt/(.55+.34*p.power))
    if(p.age>=1)continue
    active++
    if(low&&active>5)continue
    const u=p.age,force=.6+p.power,ink=colors[p.kind]
    const crystal=p.kind==='frost'||p.kind==='swords'
    if(u<.54){
     const flash=1-smooth(u,.05,.54),r=force*(.53+2.74*smooth(u,0,.27))
     pos.set(p.x,p.y+u*1.7,p.z+.41)
     flame(pos,r,r*(crystal?1.61:1.19),flash*.86,p.id%16,ink)
    }
    for(let j=0;j<(low?9:18);j++){
     const a=p.id*.85+j*2.39996,v=force*(2.34+(j%6)*.49)
     const dx=Math.cos(a)*v,dz=Math.sin(a)*v
     const t=u*(1-.24*u),lift=u*(3.04+(j%5)*.69)-.5*acceleration*u*u
     const w=force*(1-u)*(.037+.021*(j%3))
     const dark=j%4===0
     chip(p.x+t*dx,p.y+lift,p.z+t*dz,w,w*(dark?1.41:crystal?6.2:3.67),
      -Math.atan2(dx,4-acceleration*u)+(dark?u*7:0),dark?cap:j%5?ink:gold,dark?.82:2.8-2.41*u)
    }
   }
   for(const b of batches)if(b.count){
    b.visible=true
    if(b!==blocks||rebuild)b.instanceMatrix.needsUpdate=b.instanceColor!.needsUpdate=true
   }
   if(rebuild)patina.needsUpdate=true
   pulse.needsUpdate=true
  },
  dispose(){
   reset()
   for(const mesh of batches){
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
   }
  }
 }
}
