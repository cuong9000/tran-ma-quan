import {longVuong} from './longvuong'
import {crossbow} from './crossbow'
import {rider} from './rider'
import {giantJoint} from './mountGiant'
import {junk} from './junk'
import * as T from 'three'
import {Forge,cache,plume,iron,edge,cloth,gold,brass,wood,black,cyan,ember,gilt,enamel,teak,type Point} from './meshForge'
import {celestialModel} from './skyModels'
import {abyssModel} from './abyssModels'
import {carve} from './beastCarving'
import {iris} from './p21ModelRelief'

function warrior(f:Forge,id:string){
  const archer=id==='archer'
  const mail=archer?0x153749:0x23273c,silk=archer?0x60245a:cloth
  f.rod([0,.72,0],[0,1.23,0],.423,silk,.284)
  f.rod([0,1.01,0],[0,1.738,0],.269,mail,.414,12)
  for(let j=0;j<4;j++){
    const h=1.08+.146*j,r=.31+.028*j
    f.rod([0,h,0],[0,h+.144,0],r,j%2?mail:iron,r-.014,10)
    f.rod([0,h,0],[0,h+.028,0],r+.004,j===0?gold:brass,r,10)
  }
  f.oval([0,1.797,0],[.376,.129,.35],silk)
  f.oval([0,2.052,0],[.262,.29,.253],black)
  f.rod([0,2.142,0],[0,2.427,0],archer?.566:.309,mail,.095,12)
  f.rod([0,2.129,0],[0,2.159,0],archer?.578:.319,gold,archer?.556:.306,12)
  carve(f,[0,2.404,0],[0,2.886,-.119],[-.329,2.503,-.59],.142,silk,0xdb4131,.64,.23,8)
  carve(f,[0,2.175,.321],[0,2.109,.354],[0,1.93,.292],.063,gold,brass,.56,.88)
  f.box([0,1.124,.326],[.141,.141,.055],gold,0,.785)
  for(const s of [-1,1]){
    f.rod([s*.392,1.683,0],[s*.582,1.194,.045],.164,iron,.111)
    f.rod([s*.582,1.194,.045],[s*.596,1.231,.351],.121,mail,.096)
    f.oval([s*.596,1.231,.351],[.114,.128,.118],black)
    for(let j=0;j<3;j++){
      const h=1.43+.113*j, x=s*(.492-.033*j)
      f.rod([x,h,0],[x,h+.164,0],.221,mail,.161)
      f.rod([x,h,0],[x,h+.024,0],.223,j===2?gold:brass,.219)
      carve(f,[x,h+.048,.04],[x+s*.202,h+.04,.083],[x+s*(.263+.043*j),h+.152+.048*j,-.023],
        .072,j===2?brass:iron,j===2?gilt:edge)
    }
    if(!archer)carve(f,[s*.17,2.146,.187],[s*.434,2.249,.126],[s*.436,2.57,-.14],.094,brass,gilt,.6,.97)
    carve(f,[s*.19,2.14,.164],[s*.319,2.01,.236],[s*.266,1.819,.19],.099,mail,edge)
    f.add(new T.SphereGeometry(1,7,4).scale(.091,.025,.051).rotateZ(s*.36).translate(s*.112,2.057,.231),ember)
    f.curve([[0,2.085,.301],[s*.17,2.149,.241],[s*.26,2.279,.12]],.022,gold,6)
    for(let i=0;i<3;i++){
      f.curve([[0,1.54-.119*i,.443-.02*i],[s*.202,1.638-.11*i,.356],[s*.327,1.694-.117*i,.203]],.024,i?brass:gilt,6)
      f.rod([s*.043,1.983-.044*i,.243],[s*.148,2.019-.044*i,.221],.018,edge,.013,4)
    }
    carve(f,[s*.135,1.14,.228],[s*.237,.75,.421],[s*.31,.563,.401],.217,iron,edge,.411,.74)
    carve(f,[s*.113,1.824,-.05],[s*.594,1.196,-.613],[s*.837,.531,-1.09],.471,silk,0x461329,.251,.46,8)
  }
  if(archer){
    for(const s of [-1,1]){
      const tip:Point=[.276+s*.24,1.23+s*.91,.27]
      const bend:Point=[.728+s*.21,1.23+s*.54,.58]
      f.curve([[.61,1.23,.39],bend,tip],.043,gold,9)
      f.rod(tip,[.276,1.23,.27],.008,gilt)
      carve(f,bend,[bend[0]+.171,bend[1]+s*.088,.524],[bend[0]+.168,bend[1]+s*.257,.41],.073,brass,gilt)
    }
  }else{
    f.rod([.464,.154,.237],[.735,2.29,.44],.037,brass)
    carve(f,[.735,2.29,.44],[.865,2.56,.47],[.81,2.915,.48],.159,edge,0xe4dfcf,.49,.23)
    f.rod([.734,2.21,.433],[.754,2.39,.441],.067,gold,.058)
    for(const s of [-1,1])
      carve(f,[.73,2.27,.427],[.791+s*.129,2.12,.24],[.79+s*.252,1.957,.05],.071,cloth,0xe82629)
    f.rod([-.58,1.27,.32],[-.58,1.27,.469],.484,brass,.482,16)
    f.rod([-.58,1.27,.465],[-.58,1.27,.55],.432,mail,.175,16)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,s=Math.sin(a),c=Math.cos(a)
      carve(f,[-.58+s*.149,1.27+c*.149,.562],[-.58+s*.242,1.27+c*.242,.58],
        [-.58+s*.419,1.27+c*.419,.49],.076,cloth,gold,.57,.41,4,4)
    }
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
    foot.oval([0,-.784,.079],[.137,.114,.226],black)
    foot.oval([0,-.847,.073],[.141,.048,.241],iron)
    carve(foot,[0,-.424,.183],[0,-.604,.169],[0,-.743,.223],.085,brass,gold)
    const leg=foot.finish(id+side)
    leg.name=side>0?'legR':'legL'
    leg.position.set(side*.193,.90,0)
    model.add(leg)
  }
}

function seaDrake(f:Forge){
  const scale=0x452554, mane=0x9d2f6f, eye=ember
  for(let i=0;i<=11;i++){
    const t=i/11, x=Math.sin(2*Math.PI*t)*.86, y=t*4.36, z=-Math.sin(Math.PI*t)*.88
    f.oval([x,y,z],[1.07-.37*t,.69,.96-.29*t],scale)
    f.oval([x,y,z+.45],[.7-.24*t,.44,.61-.24*t],0x9d6785)
    f.rod([x,y,z-.46],[x,y+.57,z-1.55],.24,mane,0)
    for(const s of [-1,1]){
      const side=x+s*(.86-.29*t)
      carve(f,[side,y,z+.21],[side+s*.42,y-.097,z+.31],[side+s*(.59-.25*t),y+.56,z-.24],.217,mane,0xffae76,.48,.86,4)
      carve(f,[x,y-.184,z+1.051-.23*t],[x+s*.51,y-.08,z+1.14-.22*t],[side,y+.157,z+.52],
        .091,0xde8b71,0x885765,.53,.39,4)
      for(let j=0;j<2;j++){
        const u=.41+j*.22
        carve(f,[x+s*u,y+.052,z+.633],[x+s*(u+.11),y+.042,z+.912-.22*t],
          [x+s*(u+.28),y-.247,z+.536],.168,scale,j?mane:0x95568a,.61,.53,4,4)
      }
    }
  }
  f.oval([0,4.56,.12],[1.27,.97,1.07],scale)
  f.oval([0,4.31,1.02],[.82,.46,.95],scale)
  f.oval([0,3.67,1.02],[.69,.21,.86],mane)
  f.oval([0,3.91,.94],[.7,.24,.68],black)
  for(const s of [-1,1]){
    carve(f,[s*.68,5,0],[s*1.89,5.981,-.26],[s*1.507,6.689,-.923],.293,brass,gilt,.91,.98,9)
    carve(f,[s*1.36,5.69,-.34],[s*.986,5.889,-.306],[s*.949,6.352,-.58],.173,brass,gilt,.89,.93)
    carve(f,[s*1.439,5.889,-.486],[s*1.854,5.897,-.549],[s*2.314,6.266,-.957],.137,brass,gilt)
    f.add(new T.SphereGeometry(1,11,7).scale(.413,.237,.141).rotateZ(s*.33).translate(s*.774,4.654,.993),black)
    f.add(new T.SphereGeometry(1,11,7).scale(.275,.129,.088).rotateZ(s*.33).translate(s*.757,4.66,1.115),eye)
    f.oval([s*.716,4.641,1.179],[.051,.11,.033],black)
    carve(f,[s*.356,4.691,1.169],[s*1.341,5.055,1.179],[s*1.614,5.374,.481],.169,mane,gold,.74)
    carve(f,[s*.422,4.393,1.192],[s*1.104,4.336,1.184],[s*1.562,4.859,.547],.112,scale,mane)
    carve(f,[s*.52,4.19,1.57],[s*.547,3.907,1.824],[s*.403,3.73,1.704],.112,0xd99666,0xffefcf,.87,.98)
    for(let j=0;j<4;j++)f.rod([s*(.093+.11*j),3.988,1.73],[s*(.117+.106*j),3.883,1.768],.049,gilt,.001,4)
    f.oval([s*.31,4.52,1.83],[.15,.09,.1],black)
    f.curve([[s*.46,4.35,1.7],[s*1.14,4.21,1.92],[s*1.99,3.82,1.61],[s*2.79,4.67,.97],[s*3.45,4.78,.36]],.054,mane)
    f.curve([[s*.42,4.25,1.66],[s*.94,3.97,1.8],[s*1.26,3.28,1.47],[s*2.09,3.04,.76]],.041,eye)
    for(let j=0;j<8;j++){
      const h=5.121-.214*j
      carve(f,[s*.78,h,.51],[s*1.851,h-.414,.236],[s*(2.472-j*.099),5.896-j*.46,-.469],.358,j%2?scale:mane,j%2?mane:0xec926f,.59,.38)
      carve(f,[s*.653,h,.649],[s*1.481,h-.279,.924],[s*(1.936-j*.042),5.61-j*.412,.037],.137,j%2?mane:scale,j%2?gold:mane)
    }
    f.oval([s*1.097,.131,-.711],[.885,.586,.723],scale)
    for(let j=0;j<6;j++){
      const x=s*(1.826+j*.238)
      carve(f,[s*1.116,.167,-.791],[x,1.83-.23*j,-.84],[x+s*.4,2.906-.469*j,-2.087],.642,
        j%2?scale:iron,j%2?mane:0xd88aad,.71,.41,7)
    }
    for(let j=0;j<3;j++)carve(f,[s*(.086+j*.164),3.678,1.439],[s*(.135+j*.187),3.346,1.711],
      [s*(.53+j*.224),2.847+j*.236,1.324],.173,mane,0xffc68c)
  }
  f.oval([0,5.06,.87],[.47,.54,.24],gold)
  f.oval([0,5.06,1.02],[.36,.43,.27],ember,2)
}

// A tapered, cambered flight feather. Keep a closed underside for views from
// the battlements and for ray hits while banking.

function hawk(id:string){
  const storm=id==='storm_hawk',f=new Forge(true)
  const base=storm?0x231459:0x490e26,cover=storm?0x5835aa:0xb32220
  const tip=storm?0xa282ff:0xff5920,fire=storm?cyan:ember
  f.oval([0,1.68,-.3],[.94,.97,1.87],base)
  f.oval([0,2.36,.86],[.75,.69,.88],iron)
  // Hooked bill, swept crest, golden brows and tucked talons.
  f.rod([0,2.4,1.51],[0,2.14,2.24],.38,gold,.13)
  f.rod([0,2.14,2.24],[0,1.87,2.15],.14,brass,0)
  for(const s of [-1,1]){
    f.oval([s*.39,2.5,1.54],[.19,.125,.12],fire)
    f.oval([s*.37,2.5,1.64],[.038,.096,.034],black)
    carve(f,[s*.08,2.47,1.78],[s*.681,2.756,1.467],[s*1.119,3.086,.61],.143,gold,gilt)
    for(let j=0;j<4;j++){
      const h=2.48-j*.172
      carve(f,[s*.27,h,1.445],[s*1.021,h+.153,1.36],[s*1.518,h+.512-.247*j,.24],.212,base,j%2?cover:tip)
      carve(f,[s*.36,2.63,1.02],[s*(.521+j*.181),2.92,1.17],
        [s*((storm?1.14:.618)+j*.279),(storm?3.88:3.256)-j*.352,-.93],.274,cover,j%2?tip:gold)
    }
    for(let j=0;j<3;j++){
      plume(f,[s*.43,2.49-j*.22,.99],[s*(1.41-j*.12),1.97-j*.33,-.65],.38,j===1?gold:cover)
      plume(f,[s*.23,1.64,-1],[s*(.32+j*.72),1.15+j*.24,-5.3+j*.88],.54,j===1?tip:cover)
    }
    f.rod([s*.46,1.17,-.13],[s*.74,.45,.32],.29,iron,.18)
    for(const toe of [-1,0,1]){
      const x=s*.74+toe*.155
      f.rod([s*.74,.45,.32],[x,.27,.88],.1,gold,.076)
      f.rod([x,.27,.88],[x,.04,1],.08,gilt,0)
    }
    f.rod([s*.9,1.97,1],[0,.55,1.02],.135,gold,.058)
  }
  f.oval([0,1.33,1.09],[.72,.72,.44],gold)
  f.oval([0,1.33,1.21],[.63,.63,.44],iron)
  // The exposed chest is its own raycast surface, independent of wing motion.
  const lens=new T.SphereGeometry(1,24,16).rotateX(Math.PI/2)
  f.add(lens,0xffcb2e,2)
  const tint=new T.Color()
  for(let j=0;j<lens.attributes.position.count;j++){
    const z=lens.attributes.position.getZ(j)
    tint.setHex(z>.96?0xfffce7:z>.88?0xffdc37:z>.62?0xff6c03:z>.35?0xffd542:0xa62d05)
    if(z>.96)tint.multiplyScalar(3)
    lens.attributes.color.setXYZ(j,tint.r,tint.g,tint.b)
  }
  lens.scale(.57,.57,.52)
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    f.rod([.65*Math.sin(a),1.33+.65*Math.cos(a),1.27],[.9*Math.sin(a),1.33+.9*Math.cos(a),1.24],.11,gilt,0)
  }
  const model=f.finish(id)
  const core=model.getObjectByName('weak')!
  core.position.set(0,1.33,1.45)
  core.visible=false
  const arm=new Forge(true),hand=new Forge(true)
  arm.rod([0,0,0],[2.2,.34,.27],.48,base,.33)
  arm.rod([0,.04,.31],[2.25,.4,.53],.16,gold,.065)
  for(let j=0;j<4;j++){
    const x=.34+j*.49,y=.13*x,z=.12*x
    arm.rod([x,y,z],[x+.34,y+.07,z+.05],.48-.034*j,storm?edge:cover,.41-.032*j)
    arm.rod([x,y,z],[x+.07,y+.01,z+.01],.49-.034*j,gilt,.46-.032*j)
  }
  for(let j=0;j<6;j++){
    const t=j/5
    plume(arm,[2*t,.26*t,.18],[.86+2.32*t,-.6+.68*t,-2.8+.78*t],.49,j%2?base:cover)
    plume(arm,[2*t,.34*t,.32],[.65+2.15*t,-.37+.36*t,-1.33],.41,j%2?cover:tip)
  }
  hand.rod([0,0,0],[2.76,.63,-.65],.33,cover,.03)
  for(let j=0;j<8;j++){
    const t=j/7,x=3.7-2.4*t,y=1.1-1.86*t,z=-.75-2.7*t
    plume(hand,[.17,.04,-t], [x,y,z],.46,j%2?cover:base)
    plume(hand,[.12,0,-t],[x*.76,y*.76,z*.74],.37,j%2?tip:cover)
    if(j%2===0)hand.rod([.18,-.05,-t],[x*.95,y*.95-.06,z*.95],.056,fire,0)
  }
  hand.rod([0,.04,.22],[2.96,.79,-.69],.125,gilt,0)
  for(let i=0;i<8;i++){
    const y=1.08-i*.33,x=3.856-i*.427
    carve(hand,[.027,.01,.133],[x*.69,y*.27-.33,-.179],[x,y,-1.094-i*.347],.412,base,i%2?cover:tip,.61,.19)
    carve(hand,[0,0,.277],[x*.52,y*.31-.092,.172],[x*.698,y*.659,-.42-i*.149],.224,cover,i%2?tip:gilt,.39,.33)
  }
  if(storm)for(let i=0;i<3;i++)carve(hand,[i*.51,0,0],[i*.639+.49,.68,.104],[i*.68+.994,1.58-i*.185,-.625],.231,brass,gilt)
  const wing=arm.finish(id+'-arm'),wrist=hand.finish(id+'-wrist')
  wrist.name='wrist'
  wrist.position.set(2.18,.34,.27)
  wing.add(wrist)
  for(const side of [-1,1]){
    const joint=wing.clone()
    joint.name='wing'+side
    joint.position.set(side*.65,1.97,-.12)
    joint.scale.x=side
    model.add(joint)
  }
  if(storm)model.scale.setScalar(1.16)
  return model
}

// Iron-bound cart with two independent axles and a suspended tiger-head ram.
// The gold core shares the ram's transform, including its recoil.
function siegeEngine(id:string){
  const king=id==='mountain_king'
  const f=new Forge(),wheel=new Forge(),head=new Forge()
  const lacquer=king?0x422158:0x8d221e,plate=king?0x293344:0x423440
  f.box([0,1.08,0],[3.62,.45,5.38],wood)
  f.box([0,1.3,0],[3.82,.13,5.55],brass)
  for(const z of [-1.7,1.7])f.rod([-2.17,.93,z],[2.17,.93,z],.18,iron)
  for(const side of [-1,1]){
    const x=side*1.53
    f.box([x,2.44,0],[.34,2.38,5.07],plate)
    for(let i=-2;i<=2;i++){
      const z=i*1.13
      f.box([x*1.12,2.3,z],[.17,1.68,1.05],lacquer)
      f.box([x*1.19,2.6,z],[.12,.57,.57],gold,Math.PI/4)
      f.rod([x*1.17,2.6,z],[x*1.57,2.6,z],.21,iron,.012)
    }
    for(const z of [-2.56,0,2.56]){
      f.rod([x,1.34,z],[x,3.88,z],.23,wood)
      for(const y of [1.55,2.05,3.26,3.7])f.rod([x,y,z],[x,y+.16,z],.26,gold)
    }
    f.box([x,2.53,2.77],[.35,1.59,.15],lacquer)
    for(const y of [1.42,2.5,3.45])f.rod([x,y,2.75],[x,y,3.43],.24,brass,.01)
    // Swept roof, bronze roof spines and flared gable tips.
    f.box([side*.98,4.02,0],[2.27,.26,5.95],0x213548,0,-side*.34)
    for(let k=-7;k<=7;k++){
      const z=k*.41
      f.rod([0,4.5,z],[side*2.1,3.76,z],.089,edge)
    }
    for(const z of [-3,3]){
      f.curve([[0,4.45,z],[side*1.96,3.75,z],[side*2.5,4.19,z]],.127,gold)
      f.rod([side*2.4,4.08,z],[side*2.68,4.52,z],.145,gilt,.01)
    }
    if(king){
      f.rod([x,3.7,-1.67],[x,6.48,-1.67],.09,gold)
      f.box([x*1.33,5.45,-1.67],[1,1.7,.08],cloth,0,side*.11)
      f.box([x*1.33,5.5,-1.59],[.57,.57,.08],gold,0,.785)
      f.box([x*1.33,5.5,-1.51],[.34,.34,.08],lacquer,0,.785)
      f.rod([x,6.48,-1.67],[x,7.17,-1.67],.21,gilt,0)
    }
  }
  f.rod([0,4.52,-3.2],[0,4.52,3.2],.16,gold)
  if(king)for(const side of [-1,1]){
    f.curve([[0,4.26,2.65],[side*1.14,4.84,2.64],[side*1.41,5.45,2.57]],.17,gold)
    f.rod([side*1.39,5.33,2.57],[side*1.42,6.4,2.36],.19,gilt,0)
    f.rod([side*.58,4.6,2.63],[side*.73,5.76,2.7],.23,brass,0)
  }
  const model=f.finish(id)
  for(const side of [-1,1]){
    const x=side*2.02
    wheel.rod([x-.24,0,0],[x+.24,0,0],.93,iron,.93,18)
    wheel.rod([x-.26,0,0],[x+.26,0,0],.78,wood,.78,18)
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5
      wheel.rod([x*1.13,0,0],[x*1.13,.81*Math.sin(a),.81*Math.cos(a)],.067,brass)
    }
    wheel.rod([x,0,0],[x*1.25,0,0],.35,gold,.18)
  }
  const axle=wheel.finish(id+'-axle')
  for(const z of [-1.7,1.7]){
    const part=axle.clone()
    part.name='axle'+Math.sign(z)
    part.position.set(0,.93,z)
    model.add(part)
  }
  head.rod([0,0,-2.55],[0,0,3.14],.68,wood,.78,14)
  for(const z of [-1.8,0,1.8,2.8])head.rod([0,0,z],[0,0,z+.23],.85,brass,.85,14)
  head.oval([0,0,3.25],[1.28,1.16,.91],plate)
  for(const s of [-1,1]){
    carve(head,[s*.71,.581,3.637],[s*1.296,1.196,3.61],[s*1.297,1.886,3.793],.352,brass,gilt,.72,.93)
    head.add(new T.SphereGeometry(1,12,6).scale(.367,.195,.14).rotateZ(s*.42).translate(s*.635,.398,4.031),black)
    head.add(new T.SphereGeometry(1,12,6).scale(.227,.121,.095).rotateZ(s*.42).translate(s*.618,.386,4.148),ember)
    head.oval([s*.568,.373,4.23],[.045,.097,.026],black)
    // Bristled bronze jowls and a stepped cheek guard on the sliding ram.
    for(let i=0;i<(king?4:2);i++){
      const y=.16-.156*i
      carve(head,[s*.584,y,4.188],[s*(1.184+i*.111),y-.27,4.29],
        [s*(1.458+i*.126),y+.397-i*.194,3.972],.111,brass,gilt,.78,.51,5,5)
      carve(head,[s*.62,y-.048,4.225],[s*1.185,y-.399,4.257],
        [s*(1.49+i*.14),y-.051-i*.242,3.78],.088,plate,lacquer,.66,.65,4,4)
    }
    if(king){
      carve(head,[s*.94,1.196,3.924],[s*1.08,1.74,3.683],[s*.752,2.054,3.701],.134,brass,gilt)
      carve(head,[s*.49,1.254,3.913],[s*.866,1.15,4.13],[s*.949,.671,4.221],.128,plate,gold)
      carve(head,[s*.205,.116,4.251],[s*.493,.351,4.477],[s*.751,.294,4.325],.087,brass,gilt)
    }
    carve(head,[s*.111,.423,4.201],[s*.876,.87,4.288],[s*1.494,1.165,3.782],.225,brass,gilt)
    carve(head,[s*.41,.23,4.216],[s*.93,.017,4.081],[s*1.387,.781,3.743],.127,plate,gold)
    carve(head,[s*.816,.084,4.01],[s*.927,-1.167,4.614],[s*.547,-1.486,4.284],.184,brass,gilt,.92,.99)
    for(let i=0;i<5;i++){
      const h=.643-i*.322
      carve(head,[s*.858,h,3.761],[s*1.449,h-.586,3.877],[s*1.719,h+.146-i*.102,3.215],
        .314,i%2?plate:lacquer,i%2?brass:gold,.62,.43)
    }
    for(let i=0;i<5;i++)head.oval([s*(.704+.141*i),.578-i*.253,3.962-.098*i],[.063,.063,.063],gold)
    carve(head,[0,.589,4.198],[s*.069,1.297,4.054],[s*.701,1.542,3.621],.158,brass,gilt)
  }
  head.oval([0,-.3,4.05],[.73,.68,.32],gold)
  head.oval([0,-.3,4.17],[.62,.57,.36],black)
  iris(head,[0,-.3,4.47],.461,.172,'onyx')
  head.oval([0,-.3,4.46],[.55,.53,.42],0xff8a05,2)
  head.oval([0,-.3,4.68],[.36,.36,.28],0xfff574,2)
  const ram=head.finish(id+'-head')
  ram.name='ram'
  ram.position.y=2.55
  model.add(ram)
  if(king)model.scale.setScalar(1.55)
  return model
}

// The horde shares geometry. Separate pivots let the shoulders, hips
// and long hooked forelimbs move without a skeleton per creature.
export function crawlerParts(distant=false){
  const f=new Forge(),eyes=new Forge(),arm=new Forge(),leg=new Forge()
  const slate=0x524459,hide=0x22182e,bone=0xffddba,scales=0x76374b
  const lump=(part:Forge,p:Point,r:Point,c:number)=>part.add(new T.SphereGeometry(1,distant?5:7,distant?3:4).scale(...r).translate(...p),c)
  // A four-sided ridge needs only 18 triangles. The whole horde can have
  // hooked claws and dipped horn tips without separate per-instance decals.
  const hook=(part:Forge,a:Point,b:Point,c:Point,r:number,start:number,end:number)=>
    carve(part,a,b,c,r,start,end,.74,.92,2,4)
  if(!distant){
    // Nested scapular plates follow the rib cage. Dark undercuts, polished
    // edging and asymmetric keratin barbs read in the overhead gate view.
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const z=.31-.3*j,w=.52-.064*j
        hook(f,[s*.11,1.39-j*.061,z],[s*w,1.33-j*.065,z-.18],
          [s*(w+.29),.85-j*.06,z-.21],.192,j===0?0x955749:0x512b45,0xc98955)
        hook(f,[s*.09,1.43-j*.061,z+.018],[s*w,1.44-j*.065,z-.13],
          [s*(w+.24),1.01-j*.06,z-.17],.042,0xdeb27e,0xb96742)
      }
      hook(f,[s*.079,1.31,.58],[s*.26,1.34,.92],[s*.032,.97,1.158],.103,0x7c4954,0xf1b16b)
      hook(f,[s*.24,.65,1.091],[s*.379,.58,1.18],[s*.46,.76,1.27],.077,0x70273a,0xffe0aa)
      hook(f,[s*.44,.81,.75],[s*.73,.91,.49],[s*.808,.52,.29],.127,0x3a2533,0x963d41)
    }
    for(let i=0;i<3;i++){
      const x=.43-i*.038,y=-.27-.144*i,z=.295+i*.124
      hook(arm,[x-.084,y,z],[x+.184,y+.061,z],[x+.16,y-.16,z+.247],.12,0x945039,0xedbb76)
    }
    lump(leg,[.29,-.15,-.29],[.227,.244,.32],0x65293b)
  }
  lump(f,[0,.73,-.23],[.61,.59,.96],hide)
  lump(f,[0,.92,.16],[.7,.54,.57],slate)
  for(let i=0;i<4;i++){
    const z=.13-i*.31,y=1.25-i*.094
    hook(f,[0,y,z],[0,y+.45,z-.12],[0,y+.52-i*.047,z-.48],.21,scales,0xe17561)
  }
  // Broad skull, swept horns, glowing slanted eyes and a split lower jaw.
  lump(f,[0,.85,.64],[.5,.46,.53],hide)
  lump(f,[0,.6,.93],[.4,.28,.27],0x170b1b)
  hook(f,[0,.64,.99],[0,.31,1.16],[0,.32,1.33],.214,scales,0xe89c83)
  for(const side of [-1,1]){
    const s=side
    carve(f,[s*.27,1,.59],[s*.87,1.27,.62],[s*.67,1.68,.26],.205,scales,bone,.79,.98,distant?2:4,distant?4:5)
    hook(f,[s*.017,.92,1.11],[s*.31,1.16,1.08],[s*.62,1.22,.64],.114,scales,0xcc7e6d)
    if(!distant)hook(f,[s*.29,.78,.94],[s*.61,.74,.98],[s*.72,.56,.69],.147,slate,0xb37b79)
    // Outward facing facets avoid spending closed cylinders on eye slits
    // that can be just a couple of pixels across in the back ranks.
    eyes.add(new T.SphereGeometry(1,4,2).scale(.208,.063,.054)
      .rotateZ(s*.46).rotateY(s*.41).translate(s*.216,.926,1.065),0xffffff)
    hook(f,[s*.26,.802,1.07],[s*.32,.55,1.33],[s*.18,.335,1.29],.122,0xd38465,bone)
    if(!distant)hook(f,[s*.115,.764,1.166],[s*.154,.627,1.22],[s*.08,.581,1.23],.064,bone,bone)
    for(let j=0;j<(distant?1:3);j++){
      hook(f,[s*.367,.96,.35-j*.35],[s*.81,1.18,.39-j*.35],[s*(.98-.08*j),1.26-j*.06,-.12-j*.35],.214,slate,0xa07782)
    }
  }
  eyes.add(new T.SphereGeometry(1,3,2).scale(.047,.157,.035).rotateX(-.65).translate(0,1.099,1.002),0xffffff)
  arm.rod([0,0,0],[.46,-.18,.21],.214,scales,.169,6)
  arm.rod([.46,-.18,.21],[.32,-.85,.76],.183,slate,.137,6)
  hook(arm,[.39,-.31,.28],[.65,-.16,.28],[.74,.14,.04],.143,scales,bone)
  lump(arm,[.32,-.86,.78],[.229,.134,.21],hide)
  for(const dx of distant?[0]:[-.14,0,.14])hook(arm,[.32+dx,-.84,.88],[.34+dx*1.27,-.76,1.18],[.21+dx*1.23,-.98,1.21],distant?.16:.087,0xb96852,bone)
  leg.rod([0,0,0],[.32,-.09,-.43],.216,slate,.134,5)
  leg.rod([.32,-.09,-.43],[.37,-.64,-.14],.143,hide,.106,5)
  leg.rod([.37,-.64,-.14],[.41,-.68,.22],.117,scales,.025,4)
  return [f,eyes,arm,leg].map((part,i)=>part.finish((distant?'far-crawler':'crawler')+i).children[0] as T.Mesh)
}

function catapult(){
  const f=new Forge(),w=new Forge(),lever=new Forge()
  const oak=0x82432a,pale=0xbb6b31
  for(const s of [-1,1]){
    const x=s*2
    f.box([x,1.56,0],[.58,.61,8.2],oak)
    f.box([x,1.9,0],[.57,.086,8.2],pale)
    for(const z of [-3.62,-.4,3.62]){
      f.box([x,1.6,z],[.66,.83,.58],iron)
      f.rod([x,1.6,z],[x+s*.4,1.6,z],.16,gold)
    }
    for(const z of [-2.8,2.8]){
      f.rod([x,1.8,z],[x,4.82,0],.34,oak,.31,6)
      f.rod([x,1.85,z],[x,2.32,z*.84],.39,edge,.39,6)
      f.rod([x,4.1,z*.24],[x,4.55,z*.08],.39,iron,.39,6)
      f.rod([0,1.28,z],[s*2.89,1.28,z],.25,iron)
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      w.rod([s*2.55,0,0],[s*2.55,1.1*Math.sin(a),1.1*Math.cos(a)],.081,pale)
    }
    for(const [radius,tube,color] of [[1.09,.18,iron],[.97,.11,pale],[.39,.084,gold]]){
      w.add(new T.TorusGeometry(radius,tube,6,22).rotateY(Math.PI/2).translate(s*2.55,0,0),color)
    }
    w.rod([x,0,0],[s*2.86,0,0],.48,oak,.32,12)
    w.rod([s*2.8,0,0],[s*3,0,0],.28,brass,.23)
    f.rod([x,1.8,3.6],[x,3.2,3.6],.13,iron)
    f.rod([x,3.2,3.6],[x,3.81,3.6],.23,gold,0)
    f.box([x,2.5,3.55],[.9,1.6,.08],cloth)
    f.box([x,2.5,3.62],[.57,.57,.06],gold,0,.785)
  }
  for(const z of [-3.68,0,3.68])f.box([0,1.5,z],[4.5,.5,.51],oak)
  for(const [y,z] of [[4.8,0],[2.31,2.43]]){
    f.rod([-2.6,y,z],[2.6,y,z],.35,wood,.35,14)
    for(let i=-9;i<=9;i++)f.rod([i*.15,y,z],[i*.15+.138,y,z],.46,i%2?brass:pale,.46,12)
  }
  lever.box([0,1.7,0],[.68,6.66,.63],oak)
  for(const y of [-1.42,0,1.1,3.65,4.47])lever.box([0,y,0],[.77,.32,.71],iron)
  lever.rod([0,4.49,0],[0,5.22,0],.39,oak,1.36,16)
  lever.rod([0,5.12,0],[0,5.32,0],1.34,brass,1.4,16)
  lever.rod([0,5.3,0],[0,5.42,0],1.4,iron,1.42,16)
  const group=f.finish('catapult')
  const axle=w.finish('wheel')
  for(const s of [-1,1]){
    const pair=axle.clone()
    pair.name='axle'+s;pair.position.set(0,1.28,2.8*s);group.add(pair)
  }
  const arm=lever.finish('sling')
  arm.name='sling';arm.position.y=4.8
  const stone=new T.Mesh(new T.DodecahedronGeometry(.87,1),new T.MeshStandardMaterial({color:0x4a3936,flatShading:true}))
  stone.name='load';stone.position.y=6
  arm.add(stone);group.add(arm)
  return group
}

function bullDemon(){
  const chest=new Forge(),hide=0x462c36,mane=0x201520,armor=0x353045,trim=0xe79b38
  let f=chest
  // Hunched torso and overlapping bronze lamellar plates.
  f.oval([0,5.88,-.38],[2.72,2.62,1.85],hide)
  f.oval([0,4.1,0],[1.85,1.53,1.43],iron)
  for(let j=0;j<4;j++){
    const y=3.1+j*.54,r=1.88+.12*j
    f.rod([0,y,0],[0,y+.57,0],r,j===1?cloth:armor,r-.16,14)
    f.rod([0,y,0],[0,y+.095,0],r+.03,brass,r+.03,14)
  }
  f.oval([0,6.18,.19],[2.73,1.58,1.83],armor)
  for(const s of [-1,1]){
    f.curve([[0,4.58,2],[s*1.54,5.24,1.85],[s*2.4,6.5,1.22]],.17,trim)
    f.curve([[0,4.18,1.9],[s*1.45,4.85,1.81],[s*2.52,6.13,1.21]],.094,brass)
    f.oval([s*2.7,6.8,0],[1.48,1.28,1.67],armor)
    // Sloped scale plates, each with a warm worn lip. Keep the inward
    // edge beyond the diamond on the chest at every attack angle.
    for(let i=0;i<3;i++){
      const h=6.94-.345*i
      carve(f,[s*2.19,h,1.516],[s*3.213,h-.39,2.044],
        [s*4.28,h+.246,1.108],.388,0x232039,0x637491,.39,.68,7,6)
      carve(f,[s*2.162,h-.128,1.59],[s*3.218,h-.68,2.192],
        [s*4.296,h+.241,1.121],.096,brass,gilt,.77,.92,7,5)
    }
    for(let i=0;i<4;i++){
      const x=s*(1.75+.54*i)
      carve(f,[x,7.58,.38],[x+.34*s,8.16,-.41],
        [x+s*(1.09-.127*i),9.377-.45*i,-1.39],.54,0x251827,0xa22e2a,.49,.88)
    }
    for(let i=0;i<3;i++){
      const x=s*(1.97+i*.69)
      f.curve([[x,6.28,1.51],[x,7.48,1.23],[x,7.98,0],[x,7.35,-1.39]],.145,i===1?brass:trim)
      carve(f,[x,7.73,.04],[x+s*.217,8.432,.216],[x+s*.81,8.937,.161],.282,brass,trim,.73,.9)
      for(let j=0;j<3;j++)f.oval([x,6.269+.349*j,1.617-.067*j],[.071,.071,.071],gold)
    }
    f.rod([s*.96,6.9,-.69],[s*2.35,2.14,-2.34],.72,cloth,.14)
    for(let j=0;j<4;j++){
      const x=s*(.71+j*.384)
      carve(f,[x,4.133,1.861-j*.205],[x*1.072,2.878,2.167-j*.198],[x*1.24,1.711+j*.23,1.821-j*.224],
        .378,j%2?cloth:armor,j%2?0x451a37:brass,.49,.71)
      carve(f,[s*3.29,6.721-j*.345,.957],[s*4.045,6.556-j*.347,1.578],
        [s*4.614,7.416-j*.443,1.057],.389,j%2?armor:brass,j%2?edge:gold)
    }
  }
  // Bull muzzle, ring, brows, luminous eyes and swept ivory horns.
  f=new Forge()
  f.oval([0,7.99,1],[1.68,1.79,1.37],mane)
  f.oval([0,7.99,1.87],[1.19,1.29,1.06],hide)
  f.oval([0,7.27,2.66],[.98,.6,.6],0x674244)
  // Retain a dark muzzle between the plated mandibles and braided beard.
  for(const s of [-1,1]){
    carve(f,[s*1.107,7.311,2.49],[s*1.555,7.874,2.283],[s*1.804,8.451,1.693],.244,armor,brass)
    carve(f,[s*1.092,7.118,2.422],[s*1.291,7.341,2.948],[s*1.249,7.969,2.879],.193,0xa67050,gilt,.88,.91)
    for(let j=0;j<4;j++){
      const y=7.89-.216*j
      carve(f,[s*.99,y,2.185],[s*1.63,y-.089,2.282],[s*(1.99-.079*j),y-.173,1.817],
        .163,j%2?mane:hide,j%2?brass:0x9b5447,.85,.93,4,5)
    }
  }
  f.add(new T.TorusGeometry(.355,.082,6,18).translate(0,6.89,3.13),gold)
  f.rod([0,8.95,2.58],[0,8.1,2.94],.43,brass,.05,5)
  for(const s of [-1,1]){
    f.oval([s*.39,7.33,3.21],[.2,.125,.093],black)
    f.add(new T.SphereGeometry(1,12,7).scale(.481,.24,.14).rotateZ(s*.435).translate(s*.586,8.079,2.767),black)
    f.add(new T.SphereGeometry(1,12,7).scale(.273,.105,.077).rotateZ(s*.435).translate(s*.57,8.04,2.877),ember)
    f.oval([s*.519,8.038,2.949],[.067,.082,.022],0xfff1ac,1)
    carve(f,[s*.117,8.073,2.939],[s*.952,8.582,2.954],[s*1.453,8.849,2.26],.316,armor,edge,.72,.32)
    carve(f,[s*.17,8.178,3.015],[s*.952,8.721,3.025],[s*1.519,8.985,2.383],.088,brass,gilt)
    carve(f,[s*.8,7.1,2.93],[s*1.021,7.37,3.212],[s*.886,7.786,3.067],.162,brass,gilt,.91,.99)
    carve(f,[s*.432,7.863,2.822],[s*1.224,7.689,2.859],[s*1.429,8.326,1.984],.189,hide,mane)
    for(let j=0;j<8;j++){
      const h=8.577-j*.249
      carve(f,[s*.867,h,1.918],[s*1.817,h-.525,2.436],[s*(2.09-j*.108),h+.177-j*.173,1.397],
        .416,j%2?mane:hide,j%2?hide:0x8f5347,.81,.56)
      carve(f,[s*(.091+j*.069),8.314+j*.122,2.674],[s*(.259+j*.117),9.221+j*.057,2.383],
        [s*(.341+j*.246),10.257-j*.231,1.192],.327,j%2?mane:hide,0x864240)
    }
    for(let j=0;j<3;j++){
      const x=s*(.36+.136*j)
      carve(f,[x,7.11,2.743],[x*1.211,6.827,2.943],[x*1.424,6.422-j*.121,2.419],.174,mane,hide)
    }
    const path:Point[]=[[s*.98,8.64,1.29],[s*1.69,8.75,1.48],[s*2.32,9.09,1.55],[s*2.72,9.65,1.61],[s*2.78,10.24,1.85],[s*2.59,10.93,2.13]]
    const r=[.72,.61,.48,.35,.19,.01]
    for(let i=0;i<5;i++)f.rod(path[i],path[i+1],r[i],i?gilt:brass,r[i+1],12)
    for(let i=0;i<3;i++){
      const end=new T.Vector3(...path[i+1])
      const band=new T.Vector3(...path[i]).lerp(end,.78)
      f.rod(band.toArray(),end.toArray(),r[i+1]+.079,i===2?brass:armor,r[i+1]+.05,12)
    }
    // Tapered ridges on the keratin and hanging red tassels mark head turns.
    for(let i=0;i<4;i++){
      const a=new T.Vector3(...path[3]),b=new T.Vector3(...path[4])
      const t=i*.213,radius=.37-.161*t
      f.rod(a.clone().lerp(b,t).toArray(),a.lerp(b,t+.079).toArray(),radius,brass,radius-.014,9)
    }
    const hook=s*2.105
    f.add(new T.TorusGeometry(.243,.057,5,12).translate(hook,8.432,1.71),gilt,3)
    for(let i=-1;i<2;i++){
      carve(f,[hook,8.26,1.71],[hook+.152*s*i,7.923,1.91],
        [hook+.18*s*i,7.496+.107*Math.abs(i),1.924],.092,cloth,0xff5949,.65,.88,5,4)
    }
    for(let i=0;i<6;i++){
      const x=s*(.18+.131*i)
      carve(f,[x,7.91,2.852-.042*i],[x*1.214,7.818,2.98-.053*i],
        [x*1.444,7.464+.045*i,2.664-.031*i],.092,0x231420,0xae6862,.56,.82,4,4)
    }
  }
  const skull=f.finish()
  f=chest
  f.box([0,5.72,2.11],[1.91,1.91,.32],brass,0,.785)
  f.box([0,5.72,2.31],[1.64,1.64,.25],black,0,.785)
  for(const s of [-1,1])for(const h of [-1,1]){
    carve(f,[s*.928,5.72,2.515],[s*.788,5.72+h*.596,2.677],[0,5.72+h*1.119,2.467],.136,brass,gilt)
  }
  f.add(new T.OctahedronGeometry(1).scale(1.08,1.14,.65).translate(0,5.72,2.61),0xff9308,2)
  f.add(new T.OctahedronGeometry(1).scale(.58,.64,.36).translate(0,5.72,3.12),0xfff999,2)
  const group=f.finish('bull_demon')
  giantJoint(group,skull,'bull-poll',0,7.6,.68)
  let hoof:T.Group|undefined
  for(const s of [-1,1]){
    if(!hoof){
      const leg=new Forge()
      leg.rod([0,0,0],[0,-1.55,.34],.92,hide,.71)
      leg.rod([0,-1.3,.32],[0,-3.22,0],.71,iron,.51)
      for(const y of [-1.45,-2.12,-2.83])leg.rod([0,y,.2],[0,y-.18,.2],.76,brass,.74)
      leg.oval([0,-3.23,.29],[.84,.48,1.13],black)
      for(const t of [-1,1])leg.oval([t*.376,-3.31,.643],[.423,.389,1.016],0x221622)
      carve(leg,[0,-1.383,1.057],[0,-2.132,1.057],[0,-2.955,.773],.422,armor,brass,.43,.43)
      hoof=leg.finish()
    }
    const limb=hoof.clone()
    limb.name='hoof'+s;limb.position.set(s*1.29,3.69,0);group.add(limb)
    const upper=new Forge(),arm=new Forge()
    upper.rod([0,0,0],[s*.75,-1.73,.31],.92,hide,.73)
    upper.oval([s*.63,-1.274,.393],[.861,.975,.824],hide)
    carve(upper,[s*.39,-.316,.67],[s*.843,-.484,1.65],[s*.966,-1.741,.956],
      .512,0x513346,0x8f5b52,.68,.92)
    arm.rod([s*.75,-1.73,.31],[s*.94,-3.05,1.5],.86,armor,.64)
    for(let j=0;j<3;j++){
      const y=-1.74-.54*j,z=.41+.48*j
      arm.rod([s*.8,y,z],[s*.8,y-.16,z+.16],.91-j*.06,trim,.9-j*.06)
    }
    arm.oval([s*.93,-3.45,1.89],[.83,.84,.87],hide)
    for(let j=0;j<4;j++){
      const x=s*(.48+.3*j)
      arm.oval([x,-3.83,2.49],[.18,.44,.26],hide)
      carve(arm,[x,-3.859,2.611],[x,-4.122,2.932],[x,-4.343,2.416],.163,brass,gilt,.82,.92,5,5)
    }
    if(s===1){
      arm.rod([.88,-3.7,-.75],[1.28,-2.96,6],.21,brass)
      arm.rod([1.13,-3.2,4],[1.3,-2.89,6.64],.76,iron,1,10)
      arm.rod([1.306,-2.88,6.641],[1.316,-2.862,6.842],.853,brass,.627,10)
      arm.rod([1.316,-2.862,6.842],[1.32,-2.849,6.921],.527,iron,.421,10)
      arm.add(new T.OctahedronGeometry(.331).translate(1.321,-2.831,6.911),ember)
      for(let j=0;j<3;j++){
        const z=4.1+1.12*j,y=-3.2+.14*j
        arm.rod([1.2,y,z],[1.2,y,z+.22],.9+j*.08,gold,.92+j*.08,10)
        for(let k=0;k<7;k++){
          const x=Math.cos(k*.9),h=Math.sin(k*.9)
          arm.rod([1.2+x*.85,y+h*.85,z+.1],[1.2+x*1.48,y+h*1.48,z+.1],.24,brass,.008)
        }
      }
    }
    const hand=upper.finish()
    giantJoint(hand,arm.finish(),'elbow',s*.75,-1.73,.31)
    hand.name='arm'+s;hand.position.set(s*2.76,6.4,0);group.add(hand)
  }
  return group
}

// A hot core held between two bronze bands, visible even without bloom.
function navalShell(){
  const f=new Forge()
  const core=new T.SphereGeometry(.89,20,14)
  f.add(core,0xff4717,1)
  const colors=core.getAttribute('color'),pos=core.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const fire=.5+.5*Math.sin(14*y+2*Math.sin(8*x+4*z)+3*x-5*z)
    const heat=fire*fire
    colors.setXYZ(i,.68+1.6*heat,.019+.83*heat,.009+.15*heat)
  }
  for(const tilt of [-.79,.79]){
    f.add(new T.TorusGeometry(.87,.106,6,28).rotateX(tilt),0x391524)
    for(const s of [-1,1])f.add(new T.TorusGeometry(.954,.026,5,28).translate(0,0,s*.067).rotateX(tilt),gilt)
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const x=Math.cos(a),y=Math.sin(a)
    f.rod([x*.69,y*.69,0],[x*1.13,y*1.13,0],.21,brass,.018,5)
    f.oval([x*.93,y*.93,0],[.076,.076,.076],0xffe8a2,1)
  }
  for(const s of [-1,1]){
    f.oval([0,0,.8*s],[.398,.398,.13],brass)
    f.box([0,0,.92*s],[.41,.41,.05],gold,0,.785)
    f.box([0,0,.956*s],[.244,.244,.04],0xfff3a3,0,.785)
  }
  return f.finish('naval_shell')
}

function firestone(){
  const f=new Forge()
  // Split the crust into irregular plates around an unbroken hot interior.
  // The same displacement at shared corners keeps the cracks narrow.
  const shell=new T.IcosahedronGeometry(1,2)
  const pos=shell.getAttribute('position')
  const centre=new T.Vector3(),p=new T.Vector3()
  const rgb=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const rock=new T.Color()
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i)
    const {x,y,z}=p
    const d=.933+.042*Math.sin(11*x+4*z)*Math.cos(7*y+5*z)+.024*Math.sin(14*z-6*y)
    p.multiplyScalar(d)
    pos.setXYZ(i,p.x,p.y,p.z)
  }
  for(let i=0;i<pos.count;i+=3){
    centre.set(0,0,0)
    for(let j=i;j<i+3;j++)centre.add(p.fromBufferAttribute(pos,j))
    centre.multiplyScalar(1/3)
    const gap=.018+.116*(.5+.5*Math.sin(i*3.77))
    rock.setHex(i%5===0?0x932716:i%7===0?0x61322f:0x361e2b)
    for(let j=i;j<i+3;j++){
      p.fromBufferAttribute(pos,j).lerp(centre,gap)
      pos.setXYZ(j,p.x,p.y,p.z)
      const heat=(1-p.length())*2.1
      rgb.setXYZ(j,rock.r+heat,rock.g+heat*.07,rock.b)
    }
  }
  shell.computeVertexNormals()
  shell.setIndex(Array.from({length:pos.count},(_,i)=>i))
  f.add(shell,0x49232a)
  shell.setAttribute('color',rgb)
  f.oval([0,0,0],[.86,.86,.86],0xff961d,1)
  return f.finish('firestone')
}

function bloom(){
  const f=new Forge(),stem=0x1c5745
  f.curve([[0,0,0],[-.39,.97,-.2],[.3,1.94,-.33],[0,3.1,0]],.36,stem)
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,x=Math.cos(a),z=Math.sin(a)
    carve(f,[0,.8,0],[x*.389,.041,z*.389],[x*1.83,.07,z*1.83],.243,stem,0x14505b,.75,.93)
    carve(f,[0,.69,0],[x*1.043,1.321,z*.639],[x*1.775,1.671+.421*Math.cos(a*3),z*1.174],.315,stem,0xb1ed69,.46,.16)
  }
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9,x=Math.cos(a),y=Math.sin(a),r=i%2?1.39:1.11
    const z=i%2?-.13:.3
    const twist=i%2?.12:-.16
    carve(f,[x*.491,3.1+y*.491,.427],[x*r-y*twist,3.1+y*r+x*twist,z+1.326],
      [x*(r+1.14)+y*twist,3.1+y*(r+1.14)-x*twist,z-.21],.577,i%2?0x781652:0xc22054,i%2?0xca368b:0xffad5a,.46,.35,8)
    carve(f,[x*.781,3.1+y*.781,.588],[x*r,3.1+y*r,z+1.527],[2.143*x,3.1+y*2.143,z+.039],
      .062,i%2?0xc0338a:0xffa146,0xffdebc,.87,.47)
    f.oval([x*1.04,3.1+y*1.04,1.289],[.073,.073,.068],0xffcc82,1)
  }
  f.oval([0,3.1,.61],[.97,.97,.64],0x400e35)
  iris(f,[0,3.1,1.183],.623,.234,'jade')
  core(f,3.1,1.42,.85)
  return f.finish('venom_bloom')
}

function core(f:Forge,y:number,z:number,r:number){
  f.add(new T.TorusGeometry(r,.081*r,6,32).translate(0,y,z),0xffbc1d,2)
  f.oval([0,y,z],[r*.83,r*.83,r*.65],0xffab09,2)
  f.oval([0,y,z+r*.39],[r*.51,r*.51,r*.42],0xfff8a3,2)
}

// Each antler, mask and collar shares the torso mesh. Arms swing at the shoulders.
function treeSpirit(id:string){
  const boss=id==='grove_lord',shade=id==='shade'
  const f=new Forge(!boss),bark=shade?0x29163b:0x462431,leaf=shade?0x7036ad:0x136456
  const bone=boss?0xffcc90:shade?0xb6a6ed:0xeacab1,glow=shade?0xff48ed:0x82ff65
  const sap=shade?0xd77dfe:0x80d765,wood=shade?0x5b355c:0x995d43
  const dark=0x150f23
  f.rod([0,.7,0],[0,1.8,0],.24,bark,.55)
  f.oval([0,1.57,0],[.69,.55,.42],bark)
  // The slant of the grain continues down the torso and flares into roots.
  const roots=boss?17:10
  for(let i=0;i<roots;i++){
    const a=i*2*Math.PI/roots,reach=.73+.21*Math.sin(3.2*i)
    const x=Math.sin(a),z=Math.cos(a)
    const top:Point=[Math.sin(a+.54)*.45,1.63,Math.cos(a+.54)*.39]
    const bend:Point=[Math.sin(a-.38)*.47,.39+.19*Math.sin(i*2.48),Math.cos(a-.38)*.49]
    const foot:Point=[x*reach,.04,z*reach]
    carve(f,top,bend,foot,.226,i%2?bark:dark,wood,.89,.81,boss?8:5)
    carve(f,[bend[0],bend[1]+.065,bend[2]],[x*reach,.035,z*reach],
      [Math.sin(a+.27)*(reach+.37),.005,Math.cos(a+.27)*(reach+.37)],.128,bark,leaf,.72,.93,4)
    if(boss)f.curve([top,[bend[0]*.9,.79,bend[2]*.91],foot],.022,wood,9)
  }
  // Horned mask and inset eyes.
  f.oval([0,2.16,.16],[.53,.59,.41],dark)
  carve(f,[0,2.61,.37],[0,2.07,.53],[0,1.85,.636],.463,wood,bone,.66,1,6,8)
  for(const s of [-1,1]){
    f.add(new T.SphereGeometry(1,9,5).scale(.218,.108,.067).rotateZ(s*.38).translate(s*.209,2.25,.69),dark)
    f.add(new T.SphereGeometry(1,9,5).scale(.123,.047,.048).rotateZ(s*.38).translate(s*.202,2.25,.753),glow,1)
    // Deep-set eyes retain a slit and catchlight on the larger forest masks.
    f.add(new T.SphereGeometry(1,6,4).scale(.021,.047,.021).translate(s*.202,2.25,.795),dark)
    f.add(new T.SphereGeometry(1,5,3).scale(.018,.018,.017).translate(s*.182,2.271,.806),0xd4ffe1,1)
    carve(f,[s*.044,2.29,.739],[s*.32,2.43,.77],[s*.571,2.71,.46],.093,bone,wood)
    carve(f,[s*.35,2.27,.646],[s*.282,2.03,.671],[s*.073,1.89,.673],.089,wood,bone)
    carve(f,[s*.115,2.07,.625],[s*.1,1.92,.77],[s*.062,1.8,.68],.063,bone,bone,.73,.99)
    carve(f,[s*.097,2.003,.412],[s*.415,2.278,.685],[s*.673,2.39,.395],.117,bark,wood)
    carve(f,[s*.229,2.43,.269],[s*.877,2.807,.025],[s*.62,3.32,.19],.21,bark,bone,.83,.92,9)
    carve(f,[s*.574,2.765,.115],[s*.947,2.782,.049],[s*1.154,3.11,-.095],.105,wood,bone,.87,.93)
    carve(f,[s*.598,2.788,.206],[s*.437,3.034,.273],[s*.383,3.271,.163],.082,wood,bone)
    const layers=boss?8:5
    for(let i=0;i<layers;i++){
      const u=i/(layers-1),z=.13+.16*u
      carve(f,[s*.31,1.68,.188],[s*(.74+u*.33),2.08-.48*u,z],
        [s*(.66+.78*u),2.67-u*.95,-.236],.216,i%2?bark:leaf,i%2?wood:sap,.52,.19)
      carve(f,[s*.31,1.89,.371],[s*.63,1.65-.33*u,.53],
        [s*(.97-.47*u),1.49-.54*u,.181],.135,leaf,i%2?leaf:sap,.43,.21)
    }
    if(boss){
      // Corkscrew vines, gilded bark ridges and hanging seed pods.
      for(let j=0;j<5;j++){
        const x=.09+j*.078
        carve(f,[s*x,1.148,.458],[s*(x+.112),.81,.579],[s*(x-.119),.25+j*.051,.844],.078,bark,wood,.76,.8,5,5)
        carve(f,[s*x,1.091,.498],[s*(x+.117),.848,.615],[s*(x-.065),.496+j*.047,.716],.019,leaf,sap,.7,.6,4,4)
      }
      // Broad lower leaves frame the heart without covering the golden hit surface.
      for(let j=0;j<5;j++){
        const y=1.643-.148*j
        carve(f,[s*.323,y,.395],[s*.647,y-.094,.738],[s*(.878-.123*j),y-.35,.509],
          .134,j%2?leaf:bark,j%2?sap:wood,.58,.81)
        carve(f,[s*.391,y,.466],[s*.617,y-.141,.734],[s*(.878-.123*j),y-.35,.53],
          .033,wood,sap,.46,.81,4,5)
      }
      carve(f,[s*.81,2.868,.051],[s*1.31,3.14,.06],[s*1.19,3.49,.02],.104,bark,bone,.86)
      f.curve([[s*.258,2.42,.42],[s*.638,2.737,.24],[s*.708,2.947,.057],[s*.617,3.05,.185],[s*.665,3.192,.199]],.025,gold)
      f.curve([[s*.318,2.151,.67],[s*.48,2.41,.535],[s*.57,2.408,.491],[s*.691,2.668,.365]],.023,gold)
      for(let i=0;i<11;i++){
        const x=s*(.676+.058*i),y=2.812+.044*i
        const v=i%2?.18:-.081
        carve(f,[x,y,0],[x+s*.152,y+.14,.21],[x+s*.302,y+v,.195],.092,leaf,sap,.45,.11)
        if(i%2===0)f.oval([x,y,.172],[.034,.034,.034],glow,1)
      }
      for(let i=0;i<3;i++){
        const x=s*(.762+.128*i),y=2.817+.041*i,h=y-.286-.169*i
        f.curve([[x,y,.031],[x+s*.052,y-.12,.132],[x,h,.175]],.012,gold,6)
        f.oval([x,h,.175],[.041,.072,.041],glow,1)
        carve(f,[x,h-.045,.175],[x-s*.056,h-.174,.205],[x+s*.037,h-.23,.182],.044,leaf,sap)
      }
      for(let j=0;j<4;j++)carve(f,[s*(.44-.066*j),2.077,.48],[s*(.64-.095*j),1.78,.653],
        [s*(.39-.043*j),1.59+.052*j,.57],.101,j%2?bark:leaf,j%2?wood:sap)
    }
  }
  carve(f,[0,2.3,.768],[0,2.544,.751],[0,2.917,.486],.135,boss?gold:leaf,bone,.61,.46)
  f.oval([0,2.52,.775],[.056,.129,.067],glow,1)
  if(boss){
    f.oval([0,1.51,.49],[.435,.445,.164],dark)
    f.add(new T.TorusGeometry(.39,.034,6,24).translate(0,1.51,.58),gold)
    iris(f,[0,1.51,.632],.298,.155,'jade')
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,x=Math.sin(a),y=Math.cos(a)
      carve(f,[x*.332,1.51+y*.332,.632],[x*.411+y*.052,1.51+y*.411-x*.052,.744],
        [x*.474,1.51+y*.474,.52],.061,i%2?leaf:wood,i%2?sap:bone,.64,.76,5,5)
    }
    core(f,1.51,.72,.41)
  }
  const model=f.finish(id)
  for(const s of [-1,1]){
    const arm=new Forge(!boss)
    arm.oval([0,0,0],[.31,.3,.28],bark)
    arm.rod([0,0,0],[s*.33,-.53,-.08],.21,bark,.165)
    arm.rod([s*.33,-.53,-.08],[s*.27,-.84,.45],.24,bark,.138)
    for(let j=0;j<(boss?7:4);j++){
      const y=.17-j*.066
      carve(arm,[0,y,.138],[s*.315,y+.047,.216],[s*(.414+j*.045),y+.31-j*.047,-.109],
        .153,j%2?bark:leaf,j%2?wood:sap)
    }
    if(boss)for(let k=-2;k<=2;k++){
      const x=s*(.33+.092*k)
      arm.curve([[x,-.41,.008],[x+.062,-.548,.19],[x-.032,-.631,.317],[x-.04,-.812,.49]],.036,k%2?wood:leaf,8)
    }
    for(let i=-1;i<=1;i++){
      const x=s*(.24+.126*i)
      arm.rod([x,-.77,.42],[x*1.23,-1.09,.57],.09,bark,.066)
      carve(arm,[x*1.23,-1.09,.57],[x*1.23,-1.32,.67],[x,-1.23,.86],.078,wood,bone,.81,.93)
    }
    const hand=arm.finish(id+'-arm'+s)
    hand.name='arm'+s
    hand.position.set(s*.68,1.71,0)
    model.add(hand)
  }
  model.scale.setScalar(boss?3.63:shade?1.18:1)
  return model
}

export function enemyModel(id:string):T.Group {
  if(id==='hai_long_vuong')return longVuong()
  if(id==='cavalry')return rider()
  if(id==='wolf'||id==='hellbeast')return rider(id)
  if(id==='light_warship'||id==='transport_ship')return junk(id==='transport_ship')
  let model=cache.get(id)
  if(id==='dread_rider')return abyssModel(id)
  if(id==='abyss_ward'||id==='dread_guard'||id==='demon_emperor'||id==='blood_marshal')return (model??abyssModel(id)).clone()
  if(id==='cloud_fox'||id==='sword_circle'||id==='sky_blade'||id==='sky_phoenix')return (model??celestialModel(id)).clone()
  if(id==='venom_bloom')return (model??bloom()).clone()
  if(id==='grove_lord'||id==='shade'||id==='thorn_imp')return (model??treeSpirit(id)).clone()
  if(id==='catapult')return (model??catapult()).clone()
  if(id==='bull_demon')return (model??bullDemon()).clone()
  if(id==='firestone')return (model??firestone()).clone()
  if(id==='naval_shell')return (model??navalShell()).clone()
  if(id==='siege_ram'||id==='mountain_king')return (model??siegeEngine(id)).clone()
  if(id==='blood_hawk'||id==='storm_hawk')return (model??hawk(id)).clone()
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
  const radial=(a:number,r:number,z:number):Point=>[r*Math.sin(a),-.295+r*Math.cos(a),z]
  barrel(-.28,.85,.161,iron,.118)
  barrel(-.30,.15,.163,black,.157)
  for(const z of [-.46,-.62,-.86,-1.06]){
    barrel(z,.06,.178,brass)
    barrel(z,.012,.181,gold,.185)
    barrel(z-.047,.012,.185,gilt,.181)
    barrel(z-.015,.028,.18,black)
    // Two interlocking flame cuts and a rivet per section of the bronze hoop.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      f.rod(radial(a,.18,z-.029),radial(a,.188,z-.029),.01,gold,.007,6)
      f.curve([radial(a+.058,.182,z-.04),radial(a+.17,.183,z-.018),
       radial(a+.31,.183,z-.04),radial(a+.45,.182,z-.019)],.0036,gold,8)
    }
  }
  // Openwork cage over a hot ceramic core. The glowing surfaces stay in the
  // original energy batch so they dim and refill together during recoil.
  barrel(-.683,.17,.147,ember)
  barrel(-.746,.039,.149,ember)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    f.rod(radial(a,.15,-.66),radial(a,.15,-.88),.018,brass)
    f.rod(radial(a,.166,-.682),radial(a,.166,-.86),.006,gilt)
    f.rod(radial(a,.15,-.89),radial(a,.15,-1.07),.016,iron)
    f.rod(radial(a+.262,.145,-.704),radial(a+.262,.145,-.834),.012,ember,.003,5)
    f.oval(radial(a+.262,.154,-.771),[.011,.011,.023],0xffd17a,1)
    f.curve([radial(a,.166,-.976),radial(a+.262,.166,-.921),radial(a+.524,.166,-.976)],.005,gold,8)
    f.oval(radial(a+.262,.163,-.964),[.009,.009,.022],ember)
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const z=-.51-.1*i
      f.rod([s*.146,-.237,z],[s*(.211+.017*i),-.166,z+.094],.044,black,.003,5)
      f.rod([s*.15,-.204,z],[s*(.211+.017*i),-.166,z+.094],.01,gilt,.001,5)
    }
    f.curve([[s*.09,-.201,-.38],[s*.181,-.187,-.559],[s*.207,-.207,-.812],[s*.242,-.18,-.97]],.013,brass)
    f.rod([s*.138,-.254,-.5],[s*.242,-.18,-.97],.032,gold,.012)
    f.rod([s*.242,-.18,-.97],[s*.203,-.104,-1.2],.032,brass,0)
    f.oval([s*.242,-.18,-.97],[.032,.032,.05],ember)
    f.oval([s*.243,-.168,-.931],[.014,.015,.013],0xffd782,1)
  }
}

// Recurved limbs with gold edge binding and dragon-head nocks. The arrow
// passes by the right edge of the grip, leaving the whole sight line clear.
export const bowTip=(side:number)=>new T.Vector3(-.184-.348*side,-.202+.446*side,-.66)
export const nock=new T.Vector3(-.134,-.158,-.375)
export const arrowTip=new T.Vector3(-.163,-.137,-1.19)
const ivory=0xf8dfad,boneShadow=0xa4744c,amethyst=0x543481,violet=0xbb86ff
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
    f.curve(path,.034,ivory,32)
    for(const k of [-1,1]){
      f.curve(path.map(([x,y,z])=>[x+k*.022,y+k*.019,z+.017]),.0066,gold,29)
      f.curve(path.map(([x,y,z])=>[x+k*.012,y+k*.011,z+.03]),.0031,brass,26)
    }
    // Overlapping ivory scutes run astride the violet crystal channel.
    for(let j=0;j<8;j++){
      const t=.19+.091*j
      for(const side of [-1,1]){
        f.rod(at(t,side*.027,.006),at(t+.106,side*.021,.018),.019,boneShadow,.003,6)
        f.rod(at(t,side*.027,.011),at(t+.1,side*.021,.025),.017,ivory,.002,6)
      }
      f.curve([at(t,-.017,.033),at(t+.077,0,.04),at(t,.017,.033)],.0038,gold,7)
      f.rod(at(t+.015,0,.035),at(t+.066,0,.041),.011,amethyst,.002,6)
      f.oval(at(t+.032,0,.044),[.006,.006,.004],violet,1)
    }
    for(const t of [.17,.225,.55,.91]){
      f.rod(at(t-.026),at(t+.026),.043,brass,.046,16)
      f.rod(at(t-.015),at(t+.01),.045,gold,.047,16)
      f.oval(at(t,0,.044),[.017,.014,.008],gold)
      f.oval(at(t,0,.051),[.01,.008,.006],violet,1)
    }
    for(let i=0;i<3;i++){
      const t=.24+i*.09
      f.curve([at(t,-.018),at(t+.1,-.067),at(t+.24,-.107)],.007,gold,12)
      f.rod(at(t+.096,-.066),at(t+.28,-.111),.013,ivory,.0005)
      const end=at(t+.246,-.097,.016)
      f.rod(at(t+.104,-.064,.003),end,.014,amethyst,.001,5)
      f.oval(at(t+.135,-.073,.015),[.009,.013,.006],violet,1)
    }
    // Sculpted end cap, swept horns and a small luminous eye.
    f.oval(edge(0,0,0),[.055,.037,.034],ivory)
    f.oval(edge(.039,-.008,.015),[.046,.022,.021],ivory)
    f.curve([edge(-.058,-.045,.014),edge(-.036,.018,.022),edge(.012,.028,.02),edge(.07,-.005,.019)],.009,gilt)
    for(const k of [-1,1]){
      f.rod(edge(-.023,.012,.018*k),edge(-.063,.05,.032*k),.017,gold,.009)
      f.rod(edge(-.063,.05,.032*k),edge(-.124,.057,.057*k),.01,gilt,.0001)
    }
    f.oval(edge(.008,.003,.033),[.016,.01,.007],amethyst)
    f.oval(edge(.009,.004,.04),[.01,.006,.004],violet,1)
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
   f.rod(along(.02,0,k*.021),along(.15,0,k*.007),.006,ivory,.002)
   f.rod(along(.82,0,k*.034),along(.99,0,k*.001),.0075,gold,0)
   f.rod(along(.85,.004,k*.02),along(.96,.004,0),.009,amethyst,0,5)
   f.oval(along(.862,.01,k*.017),[.005,.004,.018],violet,1)
 }
 f.rod(along(.87),along(1),.021,amethyst,0,5)
 f.rod(along(.87,.019),along(.99,.001),.004,gilt,0)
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
