import * as T from 'three'
import {Surface} from './gateCitadel'
import type {Tower} from './command'
import {towerCrown} from './towerCrown'

const {sin,cos,PI,abs}=Math
type Point=[number,number,number]
const palettes={
 arrow:   {stone:0x696779,post:0x702c16,roof:0x126451,ridge:0x4eaf94,light:0xffbc56,gem:0x4bffbc},
 thunder: {stone:0x524761,post:0x492357,roof:0x302060,ridge:0x7658b4,light:0xd694ff,gem:0xd16aff},
 flame:   {stone:0x393443,post:0x981812,roof:0x881d14,ridge:0xdf4921,light:0xff8c1d,gem:0xff501a},
 ice:     {stone:0x64748e,post:0x445782,roof:0x24457d,ridge:0x96cfff,light:0x77eaff,gem:0xacffff}
} as const
const sector=PI/4,half=sector/2,unit=Math.tan(half)
const charcoal=0x261a26,hem=0x392025
export const towerHeight=(level:number)=>5*(1+.15*(level-1))

// Height is divided at the rotating bearing. The footprint, steps and position
// of each of the eight vertical frame members are invariant across all ranks.
function pavilion(art:Tower,level:number){
 const body=new T.Group(),walls=new Surface(),copper=new Surface(),lit=new Surface()
 const c=palettes[art],ice=art==='ice'
 const gold=ice?0xc5e6ff:level===1?0xba773f:0xf4ae48
 const bright=ice?0xf7ffff:0xffdf88,bronze=ice?0x667ca5:0x8e471c
 const cap=ice?0xe9faff:0xa29a98
 function local(a:number){
  const u=sin(a),v=cos(a)
  return (x:number,y:number,z:number):Point=>[v*x+u*z,y,v*z-u*x]
 }
 function course(batch:Surface,y:number,r:number,Y:number,R:number,color:number){
  for(let j=0;j<8;j++){
   const pt=local(j*sector)
   batch.quad(pt(-r*unit,y,r),pt(r*unit,y,r),pt(R*unit,Y,R),pt(-R*unit,Y,R),color,j%2?.91:1.035)
  }
 }
 course(walls,0,1.64,.082,1.64,charcoal)
 course(walls,.082,1.64,.116,1.59,cap)
 course(walls,.116,1.59,.366,1.57,c.stone)
 course(copper,.362,1.586,.4,1.586,gold)
 course(walls,.4,1.59,.456,1.543,cap)
 course(walls,.456,1.543,.456,1.05,ice?0xe1f6ff:0x868087)
 course(walls,.454,1.173,.512,1.118,charcoal)
 course(copper,.51,1.13,.55,1.13,bronze)
 course(walls,.55,1.11,.787,1.011,c.stone)
 course(copper,.784,1.043,.825,1.043,gold)
 course(walls,.82,1.044,.88,1.044,hem)
 course(walls,.88,1.044,.88,.907,bronze)
 course(walls,.88,.91,1.389,.91,charcoal)
 course(copper,1.361,1.032,1.401,1.032,bronze)
 course(walls,1.393,1.046,1.449,1.13,c.post)
 // Carved stair treads with side stringers are part of the footprint.
 for(let k=0;k<4;k++){
  const height=.114*(4-k),z=1.581+k*.104
  walls.block(0,height*.5,z,.783,height,.133,k%2?0x817c83:0x706977)
  walls.block(0,height-.013,z+.005,.797,.026,.14,cap)
  for(const side of [-1,1])walls.block(.412*side,height*.5+.028,z,.088,height+.056,.13,cap)
 }
 const roof=1.435+.077*level
 for(let j=0;j<8;j++){
  const pt=local(j*sector),corner=local((j+.5)*sector)
  const slab=(batch:Surface,x:number,y:number,w:number,h:number,z:number,color:number)=>{
   batch.quad(pt(x-w,y-h,z),pt(x+w,y-h,z),pt(x+w,y+h,z),pt(x-w,y+h,z),color)
  }
  // A highlight on the dressed edge and chisel cuts in each stone course.
  for(const side of [-1,1]){
   slab(walls,side*.474,.243,.012,.108,1.599,0x423d48)
   if(j||level>1){
    slab(copper,side*.553,.137,.061,.017,1.615,gold)
    slab(copper,side*.553,.339,.061,.017,1.615,gold)
   }
   if(level===3){
    slab(copper,side*.306,.659,.029,.118,1.083,bronze)
    slab(copper,side*.305,.621,.015,.062,1.113,bright)
   }
  }
  const gem=(x:number,y:number,r:number,h:number,z:number,col:number)=>{
   const verts=[pt(x-r,y,z),pt(x,y-h,z),pt(x+r,y,z),pt(x,y+h,z)]
   for(let k=0;k<4;k++)lit.quad(verts[k],verts[(k+1)%4],pt(x,y,z+.062),pt(x,y,z+.062),col,[.54,1,.84,1.3][k])
  }
  // Bronze hinges, warm lattice windows and raised cloud reliefs.
  if(j)for(const side of [-1,1]){
   const x=.554*side
   slab(copper,x,.235,.023,.126,1.603,bronze)
   if(level>1){
    let prev=pt(.031*side,.185,1.597)
    for(let i=1;i<=11;i++){
     const a=i*.535
     const next=pt(side*(.318+.047*i*sin(a)*.25-.195*cos(a)*(.99-i*.054)),.233-.071*sin(a),1.601)
     copper.rod(prev,next,.018,level===3?gold:cap,.017,4)
     prev=next
    }
   }
  }
  if(art==='flame'&&j){
   for(let k=0;k<4;k++){
    const a=.066*Math.sin(8*j+k*4.31)
    lit.rod(pt(a,.11+.066*k,1.598),pt(.066*Math.sin(8*j+(k+1)*4.31),.176+.066*k,1.599),.011,c.light,.009,4)
   }
  }
  copper.rod(corner(0,.113,1.705),corner(0,.418,1.7),.056,bronze,.044,5)
  walls.rod(corner(0,.492,1.194),corner(0,.823,1.082),.087,c.post,.065,6)
  walls.rod(corner(0,.84,.991),corner(0,1.422,.991),.079,c.post,.078,8)
  for(const y of [.854,1.341])copper.rod(corner(0,y,.991),corner(0,y+.056,.991),.101,gold,.102,6)
  if(level===3){
   slab(copper,0,.654,.235,.085,1.102,bronze)
   gem(0,.651,.141,.117,1.118,c.gem)
  }
  slab(copper,0,1.124,.275,.229,.922,bronze)
  slab(lit,0,1.122,.244,.204,.929,c.light)
  for(const s of [-1,1]){
   slab(walls,.304*s,1.129,.042,.232,.917,c.post)
   slab(walls,s*.121,1.125,.013,.204,.936,hem)
   slab(walls,0,1.121+s*.083,.246,.012,.939,hem)
   if(level>=2){
    slab(copper,0,1.122+s*.207,.292,.014,.952,gold)
    slab(copper,.283*s,1.122,.012,.213,.954,gold)
   }
  }
  if(level===3){
   for(let k=0;k<12;k++){
    const a=k*PI/6,b=a+PI/6
    copper.rod(pt(.157*cos(a),1.122+.157*sin(a),.974),pt(.157*cos(b),1.122+.157*sin(b),.974),.022,gold,.022,4)
   }
   gem(0,1.124,.075,.107,.97,c.gem)
  }
  // An octagonal hip roof, with each fluted clay tile lofted on a
  // concave slope. Outer corners rise smoothly into metal finials.
  const tile=(u:number,t:number,lift=0):Point=>{
   const r=.504+t*(roof-.504)
   const y=1.469+.431*Math.max(0,1-t)**2.36+(.063+.04*level)*abs(u)**3*t*t
   return pt(u*r*unit,y+lift,r)
  }
  const strips=level===1?6:10
  for(let i=0;i<strips;i++){
   const a=-1+2*i/strips,b=-1+2*(i+1)/strips,mid=(a+b)*.5
   const h=ice?.054:.033
   for(let k=0;k<4;k++){
    const t=k/4,v=t+.25,col=ice&&k===3?0xd6f3ff:c.roof
    walls.quad(tile(a,t),tile(mid,t,h),tile(mid,v,h),tile(a,v),col,(1.24+.08*sin(j*7+i*4))*(1-.057*k))
    walls.quad(tile(mid,t,h),tile(b,t),tile(b,v),tile(mid,v,h),col,.76+.08*sin(i*4+j))
    if(level>1&&k<3)walls.quad(tile(a,v),tile(mid,v,h),tile(mid,v-.032,h+.009),tile(a,v-.032,.011),c.ridge)
    if(k===3&&level>1){
     const trim=ice?0xf8ffff:level===3?bright:c.ridge
     walls.quad(tile(a,1,-.021),tile(mid,1,h),tile(mid,1,.008),tile(a,1,-.034),trim)
     walls.quad(tile(mid,1,h),tile(b,1,-.021),tile(b,1,-.034),tile(mid,1,.008),trim)
    }
   }
   walls.quad(tile(a,1,-.078),tile(b,1,-.078),tile(b,1),tile(a,1),c.roof)
   walls.quad(tile(a,1,-.078),tile(a,.271,-.192),tile(b,.271,-.192),tile(b,1,-.078),hem)
   copper.quad(tile(a,1.011,-.059),tile(b,1.011,-.059),tile(b,1.011,-.026),tile(a,1.011,-.026),ice?bright:gold)
   if(ice&&(i+j)%2===0){
    const length=.082+(.06+.044*level)*(.53+.44*sin(i*37+j))
    walls.rod(tile(mid,1,-.063),tile(mid,1,-length-.04),.038,0xabdeff,.001,5)
   }
  }
  for(let i=0;i<6;i++)copper.rod(tile(1,i/6,.018),tile(1,(i+1)/6,.02),.042,level>1?gold:bronze,.046,6)
  const last=tile(1,1,.022),y=last[1],r=roof/cos(half)
  copper.rod(last,corner(0,y+.065,r+.104),.074,gold,.052,6)
  copper.rod(corner(0,y+.065,r+.104),corner(0,y+.098+.042*level,r+.153),.052,bright,.002,6)
  if(level>1){
   copper.rod(corner(0,y-.079,r-.067),corner(0,y-.201,r-.067),.015,gold,.015,4)
   copper.rod(corner(0,y-.18,r-.067),corner(0,y-.248,r-.067),.03,bronze,.059,6)
   lit.rod(corner(0,y-.248,r-.067),corner(0,y-.324,r-.067),.029,c.gem,.005,5)
  }
 }
 course(copper,1.864,.598,1.92,.637,bronze)
 course(copper,1.92,.637,1.953,.637,gold)
 course(walls,1.953,.609,2,.609,charcoal)
 course(copper,2,.609,2,0,bronze)
 const surface=(b:Surface,n:string,metalness:number,roughness:number)=>{
  const mesh=b.mesh(n,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness,roughness}))
  mesh.castShadow=mesh.receiveShadow=true
  body.add(mesh)
 }
 surface(walls,'Carved stone, lacquer and tiled eaves',.09,.71)
 surface(copper,'Cast corner fittings',.61,.362)
 body.add(lit.mesh('Spirit lanterns',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})))
 body.name='Octagonal pavilion'
 return body
}

export function spiritTower(art:Tower,level:number){
 const root=new T.Group(),foot=pavilion(art,level),weapon=towerCrown(art,level)
 const factor=towerHeight(level)/5
 root.name='spirit-'+art+'-'+level
 foot.scale.y=factor
 weapon.root.position.y=2*factor
 weapon.root.scale.setScalar(factor)
 weapon.root.name='Crown · '+art
 weapon.muzzle.name='tower-muzzle'
 root.add(foot,weapon.root)
 return {root,muzzle:weapon.muzzle,
  update(time:number,quiet:boolean,low:boolean,age:number,yaw:number){
   weapon.root.rotation.y=yaw
   weapon.update(time,quiet,low,age)
  },
  dispose(){disposeModel(root)}
 }
}

export function disposeModel(root:T.Group){
 root.removeFromParent()
 const resources=new Set<T.Material|T.BufferGeometry|T.Texture>()
 root.traverse(o=>{
  if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line||o instanceof T.Sprite){
   if(!(o instanceof T.Sprite))resources.add(o.geometry)
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    resources.add(m)
    for(const p of Object.values(m))if(p instanceof T.Texture)resources.add(p)
   }
   if(o instanceof T.InstancedMesh)o.dispose()
  }
 })
 for(const r of resources)r.dispose()
}

export function towerSlot(parent:T.Group,onCreate?:(root:T.Group)=>void){
 return modelSlot(spiritTower,parent,onCreate)
}

// A site owns only the model it currently shows, including preview swaps.
export function modelSlot<A extends string,M extends {root:T.Group,dispose():void}>(
 make:(art:A,level:number)=>M,parent:T.Group,onCreate?:(root:T.Group)=>void
){
 let value:M|undefined,kind:A|undefined,rank=0
 function clear(){value?.dispose();value=undefined;kind=undefined;rank=0}
 return {clear,
  show(art:A,level:number){
   if(value&&kind===art&&rank===level)return value
   clear()
   value=make(art,level)
   kind=art;rank=level
   onCreate?.(value.root)
   parent.add(value.root)
   return value
  }
 }
}
