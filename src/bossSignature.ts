import * as T from 'three'
import type {Campaign} from './campaigns'
import type {Enemy} from './game'
import {gathering,aftermath} from './bossMotion'
import {heaven} from './balance.json'

const {sin,cos,PI,abs}=Math
const skies={
 mountain:[0xdb2304,0xffbf3d],coast:[0x036ade,0x40fff5],grove:[0x005840,0xa2ff45],
 heaven:[0xd51033,0xffae17],abyss:[0x7400b8,0xff256d]
}
const sides=[-1,1]
type Stage='quiet'|'warning'|'ritual'|'release'|'break'

// One reusable stream for all tapers, eddies and sparks. Each pair of
// vertices follows the local tangent in front elevation. Depth remains
// in world space so a nearer combatant occludes the light normally.
function brush(){
 const capacity=2048
 const pos=new T.BufferAttribute(new Float32Array(capacity*6),3).setUsage(T.DynamicDrawUsage)
 const ink=new T.BufferAttribute(new Float32Array(capacity*4),2).setUsage(T.DynamicDrawUsage)
 const index=new T.BufferAttribute(new Uint16Array(capacity*6),1).setUsage(T.DynamicDrawUsage)
 const g=new T.BufferGeometry()
 g.setAttribute('position',pos)
 g.setAttribute('uv',ink)
 g.setIndex(index)
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  uniforms:{outer:{value:new T.Color()},inner:{value:new T.Color()},alpha:{value:1}},
  vertexShader:`
   varying vec2 v;
   void main(){
    v=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform vec3 outer,inner;
   uniform float alpha;
   void main(){
    float d=abs(v.x);
    float core=1.-smoothstep(0.,.22,d);
    float edge=1.-smoothstep(.08,1.,d);
    vec3 hue=mix(outer*.33,inner*1.55,edge*edge);
    gl_FragColor=vec4(hue+core*.88,alpha*v.y*(1.-smoothstep(.51,1.,d)));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m)
 let n=0,j=0,px=0,py=0
 function point(x:number,y:number,z:number,w:number,power=1,start=false){
  const dx=x-px,dy=y-py,scale=w/(Math.sqrt(dx*dx+dy*dy)||1)
  px=x;py=y
  if(!start){
   index.setXYZ(j,n-2,n-1,n)
   index.setXYZ(j+3,n-1,n+1,n)
   j+=6
  }
  pos.setXYZ(n,x+dy*scale,y-dx*scale,z)
  pos.setXYZ(n+1,x-dy*scale,y+dx*scale,z)
  ink.setXY(n,-1,power)
  ink.setXY(n+1,1,power)
  n+=2
 }
 return {
  mesh,point,
  clear(){n=j=0;g.setDrawRange(0,0)},
  finish(outer:number,inner:number,alpha:number){
   m.uniforms.outer.value.setHex(outer)
   m.uniforms.inner.value.setHex(inner)
   m.uniforms.alpha.value=alpha
   g.setDrawRange(0,j)
   mesh.visible=j>0
   if(!j)return
   pos.clearUpdateRanges();pos.addUpdateRange(0,n*3)
   ink.clearUpdateRanges();ink.addUpdateRange(0,n*2)
   index.clearUpdateRanges();index.addUpdateRange(0,j)
   pos.needsUpdate=ink.needsUpdate=index.needsUpdate=true
  }
 }
}

// A different silhouette for every invocation. Bake the face catches into
// vertex colour once, so a flying feather or ember doesn't need a light.
function fireFeather(){
 // A bowed quill with a pale spine and staggered vermilion barbs.
 const g=new T.BufferGeometry(),v:number[]=[],rgb:number[]=[],tri:number[]=[]
 const rows=[[-1,.008],[-.62,.032],[-.22,.25],[-.16,.165],[.07,.31],[.14,.22],[.38,.26],[.68,.17],[1,.002]]
 for(let i=0;i<rows.length;i++){
  const [y,width]=rows[i]
  for(const edge of [-1,-.67,0,.67,1]){
   const side=Math.abs(edge)
   v.push(.19*y*y+width*edge,y-side*.11*(1-y*y),.14*(1-side)-.28*y*y)
   rgb.push(...(side===0?[2,1.78,.83]:side===1?[.58,.004,.02]:edge<0?[1.57,.19,.01]:[1.62,.56,.018]))
  }
  if(i)for(let j=0;j<4;j++){
   const at=(i-1)*5+j
   tri.push(at,at+1,at+5,at+1,at+6,at+5)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(tri)
 return g
}

function talisman(zone:Campaign){
 if(zone==='heaven')return fireFeather()
 const g=zone==='coast'?new T.SphereGeometry(1,16,12):
  zone==='abyss'?new T.TorusGeometry(.7,.188,5,12).scale(.68,1,1):
  zone==='mountain'?new T.IcosahedronGeometry(1,0):new T.OctahedronGeometry(1,1)
 const p=g.attributes.position,normal=g.attributes.normal
 const colours=new T.BufferAttribute(new Float32Array(p.count*3),3)
 const shade=new T.Color(),dark=new T.Color(skies[zone][0]),light=new T.Color(skies[zone][1])
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const glint=normal.getY(i)*.48-normal.getX(i)*.36+normal.getZ(i)*.44
  shade.copy(dark).multiplyScalar(.14)
  if(zone==='mountain'){
   const size=.96+.15*sin(x*4+z*3)
   p.setXYZ(i,x*size,y*size,z*size)
   if(glint>.4||glint<-.47)shade.lerp(light,glint>.75?.93:.32)
  }else if(zone==='coast'){
   const rim=1-abs(z)
   shade.copy(dark).lerp(light,Math.min(1,rim*1.22+.28-.28*y))
   if(glint>.708||rim>.79)shade.setRGB(1.4,2,2)
  }else if(zone==='abyss'){
   shade.lerp(light,.21+Math.max(0,glint))
   if(glint>.69)shade.setRGB(1.7,1.15,.49)
  }else{
   p.setXYZ(i,.47*x+.22*y*y,y,.18*z-.23*y*y)
   shade.lerp(light,x<0?.41:1)
   if(abs(x)<.01)shade.setRGB(1.8,1.6,.75)
  }
  colours.setXYZ(i,shade.r,shade.g,shade.b)
 }
 g.setAttribute('color',colours)
 return g
}

export function bossSignature(scene:T.Scene){
 const root=new T.Group(),paint=brush(),stroke=paint.point
 const forms=new Map<Campaign,T.BufferGeometry>()
 const form=(zone:Campaign)=>{
  let g=forms.get(zone)
  if(!g){g=talisman(zone);forms.set(zone,g)}
  return g
 }
 const pieces=new T.InstancedMesh(form('mountain'),new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false
 }),48)
 pieces.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const stamp=new T.Object3D()
 function place(x:number,y:number,z:number,scale:number,roll:number,yaw=0,pitch=0){
  stamp.position.set(x,y,z)
  stamp.rotation.set(pitch,yaw,roll,'ZXY')
  stamp.scale.setScalar(scale)
  stamp.updateMatrix()
  pieces.setMatrixAt(pieces.count++,stamp.matrix)
 }
 pieces.count=0
 paint.clear()
 root.name='boss-invocation'
 root.visible=false
 pieces.name='boss-talismans'
 paint.mesh.name='boss-strokes'
 for(const mesh of [pieces,paint.mesh]){
  mesh.frustumCulled=false
  mesh.raycast=()=>{}
  root.add(mesh)
 }
 pieces.renderOrder=2
 paint.mesh.renderOrder=3
 scene.add(root)
 let stage:Stage='quiet'
 return {
  get stage(){return stage},
  get pieces(){return pieces.count},
  get triangles(){return paint.mesh.geometry.drawRange.count/3+
   pieces.count*(pieces.geometry.index?.count??pieces.geometry.attributes.position.count)/3},
  update(e:Enemy|undefined,zone:Campaign,reduced:boolean,low:boolean){
   root.visible=false
   stage='quiet'
   pieces.count=0
   paint.clear()
   if(!e||!e.def.isBoss||e.hidden||e.hp<=0)return
   const a=e.awakening,ritual=!!a&&a.left>0
   const impulse=ritual?0:aftermath(e)
   const broken=!!a?.broken&&a.flash>0
   if(!ritual&&!impulse&&!e.critical)return
   stage=ritual?'ritual':broken?'break':impulse?'release':'warning'
   const wind=ritual||!impulse
   if(reduced&&!wind)return
   const power=reduced?.68:wind?gathering(e):1
   const t=reduced?0:e.age
   const size=.58+.42*power
   const alpha=wind?.62+.38*power:T.MathUtils.smoothstep(impulse,0,.76)
   const spread=wind?0:1-impulse*impulse
   const steps=low||reduced?16:32
   root.position.set(e.x,e.y,e.z)
   pieces.geometry=form(zone)
   pieces.material.opacity=alpha
   pieces.material.color.setHex(e.frozen?0x90edff:0xffffff)
   const quiet=low||reduced
   const rage=e.phase===2
   const ultimate=ritual||!!a?.flash
   // Stage the telegraphs clear of ships, wings and shoulder armour.
   // Converge to the simulation's launch points before projectile handoff.
   const lift=wind?1-T.MathUtils.smoothstep(power,.69,1):0

   if(!broken)switch(zone){
    case 'mountain':{
     // Rocks accrete at the actual firestone launch sockets. For a ram
     // strike, the same molten seams run down into the front wheels.
     for(let side=-1;side<=1;side++){
      if(!side&&(!ultimate||!rage))continue
      const x=side*(ultimate?7+lift*1.65:4.8)
      const y=ultimate?9+abs(side)*1.5+lift*1.1:1.4
      const z=ultimate?-2:3
      if(wind&&ultimate)place(x,y,z,1.46*size,t*1.4,t)
      for(let j=0;j<(quiet?1:3);j++){
       for(let i=0;i<=steps;i++){
        const u=i/steps,b=t*4-7*u+j*2.1
        const r=(1.7+.38*sin(3*b))*(.32+u)*size+spread*2.8
        const h=ultimate?y*(.19+.86*u):7.2-6*u
        stroke(x+r*cos(b),h+spread*(2*u-1),z+r*sin(b)+1.7*(1-u),
         sin(PI*u)*(.66-.16*j)*size,.97-.17*j,i===0)
       }
      }
     }
     break
    }
    case 'coast':{
     // Two mirrored crests climb out of the surf and coil around the
     // pearls. A normal wave only gets the breaking water.
     for(const s of sides){
      const reach=ultimate?(rage?13:9)+2.4*lift:10
      const y=7+(ultimate?6.55:2.5)*lift
      if(wind&&ultimate)place(s*reach,y,2,2.28*size,0)
      for(let k=0;k<(quiet?1:3);k++)for(let i=0;i<=steps;i++){
       const u=i/steps,angle=u*8.65-2.22
       const r=(2.74+4.6*(1-u)**4+.44*k)*size+spread*4
       const ripple=sin(14*u-4*t+k)
       stroke(s*(reach+cos(angle)*r+.34*ripple),y+sin(angle)*r-(4.4+5*lift)*(1-u)**3+.25*ripple,
        2+(3.1+.25*k)*cos(4*u+t*.9)+spread*3,
        sin(PI*u)*(.94-.22*k)*(.76+.22*ripple),1-.22*k,i===0)
      }
     }
     break
    }
    case 'grove':{
     // Sap flows toward the shoulders, not out at the player.
     for(const s of sides)for(let j=0;j<(quiet?1:2);j++){
      for(let i=0;i<=steps;i++){
       const u=i/steps,q=4.7*u+1.2*j
       const width=sin(PI*u),curl=sin(10*u+1.4*t+j)
       const x=s*(10.8-8.1*u+(2.4*cos(q)+.71*curl)*width)
       const y=1+6.4*u+width*(1.9*sin(q)+2.6*j)-spread*2*u
       const z=4.3+2.4*width*sin(q+t)
       stroke(x,y,z,width*size*(.47+.23*curl),j?.6:1,i===0)
       if(i%8===4&&wind)place(x,y,z,.65*size,s*(.5+curl),curl)
      }
     }
     break
    }
    case 'heaven':{
     const n=ultimate?(rage?7:5):(e.blades||heaven.bossBlades)
     for(let j=0;j<n;j++){
      const track=j-(n-1)*.5,s=track<0?-1:1
      const home=ultimate?5-abs(track):3+abs(track)*.87
      const x=track*((ultimate?3.4:2.9)+lift*1.92)
      const y=home+lift*(12.6-abs(track)*1.13-home+.27*sin(t*3+j))
      const z=3+lift*2.2,roll=-.24*track
      const span=1.98*size
      if(wind)place(x,y,z,span,roll,.26*sin(t+j))
      for(let i=0;i<=steps;i++){
       const u=i/steps,b=sin(PI*u),curl=sin(7*u+4*t+j)
       const along=span*(u*1.54-2.45)
       stroke(x-sin(roll)*along+s*(b*(.68+.28*curl)+spread*2.1),
        y+cos(roll)*along+b*curl*.44+spread*2,z-.3-1.57*b+spread*3,
        b*size*(.48+.16*curl),.95,i===0)
      }
     }
     break
    }
    case 'abyss':{
     // A suspended chain goes taut as the emperor prepares his slam.
     const links=quiet?8:13
     for(const s of sides){
      for(let i=0;i<=steps;i++){
       const u=i/steps,w=sin(u*PI)
       const jitter=w*sin(i*2.63+t*12)*.32
       stroke(s*(3.65+7.5*u+jitter+spread*3),6+5.4*u-(2.6-2*power)*w+jitter-6*spread,4+2*w,
        w*(.59+.17*sin(t*5+u*15)),.93,i===0)
      }
      if(wind)for(let i=0;i<links;i++){
       const u=i/(links-1),w=sin(u*PI)
       const x=3.65+7.5*u,y=6+5.4*u-(2.6-2*power)*w
       place(s*x,y,4.08+2*w,quiet?1.04:.7,-s*(1.58-Math.atan2(5.4-(2.6-2*power)*PI*cos(u*PI),7.5)),
        i%2?1.23:.19)
      }
     }
     break
    }
   }
   // Short ballistic flecks on release. A broken ritual does not keep
   // any of the charge mesh or mimic the successful projectile launch.
   if(!reduced){
    const n=low?10:broken?48:32
    const radius=zone==='coast'?10:zone==='mountain'?5:7
    const height=zone==='heaven'?0:zone==='mountain'?4:6
    for(let i=0;i<n;i++){
     const s=i%2?1:-1,b=i*2.4,theta=sin(b)
     const u=wind?(i*.618+t*.72)%1:1-impulse
     const out=wind?.48+u*.57:1.13*(1-impulse*impulse)
     const x=s*(radius*(.65+.38*cos(b))+out*(broken?7:3.6))
     const y=height+theta*3+(wind?u*4-2:(theta*5+4)*out-u*u*5)
     const z=3+sin(b*3)*2.35+out*2+(broken?2.2:0)
     const f=wind?sin(u*PI):impulse
     stroke(x,y,z,0,0,true)
     stroke(x+s*.29*f,y+f*(wind?.77:1.3*theta),z,(broken?.35:.18)*f)
     stroke(x+s*.55*f,y+f*(wind?1.32:2.17*theta),z,0,0)
    }
   }
   const palette=skies[zone]
   paint.finish(e.frozen?0x128fff:broken?0x0c9191:palette[0],e.frozen?0xbdeeff:broken?0x51ffbc:palette[1],alpha)
   pieces.visible=pieces.count>0
   if(pieces.visible)pieces.instanceMatrix.needsUpdate=true
   root.visible=true
  },
  dispose(){
   root.removeFromParent()
   paint.mesh.geometry.dispose()
   paint.mesh.material.dispose()
   for(const g of forms.values())g.dispose()
   forms.clear()
   pieces.dispose()
   pieces.material.dispose()
  }
 }
}
