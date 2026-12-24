import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

type V = [number,number,number]
type Ring = [number,number,number,number,number] // centre, horizontal radius, depth
const garnet=0xb30621, silk=0xf72029, hem=0xfa8038, shadow=0x570716
const hair=0x1a131c, bay=0x4b2b2b, flank=0x30232b, reins=0x63260e
const iron=0x1d263b, plate=0x37445b, edge=0x677789, raven=0x0e101c
const gold=0xf0a331, light=0xffdf89, brass=0xab5215, steel=0xffefc3
const ember=0xff4516
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.29,side:T.DoubleSide})
const eyes=new T.MeshBasicMaterial({vertexColors:true})
const up=new T.Vector3(0,1,0)

// Batch all rigid pieces with the same pivot. Shared between every rider.
class Kit{
  parts:T.BufferGeometry[]=[]
  add(g:T.BufferGeometry,c:number){
    const rgb=new T.Color(c)
    const color=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<color.length;i+=3)rgb.toArray(color,i)
    g.setAttribute('color',new T.BufferAttribute(color,3))
    g.deleteAttribute('uv')
    this.parts.push(g)
  }
  oval(p:V,size:V,c:number,x=0,z=0,steps=8){
    this.add(new T.SphereGeometry(1,steps,5).scale(...size).rotateX(x).rotateZ(z).translate(...p),c)
  }
  rod(a:V,b:V,r:number,c:number,end=r,n=6){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
    const center=new T.Vector3(...a).lerp(new T.Vector3(...b),.5)
    this.add(new T.CylinderGeometry(end,r,axis.length(),n)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()))
      .translate(center.x,center.y,center.z),c)
  }
  line(c:number,r:number,...path:V[]){
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),path.length*2,r,4),c)
  }
  // Lofts allow the croup, head and lamellar armour to taper independently.
  loft(c:number,rings:Ring[],steps=10){
    const pos:number[]=[],index:number[]=[]
    rings.forEach(([x,y,z,w,d],i)=>{
      for(let j=0;j<steps;j++){
        const t=j*2*Math.PI/steps
        pos.push(x+w*Math.sin(t),y,z+d*Math.cos(t))
        if(i){
          const a=(i-1)*steps+j,b=(i-1)*steps+(j+1)%steps
          index.push(a,b,a+steps,b,b+steps,a+steps)
        }
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
    this.add(g,c)
  }
  mesh(name:string,mat:T.Material=surface){
    const merged=mergeGeometries(this.parts)
    this.parts.forEach(g=>g.dispose())
    const m=new T.Mesh(merged,mat)
    m.name=name
    return m
  }
}

function warhorse(f:Kit,glow:Kit){
  // Shoulder, barrel, hindquarters, poll and dished profile of the face.
  f.oval([0,1.38,-.07],[.48,.47,1.14],flank,0,0,14)
  f.oval([0,1.36,-.71],[.5,.52,.63],bay)
  f.oval([0,1.38,.57],[.49,.54,.53],bay)
  f.loft(flank,[[0,1.19,.54,.4,.47],[0,1.51,.59,.44,.53],[.02,1.86,.78,.33,.41],[.08,2.17,.97,.23,.36],[.11,2.37,1.18,.17,.16]],12)
  f.loft(bay,[[.19,1.67,1.67,.14,.16],[.19,1.77,1.68,.19,.2],[.14,1.95,1.48,.21,.29],[.11,2.18,1.32,.26,.33],[.085,2.36,1.23,.21,.23],[.08,2.43,1.21,.08,.1]])
  f.oval([.19,1.73,1.7],[.195,.124,.22],flank,.37)
  for(let i=0;i<8;i++){
    const x=.04+i*.009,y=2.36-i*.067,z=1.03-i*.106
    f.rod([x,y,z],[x+.14*Math.sin(i),y+.22,z-.34],.125,hair,.003)
  }
  for(let i=-2;i<=2;i++)
    f.rod([i*.046,1.67,-1.06],[i*.109-.19,.46+i*.094,-1.79],.103,hair,.01)
  // Saddle, girth and crimson saddlecloth under the armour.
  f.oval([0,1.78,-.18],[.48,.13,.48],reins)
  f.oval([0,1.37,-.28],[.525,.485,.6],garnet)
  f.oval([0,1.38,.13],[.51,.502,.076],iron)
  for(const s of [-1,1]){
    f.rod([.09+s*.125,2.32,1.18],[.06+s*.273,2.62,1.1],.095,bay,.012)
    f.rod([.08+s*.14,2.39,1.22],[.065+s*.24,2.55,1.155],.041,brass,.009)
    f.oval([.19+s*.106,1.764,1.853],[.056,.042,.068],raven,.3,s*.34)
    f.oval([.115+s*.175,2.162,1.505],[.084,.052,.072],raven,.1,s*.3)
    f.line(brass,.016,[.11+s*.116,2.193,1.587],[.11+s*.192,2.244,1.523],[.11+s*.237,2.22,1.416])
    glow.oval([.115+s*.175,2.17,1.544],[.064,.023,.055],ember,.16,s*.32)
    f.line(gold,.021,[.105+s*.185,2.34,1.3],[.13+s*.239,2.21,1.45],[.16+s*.2,2.02,1.6],[.195+s*.16,1.88,1.73])
    f.line(reins,.032,[.19+s*.197,1.78,1.62],[.09+s*.34,1.63,1.21],[s*.39,1.82,.76],[.29,2.29,.48])
    f.oval([.19+s*.202,1.78,1.64],[.041,.068,.066],light)
    // Chevrons of the plated peytral and gilded piping.
    for(let j=0;j<3;j++){
      const a=1.25+j*.145
      f.line(j===1?iron:plate,.085,[0,a-.09,1.086],[s*.34,a,.954],[s*.48,a+.18,.64])
      f.line(j===1?brass:gold,.019,[0,a-.12,1.168],[s*.367,a-.032,1.025],[s*.544,a+.158,.651])
    }
    f.oval([s*.451,1.344,-.59],[.125,.442,.54],iron,-.51)
    for(let j=0;j<3;j++)
      f.line(j===0?gold:edge,.019,[s*.51,1.15+j*.15,-.28],[s*.578,1.2+j*.155,-.63],[s*.515,1.55+j*.12,-.995])
    f.rod([s*.43,1.33,.52],[s*.47,.985,.6],.105,garnet,.015)
    for(let j=0;j<4;j++){
      const x=s*(.403-j*.105),z=.942+j*.071
      f.oval([x,1.268-j*.042,z],[.029,.029,.03],light)
    }
  }
  f.oval([0,1.33,1.154],[.128,.174,.064],gold)
  f.oval([0,1.33,1.21],[.069,.107,.036],garnet)
  f.line(gold,.024,[-.007,1.84,1.72],[.177,1.837,1.881],[.37,1.84,1.722])
  f.loft(iron,[[.17,1.92,1.748,.026,.033],[.13,2.22,1.607,.16,.059],[.1,2.33,1.489,.225,.09],[.08,2.42,1.22,.137,.107]])
  f.line(light,.024,[.168,1.91,1.78],[.13,2.2,1.66],[.112,2.35,1.524],[.08,2.45,1.22])
  f.rod([.1,2.335,1.476],[.04,2.61,1.417],.069,gold,.001)
  f.oval([.124,2.224,1.671],[.06,.103,.026],gold)
  f.oval([.124,2.224,1.688],[.038,.074,.025],garnet)
}

// Ribbed silk coattails flare away from the horse, beneath the lance.
function coattail(f:Kit,s:number){
  const g=new T.PlaneGeometry(1,1,9,15),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)+.5,t=pos.getY(i)+.5
    const flare=s<0?.52:.32
    const x=(.339+t*(flare+.16*u)+u*.133+.072*Math.sin(u*9-t*5))
    const y=2.078-t*(.817+u*.225)+.078*t*Math.sin(11*u)
    const z=-.06-t*(1.14-.184*s)+u*(.26+t*.763)
    pos.setXYZ(i,s*x,y,z)
  }
  g.computeVertexNormals();f.add(g,s<0?silk:garnet)
  const curve=(row:number)=>[0,3,6,9,12,15].map(i=>{
    const index=i*10+row
    return [pos.getX(index),pos.getY(index),pos.getZ(index)] as V
  })
  f.line(hem,.017,...curve(9))
  f.line(shadow,.024,...curve(6))
}

function general(f:Kit,glow:Kit){
  // Weight forward in the stirrups. Face and spear offset from the horse's head.
  f.loft(iron,[[0,1.79,-.12,.36,.28],[0,2.17,.01,.25,.19],[-.045,2.53,.13,.4,.267],[-.057,2.67,.18,.333,.19],[-.06,2.73,.2,.14,.13]])
  for(let i=0;i<5;i++){
    const y=2.045+i*.115,w=.244+i*.027,z=.245+i*.041
    f.line(i%2?iron:plate,.062,[-w,y+.06,z-.09],[-.03,y-.044,z],[w,y+.06,z-.09])
    f.line(i===4?light:brass,.014,[-w,y+.067,z-.045],[-.03,y-.025,z+.067],[w,y+.067,z-.045])
  }
  f.oval([-.042,2.675,.191],[.34,.139,.29],garnet)
  f.oval([-.085,2.94,.296],[.237,.27,.216],raven)
  f.loft(iron,[[-.085,2.91,.25,.28,.253],[-.085,3.032,.253,.261,.264],[-.085,3.168,.234,.177,.169],[-.085,3.248,.203,.026,.04]])
  f.rod([-.084,3.147,.203],[-.107,3.36,.159],.095,brass,.01)
  f.line(light,.022,[-.08,2.97,.522],[-.08,3.129,.45],[-.08,3.254,.222])
  f.rod([-.085,3.014,.533],[-.085,2.812,.522],.05,brass,.007)
  for(const s of [-1,1]){
    const h=-.085
    f.loft(gold,[[h+s*.166,3.021,.317,.089,.07],[h+s*.282,3.122,.314,.084,.076],
      [h+s*.353,3.215,.287,.054,.058],[h+s*.36,3.314,.263,.041,.041],[h+s*.296,3.494,.228,.002,.002]],8)
    f.line(light,.012,[h+s*.17,3.036,.39],[h+s*.355,3.212,.34],[h+s*.359,3.32,.302],[h+s*.3,3.484,.243])
    f.line(gold,.025,[h,2.962,.52],[h+s*.19,3.027,.455],[h+s*.277,3.115,.318])
    f.line(brass,.022,[h,2.727,.453],[h+s*.173,2.85,.452],[h+s*.185,2.93,.427])
    f.rod([h+s*.156,2.938,.421],[h+s*.26,2.737,.309],.081,iron,.03)
    glow.oval([h+s*.089,2.94,.497],[.085,.021,.027],ember,0,s*.31)
    f.rod([h+s*.096,2.826,.483],[h+s*.076,2.893,.517],.024,steel,.001)
    // Flared lamellae taper upwards to a horned guard on each shoulder.
    for(let j=0;j<3;j++){
      const x=s*(.481-j*.018)-.041,y=2.297+j*.13
      const w=.252-.009*j
      f.loft(j===1?iron:plate,[[x,y,.14,w,.231],[x,y+.056,.14,w*1.03,.24],[x-.065*s,y+.182,.14,w*.78,.183],[x-.116*s,y+.223,.14,w*.34,.089]],12)
      f.line(j===2?light:gold,.019,[x-s*w*.84,y,.279],[x,y+.002,.382],[x+s*w*.857,y+.023,.264],[x+s*w,y+.044,.14],[x+s*w*.71,y+.024,-.044])
      for(let k=-1;k<2;k++)f.oval([x+k*.113,y+.053,.384-.022*Math.abs(k)],[.018,.018,.019],gold)
    }
    f.rod([s*.462-.042,2.706,.117],[s*.667,2.883,.044],.09,gold,.003)
    f.rod([s*.591-.042,2.614,.166],[s*.791,2.753,.128],.078,brass,.003)
    f.line(light,.017,[s*.336-.042,2.784,.157],[s*.477-.042,2.73,.263],[s*.596-.042,2.699,.229])
    const elbow:V=s<0?[-.736,2.215,.137]:[.583,2.245,.16]
    const grip:V=s<0?[-.912,1.978,.586]:[.277,2.241,.533]
    f.rod([s*.449-.04,2.51,.118],elbow,.143,iron,.114)
    f.rod(elbow,grip,.133,plate,.093)
    f.rod(grip,new T.Vector3(...grip).lerp(new T.Vector3(...elbow),.16).toArray(),.104,gold)
    f.oval(grip,[.109,.121,.131],raven)
    // Thigh, greave, stirrup and boot.
    f.rod([s*.226,1.967,-.183],[s*.543,1.621,.362],.189,iron,.143)
    f.rod([s*.557,1.619,.373],[s*.597,1.072,.084],.136,plate,.097)
    f.oval([s*.559,1.663,.391],[.163,.186,.116],gold)
    f.oval([s*.559,1.671,.422],[.147,.157,.123],iron)
    f.oval([s*.601,1.058,.182],[.132,.114,.213],raven,-.19)
    f.line(gold,.023,[s*.506,1.258,.197],[s*.595,.972,.224],[s*.763,1.036,.201],[s*.62,1.383,.245])
    coattail(f,s)
  }
  f.oval([-.054,2.464,.442],[.091,.113,.05],gold)
  glow.oval([-.054,2.465,.484],[.044,.065,.024],ember)
  // Point of a forward tilted cavalry lance projects left in the head-on view.
  const grip=new T.Vector3(-.912,1.978,.586),dir=new T.Vector3(-.56,-.595,.575).normalize()
  const p=(offset:number):V=>grip.clone().addScaledVector(dir,offset).toArray()
  f.rod(p(-1.31),p(1.235),.038,reins)
  f.rod(p(-1.32),p(-1.135),.055,brass)
  f.rod(p(.905),p(1.34),.077,gold,.044)
  f.rod(p(1.193),p(1.977),.135,steel,.001,4)
  f.rod(p(1.165),p(1.703),.14,brass,.017,4)
  for(let j=0;j<3;j++){
    const [x,y,z]=p(.94)
    f.rod(p(1.118),[x+.074*j,y-.284+.087*j,z-.45],.054,j===2?garnet:silk,.005)
  }
  // Flowing, forked crimson scarf and helmet plume, guided along the left flank.
  for(let j=0;j<3;j++){
    const plume=j===2
    const path:V[]=plume?[[-.11,3.26,.19],[-.24,3.445,.019],[-.46,3.469,-.32],[-.796,3.371,-.719],[-1.128,3.48,-1.211]]
      :[[-.14,2.66,.118],[-.594,2.63-j*.13,-.253],[-.97,2.71-j*.37,-.492],[-1.29,2.524-j*.32,-.95],[-1.655+j*.21,2.702-j*.55,-1.33]]
    const spline=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const g=new T.PlaneGeometry(1,1,17,3),pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+.5,v=pos.getY(i)
      const p=spline.getPoint(u)
      const width=(plume?.159:.294)*Math.sin((.045+u*.955)*Math.PI)**.46
      pos.setXYZ(i,p.x,p.y+v*width,p.z+Math.sin(14*u+v*3)*.051)
    }
    g.computeVertexNormals();f.add(g,j===1?garnet:silk)
    if(!plume)f.line(hem,.014,...path)
  }
}

const thigh=.664,shin=.697,hoof=.113
function limb(front:boolean){
  const f=new Kit()
  f.oval([0,-.112,-.048],[.216,.327,.289],front?flank:bay)
  f.rod([0,0,0],[0,-thigh,0],.167,flank,.092)
  f.oval([0,-thigh,0],[.115,.118,.11],iron)
  f.rod([0,-.373,0],[0,-.581,0],.138,iron,.113)
  f.rod([0,-.464,0],[0,-.492,0],.144,gold,.138)
  const upper=f.mesh('upper')
  const g=new Kit()
  g.rod([0,0,0],[0,-.536,0],.087,flank,.057)
  g.rod([0,-.066,0],[0,-.183,0],.1,plate,.096)
  g.rod([0,-.148,0],[0,-.17,0],.106,gold)
  g.oval([0,-.523,0],[.086,.1,.078],hair)
  g.rod([0,-.49,0],[0,-shin,.037],.067,bay,.089)
  g.rod([0,-shin+.048,.027],[0,-shin-hoof,.034],.112,hair,.145,8)
  g.rod([0,-shin-.045,.028],[0,-shin-.083,.032],.145,brass,.151,8)
  const lower=g.mesh('lower')
  lower.position.y=-thigh
  upper.add(lower)
  return upper
}

let prototype:T.Group|undefined
export function rider():T.Group{
  if(!prototype){
    const f=new Kit(),glow=new Kit()
    warhorse(f,glow);general(f,glow)
    prototype=new T.Group()
    const body=f.mesh('steed')
    body.add(glow.mesh('embers',eyes))
    prototype.add(body)
    for(const front of [true,false]){
      const leg=limb(front)
      for(const s of [-1,1]){
        const joint=leg.clone()
        joint.position.set(s*.279,1.311,front?.576:-.699)
        prototype.add(joint)
      }
    }
  }
  const model=prototype.clone()
  gait(model,0,false)
  return model
}

// Two-link IK. Each hoof plants during the rearward stroke then folds up and
// extends into the next stride. The leading and trailing pairs land in sequence.
const order=[0,.135,.478,.613]
export function gait(group:T.Group,age:number,moving:boolean):void{
  const phase=age*1.54+Math.max(0,age-8.25)*.66
  const body=group.children[0]
  const bob=moving?.054*Math.sin(phase*Math.PI*2):.019*Math.sin(age*3.2)
  body.position.y=bob
  body.rotation.x=moving?.037*Math.sin(phase*Math.PI*2-.735):.023*Math.sin(age*2.7)
  for(let i=0;i<4;i++){
    const leg=group.children[i+1]
    const u=(phase+order[i])%1,front=i<2
    const plant=.31
    const step=Math.max(0,(u-plant)/(1-plant))
    const reach=moving?(u<plant?.419-.838*u/plant:-.419*Math.cos(step*Math.PI)):0
    const lift=moving?Math.sin(step*Math.PI)*(front?.395:.305):0
    const y=leg.position.y=1.311+bob
    // The hoof rolls onto its edge at landing. Correct the IK target by the
    // changing sole height so the toe never disappears under the causeway.
    let drop=y-hoof-lift
    for(let j=0;j<3;j++){
      const dist2=reach*reach+drop*drop
      const bend=Math.acos(T.MathUtils.clamp((dist2-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))*(front?1:-1)
      const tilt=Math.atan2(-reach,drop)-Math.atan2(shin*Math.sin(bend),thigh+shin*Math.cos(bend))
      if(j===2){
        leg.rotation.x=tilt
        leg.children[0].rotation.x=bend
      }else{
        const sin=Math.sin(tilt+bend)
        drop=y-lift-hoof*Math.cos(tilt+bend)-.034*sin-.145*Math.abs(sin)
      }
    }
  }
}
