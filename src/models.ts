import {longVuong} from './longvuong'
import {crossbow} from './crossbow'
import {rider} from './rider'
import {junk} from './junk'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
const iron=0x242338, edge=0x54536b, cloth=0xa61c31, gold=0xe2a74b, brass=0x91511d
const wood=0x56252a, black=0x191321, jade=0x14717b, cyan=0x4bfaff, ember=0xff533e
const surface = new T.MeshStandardMaterial({vertexColors:true, roughness:.57, metalness:.19})
const metal = new T.MeshStandardMaterial({vertexColors:true, roughness:.31, metalness:.41})
const gilt=0xffde8e, enamel=0x0c3040, teak=0x812f1a
const luminous = new T.MeshBasicMaterial({vertexColors:true})
const cache = new Map<string,T.Group>()
const up = new T.Vector3(0,1,0)

// Bake each rigid model once. Only the vulnerable core needs an independent hit mesh.
class Forge {
  parts: T.BufferGeometry[][] = [[],[],[],[]]
  weapon=false
  add(geo:T.BufferGeometry,color:number,layer=color===cyan||color===ember?1:0){
    if(this.weapon&&[gold,brass,gilt,iron,edge].includes(color))layer=3
    const rgb = new T.Color(color)
    const data = new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<data.length;i+=3) rgb.toArray(data,i)
    geo.setAttribute('color',new T.BufferAttribute(data,3))
    this.parts[layer].push(geo)
  }
  box(p:Point,size:Point,c:number,tilt=0,roll=0){
    this.add(new T.BoxGeometry(...size).rotateX(tilt).rotateZ(roll).translate(...p),c)
  }
  oval(p:Point,size:Point,c:number,layer?:number){
    this.add(new T.SphereGeometry(1,10,7).scale(...size).translate(...p),c,layer)
  }
  rod(a:Point,b:Point,r:number,c:number,end=r,n=8){
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid = new T.Vector3(...a).addScaledVector(v,.5)
    const geo = new T.CylinderGeometry(end,r,v.length(),n)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
    this.add(geo.translate(mid.x,mid.y,mid.z),c)
  }
  curve(points:Point[],r:number,c:number,n=14){
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,5),c)
  }
  finish(key:string){
    const model = new T.Group()
    this.parts.forEach((pieces,i)=>{
      if(!pieces.length)return
      const mesh=new T.Mesh(mergeGeometries(pieces),i===3?metal:i?luminous:surface)
      mesh.name=['body','energy','weak','metal'][i]
      model.add(mesh)
      pieces.forEach(g=>g.dispose())
    })
    cache.set(key,model)
    return model
  }
}

function warrior(f:Forge,id:string){
  const archer=id==='archer', y=0
  for(const s of [-1,1]){
    f.rod([s*.47,y+1.69,0],[s*.59,y+1.18,.25],.17,iron,.127)
    for(let j=0;j<3;j++){
      const h=1.4+.117*j, x=s*(.535-.036*j)
      f.rod([x,h,0],[x,h+.172,0],.233,iron,.175)
      f.rod([x,h,0],[x,h+.027,0],.241,j===2?gold:brass,.228)
    }
    f.rod([s*.24,y+2.13,0],[s*.48,y+2.52,-.14],.09,gold,0)
    f.rod([s*.19,2.17,.21],[s*.37,1.9,.21],.11,iron,.037)
    f.curve([[0,2.103,.32],[s*.16,2.17,.287],[s*.3,2.25,.21]],.026,gold,6)
    f.curve([[0,1.49,.46],[s*.214,1.61,.364],[s*.367,1.682,.227]],.026,gold,6)
    f.box([s*.227,.964,.341],[.27,.43,.082],iron,-.24,s*.15)
    f.rod([s*.113,1.824,-.05],[s*.44,1.14,-.63],.237,archer?0x582356:cloth,.123)
  }
  f.rod([0,y+.68,0],[0,y+1.36,0],.52,cloth,.31)
  f.rod([0,y+1,0],[0,y+1.78,0],.33,iron,.47)
  for(const h of [1.08,1.28,1.48])f.rod([0,y+h,0],[0,y+h+.11,0],h*.19+.19,h===1.08?brass:edge,h*.19+.15)
  f.oval([0,y+1.83,0],[.42,.14,.4],archer?0x81368d:cloth)
  f.oval([0,y+2.1,0],[.32,.34,.32],black)
  f.box([0,y+2.09,.29],[.354,.055,.055],ember)
  f.rod([0,2.13,.328],[0,1.94,.353],.054,gold,0)
  f.rod([0,y+2.19,0],[0,y+2.48,0],archer?.64:.39,archer?brass:edge,.12)
  f.rod([0,y+2.42,0],[0,y+2.76,-.36],.14,cloth,.05)
  if(archer){
    for(const s of [-1,1]){
      f.rod([.61,1.23,.29],[.59,1.23+s*.91,-.11],.07,gold,.028)
      f.rod([.59,1.23+s*.91,-.11],[.59,1.23,-.11],.009,ember)
    }
  }else{
    f.rod([.58,y+.24,.21],[.76,y+2.19,.37],.046,brass)
    f.rod([.76,y+2.19,.37],[.8,y+2.88,.43],.13,0xe4dfcf,0,4)
    f.rod([-.58,y+1.27,.25],[-.58,y+1.27,.41],.484,brass)
    f.rod([-.58,y+1.27,.41],[-.58,y+1.27,.55],.41,cloth,.17)
    f.rod([-.58,1.27,.545],[-.58,1.27,.579],.18,gold,.14,8)
    f.box([-.58,1.27,.589],[.135,.135,.03],iron,0,.785)
  }
}

function boots(model:T.Group,id:string){
  for(const side of [-1,1]){
    const foot=new Forge()
    foot.rod([0,.03,0],[0,-.77,0],.162,iron,.12)
    foot.rod([0,-.38,0],[0,-.71,0],.179,edge,.134)
    foot.rod([0,-.38,0],[0,-.43,0],.182,brass,.18)
    foot.box([0,-.794,.069],[.27,.22,.4],black)
    const leg=foot.finish(id+side)
    leg.name=side>0?'legR':'legL'
    leg.position.set(side*.193,.90,0)
    model.add(leg)
  }
}

function seaDrake(f:Forge){
  const scale=0x512959, mane=0xab427b, eye=ember
  for(let i=0;i<=11;i++){
    const t=i/11, x=Math.sin(2*Math.PI*t)*.86, y=t*4.36, z=-Math.sin(Math.PI*t)*.88
    f.oval([x,y,z],[1.07-.37*t,.69,.96-.29*t],scale)
    f.oval([x,y,z+.45],[.7-.24*t,.44,.61-.24*t],0xb182a3)
    f.rod([x,y,z-.46],[x,y+.57,z-1.55],.24,mane,0)
    for(const s of [-1,1]){
      const side=x+s*(.86-.29*t)
      f.rod([side,y,z+.21],[side+s*(.52-.25*t),y+.44,z-.3],.21,mane,0,5)
      f.rod([x,y-.23,z+1.02-.23*t],[side,y+.07,z+.4],.043,edge,.08)
    }
  }
  f.oval([0,4.56,.12],[1.27,.97,1.07],scale)
  f.oval([0,4.31,1.02],[.82,.46,.95],scale)
  f.oval([0,3.67,1.02],[.69,.21,.86],mane)
  f.oval([0,3.91,.94],[.7,.24,.68],black)
  for(const s of [-1,1]){
    f.rod([s*.68,5,0],[s*1.71,6.46,-.84],.26,mane,0)
    f.rod([s*1.18,5.65,-.34],[s*.99,6.37,-.57],.17,mane,0)
    f.oval([s*.72,4.67,.91],[.29,.15,.21],eye)
    f.rod([s*.39,4.76,1],[s*1.56,5.19,.39],.17,mane,.02)
    f.rod([s*.52,4.19,1.57],[s*.46,3.73,1.59],.104,0xffefcf,0)
    for(let j=0;j<4;j++)f.rod([s*.8,4.98-j*.29,0],[s*(2.01-j*.13),5.33-j*.66,-.56],.37,mane,0)
    f.oval([s*.31,4.52,1.83],[.15,.09,.1],black)
    f.curve([[s*.46,4.35,1.7],[s*1.14,4.21,1.92],[s*1.99,3.82,1.61],[s*2.79,4.67,.97],[s*3.45,4.78,.36]],.054,mane)
    f.curve([[s*.42,4.25,1.66],[s*.94,3.97,1.8],[s*1.26,3.28,1.47],[s*2.09,3.04,.76]],.041,eye)
    for(let j=0;j<5;j++){
      f.rod([s*.78,4.85-j*.28,.55],[s*(2.46-j*.18),5.67-j*.83,-.29],.24,iron,0,5)
    }
    f.oval([s*2.11,.19,-1.39],[.94,1.68,1.19],scale)
    f.rod([s*2.11,1.53,-1.39],[s*2.28,2.61,-2.04],.3,mane,0)
  }
  f.oval([0,5.06,.87],[.47,.54,.24],gold)
  f.oval([0,5.06,1.02],[.36,.43,.27],ember,2)
}

export function enemyModel(id:string):T.Group {
  if(id==='hai_long_vuong')return longVuong()
  if(id==='cavalry')return rider()
  if(id==='light_warship'||id==='transport_ship')return junk(id==='transport_ship')
  let model=cache.get(id)
  if(!model){
    const f=new Forge()
    if(id==='sea_drake') seaDrake(f)
    else warrior(f,id)
    model=f.finish(id)
    if(id==='infantry'||id==='archer')boots(model,id)
  }
  return model.clone()
}

// All dimensions in camera-local space. Keep the firing line clear of the center reticle.
function cannon(f:Forge){
  const barrel=(z:number,l:number,r:number,c:number,end=r)=>
    f.rod([0,-.295,z],[0,-.295,z-l],r,c,end,32)
  barrel(-.28,.85,.161,iron,.118)
  for(const z of [-.46,-.62,-.86,-1.06]){
    barrel(z,.06,.178,brass)
    barrel(z,.012,.181,gold,.185)
    barrel(z-.047,.012,.185,gilt,.181)
    barrel(z-.015,.028,.18,enamel)
    for(let i=-5;i<=5;i++){
      const a=i*Math.PI/11
      f.rod([.18*Math.sin(a),-.295+.18*Math.cos(a),z-.029],[.186*Math.sin(a),-.295+.186*Math.cos(a),z-.029],.01,gold,.007,6)
    }
  }
  barrel(-.683,.17,.147,cyan)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=.15*Math.sin(a),y=-.295+.15*Math.cos(a)
    f.rod([x,y,-.66],[x,y,-.88],.021,brass)
    f.rod([x,y,-.89],[x,y,-1.07],.016,jade)
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-.51-.1*i
      f.rod([s*.146,-.237,z],[s*(.211+.017*i),-.166,z+.094],.044,enamel,.003,5)
      f.rod([s*.15,-.204,z],[s*(.211+.017*i),-.166,z+.094],.01,gilt,.001,5)
    }
    f.curve([[s*.09,-.201,-.38],[s*.181,-.187,-.559],[s*.207,-.207,-.812],[s*.242,-.18,-.97]],.013,brass)
    f.rod([s*.138,-.254,-.5],[s*.242,-.18,-.97],.032,gold,.012)
    f.rod([s*.242,-.18,-.97],[s*.203,-.104,-1.2],.032,brass,0)
    f.oval([s*.242,-.18,-.97],[.032,.032,.05],cyan)
  }
}

// Recurved limbs with gold edge binding and dragon-head nocks. The arrow
// passes by the right edge of the grip, leaving the whole sight line clear.
export const bowTip=(side:number)=>new T.Vector3(-.184-.348*side,-.202+.446*side,-.66)
export const nock=new T.Vector3(-.134,-.158,-.375)
export const arrowTip=new T.Vector3(-.163,-.137,-1.19)
function bow(f:Forge){
  for(const s of [-1,1]){
    const point=(x:number,y:number,z:number):Point=>[-.184-s*x,-.202+s*y,z]
    const edge=(x:number,y:number,z:number):Point=>point(.348+x,.446+y,-.66+z)
    const path:Point[]=[
     point(0,0,-.815),point(.074,.094,-.837),point(.154,.174,-.83),
     point(.23,.265,-.792),point(.287,.377,-.735),point(.348,.446,-.66)
    ]
    const arc=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const at=(t:number,offset=0,front=0):Point=>{
      const p=arc.getPoint(t)
      return [p.x-s*offset*.78,p.y-s*offset*.62,p.z+front]
    }
    f.curve(path,.034,wood,32)
    for(const k of [-1,1]){
      f.curve(path.map(([x,y,z])=>[x+k*.022,y+k*.019,z+.017]),.0066,gold,29)
      f.curve(path.map(([x,y,z])=>[x+k*.012,y+k*.011,z+.03]),.0031,brass,26)
    }
    for(let j=0;j<8;j++){
      const t=.19+.091*j
      f.curve([at(t,-.017,.033),at(t+.077,0,.04),at(t,.017,.033)],.0038,j%3===0?gilt:gold,7)
      f.rod(at(t+.015,0,.035),at(t+.057,0,.041),.008,j%2===0?jade:enamel,.002,6)
    }
    for(const t of [.17,.225,.55,.91]){
      f.rod(at(t-.026),at(t+.026),.043,brass,.046,16)
      f.rod(at(t-.015),at(t+.01),.045,gold,.047,16)
      f.oval(at(t,0,.044),[.017,.014,.008],gold)
      f.oval(at(t,0,.051),[.01,.008,.006],cyan)
    }
    for(let i=0;i<3;i++){
      const t=.24+i*.09
      f.curve([at(t,-.018),at(t+.1,-.067),at(t+.24,-.107)],.007,gold,12)
      f.rod(at(t+.096,-.066),at(t+.28,-.111),.013,brass,.0005)
    }
    // Sculpted end cap, swept horns and a small luminous eye.
    f.oval(edge(0,0,0),[.055,.037,.034],brass)
    f.oval(edge(.039,-.008,.015),[.046,.022,.021],gold)
    f.curve([edge(-.058,-.045,.014),edge(-.036,.018,.022),edge(.012,.028,.02),edge(.07,-.005,.019)],.009,gilt)
    for(const k of [-1,1]){
      f.rod(edge(-.023,.012,.018*k),edge(-.063,.05,.032*k),.017,gold,.009)
      f.rod(edge(-.063,.05,.032*k),edge(-.124,.057,.057*k),.01,gilt,.0001)
    }
    f.oval(edge(.008,.003,.033),[.016,.01,.007],enamel)
    f.oval(edge(.009,.004,.04),[.01,.006,.004],cyan)
    f.rod(edge(.055,-.018,.028),edge(.062,-.045,.025),.007,gilt,.001)
  }
  // Wrapped glove on the bow hand and a layered lacquered vambrace.
  f.rod([-.362,-.415,-.492],[-.183,-.226,-.8],.082,enamel,.059,16)
  for(let j=0;j<5;j++){
    const part=(t:number):Point=>[-.362+.179*t,-.415+.189*t,-.492-.308*t]
    const t=.24+j*.14,r=.087-.023*t
    f.rod(part(t-.10),part(t),r,iron,r-.005,16)
    f.rod(part(t),part(t+.022),r,gold,r,16)
  }
  f.oval([-.182,-.247,-.795],[.067,.077,.064],black)
  for(let j=0;j<4;j++){
    const x=-.199+j*.019,y=-.204-j*.023
    f.rod([x-.042,y-.026,-.75],[x+.028,y+.019,-.753],.016,wood,.015,10)
    f.rod([x+.028,y+.019,-.753],[x+.045,y+.017,-.794],.015,brass,.014,10)
    f.oval([x+.025,y+.014,-.74],[.011,.01,.005],gold)
  }
}

function arrow(f:Forge){
 const along=(t:number,dy=0,dx=0):Point=>[nock.x-.029*t+dx,nock.y+.021*t+dy,nock.z-.815*t]
 f.weapon=true
 f.rod(along(0),along(.87),.009,iron,.008,12)
 f.rod(along(0,.009),along(.944,.009),.002,gilt)
 for(const t of [.01,.15,.57,.84,.865])f.rod(along(t),along(t+.014),.012,gold)
 for(const k of [-1,1]){
   f.rod(along(.02,0,k*.021),along(.15,0,k*.007),.006,cloth,.002)
   f.rod(along(.82,0,k*.034),along(.99,0,k*.001),.0075,gold,0)
   f.rod(along(.85,.004,k*.02),along(.96,.004,0),.005,cyan,0)
 }
 f.rod(along(.87),along(1),.021,gilt,0,5)
 f.rod(along(.87,.019),along(.99,.001),.005,cyan,0)
}

export function weaponModel(index:number):T.Group {
  if(index===0)return crossbow()
  const key='weapon'+index
  let model=cache.get(key)
  if(!model){
    const f=new Forge()
    f.weapon=true
    if(index===1)cannon(f)
    else bow(f)
    model=f.finish(key)
    if(index===2){
      const f=new Forge()
      f.weapon=true
      arrow(f)
      const bolt=f.finish('arrow')
      bolt.name='bolt'
      model.add(bolt)
    }
    model.position.y=index===1?-.066:-.05
  }
  return model.clone()
}
