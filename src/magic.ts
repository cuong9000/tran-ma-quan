import * as T from 'three'
import type {DepthUniforms} from './post'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'
import {stormFx} from './stormFx'
import {spellFolds} from './p21SpellFx'
import type {ThunderChain} from './storm'
import balance from './balance.json'

const freeze = skills[0].durationSeconds!
const frostSlots = 24, thunderSlots = balance.lightningTargets, tau = Math.PI * 2
const smooth = T.MathUtils.smoothstep
const noise = (seed:number) => {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return n - Math.floor(n)
}

const depthShader = `
uniform sampler2D uDepth;
uniform vec2 uScreen;
uniform float uNear, uFar, uHasDepth;
float linearDepth(float z){
  return uNear*uFar / max(.0001,uFar-z*(uFar-uNear));
}
float clearance(){
  if(uHasDepth<.5) return 80.;
  vec2 uv=gl_FragCoord.xy/max(vec2(1.),uScreen);
  return max(0.,linearDepth(texture2D(uDepth,uv).r)-linearDepth(gl_FragCoord.z));
}
`

// A tapered, oblique crystal with six independent facets and a cut shoulder.
function crystal(){
  const pts:number[]=[], uv:number[]=[]
  function vertex(i:number,ring:number,u:number){
    const angle=i*tau/6, r=ring===2?0:ring===1?.8:1
    const h=ring===2?1:ring===1?.61+.12*Math.sin(angle):0
    pts.push(Math.cos(angle)*r+h*.43,h,Math.sin(angle)*r)
    uv.push(u,h)
  }
  for(let i=0;i<6;i++){
    vertex(i,0,0); vertex(i,1,0); vertex(i+1,0,1)
    vertex(i+1,0,1); vertex(i,1,0); vertex(i+1,1,1)
    vertex(i,1,0); vertex(i,2,.5); vertex(i+1,1,1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return g
}

export function createMagic(root:T.Group,depth:DepthUniforms){
  const casts=Array.from({length:frostSlots+thunderSlots},()=>({
    point:new T.Vector3(), age:Infinity, seed:0, sea:false, boss:false, ice:false
  }))
  type Cast = typeof casts[number]
  let frostIndex=0, lightningIndex=0
  const dummy=new T.Object3D(), params=new T.Color()

  function batch(name:string,g:T.BufferGeometry,count:number,vertex:string,fragment:string,additive=false){
    const mat=new T.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{...depth},
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`varying vec3 v; varying vec2 st;
        void main(){v=instanceColor; st=uv; ${vertex} }`,
      fragmentShader:`${depthShader}
        varying vec2 st; varying vec3 v;
        void main(){
          ${fragment}
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.InstancedMesh(g,mat,count)
    mesh.name=name
    mesh.setColorAt(0,params)
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0; mesh.frustumCulled=false; mesh.visible=false
    root.add(mesh)
    return mesh
  }
  function append(mesh:T.InstancedMesh,a:number,b:number,c:number){
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count,dummy.matrix)
    mesh.setColorAt(mesh.count++,params.setRGB(a,b,c))
  }
  const transform='gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);'
  // Fold each sixth of the plane into a single dendrite with forked branches.
  const seal=batch('Frost • sixfold seal',new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),frostSlots,transform,`
    vec2 p=st*2.-1.;
    float r=length(p);
    float a=mod(atan(p.y,p.x+.00001)+.523599,1.047198)-.523599;
    vec2 q=vec2(cos(a),abs(sin(a)))*r;
    float forks=min(abs(q.x-.41-q.y),abs(q.x-.63-q.y));
    float veins=min(q.y,max(forks,q.y-.2));
    float arm=(1.-smoothstep(.012,.044,veins))*(1.-smoothstep(.82,1.,r));
    float frame=1.-smoothstep(.008,.034,abs(q.x-.72));
    float edge=1.-smoothstep(.0,.065,abs(r-v.y));
    float light=arm+frame*.6+edge;
    float contact=1.-smoothstep(.0,.42,clearance());
    vec3 rgb=vec3(.006,.11,.24)+vec3(.08,.63,.88)*(light+.15*contact);
    rgb+=vec3(.58,.96,1.4)*v.z*(edge+arm);
    float alpha=(.46+.52*light)*(1.-smoothstep(.72,1.,r))*v.x;
    gl_FragColor=vec4(rgb,clamp(alpha,0.,1.));
  `)
  seal.renderOrder=6

  const shards=batch('Frost • cut sapphire',crystal(),frostSlots*14,`
    ${transform}
    vec3 n=normalize(mat3(instanceMatrix)*normal+vec3(.00001));
    v.z+=.24*dot(n,vec3(-.72,.27,.63));
  `,`
    float edge=1.-smoothstep(.012,.11,min(st.x,1.-st.x));
    float d=clearance();
    float tint=clamp(st.y*.8+v.z,0.,1.);
    vec3 rgb=mix(vec3(.003,.04,.19),vec3(.008,.59,1.),smoothstep(.05,.64,tint));
    rgb=mix(rgb,vec3(.68,1.64,2.),smoothstep(.64,1.,tint));
    float glint=1.-smoothstep(.0,.09,abs(st.y-v.y+st.x*.08));
    rgb+=vec3(.29,.81,1.05)*(edge*.73+glint+1.-smoothstep(.0,.48,d));
    gl_FragColor=vec4(rgb,v.x*(.78+.2*edge)*smoothstep(.0,.13,d));
  `)
  shards.renderOrder=7

  // Camera-facing four-point glints. Large instances become short contact flares.
  const glints=batch('Spell • glints',new T.PlaneGeometry(2,2),casts.length*19,`
    vec4 center=modelViewMatrix*instanceMatrix[3];
    center.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    gl_Position=projectionMatrix*center;
  `,`
    vec2 p=abs(st*2.-1.);
    float r=length(p);
    float star=exp(-22.*sqrt(max(.00001,p.x*p.y)))*(1.-smoothstep(.0,1.,r));
    float halo=exp(-5.*r*r)*(1.-smoothstep(.62,1.,r));
    float core=exp(-68.*r*r);
    vec3 hue=mix(vec3(.016,.53,1.),vec3(.56,.075,1.),v.y);
    vec3 rgb=mix(hue,vec3(1.,1.38,1.65),min(1.,core+star));
    float energy=halo*v.z+core+star*2.4;
    gl_FragColor=vec4(rgb*energy,v.x*smoothstep(.0,.24,clearance()));
  `,true)
  glints.renderOrder=9
  function glint(x:number,y:number,z:number,w:number,h:number,power:number,violet:number,halo:number){
    dummy.position.set(x,y,z); dummy.scale.set(w,h,1)
    append(glints,power,violet,halo)
  }

  function iceField(c:Cast){
    const p=c.point,t=c.age,s=c.boss?3.3:c.sea?2.46:1
    const floor=c.sea?.18:p.y+.045
    const fade=1-smooth(t,freeze-.44,freeze)
    const strike=smooth(t,.14,.21)*(1-smooth(t,.26,.61))
    const grow=smooth(t,.13,.43)
    const radius=s*(1.5-.53*smooth(t,0,.085)+1.66*grow)
    dummy.rotation.set(0,c.seed,0,'YXZ')
    dummy.position.set(p.x,floor,p.z); dummy.scale.setScalar(radius)
    append(seal,fade*(.5+.48*strike+.19*(1-grow)),grow,strike)
    const cameraAngle=Math.atan2(-p.x,-p.z)
    for(let i=0;i<14;i++){
      const k=c.seed+i*2.34,j=noise(k)
      const rise=smooth(t,.135+.11*j,.35+.19*j)
      if(!rise)continue
      const a=i*tau/14+c.seed, x=Math.sin(a), z=Math.cos(a)
      // Keep the bow and stern free while ice rises alongside a ship's longer hull.
      const hull=c.sea&&!c.boss?Math.cos(a-cameraAngle):0
      const distance=s*(1.01+j*.42+(i%2)*.52+.73*hull*hull)
      const front=smooth(Math.cos(a-cameraAngle),.48,.96)
      const height=s*(1.35+j*1.22-(i%2)*.62)*(1-.71*front)
      const width=s*(.18+.19*noise(k+7))*(1-.29*front)
      dummy.position.set(p.x+x*distance,floor-.18*s-(1-fade)*height,p.z+z*distance)
      dummy.rotation.set(.22+.25*j,a,0,'YXZ')
      dummy.scale.set(width,height*rise*(1+.08*strike),width)
      append(shards,fade,(t*.96+j*.32)%1.64-.2,.05+.23*noise(k+2))
    }
    dummy.rotation.set(0,0,0)
    glint(p.x,floor+.33*s,p.z,s*(2.1+grow),s*1.8,fade*(.24+.46*strike),0,.87)
    for(let i=0;i<17;i++){
      const j=noise(c.seed+i),q=(.53*t+j)%1
      const angle=i*2.4+.8*t
      const distance=s*(1.18+.84*q+.7*(1-grow))
      const y=s*(.16+q*(2.6+.5*Math.sin(i))+strike*.42)
      const size=s*(.13+.12*noise(i))*(.67+strike)
      glint(p.x+Math.sin(angle)*distance,floor+y,p.z+Math.cos(angle)*distance,
        size,size*1.34,fade*Math.sin(Math.PI*q)*(.71+.25*Math.cos(t*8+i)),0,.64)
    }
  }

  // One strip batch for all stepped leaders, return strokes and their forks.
  const steps=48, forks=7, branchSteps=12
  const capacity=thunderSlots*(steps+forks*branchSteps)*4
  const bolts=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const profile=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[]
  for(let i=0;i<capacity;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  bolts.setAttribute('position',pos);bolts.setAttribute('profile',profile)
  bolts.setIndex(indices)
  const arc=new T.Mesh(bolts,new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    uniforms:{...depth},
    vertexShader:`attribute vec3 profile; varying vec3 v;
      void main(){v=profile;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`${depthShader}
      varying vec3 v;
      void main(){
        float r=abs(v.x);
        float core=1.-smoothstep(.026,.122+min(.114,fwidth(v.x)*.18),r);
        float spine=1.-smoothstep(.05,.45,r);
        float fade=1.-smoothstep(.25,1.,r);
        float d=clearance();
        vec3 rgb=mix(vec3(.044,.002,.34),vec3(.39,.097,1.22),spine);
        rgb+=vec3(.67,.87,.97)*core*v.z;
        rgb+=vec3(.41,.22,.74)*(1.-smoothstep(.0,.45,d));
        float alpha=clamp(.6*fade+.44*spine+.34*core,0.,1.);
        gl_FragColor=vec4(rgb,alpha*v.y*smoothstep(.0,.085,d));
        #include <colorspace_fragment>
      }`
  }))
  arc.name='Thunder • forked channels';arc.frustumCulled=false;arc.visible=false;arc.renderOrder=8
  root.add(arc)
  const spine=Array.from({length:steps+1},()=>new T.Vector3())
  const branch=Array.from({length:branchSteps+1},()=>new T.Vector3())
  const tangent=new T.Vector3(),view=new T.Vector3(),camera=new T.Vector3(0,7,0)
  let vertices=0
  let stormSegments=0
  function writeStrip(path:T.Vector3[],width:number,alpha:number,hot:number,first=0){
    const end=path.length-1
    for(let i=first;i<=end;i++){
      const p=path[i],u=i/end
      const w=width*(first===0&&end===branchSteps?1-u*.89:.76+.24*u)
      tangent.subVectors(path[Math.min(i+1,end)],path[Math.max(i-1,0)])
      tangent.cross(view.subVectors(camera,p)).normalize().multiplyScalar(w)
      for(let j=0;j<2;j++){
        const v=vertices+(i-first)*4+j,side=j*2-1
        const x=p.x+tangent.x*side,y=p.y+tangent.y*side,z=p.z+tangent.z*side
        if(i<end){ pos.setXYZ(v,x,y,z);profile.setXYZ(v,side,alpha,hot) }
        if(i>first){ pos.setXYZ(v-2,x,y,z);profile.setXYZ(v-2,side,alpha,hot) }
      }
    }
    vertices+=(end-first)*4
  }
  function thunder(c:Cast){
    const p=c.point,t=c.age,s=c.boss?1.72:c.sea?1.36:1
    const flash=smooth(t,.123,.146)*(1-smooth(t,.185,.34))
    const echo=smooth(t,.305,.333)*(1-smooth(t,.361,.58))
    const payload=smooth(t,.125,.148)*(1-smooth(t,.4,.79))
    const hot=flash+.79*echo+.33*payload
    const impactHeight=c.boss?5.8:c.sea?3.75:1.25
    const reach=c.boss?2.85:c.sea?3.4:.6
    const start=spine[0].set(p.x,p.y+impactHeight,p.z)
    const bearing=Math.atan2(-p.x,-p.z)
    start.x+=reach*Math.sin(bearing);start.z+=reach*Math.cos(bearing)
    const frame=Math.floor(t*20),key=c.seed+frame*37
    const h=Math.max(26,-p.z*.89),wind=(noise(c.seed)-.5)*h*.36
    for(let i=1;i<=steps;i++){
      const u=i/steps, sway=Math.min(1,u*6)*s
      const kink=1.16*Math.sin(i*.51+c.seed)+.51*Math.cos(i*1.3+c.seed)
      spine[i].set(start.x+u*wind+sway*(kink+.95*(noise(key+i)-.5)),
        start.y+h*u,start.z+sway*(Math.cos(i*.41+c.seed)+noise(key+i*3)-.5))
    }
    const alpha=(1-smooth(t,.48,.82))*(.47+.53*payload)
    const first=Math.round(steps*(1-smooth(t,0,.089)))
    if(alpha>0)writeStrip(spine,s*(.24+.35*payload+.31*hot),alpha,.47+hot,first)
    for(let i=0;alpha>0&&i<forks;i++){
      const k=i*5+3
      if(k<first)continue
      const seed=c.seed+i*11+Math.floor(frame/3),dir=i%2?1:-1
      const length=(1.9+2.4*noise(seed))*s
      const source=spine[k]
      branch[0].copy(source)
      for(let j=1;j<=branchSteps;j++){
        const u=j/branchSteps
        const offset=(noise(seed+j)-.5)*.86
        branch[j].set(source.x+dir*(u*length+offset),source.y-u*length*.94+offset*.61,
          source.z+Math.sin(u*4+seed)*u*s)
      }
      writeStrip(branch,s*(.19+.21*hot),alpha*(.5+.46*noise(key+i)),.85+hot)
    }
    const x=start.x,y=start.y,z=start.z
    glint(x,y,z,s*(1.43+1.69*hot),s*(1.54+.69*hot),alpha*(.32+.32*hot),1,.86)
    const age=Math.max(0,t-.132)
    for(let i=0;i<17;i++){
      const q=noise(c.seed+i),a=i*2.4
      const dist=s*age*(2+6*q)
      const size=s*(.14+.23*q)
      glint(x+Math.cos(a)*dist,y+age*(q*7-1-age*10),z+Math.sin(a)*dist,
        size,size*1.62,smooth(age,0,.036)*(1-smooth(age,.23,.62+.39*q)),1,.55)
    }
  }

  const charms=batch('Thunder • talismans',new T.PlaneGeometry(1.34,3.68),4,transform,`
    vec2 p=st*2.-1.;
    float x=abs(p.x),y=p.y;
    float trim=max(x,abs(y)+.27*x);
    float edge=1.-smoothstep(.915,1.,trim);
    float frame=1.-smoothstep(.025,.096,abs(trim-.85));
    float diamond=1.-smoothstep(.04,.18,abs(x+3.*abs(y-.49)-.44));
    float rune=1.-smoothstep(.048,.19,abs(p.x+.23+1.31*y-.52*step(.0,-y)));
    rune*=1.-smoothstep(.27,.34,abs(y));
    rune=max(rune,step(x,.48)*(1.-smoothstep(.02,.058,abs(y))));
    float bars=step(x,.48)*(1.-smoothstep(.018,.05,abs(abs(y+.5)-.076)));
    float tip=step(.62,abs(y))*step(x,.072);
    vec3 ink=mix(vec3(.022,.004,.13),vec3(.28,.043,.78),1.-x*x);
    vec3 gold=mix(vec3(1.85,.82,.09),vec3(2.1,1.85,1.26),v.y);
    vec3 color=mix(ink,gold,max(frame,max(diamond,max(bars,tip))));
    color=mix(color,vec3(1.4,2.1,2.6),rune);
    gl_FragColor=vec4(color,edge*v.x*smoothstep(.0,.24,clearance()));
  `)
  charms.renderOrder=7
  const ribbons=spellFolds(root,'thunder',depth)
  const chain=stormFx(writeStrip,glint,(x,y,z,scale,tilt,alpha,hot)=>{
    if(alpha<.01)return
    scale*=1.24
    dummy.position.set(x,y,z)
    dummy.rotation.set(0,Math.atan2(-x,-z),tilt,'YXZ')
    dummy.scale.setScalar(scale)
    append(charms,alpha,hot,0)
    // Twin brocade tails share the scroll's transform at their stitched
    // corners. The free ends trail the return stroke in the shader.
    const cloth=ribbons.pose
    for(let side=-1;side<=1;side+=2){
      cloth.position.set(side*.39,-1.58,0).multiplyScalar(scale)
       .applyQuaternion(dummy.quaternion).add(dummy.position)
      cloth.quaternion.copy(dummy.quaternion)
      cloth.rotateZ(Math.PI+.38*side-tilt*.91)
      cloth.scale.set(.185*scale,(2.83+.49*side)*scale,.16*scale)
      ribbons.add(alpha,hot,side*1.41+tilt*3)
    }
  })
  const batches=[seal,shards,glints,charms]
  function cast(point:T.Vector3,ice:boolean,sea:boolean,boss:boolean){
    const slot=ice?frostIndex++%frostSlots:frostSlots+lightningIndex++%thunderSlots
    const c=casts[slot]
    c.point.copy(point); c.age=0; c.ice=ice; c.sea=sea; c.boss=boss
    c.seed=noise(point.x*17+point.z*3)*tau
  }
  function thaw(point:T.Vector3){
    for(const c of casts)if(c.ice&&c.age<freeze&&c.point.distanceToSquared(point)<.01)
      c.age=Math.max(c.age,freeze-.44)
  }
  function update(dt:number,clear:boolean,storm?:ThunderChain,low=false){
    ribbons.reset(storm?.age??0)
    if(clear)frostIndex=lightningIndex=0
    for(const b of batches)b.count=0
    vertices=0
    for(const c of casts){
      c.age=clear?Infinity:c.age+dt
      if(c.age>=(c.ice?freeze:1.18)) continue
      if(c.ice)iceField(c)
      else if(!storm)thunder(c)
    }
    if(storm&&!clear)chain(storm,low)
    stormSegments=storm?vertices/4:0
    for(const b of batches){
      b.visible=b.count>0
      if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor!.needsUpdate=true}
    }
    arc.visible=vertices>0
    if(vertices){
      bolts.setDrawRange(0,vertices/4*6)
      pos.needsUpdate=true;profile.needsUpdate=true
    }
  }
  function dispose(){
    ribbons.dispose()
    for(const b of batches){root.remove(b);b.geometry.dispose();b.material.dispose();b.dispose()}
    root.remove(arc);bolts.dispose();arc.material.dispose()
  }
  return {cast,thaw,update,dispose,get stormSegments(){return stormSegments}}
}
