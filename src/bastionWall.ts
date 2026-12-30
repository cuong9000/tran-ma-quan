import * as T from 'three'
import {gateCitadel,Surface} from './gateCitadel'
import {dice,weatherStone} from './gateLand'

const {sin,cos,PI}=Math
const both=[-1,1]
const granite=0x888483,cap=0xa89b85,basalt=0x544e50,red=0x781c12
const bronze=0x9c611f,gold=0xf8bd58,black=0x211d20
const road=-5.9
type Point=[number,number,number]

// All guards share a batch. Sleeves, skirt plates and the plume are tapered
// towards their ends, and the brass spear tip catches the low light.
function gateGuard(b:Surface,x:number,y:number,z:number){
 const p=(u:number,h:number,d:number):Point=>[x+u,y+h,z+d]
 const ring=(h:number,r:number,c:number,dy:number,end=r)=>b.rod(p(0,h,0),p(0,h+dy,0),r,c,end,8)
 const steel=0x283145
 for(const s of both){
  b.block(x+s*.092,y+.06,z+.038,.13,.117,.23,black)
  b.rod(p(.093*s,.09,0),p(.072*s,.55,0),.053,steel,.083)
  b.rod(p(.167*s,.94,0),p(.239*s,.742,.02),.094,steel,.066)
  b.rod(p(.239*s,.74,.02),p(.24*s,.66,s<0?.165:.09),.062,red,.05)
  b.rod(p(.166*s,.956,0),p(.189*s,.88,0),.096,bronze,.11)
 }
 ring(.371,.21,red,.23,.144)
 ring(.4,.214,bronze,.022)
 ring(.585,.159,steel,.4,.201)
 for(let k=0;k<4;k++)ring(.625+k*.071,.172+k*.007,black,.013)
 ring(.583,.183,bronze,.047)
 ring(.94,.189,0xb31414,.083,.138)
 ring(1,.115,0x9c6547,.18)
 ring(1.12,.151,bronze,.031)
 ring(1.15,.144,steel,.127,.047)
 ring(1.277,.041,bronze,.057)
 b.rod(p(0,1.32,0),p(.018,1.412,-.055),.047,0xf32919,.064)
 b.rod(p(.018,1.412,-.055),p(.043,1.296,-.21),.067,0xc21d0d,.012)
 b.rod(p(-.24,0,.152),p(-.24,1.7,.18),.019,0x431918)
 b.rod(p(-.24,1.69,.18),p(-.24,1.94,.18),.058,0xffdf99,.002)
}

// The dragons are raised reliefs attached to the spandrels. The body,
// crest and whiskers remain visible even in the cast shadow of the roof.
function guardianRelief(m:Surface,s:number){
 const p=(u:number,h:number,d=.0):Point=>[s*u,h,4.47+d]
 const body=(t:number)=>p(.66+t*2.96,.48-.92*t+.24*sin(PI*3*t),.035*sin(9*t))
 for(let i=0;i<21;i++){
  const t=i/21,r=.152-.105*t
  m.rod(body(t),body(t+1/21),r,0xb5925c,r-.008,6)
  m.rod(body(t),p(.66+t*2.96+.066,body(t)[1]+r*1.73),r*.43,gold,.004)
 }
 m.rod(p(.78,.54),p(.29,.396,.11),.183,0xb88e50,.093)
 m.rod(p(.5,.51,.11),p(.52,.571,.169),.045,gold,.013)
 for(const h of [.63,.8]){
  m.rod(p(.604,.56),p(.96,h,.084),.076,gold,.036)
  m.rod(p(.96,h,.084),p(1.17,h+.11,.04),.04,gold,.001)
 }
 for(const a of [.0,.13]){
  let last=p(.45,.384,.11)
  for(let i=1;i<=9;i++){
   const t=i/9,next=p(.45+t*1.07,.384-.323*t-.095*sin(t*6)-a,.1)
   m.rod(last,next,.026,gold,.02)
   last=next
  }
 }
 for(const u of [1.18,2.61]){
  const knee=p(u-.152,.022-.21*u)
  m.rod(p(u,.461-.29*u),knee,.077,bronze,.048)
  for(const f of [-1,0,1])m.rod(knee,p(u-.3+.057*f,.022-.21*u-.096+f*.09),.036,gold,.006)
 }
}

// Banners share the dragon brocade used on the home balcony. Their inner
// edges stay on their poles as wind travels down the unrestrained hems.
function banners(trim:Surface){
 const map=new T.TextureLoader().load(import.meta.env.BASE_URL+'standard.webp')
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const flags=new Surface()
 const poles=[[-19.48,-3.22],[-5.18,-2.23],[5.18,-2.23],[19.37,-3.36]]
 const cols=14,rows=8
 for(const [x,z] of poles){
  trim.rod([x,0,z],[x,4.4,z],.073,black,.052,8)
  trim.rod([x,4.38,z],[x,4.75,z],.123,gold,.001,7)
  for(const h of [.0,.245,.46,1.59,4.29]){
   const r=h<.3?.225:.111
   trim.rod([x,h,z],[x,h+.146,z],r,h<.3?bronze:gold,r*.82,8)
  }
  // Inner posts face towards the gate, outer posts blow out towards sea.
  const dir=Math.abs(x)<10?-Math.sign(x):Math.sign(x)
  const cloth=(u:number,v:number):Point=>[x+dir*u*1.58,1.58+2.72*v-.34*u,z-.38*u]
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const u=i/cols,v=j/rows,a=(i+1)/cols,b=(j+1)/rows
   flags.quad(cloth(u,v),cloth(a,v),cloth(a,b),cloth(u,b),0xffffff,1,u,v,a,b)
  }
 }
 const mesh=flags.mesh('Dragon standards',new T.MeshStandardMaterial({
  map,side:T.DoubleSide,roughness:.83,vertexColors:true,emissiveMap:map,emissive:0xff9244,emissiveIntensity:.54
 }))
 const {position,uv}=mesh.geometry.attributes
 const base=position.array.slice()
 if(position instanceof T.BufferAttribute)position.setUsage(T.DynamicDrawUsage)
 return {mesh,update(t:number){
  for(let i=0;i<position.count;i++){
   const u=uv.getX(i),v=uv.getY(i),a=u*8.8+v*1.8-t*3.8+Math.floor(i/(rows*cols*4))*.87
   position.setY(i,base[i*3+1]+u*.138*sin(a*.65))
   position.setZ(i,base[i*3+2]+u*(.266*sin(a)+.08*sin(a*2.3)))
  }
  position.needsUpdate=true
  mesh.geometry.computeVertexNormals()
 }}
}

export function bastionWall(texture:T.Texture,storeys=2){
 const random=dice(608)
 const stone=new Surface(),metal=new Surface(),wood=new Surface(),men=new Surface(),lamps=new Surface()
 const root=gateCitadel(true,storeys).root
 const shade=()=>.7+random()*.49
 // Wall battlements are solid, so silhouettes and cast shadows persist as
 // the camera descends. Individual floor pavers need only their upper face.
 for(const s of both){
  stone.block(s*12,-4.57,0,16.4,9,7.91,basalt)
  for(let j=0;j<11;j++)for(let i=0;i<15;i++){
   const l=4.25+Math.max(0,(i-.5*(j%2))*1.13)+.011,r=Math.min(20,l+1.106)
   if(r<=l)continue
   const a=s<0?-r:l,b=s<0?-l:r,z=4-8*j/11,d=z-8/11+.026
   const brightness=shade()*(j===0||j===10?.73:i===0?.5:1)
   stone.quad([a,0,z],[b,0,z],[b,0,d],[a,0,d],0x9c8f86,brightness)
  }
  for(const sign of both){
   const z=sign*3.792
   for(let j=0;j<15;j++){
    const y=-8.91+j*.57
    for(let i=0;i<13;i++){
     const l=4.13+Math.max(0,(i-.5*(j%2))*1.372),r=Math.min(20.03,l+1.352)
     if(r<=l)continue
     const a=s<0?-r:l,b=s<0?-l:r,depth=(4.01+.214*(1-j/15))*sign
     stone.quad([a,y,depth],[b,y,depth],[b,y+.548,depth-.013*sign],[a,y+.548,depth-.013*sign],granite,(j>=13?.72:1)*shade())
    }
   }
   stone.block(s*12,-.32,z,16.12,.425,.71,basalt)
   stone.block(s*12,-.14,z,16.22,.24,.78,cap)
   metal.block(s*12,-.432,sign*4.159,16.02,.043,.047,bronze)
   const gap=sign>0?1.64:0
   stone.block(s*(12+gap/2),.219,z,16.13-gap,.53,.49,granite)
   for(let i=sign>0?1:0;i<15;i++){
    const x=s*(4.81+i*1.055)
    stone.block(x,.692,z,.635,.544,.551,granite,shade())
    stone.block(x,.986,z,.686,.116,.61,cap,shade())
    stone.block(x,.524,z-sign*.289,.626,.056,.074,basalt)
   }
  }
  stone.block(s*19.85,.218,0,.468,.568,8,granite)
  for(let i=0;i<7;i++){
   const z=(i-3)*1.03
   stone.block(s*19.86,.692,z,.553,.544,.649,granite,shade())
   stone.block(s*19.86,.986,z,.608,.114,.71,cap,shade())
  }
  for(let i=0;i<5;i++)for(let j=0;j<15;j++){
   const z=i*1.62-3.24
   stone.block(s*19.966,-8.55+j*.568,z,.158,.543,1.594,granite,shade())
  }
  for(const x of [5.06,11.92,19.54]){
   stone.block(x*s,-4.34,4.095,.74,7.7,.51,basalt)
   for(let j=0;j<12;j++)stone.block(x*s,-7.953+j*.638,4.174,.69,.605,.456,granite,shade())
   stone.block(x*s,-.677,4.132,.924,.421,.719,cap)
   metal.block(x*s,-.884,4.132,.947,.116,.751,bronze)
  }
  gateGuard(men,s*12.1,0,-2.46)
  gateGuard(men,s*3.04,road,5.28)
 }
 // A barrel-vaulted passage built from alternating stone voussoirs, with
 // open, studded gates set back into the tunnel and a separate raised rim.
 const arch=(i:number,r:number,z:number):Point=>[r*cos(i*PI/22),-2.68+r*sin(i*PI/22),z]
 for(let i=0;i<22;i++){
  stone.quad(arch(i,2.11,4.3),arch(i+1,2.11,4.3),arch(i+1,2.11,-4),arch(i,2.11,-4),granite,.58)
  for(const sign of both){
   const z=sign*4.31
   const a=arch(i,2.1,z),b=arch(i+1,2.1,z)
   stone.quad(a,b,[b[0],1.11,z],[a[0],1.11,z],granite,.84)
   stone.quad(arch(i,2.09,z+.071*sign),arch(i+.96,2.09,z+.071*sign),
    arch(i+.96,2.429,z+.071*sign),arch(i,2.429,z+.071*sign),cap,shade())
   metal.rod(arch(i,2.43,z+.085*sign),arch(i+1,2.43,z+.085*sign),.044,bronze)
  }
 }
 for(const s of both){
  stone.block(3.286*s,-3.984,0,2.355,10.072,8.57,granite)
  for(let j=0;j<11;j++)for(let i=0;i<2;i++)
   stone.block((2.707+i*1.15)*s,-5.585+j*.618,4.312,1.126,.594,.099,granite,.93*shade())
  stone.block(2.29*s,-4.309,4.29,.376,3.282,.265,cap)
  for(let i=0;i<6;i++)wood.block(2.036*s,-4.377,3.765-i*.541,.131,3,.525,red,.72*shade())
  for(let i=0;i<4;i++){
   const y=-5.518+i*.758
   wood.block(1.948*s,y,2.401,.095,.112,3.311,black)
   for(let j=0;j<6;j++)metal.block(1.89*s,y,3.76-j*.54,.08,.074,.075,gold)
  }
  wood.rod([s*4.03,road,4.39],[s*4.03,1.1,4.39],.213,red,.188,10)
  for(const j of [road,-5.5,-5.22,.67,.9]){
   const r=j<0?.284:.231
   metal.rod([s*4.03,j,4.39],[s*4.03,j+.188,4.39],r,j<0?bronze:gold,r,10)
  }
  guardianRelief(metal,s)
  for(const z of [3.72,-3.52]){
   wood.rod([s*1.98,-2.08,z],[s*1.66,-2.08,z],.073,black)
   metal.rod([s*1.66,-2.347,z],[s*1.66,-2.04,z],.025,gold)
   lamps.rod([s*1.66,-2.93,z],[s*1.66,-2.345,z],.218,0xffca54,.176,10)
   for(const h of [-2.945,-2.385])metal.rod([s*1.66,h,z],[s*1.66,h+.082,z],.212,gold,.228,9)
  }
  for(const sign of both){
   const x=3.31*s,z=2.59*sign
   wood.rod([x,1.16,z],[x,2.98,z],.132,red,.129,9)
   for(const h of [1.19,1.51,2.611])metal.rod([x,h,z],[x,h+.08,z],.167,gold,.151,9)
   const a=3.843*s,b=3.08*sign
   metal.rod([a,2.65,b],[a,2.21,b],.024,bronze)
   for(const h of [1.682,2.17])metal.rod([a,h,b],[a,h+.062,b],.186,gold,.186,9)
   lamps.rod([a,1.732,b],[a,2.189,b],.169,0xffbe40,.182,9)
   wood.rod([a,1.413,b],[a,1.686,b],.04,red,.033)
  }
  // Buttress stairway descends to the raised road beside the gate.
  for(let j=0;j<19;j++){
   const y=road*(j+1)/19,z=4.233+.36*j
   stone.block(s*5,(road+y)/2-.43,z,1.312,y-road+.81,.356,granite,shade())
   stone.block(s*5,y-.019,z,1.356,.069,.376,cap)
  }
  stone.block(s*5,road-1.76,7.54,1.312,2.121,7.113,basalt)
  stone.block(s*4.661,road-1.51,11.56,2.112,3,1.347,granite)
 }
 stone.block(0,1.124,.0,9.221,.267,8.965,cap)
 stone.block(0,.928,0,9.118,.162,8.822,basalt)
 metal.block(0,1.018,4.47,9.17,.084,.057,gold)
 for(let i=-7;i<=7;i++){
  stone.block(i*.607,1.419,4.138,.394,.363,.395,granite)
  stone.block(i*.607,1.636,4.138,.443,.092,.431,cap)
 }
 // Slightly warmer paving emphasises the walk through the archway.
 stone.block(0,road-2.16,23.11,7.23,4.16,69,basalt)
 for(let j=0;j<86;j++){
  const z=-10+j*.78
  for(let i=-2;i<=2;i++){
   const x=i*1.375
   stone.quad([x-.675,road,z+.3775],[x+.675,road,z+.3775],[x+.675,road,z-.3775],[x-.675,road,z-.3775],0x99897a,shade())
  }
  for(const s of both)stone.block(s*3.521,road-.06,z,.248,.344,.754,cap)
 }
 for(const s of both)metal.block(s*2.187,road+.01,30.56,.093,.038,52.3,bronze)
 const flags=banners(metal)
 const masonry=stone.mesh('Walks and vault',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 weatherStone(masonry,texture,2.4)
 // The pillars, crenellations, garrison feet and gate remain in fixed
 // positions, so small contact shadows need no extra textures or passes.
 masonry.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 court;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n court=position;')
  s.fragmentShader='varying vec3 court;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=vec3(abs(court.x),court.y,court.z);
   float vault=(1.-smoothstep(1.92,2.27,p.x))*(1.-smoothstep(3.25,5.3,abs(p.z)))*(1.-smoothstep(-.51,.0,p.y));
   float footing=smoothstep(.15,3.22,max(0.,-p.y));
   outgoingLight*=mix(vec3(1.),vec3(.47,.58,.78),footing)*mix(1.,.24,vault);
   float guard=min(length((p-vec3(12.1,.0,-2.46))*vec3(.8,1.,1.26)),length((p-vec3(3.04,-5.9,5.28))*vec3(.8,1.,1.26)));
   outgoingLight*=.18+.82*smoothstep(.0,.44,guard);
   if(p.x>4.37&&abs(p.y)<.09){
    float pad=length(vec2(abs(p.x-12.)-4.,p.z));
    float wall=min(min(3.63-abs(p.z),19.69-p.x),p.x-4.39);
    outgoingLight*=.42+.58*smoothstep(.0,.9,min(wall,pad-2.67));
   }
   float lamps=exp(-1.22*length(vec3(p.x-1.68,p.y+2.67,abs(p.z)-3.64)));
   float eaves=exp(-1.52*length(vec3(p.x-3.84,p.y-1.65,abs(p.z)-3.08)));
   float reflected=exp(-.7*length(vec3(p.x-.55,p.y+5.96,p.z-4.16)));
   outgoingLight+=vec3(1.,.39,.065)*(lamps+eaves*.74+reflected*.45);
   #include <opaque_fragment>`)
 }
 const gilt=metal.mesh('Dragon reliefs',new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.44,side:T.DoubleSide}))
 const troops=men.mesh('Gate guard',new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.18}))
 root.add(gilt,masonry,troops,wood.mesh('Gate posts',new T.MeshStandardMaterial({vertexColors:true})),
  lamps.mesh('Festive lanterns',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})))
 root.traverse(node=>{
  if(node instanceof T.Mesh){node.receiveShadow=true;node.castShadow=!node.material.isMeshBasicMaterial}
 })
 root.add(flags.mesh)
 const roof=root.getObjectByName('Glazed tile') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 return {root,roof:roof.material,update:flags.update}
}
