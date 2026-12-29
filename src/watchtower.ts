import * as T from 'three'
import type {Campaign} from './campaigns'
import type {Tower} from './command'

// Local +Z faces the gate. The masonry and the ballista have independent
// pivots; the pavilion is rigid except for its pennant.
type Point=[number,number,number]
const tau=2*Math.PI
const gold=0xf2b755,bronze=0x9a5923,edge=0xffdc83,dark=0x281925
const regions:Record<Campaign,number[]>={
 // Glaze, raised tile, lacquer, timber in shadow, banner, lantern light
 coast:   [0x114760,0x368892,0x9d4126,0x552623,0xce2930,0xffbf5a],
 mountain:[0x2c3244,0x62717d,0x813029,0x412020,0xec3d27,0xff9634],
 grove:   [0x134538,0x417657,0x795231,0x3d3221,0x18877c,0xcdff7b],
 heaven:  [0x388996,0x92c8d4,0xe6c395,0x755b59,0x509ec6,0xffefa3],
 abyss:   [0x301d37,0x783442,0x56313e,0x281825,0xad2142,0xff5826]
}
const gems:Record<Tower,number>={arrow:0xffcb56,ice:0x43daff,flame:0xff5020,thunder:0xca80ff}

// Build directly into the final vertex streams. Small planar panels share
// their four vertices, but hard edges keep independent normals and colours.
class Batch{
 private xyz:number[]=[]
 private rgb:number[]=[]
 private indices:number[]=[]
 private color=new T.Color()
 quad(a:Point,b:Point,c:Point,d:Point,tint:number,shade=1){
  const i=this.xyz.length/3
  this.xyz.push(...a,...b,...c,...d)
  this.indices.push(i,i+1,i+2,i,i+2,i+3)
  const col=this.color.setHex(tint).multiplyScalar(shade)
  for(let j=0;j<4;j++)this.rgb.push(col.r,col.g,col.b)
 }
 rod(a:Point,b:Point,r:number,col:number,steps=5,end=r){
  const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  const left=new T.Vector3(0,Math.abs(axis.y)<.94?1:0,Math.abs(axis.y)<.94?0:1).cross(axis).normalize()
  const up=new T.Vector3().crossVectors(axis,left)
  function p(i:number,v:Point,w:number):Point{
   const angle=tau*(i+.5)/steps,s=Math.sin(angle)*w,c=Math.cos(angle)*w
   return [v[0]+left.x*c+up.x*s,v[1]+left.y*c+up.y*s,v[2]+left.z*c+up.z*s]
  }
  for(let j=0;j<steps;j++)this.quad(p(j,a,r),p(j+1,a,r),p(j+1,b,end),p(j,b,end),col)
 }
 box([x,y,z]:Point,w:number,h:number,d:number,col:number){
  w*=.5;h*=.5;d*=.5
  const a:Point=[x-w,y-h,z-d],b:Point=[x+w,y-h,z-d],c:Point=[x+w,y-h,z+d],e:Point=[x-w,y-h,z+d]
  const f:Point=[x-w,y+h,z-d],g:Point=[x+w,y+h,z-d],k:Point=[x+w,y+h,z+d],l:Point=[x-w,y+h,z+d]
  this.quad(a,b,c,e,col,.61)
  this.quad(l,k,g,f,col)
  this.quad(e,c,k,l,col)
  this.quad(c,b,g,k,col,.88)
  this.quad(b,a,f,g,col)
  this.quad(a,e,l,f,col,.88)
 }
 geometry(headroom:number){
  // Only the continuous shafts span the gap between rail and brackets.
  if(headroom)for(let i=1;i<this.xyz.length;i+=3)if(this.xyz[i]>1.35)this.xyz[i]+=headroom
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  geo.setIndex(this.indices)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
 }
}

function pavilion(zone:Campaign,level:number,kind:Tower,stage:number,low:boolean,side:number,closeUp:boolean){
 const [glaze,tile,red,timber,cloth,light]=regions[zone]
 const wood=new Batch(),metal=new Batch(),lantern=new Batch()
 const weathered=stage>1
 const jewel=gems[kind]
 const tiers=level>=2?2:1
 const apex=tiers===2?3.87:3.39
 // The coastal gate overlooks the emplacements from much higher up.
 const headroom=zone==='coast'?.42:0
 const cut=side===1?0:3
 const corner=zone==='heaven'?.52:zone==='mountain'?.29:.41
 const tube=low?4:6
 // A square roof swept from the apex down to four rising eaves. Grooves
 // run down the slope, so changing the viewing angle also changes the glint.
 for(let face=0;face<4;face++){
  const x=[1,0,-1,0][face],z=[0,-1,0,1][face]
  const pt=(u:number,h:number,v:number):Point=>[u*x-v*z,h,u*z+v*x]
  const box=(batch:Batch,u:number,h:number,v:number,w:number,a:number,b:number,c:number)=>
   batch.box(pt(u,h,v),x?w:b,a,x?b:w,c)
  const post=(batch:Batch,u:number,v:number,h:number,to:number,w:number,c:number,end=w,n=tube)=>
   batch.rod(pt(u,h,v),pt(u,to,v),w,c,n,end)
  const scar=face===cut?stage:face===(cut+1)%4?Math.max(0,stage-2):0
  function roof(r:number,h:number,rise:number,upper:boolean){
   const ribs=upper?(low?4:11):(low?6:17)
   const count=ribs*(low?2:4),steps=low?2:7
   const broken=scar>=2&&!upper
   const lift=corner*(upper?.71:1)
   const sag=broken?.17*(scar-1):0
   function surface(i:number,t:number,y=0):Point{
    const a=2*i/count-1,roll=Math.pow(a,4)
    const wear=broken&&a>.56?sag*Math.pow((a-.56)/.44,2)*t*t:0
    const s=r*(.021+.979*t)
    return pt(s*a,h+rise*(1-t)**1.85+roll*lift*t*t-wear+y,s)
   }
   const lip=(i:number,y=0)=>surface(i,1,y)
   const bottom=(i:number,j:number)=>surface(i,j/steps,Math.cos(i*tau*ribs/count)*.021*(.4+.6*j/steps))
   const last=broken?count-Math.max(1,Math.floor(count*.037*scar)):count
   for(let i=0;i<last;i++){
    const bright=Math.cos((i+.5)*tau*ribs/count)>0
    for(let j=0;j<steps;j++){
     const age=.82+.12*Math.sin(i*32+j*3+face)+.06*(j%2)
     wood.quad(bottom(i,j),bottom(i+1,j),bottom(i+1,j+1),bottom(i,j+1),
      bright||low&&i%2===0?tile:glaze,age)
     // Individual lips in the glazed channels catch the light in the close workshop view.
     if(closeUp&&!low&&i%4===0&&j>0){
      const from=surface(i,j/steps,.022),to=surface(i,(j+1)/steps,.022)
      wood.rod(from,to,.018,tile,4,.023)
     }
    }
    const a=lip(i),b=lip(i+1)
    metal.quad(a,b,lip(i+1,-.054),lip(i,-.054),i%2?gold:edge)
    if(!low)wood.quad(lip(i,-.054),lip(i+1,-.054),lip(i+1,-.129),lip(i,-.129),timber)
    if(!low)wood.quad(lip(i,-.129),lip(i+1,-.129),surface(i+1,.63,-.19),surface(i,.63,-.19),i%2?red:timber,.71)
   }
   // One hip per panel, continuing past the eaves in gilt scrolls.
   if(!broken){
    for(let j=0;j<steps;j++)metal.rod(surface(count,j/steps,.03),surface(count,(j+1)/steps,.03),.066,gold,tube)
    const base=h+lift+.027
    const tip=pt(r+.09,base+.18,r+.09)
    metal.rod(lip(count,.01),tip,.081,gold,tube,.06)
    metal.rod(tip,pt(r+.028,base+.29,r+.028),.063,edge,tube,.013)
    if(level===3){
     metal.rod(tip,pt(r+.235,base+.44,r+.235),.068,gold,tube,.008)
     lantern.rod(tip,pt(r+.192,base+.332,r+.192),.046,jewel,tube,.006)
    }
    if(!low){
     metal.rod(pt(r*.86,base-.07,r*.86),pt(r*.82,base+.13,r*.82),.067,gold,5,.018)
     for(let i=0;i<ribs;i++){
      const n=i*count/ribs
      metal.rod(lip(n,-.021),pt(r*(2*i/ribs-1)*1.018,lip(n)[1]-.038,r+.043),.042,edge,5,.009)
     }
    }
   }
  }
  roof(2.13,2.33,tiers===2?.69:1.04,false)
  if(tiers===2){
   if(!low)box(wood,0,2.98,.88,1.8,.48,.11,timber)
   if(!low)box(metal,0,3.04,.95,1.98,.053,.14,gold)
   if(level===3)box(lantern,0,3.11,.952,1.54,.045,.039,jewel)
   roof(1.51,3.12,.75,true)
  }
  // Mortised bracket sets and layered footings frame an unobstructed bay.
  const col=1.395
  function column(u:number,v:number){
   if(!low)box(wood,u,.106,v,.35,.212,.35,dark)
   post(wood,u,v,low?0:.19,2.23,.146,weathered?timber:red,.116,low?5:12)
   if(!low)post(metal,u,v,.18,.243,.182,bronze,.148)
   post(metal,u,v,1.81,1.902,.142,gold,.158)
   if(level&&!low){
    box(metal,u,.412,v,.276,.308,.276,bronze)
    box(metal,u,.559,v,.304,.05,.304,edge)
    if(level>=2)post(metal,u,v,.98,1.093,.152,bronze)
   }
  }
  column(col,col)
  box(wood,0,2.12,col,3.53,.283,.25,timber)
  if(!low)box(wood,0,2.253,col,3.73,.112,.41,red)
  if(!low)box(metal,0,1.971,col,3.01,.044,.22,bronze)
  if(!low)box(wood,0,2.12,1.536,2.36,.173,.056,glaze)
  if(!low)for(const s of [-1,1]){
   box(wood,s*col,1.947,col,.421,.134,.421,red)
   box(wood,s*1.12,1.895,col,.312,.081,.178,timber)
   wood.rod(pt(s*col,1.688,col),pt(s*.891,2.035,col),.081,red,4,.094)
   for(let j=0;j<3;j++)box(wood,s*(1.21+j*.148),2.265,1.78,.102,.13,.53,red)
   metal.rod(pt(s*.78,2.061,1.574),pt(s*.91,2.18,1.574),.029,bronze,4)
  }
  // Hanging paper lantern with a shaded cap, brass frame and split tassel.
  if(scar<3){
   const at=1.658,u=at
   post(wood,u,at,1.938,2.46,.022,bronze)
   if(!low)post(metal,u,at,1.922,2.009,.162,bronze,.053)
   post(lantern,u,at,1.664,1.927,.119,light,.119,low?6:8)
   post(metal,u,at,1.604,1.677,.05,gold,.154)
   if(!low)post(wood,u,at,1.47,1.621,.024,cloth,.013)
   if(!low)for(const i of [-1,1])for(const j of [-1,1])
    post(wood,u+.09*i,at+.09*j,1.667,1.92,.013,bronze)
  }
  if(level&&(!low||face===0)){
   if(!low)for(let j=0;j<level;j++)box(metal,0,2.112+.055*j,1.576,1.36-j*.31,.024,.045,gold)
   // A gilded shield with an inset elemental stone above the bay.
   for(const sign of [-1,1]){
    metal.rod(pt(0,2.113,1.611),pt(0,2.113+sign*.199,1.611),.199,gold,4,.002)
    lantern.rod(pt(0,2.113,1.714),pt(0,2.113+sign*.131,1.714),.114,jewel,4,.002)
   }
   if(!low&&level>=2){
    for(const n of [-1,1]){
     const u=n*.46
     metal.rod(pt(u,2.95,.967),pt(u,3.13,.967),.19,bronze,4,.002)
     lantern.rod(pt(u,2.97,1.074),pt(u,3.078,1.074),.089,jewel,4,.006)
    }
   }
  }
  // The side and inward gate are left open. Keep the rails below the
  // operator's elbows, including at full upgrade.
  const open=face===0||z===side
  for(const s of [-1,1]){
   if(scar>=3&&s>0)continue
   const u=s*(open?1.146:.835),len=open?1.035:1.665
   if(!low)box(wood,u,.099,1.634,len,.147,.102,timber)
   box(wood,u,.573,1.634,len+.027,.085,.114,red)
   if(!low)box(wood,u,.331,1.634,len,.043,.068,timber)
   const n=low?1:open?2:4
   for(let j=0;j<n;j++){
    const place=s*(1.63-len*j/n)
    box(wood,place,.288,1.634,.067,.576,.067,red)
    if(j===0&&!low)box(metal,place,.624,1.634,.097,.065,.097,bronze)
   }
   if(open)box(wood,s*.64,.32,1.634,.096,.635,.096,red)
  }
 }
 // A separate silhouette for each enchantment, on the ridge facing the gate.
 if(level&&kind!=='arrow'){
  const y=tiers===2?3.28:2.54,z=tiers===2?1.43:2.05
  const point=(u:number,h:number):Point=>[u,y+h,z]
  const ring=low?4:7
  if(kind==='thunder'){
   for(let i=0;i<10;i++){
    const phase=i*Math.PI/5,end=phase+Math.PI/5
    metal.rod(point(.31*Math.cos(phase),.25+.31*Math.sin(phase)),point(.31*Math.cos(end),.25+.31*Math.sin(end)),.044,bronze,ring)
   }
   lantern.rod(point(.14,.69),point(-.1,.29),.02,jewel,ring,.108)
   lantern.rod(point(.1,.36),point(-.14,-.1),.106,jewel,ring,.013)
  }else{
   metal.rod(point(0,-.1),point(0,.064),.16,bronze,ring,.33)
   metal.rod(point(0,.064),point(0,.109),.35,gold,ring)
   for(const a of [-1,0,1]){
    const h=a?.5:.75
    if(kind==='ice'){
     lantern.rod(point(a*.12,.1),point(a*.24,h-.15),.091,jewel,ring,.113)
     lantern.rod(point(a*.24,h-.15),point(a*.32,h),.113,0xacf1ff,ring,.003)
    }else{
     lantern.rod(point(a*.12,.1),point(a*.19+.055,.23),.13,0xffb329,ring,.104)
     lantern.rod(point(a*.19+.055,.23),point(a*.21-.047,h),.104,jewel,ring,.003)
    }
   }
  }
 }
 const pole=(y:number,t:number,r:number,c:number,end=r)=>metal.rod([0,apex+y,0],[0,apex+t,0],r,c,low?7:10,end)
 pole(-.082,.119,.235,bronze,.119)
 pole(.109,.18,.126,gold,.086)
 pole(.174,.804,.031,bronze)
 pole(.785,.928,.067,gold,.003)
 if(level===3){
  pole(.122,.334,.091,gold,.24)
  lantern.rod([0,apex+.329,0],[0,apex+.586,0],.159,jewel,6,.001)
  for(let i=0;i<4;i++){
   const a=i*tau/4
   metal.rod([Math.sin(a)*.2,apex+.29,Math.cos(a)*.2],[Math.sin(a)*.245,apex+.571,Math.cos(a)*.245],.046,gold,5,.004)
  }
 }
 return {parts:[wood,metal,lantern].map(batch=>batch.geometry(headroom)),apex:apex+headroom,cloth}
}

// A pinned edge and a forked free edge. Only the small cloth vertex buffer
// changes while the pavilion and its lanterns stay in their baked batches.
function pennant(){
 const columns=14,rows=6
 const geo=new T.PlaneGeometry(1,1,columns,rows)
 const pos=geo.attributes.position as T.BufferAttribute
 pos.setUsage(T.DynamicDrawUsage)
 ;(geo.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
 return {geo,wave(clock:number,stage:number,apex:number,side:number){
  for(let j=0;j<=rows;j++){
   const v=j/rows
   const notch=(1-Math.abs(2*v-1))*.32
   const tear=stage>0?stage*(j%2===1?.058:.012):0
   for(let i=0;i<=columns;i++){
    const u=i/columns,t=u*(1.1-notch-tear)
    const a=clock*5.8-7*t+.64*v+side*.7
    const y=apex+.755-.36*v+t*(.071*Math.cos(a)-.123)
    pos.setXYZ(j*(columns+1)+i,t*.91+.021,y,t*(.315+.168*Math.sin(a)))
   }
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
 }}
}

export function watchtower(side:number,closeUp=false){
 const root=new T.Group()
 root.name=side<0?'Vọng lâu Tây':'Vọng lâu Đông'
 const timber=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,metalness:.05})
 const alloy=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.46})
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 const cloth=new T.MeshStandardMaterial({roughness:.93,side:T.DoubleSide})
 const parts=[timber,alloy,light].map((mat,i)=>{
  const mesh=new T.Mesh(new T.BufferGeometry(),mat)
  mesh.name=['Lầu gỗ','Diềm đồng','Đèn lồng'][i]
  root.add(mesh)
  return mesh
 })
 const {geo,wave}=pennant(),flag=new T.Mesh(geo,cloth)
 flag.name='Cờ lệnh'
 root.add(flag)
 root.visible=false
 let region:Campaign|undefined,grade=-1,element:Tower|undefined,damage=-1,coarse=false,apex=0,last=-1
 return {root,parts,flag,
  update(zone:Campaign,level:number,kind:Tower,stage:number,clock:number,reduced:boolean,low:boolean){
   if(region!==zone||level!==grade||element!==kind||damage!==stage||coarse!==low){
    const kit=pavilion(zone,level,kind,stage,low,side,closeUp)
    parts.forEach((mesh,i)=>{
     mesh.geometry.dispose()
     mesh.geometry=kit.parts[i]
    })
    cloth.color.setHex(kit.cloth)
    if(region===undefined)root.visible=true
    region=zone;grade=level;element=kind;damage=stage;coarse=low;apex=kit.apex
    last=-1
   }
   const t=reduced?0:clock
   if(t!==last){
    wave(t,stage,apex,side)
    light.color.setScalar(1.9+(reduced?0:.15*Math.sin(t*6+side)))
    last=t
   }
  },
  dispose(){
   root.removeFromParent()
   for(const part of [...parts,flag]){
    part.geometry.dispose()
    part.material.dispose()
   }
  }
 }
}
