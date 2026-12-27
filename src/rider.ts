import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {carve} from './beastCarving'

type V = [number,number,number]
type Ring = [number,number,number,number,number] // centre, horizontal radius, depth
const garnet=0xb30621, silk=0xf72029, hem=0xfa8038, shadow=0x570716
const hair=0x1a131c, bay=0x4b2b2b, flank=0x30232b, reins=0x63260e
const iron=0x1d263b, plate=0x37445b, edge=0x677789, raven=0x0e101c
const gold=0xf0a331, light=0xffdf89, brass=0xab5215, steel=0xffefc3
const ember=0xff4516
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.29,side:T.DoubleSide})
const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,metalness:0,side:T.DoubleSide})
const basalt=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.12,side:T.DoubleSide})
coat.userData.organic=basalt.userData.organic=true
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
    carve(f,[x,y,z],[x+.13*Math.sin(i),y+.36,z-.11],[x+.18*Math.sin(i),y+.12,z-.51],.138,hair,flank,.69)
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

type Mount='horse'|'wolf'|'hellbeast'

// The saddle and rider use the same seat height as the cavalry. A broad
// chest and a forward-set neck leave the beast's face clear of the lance.
function packBeast(hide:Kit,f:Kit,glow:Kit,jaw:Kit,demon:boolean){
  const pelt=demon?0x382438:0x526882
  const dark=demon?0x1c1527:0x253248
  const ruff=demon?0x703041:0xb4c4cc
  const tips=demon?0xff7d23:0xe3e7df
  const fire=demon?0xff4208:0x28faff
  hide.oval([0,1.27,-.18],[.53,.52,1.18],dark,.05,0,14)
  hide.oval([0,1.28,-.79],[.54,.48,.68],pelt)
  hide.oval([0,1.44,.66],[.68,.72,.7],pelt,-.2,0,14)
  hide.oval([0,1.71,.99],[.61,.61,.65],ruff,.07)
  hide.oval([0,1.69,-.14],[.52,.19,.63],reins)
  hide.oval([0,1.39,-.26],[.56,.44,.59],garnet)
  f.oval([0,1.76,1.47],[.57,.52,.56],pelt,.09,0,14)
  // Open jaw and tapered muzzle. The nose sits forward of the fangs.
  jaw.oval([0,1.42,1.79],[.344,.247,.357],0x1a0b1d,.27)
  jaw.oval([0,1.21,1.86],[.32,.101,.354],ruff,.23)
  jaw.oval([0,1.301,1.97],[.22,.047,.194],0x952937,.21)
  f.oval([0,1.726,1.91],[.314,.245,.423],ruff,.146)
  f.oval([0,1.776,2.216],[.212,.141,.149],0x14121d,.02)
  f.oval([0,1.855,2.288],[.113,.031,.044],edge)
  carve(f,[0,2.28,1.54],[0,2.27,1.86],[0,1.909,2.141],.24,dark,pelt,.62,.86)
  carve(f,[0,2.305,1.62],[0,2.232,1.942],[0,1.977,2.118],.087,brass,light,.69,.37)
  glow.oval([0,2.192,1.951],[.042,.079,.036],fire,.57)
  for(const s of [-1,1]){
    // Angled cheekbone, dark socket, iris and an incandescent inner pupil.
    f.oval([s*.302,1.895,1.873],[.243,.154,.121],dark,.1,s*.45)
    glow.oval([s*.294,1.89,1.975],[.136,.056,.051],fire,.08,s*.432)
    glow.oval([s*.268,1.9,2.01],[.037,.051,.019],0xfffedc)
    carve(f,[s*.123,1.943,2.013],[s*.411,2.129,1.965],[s*.719,2.172,1.524],.132,pelt,dark,.72,.58)
    carve(f,[s*.106,1.981,2.031],[s*.402,2.216,1.932],[s*.784,2.195,1.574],.051,brass,light,.87,.58)
    carve(f,[s*.21,1.807,1.99],[s*.471,1.787,1.966],[s*.63,1.968,1.654],.078,dark,ruff,.53,.39)
    f.oval([s*.206,1.593,2.016],[.186,.147,.231],ruff,.2)
    carve(f,[s*.259,1.573,2.153],[s*.244,1.324,2.249],[s*.155,1.172,2.167],.094,0xd79f6e,steel,.98,1)
    f.oval([s*.106,1.787,2.328],[.047,.031,.015],0x070611,.065,s*.35)
    for(let j=0;j<3;j++){
      const x=.191+.037*j,y=1.706-j*.034
      f.oval([s*x,y,2.196],[.017,.016,.019],dark)
      if(!demon)f.line(ruff,.005,[s*x,y,2.197],[s*.41,y-.017,2.235],[s*(.646+j*.057),y-.008*j,2.137])
    }
    for(let i=0;i<3;i++){
      f.rod([s*(.049+i*.057),1.535,2.16],[s*(.05+i*.058),1.422,2.18],.044,steel,.006,4)
      jaw.rod([s*(.065+i*.048),1.251,2.171],[s*(.066+i*.052),1.348,2.2],.034,steel,.004,4)
    }
    carve(jaw,[s*.28,1.33,1.71],[s*.42,1.14,1.99],[s*.245,1.102,2.145],
      .087,dark,ruff,.71,.95,5,5)
    // Guard hairs or volcanic plates sweep away from the face.
    for(let j=0;j<11;j++){
      const x=.34+.136*Math.sin(j*.36),y=2.08-j*.087,z=1.72-j*.055
      const end:V=[s*(x+.468+.065*(j%2)),y+.106-.063*j,z-.448]
      carve(f,[s*x,y,z-.215],[s*(x+.447),y-.087,z-.246],end,.202,j%2?pelt:dark,j%3?ruff:pelt,.65,.74,4)
      carve(f,[s*(x-.04),y,z+.063],[s*(x+.242),y-.178,z+.045],
        [s*(x+.31),end[1]-.096,z-.087],.124,j%3?ruff:pelt,j%3?tips:ruff,.51,.82,4)
      if(j%2===0)carve(f,[s*(x+.113),y-.084,z-.036],[s*(x+.373),y-.089,z+.017],
        [s*(x+.46),end[1]-.079,z-.174],.043,pelt,tips,.69,.36,4,4)
    }
    if(demon){
      // Massive ridged horns, extra tusks and a second pair of eyes.
      const horn:V[]=[[s*.37,2.044,1.49],[s*.78,2.18,1.43],[s*1.049,2.43,1.5],[s*1.113,2.709,1.68],[s*.98,2.932,1.916]]
      const radius=[.286,.22,.161,.091,.003]
      for(let i=0;i<4;i++){
        f.rod(horn[i],horn[i+1],radius[i],i>1?0xc24f24:dark,radius[i+1],9)
        const stop=new T.Vector3(...horn[i]).lerp(new T.Vector3(...horn[i+1]),.16).toArray()
        glow.rod(horn[i],stop,radius[i]*1.04,fire,radius[i]*1.01,9)
      }
      carve(f,[s*.33,1.324,1.89],[s*.662,1.585,2.267],[s*.53,1.943,2.22],.133,brass,steel,.82,.93,9,8)
      f.line(gold,.019,[s*.394,2.032,1.76],[s*.724,2.179,1.659],[s*1.032,2.467,1.662],[s*1.147,2.686,1.74])
      glow.oval([s*.204,2.073,1.905],[.101,.044,.046],0xff9e29,0,s*.38)
      for(let j=0;j<4;j++){
        const z=1.13-j*.218
        f.rod([s*.52,1.88,z],[s*(1.25-j*.078),2.07+j*.083,z-.32],.199,iron,.008,5)
        glow.rod([s*.69,1.961,z],[s*.835,2.013,z-.081],.145,fire,.092,5)
      }
    }else{
      // Upright triangular ears with pale rims and dark inset fur.
      f.loft(ruff,[[s*.387,2.036,1.473,.232,.187],[s*.526,2.316,1.487,.164,.109],[s*.676,2.713,1.47,.007,.007]],6)
      f.loft(dark,[[s*.429,2.122,1.584,.145,.105],[s*.526,2.312,1.566,.103,.079],[s*.642,2.605,1.498,.006,.008]],6)
      for(let j=0;j<4;j++){
        const x=s*(.359+.072*j),y=2.143+.067*j
        carve(f,[x,y,1.636],[x-s*.044,y+.077,1.66],[x+s*.046,y+.172,1.582],.048,pelt,ruff,.43,.72,4,4)
      }
      for(let j=0;j<4;j++){
        f.rod([s*.27,1.26-j*.093,1.223],[s*(.52-.11*j),.812-j*.074,1.14],.164,ruff,.002,5)
      }
    }
    // Wind-combed wolf hackles and ranks of clinker plates on the fire mount.
    // Three staggered layers grow out of the shoulder instead of a radial fan.
    for(let i=0;i<3;i++){
      const y=1.82-.247*i,x=.51-.024*i,z=1.21-.043*i
      const height=.52-.33*i
      for(let j=0;j<(demon?3:5);j++){
        const t=j/(demon?2:4),h=y-.225*t
        const tip:V=[s*(1.13-.17*i-.13*t+.081*(j%2)),h+height-.13*t,.64-.12*i+.129*t]
        carve(hide,[s*x,h,z],[s*(.97-.095*i),h+height*.28,1.054],tip,demon?.221:.125,
          j%2?dark:pelt,demon?(j===1?0xa23c25:0xeca342):(j%2?0x8bacc8:tips),demon?.73:.49,.85,4,4)
      }
      if(demon){
        // Hot seams between basalt plates, thicker at their base.
        carve(f,[s*(.413+.032*i),2.011-.125*i,1.913],[s*.735,1.89-.117*i,1.816],
          [s*(1.042-.032*i),2.08-.228*i,1.32],.087,0x191427,0x9c331e,.52,.87,5,5)
        carve(glow,[s*(.417+.032*i),2.032-.125*i,1.947],[s*.735,1.928-.117*i,1.852],
          [s*(1.014-.032*i),2.08-.228*i,1.32],.034,0xffd465,fire,.62,.92,4,4)
      }else{
        // Ice-white markings sweep beneath the eye socket and break into tufts.
        carve(f,[s*.243,1.861-.042*i,2.024],[s*.472,1.734-.094*i,1.999],
          [s*(.782-.031*i),1.85-.16*i,1.807],.071,i===1?dark:ruff,i===1?pelt:tips,.68,.83,5,5)
      }
    }
    hide.line(reins,.041,[s*.47,1.48,1.65],[s*.66,1.61,1.11],[s*.48,1.853,.732],[.29,2.29,.48])
    f.oval([s*.5,1.505,1.659],[.093,.099,.04],gold)
    hide.line(gold,.038,[0,1.006,1.36],[s*.45,1.144,1.242],[s*.678,1.58,.804])
    hide.line(iron,.098,[0,1.086,1.312],[s*.46,1.238,1.184],[s*.669,1.631,.724])
  }
  hide.oval([0,1.02,1.372],[.15,.165,.071],gold)
  hide.oval([0,1.02,1.426],[.084,.104,.046],fire)
  for(let j=-2;j<=2;j++)carve(hide,[0,1.36,-1.063],[.72+j*.11,1.15+j*.13,-2.28],
    [.823+j*.073,2.13-.14*Math.abs(j),-2.74],.31,pelt,ruff,.82,.4,8)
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

function general(f:Kit,glow:Kit,seat:Kit=f){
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
    for(let j=0;j<3;j++){
      const x=s*(.432+j*.052)-.041,y=2.702-.069*j
      carve(f,[x,y,.114],[x+s*.245,y+.016,.15],[x+s*(.242+.028*j),y+.27-j*.041,.036],.087,j%2?iron:brass,light,.68,.8)
    }
    f.line(light,.017,[s*.336-.042,2.784,.157],[s*.477-.042,2.73,.263],[s*.596-.042,2.699,.229])
    const elbow:V=s<0?[-.736,2.215,.137]:[.583,2.245,.16]
    const grip:V=s<0?[-.912,1.978,.586]:[.277,2.241,.533]
    f.rod([s*.449-.04,2.51,.118],elbow,.143,iron,.114)
    f.rod(elbow,grip,.133,plate,.093)
    f.rod(grip,new T.Vector3(...grip).lerp(new T.Vector3(...elbow),.16).toArray(),.104,gold)
    f.oval(grip,[.109,.121,.131],raven)
    // Thigh, greave, stirrup and boot.
    seat.rod([s*.226,1.967,-.183],[s*.543,1.621,.362],.189,iron,.143)
    seat.rod([s*.557,1.619,.373],[s*.597,1.072,.084],.136,plate,.097)
    seat.oval([s*.559,1.663,.391],[.163,.186,.116],gold)
    seat.oval([s*.559,1.671,.422],[.147,.157,.123],iron)
    seat.oval([s*.601,1.058,.182],[.132,.114,.213],raven,-.19)
    seat.line(gold,.023,[s*.506,1.258,.197],[s*.595,.972,.224],[s*.763,1.036,.201],[s*.62,1.383,.245])
    coattail(seat,s)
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
function limb(front:boolean,mount:Mount){
  const f=new Kit()
  const beast=mount!=='horse'
  const fur=mount==='wolf'?0x506681:0x462839
  f.oval([0,-.112,-.048],[.216,.327,.289],beast?fur:front?flank:bay)
  f.rod([0,0,0],[0,-thigh,0],.167,beast?fur:flank,.092)
  f.oval([0,-thigh,0],[.115,.118,.11],iron)
  f.rod([0,-.373,0],[0,-.581,0],.138,iron,.113)
  f.rod([0,-.464,0],[0,-.492,0],.144,gold,.138)
  const mat=beast?(mount==='wolf'?coat:basalt):surface
  const upper=f.mesh('upper',mat)
  const g=new Kit()
  g.rod([0,0,0],[0,-.536,0],beast?.128:.087,beast?fur:flank,beast?.103:.057)
  g.rod([0,-.066,0],[0,-.183,0],.1,plate,.096)
  g.rod([0,-.148,0],[0,-.17,0],.106,gold)
  g.oval([0,-.523,0],[.086,.1,.078],hair)
  const paw=new Kit()
  if(beast){
    g.rod([0,-.465,0],[0,-shin+.047,.068],.116,fur,.153)
    paw.oval([0,0,.093],[.196,.122,.247],fur)
    for(const x of [-.126,0,.126]){
      paw.oval([x,0,.231],[.083,.113,.116],fur)
      carve(paw,[x,.017,.274],[x,.026,.453],[x,-.09,.447],.064,brass,steel,.84,.98,4,5)
    }
  }else{
    g.rod([0,-.49,0],[0,-shin,.037],.067,bay,.089)
    g.rod([0,-shin+.048,.027],[0,-shin-hoof,.034],.112,hair,.145,8)
    g.rod([0,-shin-.045,.028],[0,-shin-.083,.032],.145,brass,.151,8)
  }
  const lower=g.mesh('lower',mat)
  lower.position.y=-thigh
  if(beast){
    const pad=paw.mesh('paw',mat)
    pad.position.y=-shin
    lower.add(pad)
  }
  upper.add(lower)
  return upper
}

const prototypes=new Map<Mount,T.Group>()
export function rider(mount:Mount='horse'):T.Group{
  let prototype=prototypes.get(mount)
  if(!prototype){
    const f=new Kit(),glow=new Kit(),upper=new Kit(),lit=new Kit()
    let head:T.Mesh|undefined
    if(mount==='horse'){
      warhorse(f,glow)
    }else{
      const muzzle=new Kit(),jaw=new Kit(),demon=mount==='hellbeast'
      packBeast(f,muzzle,glow,jaw,demon)
      head=muzzle.mesh('poll',demon?basalt:coat)
      head.position.set(0,1.74,1.08)
      const offset=head.position.clone().negate()
      head.geometry.translate(offset.x,offset.y,offset.z)
      const teeth=jaw.mesh('jaw',demon?basalt:coat)
      teeth.geometry.translate(0,-1.5,-1.56)
      teeth.position.set(0,1.5,1.56).add(offset)
      const sparks=glow.mesh('embers',eyes)
      sparks.position.copy(offset)
      head.add(teeth,sparks)
      // The rider echoes its mount with either a split ice wing or a curved
      // basalt shoulder guard. Both are baked into the torso and visor.
      for(const s of [-1,1]){
        for(let j=0;j<3;j++){
          const x=.49+j*.066,y=2.61-j*.137
          carve(upper,[s*x,y,.149],[s*(.831+.049*j),y+.179,.058],
            [s*(.97+.084*j),y+(demon?.487:.343)-.036*j,-.343],.12,
            demon?0x241729:0x264078,demon?0xd65023:0xe4f7ff,.43,.65,5,5)
          carve(lit,[s*x,y,.21],[s*(.861+.04*j),y+.212,.126],
            [s*(.963+.084*j),y+(demon?.479:.337)-.036*j,-.338],.022,
            demon?0xffdd61:0xbcfbff,demon?0xea3917:0x54d9ff,.71,.75,4,4)
        }
      }
    }
    // Weight pivots at the saddle. Stirrups and thighs stay on the mount.
    general(upper,lit,f)
    const torso=new T.Group()
    torso.name='balance'
    torso.position.set(0,1.91,-.11)
    for(const mesh of [upper.mesh('rider'),lit.mesh('visor',eyes)]){
      mesh.position.copy(torso.position).negate()
      torso.add(mesh)
    }
    prototype=new T.Group()
    prototypes.set(mount,prototype)
    const body=f.mesh(mount==='horse'?'steed':mount)
    body.add(torso,head??glow.mesh('embers',eyes))
    prototype.add(body)
    // Wolves and beasts use the same shoulder and hip profile. Share all
    // three joints across four legs, including the articulated paw.
    const fore=limb(true,mount)
    for(const front of [true,false]){
      const leg=front||mount!=='horse'?fore:limb(false,mount)
      for(const s of [-1,1]){
        const joint=leg.clone()
        joint.position.set(s*(mount==='horse'?.279:.379),1.311,front?.576:-.699)
        prototype.add(joint)
      }
    }
  }
  const model=prototype.clone()
  gait(model,0,false)
  return model
}

// The full joint hierarchy is only needed after disembarking. Bake one
// walking step from that same rig, shared by all mounted deck passengers.
let deckGeometry:T.BufferGeometry|undefined
export function deckRider(){
  if(!deckGeometry){
    const rig=rider()
    function sample(t:number){
      gait(rig,t/1.54,t>0)
      rig.updateMatrixWorld()
      const parts:T.BufferGeometry[]=[]
      rig.traverse(node=>{
        if(node instanceof T.Mesh)parts.push(node.geometry.clone().applyMatrix4(node.matrixWorld))
      })
      const shape=mergeGeometries(parts)
      for(const part of parts)part.dispose()
      return shape
    }
    const base=sample(0)
    base.morphAttributes.position=[]
    base.morphAttributes.normal=[]
    for(let i=1;i<6;i++){
      const step=sample(i/6)
      base.morphAttributes.position.push(step.attributes.position)
      base.morphAttributes.normal.push(step.attributes.normal)
      step.dispose()
    }
    deckGeometry=base
  }
  return new T.Mesh(deckGeometry,surface)
}

// Two-link IK. Each hoof plants during the rearward stroke then folds up and
// extends into the next stride. The leading and trailing pairs land in sequence.
const order=[0,.135,.478,.613]
export function gait(group:T.Group,age:number,moving:boolean,jumpVelocity?:number,landedAgo?:number):void{
  const body=group.children[0]
  const beast=body.name!=='steed'
  const phase=beast?age*(body.name==='wolf'?2.07:1.74):age*1.54+Math.max(0,age-8.25)*.66
  const wave=phase*Math.PI*2
  const fly=jumpVelocity!==undefined
  const load=landedAgo===undefined?0:Math.sin(Math.PI*T.MathUtils.smoothstep(landedAgo,0,.28))
  const bob=(moving?(beast?.094:.054)*Math.sin(wave):.019*Math.sin(age*3.2))-.165*load
  body.position.y=bob
  body.rotation.x=(moving?(beast?.073:.037)*Math.sin(wave-.735):.023*Math.sin(age*2.7))+.084*load
  // Fold the forelegs at takeoff and reach for the water as the mount drops.
  const extend=fly?T.MathUtils.smoothstep(-jumpVelocity,1,8):0
  if(fly)body.rotation.x=-.1+.24*extend
  const saddle=body.children[0]
  saddle.rotation.x=-.82*body.rotation.x+(fly?.22-.35*extend:moving?.104+.044*Math.sin(wave-.92):0)+.171*load
  saddle.rotation.z=moving?.039*Math.sin(wave-.51):0
  if(beast){
    const head=body.children[1]
    head.rotation.x=-.64*body.rotation.x+(moving?.076*Math.sin(wave+.52):.041*Math.sin(age*2.17))
    head.rotation.y=.062*Math.sin(age*2.9)
    head.children[0].rotation.x=moving?.023+.131*Math.sin(wave-.58):.12*Math.sin(age*3.39)
  }
  for(let i=0;i<4;i++){
    const leg=group.children[i+1]
    const u=(phase+order[i]-(beast&&i%2?.071:0))%1,front=i<2
    const plant=.31
    const step=Math.max(0,(u-plant)/(1-plant))
    const reach=fly?(front?.14+.33*extend:-.4):moving?(u<plant?.419-.838*u/plant:-.419*Math.cos(step*Math.PI)):0
    const lift=fly?(front?.54-.42*extend:.29):moving?Math.sin(step*Math.PI)*(front?.395:.305)*(1-load):0
    const y=leg.position.y=1.311+bob
    // The hoof rolls onto its edge at landing. Correct the IK target by the
    // changing sole height so the toe never disappears under the causeway.
    let drop=y-hoof-lift
    for(let j=beast?2:0;j<3;j++){
      const dist2=reach*reach+drop*drop
      const bend=Math.acos(T.MathUtils.clamp((dist2-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))*(front?1:-1)
      const tilt=Math.atan2(-reach,drop)-Math.atan2(shin*Math.sin(bend),thigh+shin*Math.cos(bend))
      if(j===2){
        leg.rotation.x=tilt
        const lower=leg.children[0]
        lower.rotation.x=bend
        // Keep the sole flat in stance. Roll the toes down only when the
        // foot has left the ground and the hock is folding back.
        if(beast)lower.children[0].rotation.x=-(tilt+bend)+lift*.91
      }else{
        const sin=Math.sin(tilt+bend)
        drop=y-lift-hoof*Math.cos(tilt+bend)-.034*sin-.145*Math.abs(sin)
      }
    }
  }
}
