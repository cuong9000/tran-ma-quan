import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Forge} from './meshForge'
import {boardingParty} from './marines'
import {gangway as ramp} from './shore'

type Point = [number, number, number]
const iron=0x25212a, timber=0x44272a, pitch=0x140f1a, red=0x992025
const gilt=0xe6ae51, bronze=0x976137, rim=0xffdf96, ember=0xff942f
const wood=0, metal=1, fabric=2, lamp=3
const prototypes=new Map<string,T.Group>()
const up=new T.Vector3(0,1,0)

// Shared neutral linen grain. The cloth mesh supplies the colour and batten shadows.
function woven(){
  let seed=472
  const size=128, data=new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const u=i%size, v=Math.floor(i/size)
    const seam=[8,36,64,92,120].includes(u)
    const light=seam?112:160+68*(seed/4294967296)+16*Math.sin(u*Math.PI/16)+9*Math.cos(v*Math.PI/4)
    data.set([light,light,light,255],4*i)
  }
  const texture=new T.DataTexture(data,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
const materials=[
  new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}),
  new T.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.34}),
  new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:woven(),roughness:.91}),
  new T.MeshBasicMaterial({vertexColors:true})
]

// Build once per variant and merge by material to keep rigging cheap on mobile.
class Yard {
  constructor(private low:boolean){}
  layers:T.BufferGeometry[][]=materials.map(()=>[])
  put(g:T.BufferGeometry,color:number,layer=wood){
    const rgb=new T.Color(color)
    const data=new Float32Array(3*g.attributes.position.count)
    for(let i=0;i<data.length;i+=3)rgb.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    // On a small screen the fittings share the hull shader. Keep their
    // vertex colours, ropes and pennants readable in the silhouette.
    this.layers[this.low&&layer===metal?wood:layer].push(g)
  }
  box(p:Point,size:Point,c:number,layer=wood,ry=0,rz=0){
    this.put(new T.BoxGeometry(...size).rotateZ(rz).rotateY(ry).translate(...p),c,layer)
  }
  oval(p:Point,size:Point,c:number,layer=wood,rz=0){
    this.put(new T.SphereGeometry(1,this.low?6:9,this.low?4:6).scale(...size).rotateZ(rz).translate(...p),c,layer)
  }
  beam(a:Point,b:Point,r:number,c:number,layer=wood,end=r,n=5){
    const d=new T.Vector3(...b).sub(new T.Vector3(...a))
    const m=new T.Vector3(...a).addScaledVector(d,.5)
    const g=new T.CylinderGeometry(end,r,d.length(),this.low?Math.max(3,Math.ceil(n*.6)):n,1,end===r&&r<.08)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
    this.put(g.translate(m.x,m.y,m.z),c,layer)
  }
  curve(path:Point[],r:number,c:number,layer=wood,segments=9){
    const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    this.put(new T.TubeGeometry(line,this.low?Math.ceil(segments*.6):segments,r,this.low?3:5,false),c,layer)
  }
  sheet(w:number,h:number,fn:(u:number,v:number)=>Point,c:number,layer=wood){
    const panel=new T.PlaneGeometry(1,1,this.low?Math.max(2,Math.ceil(w*.6)):w,this.low&&h>3?3:h), pos=panel.attributes.position
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,...fn(pos.getX(i)+.5,pos.getY(i)+.5))
    panel.computeVertexNormals()
    this.put(panel,c,layer)
  }
  finish(){
    const g=new T.Group()
    this.layers.forEach((items,i)=>{
      if(!items.length)return
      const mesh=new T.Mesh(mergeGeometries(items),materials[i])
      mesh.name=['hull','bronze','sails','lanterns'][i]
      g.add(mesh)
      items.forEach(a=>a.dispose())
    })
    return g
  }
}

function hull(y:Yard,transport:boolean,carrier:boolean){
  const breadth=transport?2.84:2.49
  // Cross-sections from the square transom to the flared stem. The sheer line
  // rises at both ends while the submerged keel narrows towards the centre.
  function edge(t:number,h:number,side:number):Point{
    const shear=.48*(1-t)**4+(carrier?.76:1.08)*t**6
    const width=breadth*(.79+.25*Math.sin(Math.PI*t)-(carrier?.35:.76)*t**5)
    return [side*width*(.56+.44*Math.sin(h*1.44)), -1.03+(2.83+shear)*h,-5.35+10.7*t+(h-1)*1.68*(t-.45)]
  }
  for(const s of [-1,1]){
    const colors=[pitch,iron,0x4d2e2b,0x64382a,0x482521,iron,0x47231c,0x642d21,iron,0x331d20]
    colors.forEach((c,i)=>y.sheet(16,1,(u,v)=>edge(u,(i+v)/10,s),c))
    for(const k of [.43,.79,.99,1.14]){
      const pts=Array.from({length:14},(_,j)=>edge(j/13,k,s))
      y.curve(pts,k===.99?.099:.052,k===.43?timber:gilt,k===.43?wood:metal,16)
    }
    for(let j=0;j<14;j++){
      const t=j/13
      y.beam(edge(t,1,s),edge(t,1.16,s),.069,bronze,metal)
      if(j%2===0)y.beam(edge(t,.79,s),edge(t,.99,s),.052,iron)
      y.beam(edge(t,.87,s),edge(t,.91,s),.055,gilt,metal)
    }
    y.curve([edge(.68,.61,s),edge(.78,.45,s),edge(.84,.57,s),edge(.9,.67,s),edge(.98,.49,s)],.044,bronze,metal)
    for(const t of [.34,.55,.63]){
      const p=edge(t,.98,s)
      y.beam(p,[p[0]*.87,p[1]+.49,p[2]],.047,bronze,metal)
    }
    for(let i=0;i<5;i++){
      const t=.24+i*.12,p=edge(t,.655,s)
      const a=Math.atan2(-(edge(t+.01,.65,s)[0]-edge(t-.01,.65,s)[0]),.206)
      y.box(p,[.14,.47,.59],bronze,metal,-a)
      p[0]+=.062*s
      y.box(p,[.16,.38,.48],pitch,wood,-a)
      if(!transport){
        const end:Point=[p[0]+s*.37,p[1],p[2]]
        y.beam(p,end,.18,iron,wood,.13,7)
        y.beam(end,[end[0]+s*.058,end[1],end[2]],.15,bronze,metal,.15,7)
        y.oval([end[0]+s*.061,end[1],end[2]],[.017,.105,.105],pitch)
      }
    }
    // Raised stern gallery.
    y.box([s*1.62,2.84,-3.88],[.19,1.44,2.12],timber)
    for(let i=0;i<4;i++){
      y.box([s*1.73,3.09,-4.71+i*.49],[.045,.49,.32],ember,lamp)
      y.box([s*1.76,3.09,-4.71+i*.49],[.045,.52,.044],timber)
    }
    for(const t of [.14,.71,.88]){
      const [x,h,z]=edge(t,1.14,s)
      y.beam([x,h-.06,z],[x,h+.87,z],.052,pitch)
      y.oval([x,h+.53,z],[.154,.19,.154],ember,lamp)
      for(const offset of [.37,.69])y.beam([x,h+offset,z],[x,h+offset+.042,z],.125,bronze,metal)
      y.beam([x,h+.37,z],[x,h+.2,z],.05,red,wood,.011)
    }
  }
  if(carrier){
    for(let i=0;i<12;i++){
      y.sheet(16,1,(u,v)=>edge(u,.971,(i+v*.96)/6-1),[0x4c2e22,0x5d402e,0x593222][i%3])
    }
    for(const s of [-1,1]){
      y.box([s*2.03,1.898,-.94],[.8,.35,1.66],0x39212a)
      for(let j=-1;j<=1;j++)y.box([s*2.03,1.901,-.94+j*.59],[.86,.41,.067],bronze)
    }
  }else y.sheet(14,2,(u,v)=>edge(u,.971,v*2-1),0x755031)
  y.sheet(2,3,(u,v)=>edge(0,v,u*2-1),timber)
  y.box([0,2.73,-3.96],[3.17,1.45,2.14],timber)
  y.box([0,3.61,-3.95],[4.26,.18,2.78],iron)
  y.box([0,3.52,-3.95],[4.3,.067,2.84],gilt,metal)
  for(const s of [-1,1]){
    y.sheet(8,1,(u,v)=>[(u-.5)*4.43,3.66+.45*v+.29*(u*2-1)**4,-3.9+s*(1-v)*1.46],iron)
    y.curve([[-2.21,3.96,-3.9+s*1.46],[-1.5,3.72,-3.9+s*1.46],[0,3.66,-3.9+s*1.46],[1.5,3.72,-3.9+s*1.46],[2.21,3.96,-3.9+s*1.46]],.046,gilt,metal)
  }
  if(transport){
    // Troop carrier has a square boarding ramp and high towers of shields.
    y.box([0,1.33,5.15],[2.35,2.36,.33],timber)
    for(let i=-2;i<=2;i++)y.box([.47*i,1.34,5.33],[.43,2.27,.07],0x8b4a31)
    for(const s of [-1,1]){
      y.box([s,1.34,5.4],[.19,2.54,.17],bronze,metal)
      y.box([0,1.34+s*.87,5.41],[2.4,.15,.15],iron)
      for(let i=0;i<4;i++){
        const p=edge(.31+.105*i,1.01,s)
        y.oval(p,[.17,.52,.47],gilt,metal)
        y.oval([p[0]+s*.055,p[1],p[2]],[.17,.46,.39],red)
      }
    }
    y.box([0,1.37,5.51],[.78,.78,.08],gilt,metal,0,Math.PI/4)
    y.box([0,1.37,5.56],[.54,.54,.08],red,wood,0,Math.PI/4)
  }else{
    y.beam([0,-.31,4.52],[0,3.28,5.58],.17,bronze,metal)
    y.oval([0,2.23,5.38],[.82,.86,.46],bronze,metal)
    y.oval([0,2.06,5.73],[.47,.28,.21],pitch)
    y.oval([0,2.34,5.87],[.31,.18,.24],gilt,metal)
    y.oval([0,2.58,5.86],[.115,.27,.154],bronze,metal)
    y.box([0,2.99,5.62],[.43,.43,.14],gilt,metal,0,Math.PI/4)
    y.box([0,3.03,5.71],[.225,.225,.06],red,metal,0,Math.PI/4)
    for(const s of [-1,1]){
      y.oval([s*.376,2.55,5.79],[.39,.24,.11],pitch,wood,s*.45)
      y.oval([s*.393,2.54,5.91],[.238,.094,.068],ember,lamp,s*.45)
      y.oval([s*.424,2.84,5.7],[.62,.18,.21],gilt,metal,s*.36)
      y.oval([s*.156,2.34,6.07],[.074,.047,.039],iron,wood,s*.28)
      y.oval([s*.384,2.76,5.84],[.37,.055,.08],rim,metal,s*.37)
      y.curve([[s*.054,2.98,5.74],[s*.46,3.07,5.69],[s*.93,3.4,5.62],[s*.85,3.28,5.67]],.055,gilt,metal)
      y.curve([[s*.18,1.56,5.65],[s*.54,1.69,5.65],[s*.96,2.06,5.43],[s*.91,2.43,5.35]],.077,gilt,metal)
      y.beam([s*.069,2.22,5.96],[s*.069,2.02,5.99],.065,rim,metal,.01,6)
      y.beam([s*.64,2.7,5.57],[s*1.21,3.16,5.52],.28,gilt,metal,.139,8)
      y.beam([s*1.21,3.16,5.52],[s*1.4,3.89,5.46],.152,rim,metal,.007,8)
      y.beam([s*.34,2.19,5.93],[s*.36,1.66,5.99],.105,rim,metal,.004,7)
      y.curve([[s*.21,2.38,5.98],[s*.86,2.11,5.6],[s*1.5,2.5,4.88],[s*1.86,2.16,4.58],[s*1.6,2.04,4.67]],.087,gilt,metal)
      y.curve([[s*.36,1.8,5.8],[s*.88,1.76,5.47],[s*1.8,2.13,4.39],[s*2.14,2.67,3.52]],.065,bronze,metal)
      y.beam([s*.41,1.94,5.71],[s*.09,1.02,5.49],.22,gilt,metal,.011)
    }
  }
}

// The near rig and the fleet LOD share the camber and outline of each sail.
export function sail(z:number,bottom:number,h:number,width:number,lean:number){
  return (u:number,t:number,bulge=0):Point=>{
    const x=(u-.5)*width*(1-.28*t**4-.1*(1-t)**3)
    return [x+lean*t,bottom+h*t+x*(.18+.07*t)+.11*(2*u-1)**2,
      z+.18+.36*(1-(2*u-1)**2)+.13*x+bulge]
  }
}

function rig(y:Yard,transport:boolean,carrier:boolean){
  const low=transport?.86:1
  function mast(z:number,bottom:number,height:number,width:number,n:number,lean:number){
    const shade=carrier?[0x97604b,0xa96b4a,0xa46851]:transport?[0xba412d,0xb32f26,0xb83e21]:[0x891f19,0x73151e,0x8c2c29]
    const h=height*low, top:Point=[0,bottom+h+.72,z]
    y.beam([0,1.79,z],top,.13,timber,wood,.079,8)
    y.beam(top,[0,top[1]+.33,z],.104,gilt,metal,.044,7)
    const cloth=sail(z,bottom,h,width,lean)
    for(let i=0;i<n;i++){
      const c=carrier&&i===0?0x5f2423:transport&&i===n-2?(carrier?0x914331:0xe5a85e):shade[(i*7+n)%3]
      y.sheet(12,5,(u,v)=>cloth(u,(i+v)/n,.14*Math.sin(v*Math.PI)+.023*Math.sin(20*u+i)*Math.sin(v*Math.PI)),c,fabric)
    }
    for(let i=0;i<=n;i++){
      const t=i/n
      const pts=Array.from({length:6},(_,j)=>cloth(j*.22-.05,t,.044))
      y.curve(pts,i===n||!i?.057:.037,i===n||!i?gilt:0x462627,i===n||!i?metal:wood,6)
      for(const a of [0,1]){
        const p=cloth(a,t,.063)
        if(i<n)y.beam(p,cloth(a,(i+1)/n,.063),.024,bronze)
        y.beam(p,cloth(a+.045*(1-2*a),t,.063),.045,gilt,metal)
      }
    }
    for(const s of [-1,1]){
      const x=s*1.87
      const topEdge=cloth(s<0?0:1,1)
      y.beam(top,topEdge,.022,pitch)
      y.beam(top,[x*.85,1.86,z-1.16],.022,timber)
      y.curve([topEdge,[x*1.14,bottom+h*.39,z+.8],[z>0?x*.52:x,1.93,z+1.26]],.021,pitch)
      y.beam(cloth(s<0?0:1,0),[z>0?x*.71:x,1.91,z+.92],.033,pitch)
    }
    y.sheet(10,1,(u,v)=>[-u*1.74,top[1]+.23-.23*u+.095*Math.sin(6*u)-(1-v)*(.38-.32*u),z+.17*Math.sin(9*u)],transport?0xffc756:red, fabric)
  }
  if(carrier){
    // Clear the bow so the men and the ramp stay visible from the keep.
    mast(-3.53,4.15,5.42,4.28,6,-1.48)
    mast(-.51,4.41,5.76,5.06,8,.89)
    y.beam([0,9.53,-3.53],[0,10.08,-.51],.033,pitch)
    return
  }
  mast(-3.53,4.15,3.97,4.28,5,-.67)
  mast(-.34,2.91,6.48,5.24,8,.31)
  mast(2.76,3.07,4.68,3.65,6,.55)
  const high:Point=[0,3.57+6.48*low,-.34]
  y.beam([0,4.81+3.97*low,-3.53],high,.024,pitch)
  y.beam(high,[0,3.73+4.68*low,2.76],.024,pitch)
}

function gangway(){
  const m=new T.Group()
  m.name='gangway'
  const length=Math.hypot(ramp.run,ramp.deck+ramp.wade)
  const half=length/2
  // The top of the plank, not its axis, meets the deck at the bow.
  m.position.set(0,ramp.deck-.065*ramp.run/length,ramp.bow-.065*(ramp.deck+ramp.wade)/length)
  const f=new Forge()
  for(let i=-3;i<=3;i++)f.box([.304*i,0,half/2],[.295,.13,half],i%2?0x8c5841:0xb47444)
  for(let j=0;j<5;j++)f.box([0,.073,.22+j*.4],[2.22,.054,.08],timber)
  for(const s of [-1,1]){
    f.box([s*1.09,.045,half/2],[.115,.2,half],bronze)
    f.rod([s*.77,.079,0],[s*1.19,.079,0],.087,gilt)
  }
  const span=f.finish('gangway-span')
  const tip=span.clone()
  tip.position.z=half
  m.add(span,tip)
  return m
}

// Local +Z is the bow. The parent controls heave, heading and lifecycle.
export function junk(transport:boolean,carrier=false,low=false):T.Group{
  const key=(carrier?'carrier':transport?'transport':'warship')+(low?'-low':'')
  let ship=prototypes.get(key)
  if(!ship){
    const yard=new Yard(low)
    hull(yard,transport,carrier)
    rig(yard,transport,carrier)
    ship=yard.finish()
    if(carrier)ship.add(gangway(),boardingParty(low))
    // Broad beam when projected head-on down the harbor lane.
    ship.scale.x=transport?1.22:1.23
    prototypes.set(key,ship)
  }
  return ship.clone()
}
