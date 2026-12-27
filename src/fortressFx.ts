import * as T from 'three'
import type {Game,Enemy} from './game'
import type {DepthUniforms} from './post'
import {aimHeight} from './campaigns'

// The two stone cheeks flank the player's weapon. Damage is derived from
// current health, so loading a camp or repairing a wall needs no FX save data.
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
const stone=0x474860,cap=0x5c657c,brass=0xb06b2d,gold=0xffcf6f,black=0x191728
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
   varying vec2 st,wear;
   varying vec3 dye;
   void main(){
    st=uv;wear=patina;
    dye=instanceColor*(.8+.6*normal.y+.18*normal.z+.09*normal.x);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:noise+`
   varying vec2 st,wear;
   varying vec3 dye;
   uniform float damage;
   void main(){
    vec2 q=st+wear.y;
    vec2 d=min(st,1.-st);
    float lip=smoothstep(.0,.04,min(d.x,d.y));
    float rough=(grain(q*6.)-.5)*.26+(grain(q*31.)-.5)*.27;
    vec3 rgb=dye*(.74+lip*.26+rough);
    rgb+=.084*vec3(1.,.88,.73)*(smoothstep(.937,.96,st.y)-smoothstep(.968,1.,st.y));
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

export function fortressFx(scene:T.Scene,camera:T.PerspectiveCamera,post?:{root:T.Group,depth:DepthUniforms}){
 const blocks=new T.InstancedMesh(new T.BoxGeometry(),stoneSurface(),96)
 const chips=new T.InstancedMesh(new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial({toneMapped:false}),slots*18+48)
 const flames=new T.InstancedMesh(new T.PlaneGeometry(),cinderSurface(post?.depth),slots+6)
 const patina=new T.InstancedBufferAttribute(new Float32Array(96*2),2)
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
 camera.add(blocks)
 scene.add(chips)
 ;(post?.root??scene).add(flames)
 const particles=Array.from({length:slots},()=>({
  age:1,power:0,x:0,y:0,z:0,id:0,kind:'cannon' as Impact
 }))
 const o=new T.Object3D(),color=new T.Color(),pos=new T.Vector3()
 const wallMatrix=new T.Matrix4()
 let current=0,clock=0,stage=0,previous=-1,thresholdAge=1,transition=0,active=0
 let previousArea:Game['campaign']|undefined
 let half=1,k=1
 function block(x:number,y:number,z:number,w:number,h:number,d:number,hue:number,lean=0,crack=false){
  o.position.set(x,y,z)
  o.scale.set(w,h,d)
  o.rotation.set(0,0,lean)
  o.updateMatrix()
  blocks.setMatrixAt(blocks.count,o.matrix)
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
 function side(s:number,reduced:boolean,low:boolean){
  const first=s>0,fractured=stage>=1,broken=stage>=(first?2:3)
  const base=half-.081*k
  const missing=broken?stage===4?2:1:0
  const head=-.154+T.MathUtils.clamp(-camera.rotation.x*.085,-.045,.058)
  const top=head-.118*missing*k
  const x=base*s
   // Stepped stone courses and a bronze-bound glazed cap. All damage
  // remains in the outer 11% of the view even on portrait screens.
   const foot=head-6*.118*k
   block(x,foot-.61,-.06*k,.24*k,1.22,.154*k,stone)
   block(x,foot,-.061*k,.262*k,.036*k,.185*k,black)
   block(x,foot-.028*k,-.064*k,.262*k,.013*k,.18*k,brass)
  for(let j=missing;j<6;j++){
   const f=j===missing&&broken
   const row=head-(j+.5)*.118*k
   const gap=f?.054:0
   block(x+s*k*(gap*.5-.009*(j%2)),row,-.06*k,(.24-gap)*k,.112*k,.154*k,j%2?stone:cap,
    f?.054*s:0,fractured&&j<4)
   if(!low&&j>missing)block(x,row+.053*k,.018*k,.235*k,.009*k,.006*k,black)
  }
  if(!broken){
   block(x,top+.016*k,-.053*k,.279*k,.049*k,.201*k,black)
   block(x,top+.029*k,-.044*k,.282*k,.016*k,.197*k,brass)
   block(x,top+.054*k,-.051*k,.262*k,.034*k,.181*k,cap)
   block(x,top+.036*k,.056*k,.282*k,.006*k,.008*k,gold)
   const h=top-.074*k
   const gem=x-s*.059*k
   block(gem,h,.023*k,.091*k,.091*k,.019*k,brass,.785)
   block(gem,h,.035*k,.072*k,.072*k,.013*k,black,.785)
   block(gem,h,.045*k,.045*k,.045*k,.013*k,fractured?0xff9539:0x39dcbb,.785)
   for(const sign of sides)block(gem+sign*.072*k,h,.026*k,.011*k,.17*k,.021*k,brass)
  }else{
   for(let j=0;j<5;j++)block(x+s*k*(j*.044-.072),top,-.031*k,
    k*.047,k*(.032+(j%3)*.031),k*.12,j%2?black:stone,.34*j)
   if(!reduced){
    const count=low?2:3
    for(let j=0;j<count;j++){
     const rise=(.31+.077*Math.sin(clock*7+2.4*j+s)+.092*(j%2))*k
     pos.set(x+s*k*(j*.062-.104),top+rise*.32,.044*k).applyMatrix4(wallMatrix)
     flame(pos,.19*k,rise,.86,3*j+s,0xff5412)
    }
    for(let j=0;j<(low?4:10);j++){
     const u=(clock*(.82+.12*(j%4))+j*.383)%1
     const px=x+s*k*(.064*Math.cos(4.2*j)-u*u*.128-.074)
     chip(px,top+u*k*.42,.079*k,.006*k*(1-u),.014*k*(1-u),s*u,0xffb232,3*(1-u),true)
    }
   }
  }
  const u=thresholdAge
  if(u<1&&(transition===1||transition===4||transition===(first?2:3))){
   for(let j=0;j<(low?6:12);j++){
    const a=j*2.4+s,d=.024*k*(1-u)*(1+j%4*.38)
    const dx=k*(.12*Math.cos(a)+u*.28*Math.sin(a))
    const y=head+k*(u*(.5+.33*Math.sin(a))-.98*u*u)
    chip(x+dx,y,.13*k,d,d*1.7,a+u*6,j%3?cap:gold,.98,true)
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
   for(const b of batches){b.count=0;b.visible=false}
   if(clear||!game.unified||game.state==='victory'||game.state==='menu'||game.state==='preparation'){
    reset();stage=0;previous=-1;previousArea=undefined;return
   }
   if(game.state==='paused'||game.state==='intermission')dt=0
   if(reduced||previousArea&&previousArea!==game.campaign)reset()
   stage=fortressStage(game.hp,game.maxHp)
   if(!reduced&&previous>=0&&previousArea===game.campaign&&stage>previous){
    thresholdAge=0;transition=stage
   }
   if(stage<previous)thresholdAge=1
   previous=stage;previousArea=game.campaign
   clock+=dt
   thresholdAge=Math.min(1,thresholdAge+dt/.7)
   const frustum=Math.tan(camera.fov*Math.PI/360)
   half=camera.aspect
   k=Math.min(1,half*.76,.82/Math.max(.1,frustum))
   blocks.position.set(0,0,-2.42)
   blocks.scale.setScalar(2.42*frustum)
   blocks.material.uniforms.damage.value=stage
   blocks.updateMatrix()
   wallMatrix.multiplyMatrices(camera.matrixWorld,blocks.matrix)
   flames.material.uniforms.clock.value=clock
   for(const sign of sides)side(sign,reduced,low)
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
    b.instanceMatrix.needsUpdate=b.instanceColor!.needsUpdate=true
   }
   patina.needsUpdate=pulse.needsUpdate=true
  },
  dispose(){
   reset()
   for(const mesh of batches){
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
   }
  }
 }
}
