import * as T from 'three'
import type {Campaign} from './campaigns'
import {Forge,type Point} from './meshForge'

const slate=0x323147,basalt=0x272339,granite=0x58566b,tile=0x133947
const ivory=0xffe3a0,bronze=0xb5773e,brass=0xf3bb69,jade=0x42827e,teak=0x532836
const amber=0xffaa42,pearl=0xffed9d,mint=0x92fff2,coal=0xff5927
const lit=new Set([amber,pearl,mint,coal])
const trim=new Set([bronze,brass,ivory])
const {sin,cos,PI}=Math

function reverseFace(geo:T.BufferGeometry){
 const index=geo.index!
 for(let i=0;i<index.count;i+=3){
  const first=index.getX(i)
  index.setX(i,index.getX(i+2));index.setX(i+2,first)
 }
}

// Bake the two banks together. +x points into the field in local space.
// Reflection must also reverse the winding of all the indexed Forge pieces.
class Carver extends Forge {
 private anchor=new T.Matrix4()
 private mirror=false
 constructor(readonly low:boolean){super(low)}
 place(side:number,x:number,y:number,z:number,scale=1,yaw=0){
  this.mirror=side>0
  this.anchor.makeScale(-side*scale,scale,scale).multiply(new T.Matrix4().makeRotationY(yaw))
  this.anchor.setPosition(side*x,y,z)
 }
 override add(geo:T.BufferGeometry,color:number,layer=lit.has(color)?1:trim.has(color)?3:0){
  geo.applyMatrix4(this.anchor)
  if(this.mirror)reverseFace(geo)
  super.add(geo,color,layer)
  // Soft vertex mottling on masonry and timber, fewer variations on metal.
  if(layer===1)return
  const {position:p,color:c}=geo.attributes
  for(let i=0;i<p.count;i++){
   const k=1+sin(2.8*p.getX(i)+4*p.getY(i)+p.getZ(i))*(layer===3?.07:.19)
   c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
  }
 }
 course(x:number,y:number,z:number,r:number,h:number,c:number,top=r,n=8){
  this.rod([x,y,z],[x,y+h,z],r,c,top,n)
 }
}

function lamp(f:Carver,x:number,y:number,z:number,r:number,c:number){
 f.oval([x,y,z],[.71*r,1.07*r,.71*r],c)
 for(const sign of [-1,1]){
  f.course(x,y+sign*.93*r-.1*r,z,.52*r,.21*r,bronze,.52*r)
  f.course(x,y+sign*.6*r,z,.62*r,.052*r,brass)
 }
 f.course(x,y-1.95*r,z,.13*r,.9*r,0xb32829,.064*r)
}

function dragon(f:Carver){
 for(const [y,h,r,w,c] of [[-.5,1.4,2.86,2.46,slate],[.9,.37,2.61,2.61,granite],
  [1.27,.66,2.38,1.64,basalt],[1.93,.19,1.83,1.83,bronze],[2.12,7.88,1.55,1.11,slate],
  [10,.3,1.21,1.48,granite],[10.3,.42,1.6,1.38,bronze],[10.72,.84,1.4,.87,basalt]]){
  f.course(0,y,0,r,h,c,w)
 }
 for(const y of [2.44,2.83,6.03,9.52,9.78])f.course(0,y,0,1.84-y*.059,.12,bronze)
 // A coiled, tapering guardian rises out of the column. Its mane follows the spine.
 const curl=(t:number):Point=>{
  const a=(t-1)*8+.25
  return [sin(a)*1.68,1.35+t*8.49,cos(a)*1.68]
 }
 const line=Array.from({length:22},(_,i)=>curl(i/21))
 line.push([1.65,10.64,1.27],[2.62,10.61,1.04])
 f.curve(line,.52,0x2d5d61,f.low?25:39)
 for(let i=1;i<=21;i++){
  const [x,y,z]=line[i],d=i%2?.54:.75
  f.rod([x,y,z],[x*(1+d*.51),y+d+.27,z*(1+d*.51)],.32,i%3?jade:bronze,.018,5)
 }
 f.oval([2.54,10.76,1.15],[1.3,.91,.93],jade)
 f.oval([3.54,10.6,1.27],[1.03,.5,.67],0x4b8983)
 f.oval([3.34,9.81,1.26],[1.01,.27,.55],bronze)
 f.rod([4.13,10.62,1.37],[4.49,11.15,1.36],.22,brass,.025)
 for(const s of [-1,1]){
  const z=1.17+s*.72
  f.oval([3.03,10.99,z],[.24,.155,.177],pearl)
  f.rod([3.47,11.07,z],[2.13,11.73,z],.18,bronze,.04)
  f.curve([[2.59,11.22,z],[2.04,12.05,z],[1.23,12.49,z],[.62,13.22,z]],.162,bronze,7)
  f.rod([1.78,12.11,z],[1.69,12.97,z],.15,brass,.01)
  for(let i=0;i<3;i++)f.rod([2.4,11.45-i*.32,z],[.64+i*.1,11.8-i*.71,z+s*.55],.38,jade,.024,5)
  f.rod([3.85,10.4,z],[3.8,9.79,z],.125,ivory,.015,5)
  f.curve([[4.16,10.51,z],[4.69,10.26,z],[4.84,9.6,z],[5.47,9.47,z],[5.8,9.88,z]],.055,brass,9)
 }
 f.rod([3.69,9.78,1.35],[3.69,8.61,1.35],.042,bronze)
 lamp(f,3.69,8.21,1.35,.48,amber)
}

function beacon(f:Carver){
 // Low harbour lamps mark the outer edges of the landing piers. Keep the
 // pagoda silhouette exclusive to the playable ramparts on the flanks.
 f.course(0,-1.2,0,2.28,2.08,slate,1.95)
 f.course(0,.88,0,2.08,.29,granite,2.21)
 f.course(0,1.17,0,1.78,.13,bronze,1.84)
 f.course(0,1.3,0,1.16,.31,teak,.84)
 f.course(0,1.61,0,.84,.42,bronze,1.49)
 f.course(0,2.03,0,1.5,.1,brass)
 f.oval([0,2.22,0],[1.19,.58,1.19],amber)
 f.oval([0,2.48,0],[.67,.41,.67],pearl)
 for(let i=0;i<8;i++){
  const a=PI*.25*i,x=sin(a),z=cos(a)
  f.rod([x*1.39,2.07,z*1.39],[x*1.19,2.68,z*1.19],.08,bronze,.036)
  if(!f.low){
   f.course(x*1.87,.5,z*1.87,.17,.87,teak,.14)
   f.course(x*1.87,1.19,z*1.87,.21,.15,brass)
  }
 }
}

function shrine(f:Carver){
 const bark=0x36243c,moss=0x24644f
 f.course(0,-.53,0,1.1,1.58,slate,.77)
 f.course(0,1.05,0,.96,.22,bronze,.94)
 f.course(0,1.2,0,.81,5.1,teak,.53)
 f.course(0,5.96,0,.76,.2,bronze,.8)
 f.box([.71,6.2,0],[4.54,.26,.64],teak)
 f.rod([.5,4.96,0],[2.15,6.15,0],.16,bronze)
 f.curve([[-1.91,7.48,0],[-1.1,6.96,0],[.58,6.81,0],[2.46,6.94,0],[3.54,7.35,0]],.39,tile)
 f.curve([[-1.91,7.78,0],[-1.1,7.26,0],[.58,7.11,0],[2.46,7.24,0],[3.54,7.65,0]],.115,bronze)
 for(let i=0;i<7;i++){
  const t=i/6,x=.3+2.94*t,y=7.46+.18*cos(2*PI*t)
  f.rod([x,y-.59,0],[x+.34,y+.14,0],.21,moss,.04,5)
 }
 // Curled roots climb the lintel, branching into tapered shoots.
 for(const i of [-1,1]){
  f.curve([[1.85*i,-.09,.35],[.45*i,.91,1.04],[.69*i,1.65,.79],[.85*i,2.44,.09],
   [-.39*i,3.83,-.77],[-.94*i,4.89,0],[-.78*i,5.95,.79],[.24*i,7.14,.51]],.204,bark,21)
  f.curve([[.45*i,0,1],[.1*i,1.37,1],[.51*i,1.74,.67],[.65*i,2.68,.69]],.093,moss,10)
 }
 for(const [x,h,r,c] of [[2.66,4.77,.59,mint],[1.55,4.08,.36,amber],[-1.27,5.09,.44,amber]]){
  f.rod([x,h,0],[x,6.21,0],.043,bronze)
  lamp(f,x,h,0,r,c)
 }
 f.curve([[.33,6.81,0],[1.01,7.53,0],[1.08,8.37,.15],[2.7,9.66,.26]],.14,bark)
 f.rod([1.12,8.45,.2],[.43,9.23,.13],.159,bark,.014)
 for(let i=0;i<14;i++){
  const t=i/14
  f.rod([1.05+1.58*t,8.37+1.27*t,.15],[1.1+1.91*t+(i%2?.48:-.47),8.88+1.34*t,.2],.173,i%3?moss:0x73bc74,.03,4)
 }
}

function lotus(f:Carver){
 // Floating shrine on a pierced spindle, below the flight corridor.
 for(const [y,h,r,w,c] of [[-7,6,.04,1.23,bronze],[-3,1.84,.66,2.7,tile],[-1.16,.87,2.7,3.63,0xcf9c75],
  [-.29,.32,3.63,3.7,brass],[.03,.25,3.16,3.18,0xffd6ca],[.28,.39,2.83,1.69,teak],
  [.67,.2,1.86,1.94,brass],[.87,1.26,1.43,1.2,tile],[2.13,.21,1.46,1.45,brass]]){
  f.course(0,y,0,r,h,c,w,12)
 }
 for(let i=0;i<10;i++){
  const a=i*PI/5,s=sin(a),c=cos(a)
  f.curve([[2.18*s,-.62,2.18*c],[3.59*s,.47,3.59*c],[3.83*s,1.26,3.83*c],
   [3.61*s,2.11,3.61*c]],.116,brass,7)
  // Each petal's waist expands before contracting to a pointed tip.
  const leaf=new T.SphereGeometry(1,6,6)
  const v=leaf.attributes.position
  for(let j=0;j<v.count;j++){
   const t=(1+v.getY(j))*.5,z=(1.58+1.61*t+.48*sin(PI*t))+.22*v.getZ(j)
   const x=v.getX(j)*(.99-.37*t)
   v.setXYZ(j,x*c+z*s,.32+2.92*t,z*c-x*s)
  }
  leaf.computeVertexNormals()
  f.add(leaf,i%2?0xfba48f:0xffd1b2)
  if(i%2===0){
   const h=2.51+2.4*sin(a)**2
   f.course(2.61*s,-h,2.61*c,.037,h-.43,bronze)
   f.rod([2.61*s,-h,2.61*c],[2.61*s,-h-.94,2.61*c],.31,brass,.012,5)
  }
 }
 // Three curved gilt ribs separate the suspended stone from the lotus cup.
 for(let i=0;i<3;i++){
  const a=i*2*PI/3
  f.curve([[.95*sin(a),2.12,.95*cos(a)],[1.88*sin(a),4.25,1.88*cos(a)],
   [1.51*sin(a),5.3,1.51*cos(a)],[.17*sin(a),6.85,.17*cos(a)]],.14,brass,10)
 }
 f.course(0,2.89,0,.017,1.56,mint,1.04,6)
 f.course(0,4.45,0,1.04,1.67,mint,.017,6)
 f.course(0,6.68,0,.3,1.57,brass,.017)
 f.oval([0,6.89,0],[.38,.38,.38],pearl)
}

function chain(f:Carver){
 const scale=f.low?1.28:1
 const links=f.low?23:30
 const path=(u:number):Point=>[-10.8*u,3.74+1.6*u-8.2*u*(1-u),-21.5*u]
 for(let i=0;i<=links;i++){
  const u=i/links
  const shape=new T.TorusGeometry(.358*scale,.104*scale,4,f.low?6:8)
  shape.scale(1.54,.92,1).rotateX(i%2===0?.94:-.47)
  shape.rotateZ(Math.atan2(16.4*u-6.6,24.05)).rotateY(PI/2+.465).translate(...path(u))
  f.add(shape,i%5===0?bronze:granite)
 }
 for(const [x,y,z] of [path(0),path(1)]){
  f.course(x,-.61,z,1.16,y+.61,basalt,.52,6)
  f.course(x,y-.68,z,.83,.15,bronze,.85)
  f.course(x,y-.49,z,.85,.099,coal,.85)
  f.course(x,y-.39,z,.89,.36,basalt,.61,6)
  for(const d of [-1,1]){
   const top=d<0?2.83:1.94
   f.rod([x,y-.45,z],[x+d*.99,y+top,z],.46,granite,.014,5)
   f.rod([x,y-.38,z+.31],[x+d*.85,y+top*.75,z+.17],.116,coal,.014,5)
  }
  f.rod([x,y,z],[x,y+1.15,z],.34,coal,.009,4)
 }
}

function build(zone:Campaign,low:boolean){
 const f=new Carver(low)
 for(const side of [-1,1]){
  const left=side<0
  switch(zone){
   case 'mountain':
    f.place(side,28.6,1,-39,left?1:.88,-.16)
    dragon(f)
    break
   case 'coast':
    f.place(side,33.1,0,-41,left?1:.94,.18)
    beacon(f)
    break
   case 'grove':
    f.place(side,14.92,1,-23,left?.91:1,.23)
    shrine(f)
    break
   case 'heaven':
    f.place(side,21.7,left?4.58:4.12,-39,left?.74:.68)
    lotus(f)
    break
   case 'abyss':
    f.place(side,11.83,1,-18.9)
    chain(f)
    break
  }
 }
 return f.finish()
}

export function fieldRelics(scene:T.Scene){
 const lamps=new T.MeshBasicMaterial({vertexColors:true})
 let model:T.Group|undefined,current:Campaign|undefined,coarse=false
 function release(){
  if(!model)return
  model.removeFromParent()
  for(const child of model.children)(child as T.Mesh).geometry.dispose()
  model=undefined
 }
 return {
  update(zone:Campaign,seconds:number,visible:boolean,low:boolean,reduced:boolean){
   if(!visible){if(model)model.visible=false;return}
   if(!model||zone!==current||low!==coarse){
    release()
    model=build(zone,low)
    model.name='relics-'+zone
    const lights=model.getObjectByName('energy') as T.Mesh
    lights.material=lamps
    scene.add(model)
    current=zone
    coarse=low
   }
   const t=reduced?0:seconds
   model.visible=true
   model.position.y=zone==='heaven'?.48*sin(t*.67):0
   lamps.color.setScalar(1.12+.12*sin(t*2.25)+.04*sin(t*3.66))
   return model
  },
  dispose(){release();lamps.dispose()}
 }
}
