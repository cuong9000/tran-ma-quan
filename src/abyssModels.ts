import * as T from 'three'
import {Forge,black,brass,gold,gilt,ember,type Point} from './meshForge'
import {blade,loft,stone} from './demonForge'
import {iris} from './p21ModelRelief'
import {gait,rider} from './rider'
import type {Enemy} from './game'
import {abyss} from './balance.json'

const obsidian=0x241d34,iron=0x30354e,edge=0x949eb8,wine=0x721330,red=0xc11a33
const violet=0xad54ff,ice=0xffd6ff
const ring=(f:Forge,p:Point,r:number,w:number,c:number,layer=0,steps=32)=>
 f.add(new T.TorusGeometry(r,w,5,steps).translate(...p),c,layer)

// The gold sun and its rays form one independently raycastable target.
function lens(f:Forge,y:number,z:number,r:number){
 const tint=[0xf7800d,0xffb511,0xffec69,0xfffbc4]
 for(let i=0;i<4;i++){
  const a=r*(1-.206*i)
  stone(f,[0,y,z+r*.155*i],a,a,.34*r,tint[i],2,12)
 }
 ring(f,[0,y,z],1.16*r,r*.045,0xffdd48,2)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=r*Math.sin(a),v=r*Math.cos(a)
  blade(f,0xffec7a,.014,[[.84*x,y+.84*v,z+.2*r,.08*r],[x*1.23,y+v*1.23,z,.001]],2)
 }
}

function ward(){
 const f=new Forge(),orbit=new Forge()
 // Suspended bronze mirror held by eight rotating, talisman-shaped blades.
 stone(f,[0,0,0],1.88,1.88,.91,obsidian,0,16)
 ring(f,[0,0,.44],1.72,.16,gold)
 ring(f,[0,0,.61],1.79,.05,gilt)
 ring(f,[0,0,.71],1.46,.107,violet,1,8)
 ring(f,[0,0,.78],1.31,.037,ice,1)
 for(const s of [-1,1]){
  blade(f,gold,.28,[[-1.52,0,.83,.008],[-.83,s*.52,.9,.19],[0,s*.74,.91,.12],[.78,s*.63,.9,.19],[1.52,0,.83,.008]])
  blade(f,violet,.26,[[-1.27,0,1.04,.004],[0,s*.37,1.1,.39],[1.27,0,1.04,.004]],1)
 }
 stone(f,[0,0,1.19],.46,1.12,.29,black)
 stone(f,[0,0,1.45],.132,.78,.081,ice,1)
 lens(f,0,1.65,1.08)
 ring(orbit,[0,0,0],2.49,.032,violet,1,8)
 ring(orbit,[0,0,0],2.61,.053,brass,0,8)
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4,s=Math.sin(angle),c=Math.cos(angle)
  const p=(u:number,v:number,z:number):Point=>[u*s+v*c,u*c-v*s,z]
  blade(orbit,iron,.24,[[...p(1.74,-.16,.19),.16],[...p(2.22,0,.18),.47],[...p(2.86,.23,.06),.22],[...p(3.5,.03,-.18),.003]])
  blade(orbit,gold,.14,[[...p(1.68,-.11,.25),.064],[...p(2.26,0,.39),.19],[...p(2.94,.18,.21),.049],[...p(3.5,.03,-.15),.003]])
  stone(orbit,p(2.22,0,.53),.142,.142,.067,violet,1)
  for(let j=0;j<3;j++){
   const a=angle+Math.PI/8,x=Math.sin(a),y=Math.cos(a),r=1.89+j*.155
   orbit.rod([r*x-.25*y,r*y+.25*x,.14],[r*x+.25*y,r*y-.25*x,.14],.037,j===1?gilt:violet,.037,4)
  }
 }
 const model=f.finish('abyss_ward'),wheel=orbit.finish('ward-wheel')
 wheel.name='wheel'
 model.add(wheel)
 return model
}

function face(f:Forge,boss:boolean,emperor:boolean,plate:number,trim:number){
 // Full iron mask with a split jaw and a pair of recurve horns.
 loft(f,obsidian,[[0,2.284,.245,.09,.12],[0,2.438,.21,.241,.243],[0,2.65,.15,.305,.282],[0,2.823,.123,.19,.175]])
 loft(f,plate,[[0,2.614,.15,.325,.357],[0,2.749,.133,.321,.31],[0,2.913,.071,.184,.172],[0,3.02,.046,.04,.071]])
 blade(f,trim,.055,[[0,2.458,.53,.009],[0,2.709,.541,.078],[0,2.958,.313,.057],[0,boss?3.366:3.194,.106,.001]])
 stone(f,[0,2.73,.592],.053,.102,.043,ember)
 for(const s of [-1,1]){
  blade(f,ember,.026,[[s*.029,2.535,.556,.002],[s*.136,2.555,.541,.046],[s*.286,2.616,.478,.002]],1)
  blade(f,trim,.039,[[s*.03,2.572,.547,.015],[s*.176,2.646,.48,.038],[s*.394,2.702,.312,.019],[s*.523,2.835,.243,.002]])
  blade(f,iron,.069,[[s*.063,2.49,.471,.026],[s*.222,2.48,.427,.079],[s*.376,2.544,.306,.041],[s*.469,2.681,.211,.002]])
  blade(f,gilt,.025,[[s*.119,2.333,.464,.029],[s*.154,2.42,.517,.027],[s*.137,2.489,.528,.001]])
  blade(f,trim,.038,[[s*.028,2.279,.445,.004],[s*.079,2.377,.463,.028],[s*.17,2.452,.474,.014],[s*.34,2.49,.417,.001]])
  blade(f,trim,.086,[[s*.2,2.68,.189,.105],[s*.432,2.808,.186,.09],[s*.54,2.973,.13,.058],[s*(boss?.702:.497),boss?3.355:3.153,.15,.002]])
  if(!boss)continue
  stone(f,[s*.136,2.555,.57],.021,.036,.012,0xffe989,1)
  blade(f,iron,.023,[[s*.008,2.409,.51,.015],[s*.049,2.46,.512,.023],[s*.057,2.529,.517,.004]])
  blade(f,wine,.015,[[s*.023,2.47,.519,.001],[s*.127,2.493,.492,.019],[s*.205,2.494,.456,.004]])
  blade(f,obsidian,.04,[[s*.26,2.648,.264,.056],[s*.438,2.806,.279,.047],[s*.543,2.976,.185,.036],[s*.664,3.281,.16,.002]])
  blade(f,brass,.039,[[s*.042,2.669,.523,.022],[s*.186,2.783,.426,.048],[s*.27,3.107,.19,.001]])
  blade(f,emperor?gold:red,.05,[[s*.093,2.823,.464,.039],[s*.211,3.047,.28,.074],[s*.212,3.342,.074,.044],[s*.38,3.493,-.112,.001]])
  blade(f,gilt,.018,[[s*.028,2.32,.452,.012],[s*.062,2.385,.491,.014],[s*.044,2.428,.514,.001]])
  for(let i=0;i<4;i++){
   const y=2.642-.104*i,x=.41+.045*i
   blade(f,plate,.064,[[s*.236,y,.21,.048],[s*x,y-.06,.151,.083],[s*(x+.18),y-.18,-.098,.001]])
   blade(f,trim,.018,[[s*.245,y+.035,.245,.014],[s*x,y-.019,.227,.017],[s*(x+.159),y-.16,-.05,.001]])
  }
 }
}

// The wings have a load bearing spar, two rows of overlapping vanes,
// and a trailing silk lining rather than a row of identical spikes.
function wing(id:string,s:number){
 const f=new Forge()
 blade(f,brass,.095,[[0,0,0,.104],[s*.819,.544,-.11,.137],[s*1.534,1.259,-.163,.078],[s*1.616,1.848,-.17,.001]])
 for(let i=0;i<9;i++){
  const u=i/8,x=1.385-.934*u,y=1.136-.981*u
  const tipX=2.804-.86*u-1.066*u*u,tipY=1.511-3.33*u
  for(let j=0;j<2;j++){
   const span=1-j*.417,z=-.45+u*.35+j*.25
   const tx=s*(x+(tipX-x)*span),ty=y+(tipY-y)*span
   const bx=s*x,by=y+j*.154,mx=bx+.549*(tx-bx),my=by+.359*(ty-by)+.13
   blade(f,j?iron:i%3?obsidian:wine,.084,[[bx,by,z,.106],[mx,my,z-.14,.231-j*.05],[tx,ty,z-.36,.002]])
   blade(f,j?gold:brass,.014,[[bx,by,z+.09,.025],[mx,my,z-.045,.016],[tx,ty,z-.352,.001]])
   if(!j&&i%2===0)blade(f,ember,.013,[[mx,my-.06,z-.064,.012],[tx,ty,z-.355,.001]],1)
  }
 }
 const part=f.finish(id+'-wing'+s)
 part.position.set(s*.394,1.941,-.457)
 part.name='wing'+s
 return part
}

function drapery(id:string,s:number,trim:number){
 const f=new Forge()
 for(let i=0;i<7;i++){
  const t=i/6,x=.075+t*.52,z=.05-.178*Math.cos(t*Math.PI*3),hem=-2.085+.382*t*t
  blade(f,i%2?wine:0x961336,.108,[[s*x,0,0,.107],[s*x*1.44,-.682,z-.176,.169],[s*x*2.37,hem+.285,z-.483,.233],[s*x*2.444,hem,z-.662,.129]])
  blade(f,i===0||i===6?trim:red,.011,[[s*x,.034,.116,.014],[s*x*1.44,-.675,z-.05,.013],[s*x*2.37,hem+.255,z-.352,.018],[s*x*2.444,hem,z-.549,.004]])
 }
 const part=f.finish(id+'-robe'+s)
 part.position.set(s*.25,2.15,-.264)
 part.name='robe'+s
 return part
}

function torso(f:Forge,boss:boolean,plate:number,trim:number){
 loft(f,black,[[0,1.11,0,.316,.248],[0,1.462,0,.373,.272],[0,1.945,0,.579,.338],[0,2.239,0,.532,.315],[0,2.384,0,.205,.18]])
 loft(f,wine,[[0,.521,-.074,.634,.289],[0,1.252,0,.423,.327],[0,1.514,0,.328,.286]])
 for(let i=0;i<5;i++){
  const y=1.312+i*.14,w=.387+i*.046
  loft(f,i===0?trim:plate,[[0,y,0,w,.333],[0,y+.052,0,w+.024,.372],[0,y+.17,0,w+.015,.336]])
 }
 for(const s of [-1,1]){
  // Overlapping tassets, with narrow raised lips and brass fasteners.
  for(let i=0;i<5;i++){
   const x=.208+.039*i,y=1.259-i*.119
   blade(f,plate,.048,[[s*.088,y,.411,.078],[s*x,y-.026,.381,.121],[s*(x+.262),y+.019,.25,.09],[s*(x+.323),y+.108,.025,.012]])
   blade(f,trim,.014,[[s*.087,y-.085,.444,.008],[s*x,y-.129,.42,.014],[s*(x+.261),y-.056,.286,.011],[s*(x+.334),y+.084,.061,.002]])
   if(boss)stone(f,[s*x,y,.453],.02,.022,.013,gilt)
  }
  for(let i=0;i<4;i++){
   const y=1.429+i*.179
   blade(f,plate,.073,[[s*.059,y,.47,.11],[s*.373,y+.081,.374,.14],[s*.649,y+.163,.282,.087],[s*.733,y+.258,.179,.003]])
   blade(f,i===3?gilt:trim,.019,[[s*.093,y-.094,.524,.021],[s*.373,y-.032,.434,.022],[s*.643,y+.094,.362,.012],[s*.741,y+.249,.233,.001]])
   if(boss){
    for(let k=0;k<3;k++)stone(f,[s*(.427+.071*k),y+.043+.032*k,.455-.023*k],.021,.022,.013,gilt)
    blade(f,brass,.016,[[s*.302,y+.079,.479,.002],[s*.477,y+.167,.415,.018],[s*.672,y+.19,.371,.002]])
   }
  }
 }
 blade(f,wine,.044,[[0,1.388,.479,.122],[0,.642,.49,.167],[0,.455,.403,.002]])
 blade(f,trim,.02,[[0,1.277,.541,.045],[0,.863,.562,.071],[0,.494,.439,.002]])
 stone(f,[0,1.299,.579],.153,.131,.055,gold)
 stone(f,[0,1.301,.625],.076,.077,.026,red)
 if(!boss){
  stone(f,[0,1.814,.483],.234,.29,.093,trim)
  stone(f,[0,1.814,.559],.112,.182,.059,ember)
  return
 }
 // An open lotus around the heart, folded over a dark backing plate.
 stone(f,[0,1.807,.486],.42,.43,.234,obsidian,0,12)
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6,x=Math.sin(a),y=Math.cos(a)
  blade(f,j%2?brass:gold,.056,[[.189*x,1.807+.189*y,.613,.028],[.324*x,1.807+.324*y,.597,.095],[.511*x,1.807+.511*y,.457,.002]])
  stone(f,[.313*x,1.807+.313*y,.684],.023,.023,.013,gilt)
 }
 ring(f,[0,1.807,.693],.274,.042,gold)
 stone(f,[0,1.807,.699],.229,.244,.113,black)
 iris(f,[0,1.807,.79],.211,.105,'garnet')
 for(const s of [-1,1]){
  blade(f,brass,.013,[[s*.116,1.988,.817,.024],[s*.192,1.926,.857,.018],
   [s*.256,1.794,.833,.017],[s*.27,1.712,.777,.002]])
  blade(f,gilt,.014,[[s*.167,1.699,.843,.017],[s*.119,1.634,.824,.018],[0,1.563,.783,.001]])
 }
 lens(f,1.807,.919,.399)
}

function leg(id:string,s:number,plate:number,trim:number,boss:boolean){
 const top=new Forge(),shin=new Forge(),shoe=boss?new Forge():shin
 loft(top,obsidian,[[0,-.573,0,.142,.147],[0,-.212,0,.21,.194],[0,.012,0,.21,.198]],8)
 loft(shin,plate,[[0,-.561,0,.116,.131],[0,-.476,-.009,.129,.144],[0,-.158,-.031,.167,.17],[0,0,0,.141,.149]],8)
 for(let i=0;i<(boss?4:2);i++){
  const y=-.194-.083*i,w=.176-i*.009
  loft(shin,i===0?trim:brass,[[0,y,-.021,w,w],[0,y+.029,-.018,w+.009,w+.009]],8)
 }
 stone(shin,[0,-.008,.123],.178,.209,.104,trim)
 stone(shin,[0,-.013,.19],.128,.157,.083,plate)
 blade(shin,trim,.018,[[0,.119,.265,.014],[0,-.024,.284,.036],[0,-.271,.161,.022],[0,-.504,.165,.001]])
 // Reinforced boot with an upturned toe and separate sole.
 const shinCount=shin.parts[0].length
 loft(shoe,black,[[0,-.151,.082,.169,.292],[0,-.121,.081,.181,.318],[0,-.027,.061,.162,.268],[0,.067,0,.116,.164]])
 loft(shoe,trim,[[0,-.133,.092,.173,.31],[0,-.106,.09,.185,.331]])
 stone(shoe,[0,-.051,.271],.172,.107,.153,plate)
 blade(shoe,trim,.027,[[0,-.108,.422,.072],[0,.01,.401,.036],[0,.083,.363,.001]])
 // The smaller guard bakes its shoe into the shin to save two draw calls.
 if(!boss)for(const g of shin.parts[0].slice(shinCount))g.translate(0,-.58,0)
 const thigh=top.finish(id+'-leg'+s),calf=shin.finish(id+'-shin'+s)
 thigh.name='leg'+s
 calf.name='shin'+s
 thigh.position.set(s*.281,1.293,0)
 calf.position.set(0,-.58,0)
 thigh.add(calf)
 if(boss){
  const foot=shoe.finish(id+'-boot'+s)
  foot.name='boot'+s
  foot.position.set(0,-.58,0)
  calf.add(foot)
 }
 return thigh
}

function weapon(f:Forge,s:number,id:string){
 const x=s*.408,z=.649,axe=id==='blood_marshal',guard=id==='dread_guard'
 // The pole runs through the gauntlet. Both sides of the blade taper to an edge.
 f.rod([x,-1.942,z],[x,.761,z],.043,black,.049)
 for(let i=0;i<5;i++){
  const y=-1.841+i*.561
  f.rod([x,y,z],[x,y+.057,z],.059,gold)
 }
 blade(f,gilt,.042,[[x,-1.863,z,.054],[x,-2.139,z,.001]])
 blade(f,edge,.058,[[x,.392,z,.069],[x,.828,z,.149],[x,axe?1.202:1.724,z,.002]])
 blade(f,ember,.014,[[x,.47,z+.08,.012],[x,.835,z+.079,.033],[x,axe?1.153:1.554,z+.04,.001]],guard?0:1)
 if(guard){
  blade(f,red,.027,[[x,.458,z,.041],[x-.231,.216,z,.061],[x-.166,-.086,z,.001]])
  return
 }
 for(const k of [-1,1]){
  const p=(a:number,b:number,d:number,r:number):[number,number,number,number]=>[x+k*a,b,z+d,r]
  if(axe){
   blade(f,brass,.07,[p(0,.523,0,.148),p(.41,.631,0,.212),p(.571,.673,.04,.087)])
   blade(f,iron,.109,[p(.706,-.079,0,.001),p(.531,.321,0,.114),p(.5,.632,0,.226),p(.559,1.002,0,.148),p(.77,1.339,0,.002)])
   blade(f,gilt,.035,[p(.706,-.079,.012,.001),p(.611,.319,.071,.051),p(.665,.632,.074,.048),p(.658,1.002,.053,.053),p(.77,1.339,.011,.001)])
   blade(f,ember,.023,[p(.113,.614,.118,.009),p(.374,.657,.131,.052),p(.511,.814,.134,.023),p(.542,1.026,.123,.001)],1)
  }else{
   blade(f,gold,.087,[p(.024,.254,0,.067),p(.368,.715,0,.114),p(.347,.928,0,.076),p(.419,1.452,0,.001)])
   blade(f,iron,.054,[p(.042,.325,.104,.025),p(.339,.723,.089,.067),p(.333,.913,.074,.027),p(.406,1.367,.013,.001)])
   blade(f,ember,.018,[p(.078,.418,.151,.006),p(.343,.742,.146,.024),p(.346,1.061,.079,.001)],1)
   blade(f,brass,.039,[p(.202,.541,0,.067),p(.367,.372,0,.063),p(.405,.153,0,.001)])
  }
 }
 stone(f,[x,.572,z+.124],.131,.216,.052,brass)
 stone(f,[x,.581,z+.167],.054,.133,.043,ember)
}

function arm(id:string,s:number,plate:number,trim:number,boss:boolean){
 const f=new Forge()
 // Raised pauldrons sit on the moving shoulder above an angled elbow.
 f.rod([0,.016,0],[s*.284,-.559,.012],.203,black,.143)
 f.rod([s*.284,-.559,.012],[s*.408,-.809,.613],.181,plate,.115)
 for(let i=0;i<3;i++){
  const y=-.256+i*.14,x=.134-i*.033
  loft(f,plate,[[x*s,y,0,.271,.259],[x*s,y+.041,0,.299,.278],[x*s,y+.163,0,.216,.209]],8)
  loft(f,trim,[[x*s,y,0,.28,.262],[x*s,y+.04,0,.3,.287]],8)
 }
 blade(f,plate,.073,[[s*-.19,.123,.145,.091],[s*.146,.147,.211,.153],[s*.427,.242,.123,.131],[s*(boss?.759:.584),boss?.719:.48,-.167,.002]])
 blade(f,trim,.023,[[s*-.19,.178,.216,.011],[s*.146,.291,.256,.026],[s*.384,.341,.171,.038],[s*(boss?.759:.584),boss?.719:.48,-.159,.001]])
 if(boss){
  blade(f,trim,.06,[[s*.126,.031,.309,.052],[s*.326,.123,.281,.089],[s*.551,.195,.205,.047],[s*.716,.383,.124,.001]])
  // A lion mask with a plated jaw anchored to each moving shoulder.
  const x=s*.159
  stone(f,[x,.069,.303],.178,.168,.067,brass)
  stone(f,[x,.032,.372],.134,.133,.041,obsidian)
  for(const k of [-1,1]){
   blade(f,gold,.027,[[x+k*.008,.085,.422,.014],[x+k*.116,.163,.376,.037],[x+k*.215,.241,.282,.001]])
   blade(f,ember,.013,[[x+k*.016,.06,.422,.007],[x+k*.064,.087,.417,.021],[x+k*.12,.102,.389,.001]],1)
   blade(f,gilt,.022,[[x+k*.065,.027,.438,.022],[x+k*.089,-.018,.457,.019],[x+k*.068,-.083,.472,.001]])
   for(let i=0;i<3;i++){
    const y=.111-.076*i
    blade(f,i===1?brass:trim,.031,[[x+k*.099,y,.367,.026],[x+k*.161,y-.021,.344,.043],[x+k*.231,y+.068,.19,.001]])
   }
  }
  stone(f,[x,.019,.418],.072,.045,.033,trim)
  stone(f,[x,.163,.383],.034,.068,.029,red)
  for(let i=0;i<4;i++){
   const z=.095+i*.125,y=-.587-i*.051,r=.178-i*.009
   f.rod([s*(.29+i*.024),y,z],[s*(.30+i*.024),y-.018,z+.042],r,trim,r+.009,8)
  }
 }
 stone(f,[s*.408,-.822,.633],.176,.194,.184,black,0,8)
 for(let i=0;i<4;i++){
  const y=-.748-i*.052
  f.rod([s*.326,y,.743],[s*.488,y-.012,.786],.039,i===0?trim:iron,.039,5)
 }
 stone(f,[s*.31,-.77,.741],.059,.094,.068,trim)
 const held=s>0||id==='blood_marshal'
 if(held){
  if(!boss)weapon(f,s,id)
 }
 else if(boss){
  // Imprisoned flame in the open palm.
  const x=s*.408,y=-.809,z=.974
  stone(f,[x,y,z],.282,.282,.251,wine,0,12)
  ring(f,[x,y,z],.347,.021,gold)
  ring(f,[x,y,z+.167],.232,.014,ember,1)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,dx=Math.sin(a),dy=Math.cos(a)
   stone(f,[x+.341*dx,y+.341*dy,z+.027],.023,.023,.022,gilt)
   blade(f,gold,.014,[[x+.239*dx,y+.239*dy,z+.166,.029],[x+.355*dx,y+.355*dy,z+.034,.006]])
  }
  for(const k of [-1,1]){
   blade(f,ember,.027,[[x,y-.175,z+.263,.012],[x+.102*k,y-.064,z+.25,.062],[x+.108*k,y+.051,z+.235,.039],[x+.174*k,y+.145,z+.204,.001]],1)
  }
  blade(f,0xffd882,.039,[[x,y-.159,z+.269,.009],[x,y-.025,z+.291,.091],[x-.044,y+.121,z+.282,.046],[x+.023,y+.242,z+.213,.001]],1)
 }else{
  const x=s*.369,y=-.684
  for(const k of [-1,1]){
   blade(f,iron,.073,[[x,y-.744,.93,.004],[x+k*.165,y-.213,.93,.193],[x+k*.234,y+.142,.923,.313],[x+k*.369,y+.562,.85,.004]])
   blade(f,trim,.035,[[x,y-.744,.948,.003],[x+k*.403,y-.201,.968,.048],[x+k*.496,y+.159,.932,.052],[x+k*.369,y+.562,.87,.002]])
  }
  blade(f,brass,.035,[[x,y-.718,1.014,.002],[x,y+.058,1.038,.191],[x,y+.388,.957,.001]])
  stone(f,[x,y+.012,1.082],.082,.165,.071,ember,0)
  for(const k of [-1,1]){
   blade(f,trim,.012,[[x+k*.063,y-.25,1.119,.011],[x+k*.234,y-.074,1.083,.027],[x+k*.308,y+.148,1.015,.001]])
   blade(f,wine,.021,[[x+k*.045,y-.337,1.093,.014],[x+k*.201,y-.195,1.067,.056],[x+k*.254,y-.078,1.015,.001]])
  }
 }
 const part=f.finish(id+'-arm'+s)
 if(held&&boss){
  const forge=new Forge()
  weapon(forge,s,id)
  const grip=new T.Vector3(s*.408,-.822,.649)
  for(const layer of forge.parts)for(const g of layer)g.translate(-grip.x,-grip.y,-grip.z)
  const pole=forge.finish(id+'-weapon'+s)
  pole.name='weapon'+s
  pole.position.copy(grip)
  part.add(pole)
 }
 part.position.set(s*.711,2.132,0)
 part.name='arm'+s
 return part
}

function demon(id:string){
 const emperor=id==='demon_emperor',boss=id!=='dread_guard'
 const f=new Forge(!boss),plate=emperor?obsidian:boss?wine:iron,trim=boss?gold:edge
 torso(f,boss,plate,trim)
 face(f,boss,emperor,plate,trim)
 // Carry the small guard's eye and gem mask in vertex alpha. The opaque
 // armour shader can then light both without another draw per soldier.
 if(!boss){
  for(const layer of [0,1])for(const geo of f.parts[layer]){
   const c=geo.getAttribute('color')
   const rgba=new T.BufferAttribute(new Float32Array(4*c.count),4)
   for(let i=0;i<c.count;i++)rgba.setXYZW(i,c.getX(i),c.getY(i),c.getZ(i),1-layer)
   geo.setAttribute('color',rgba)
  }
  f.parts[0].push(...f.parts[1])
  f.parts[1].length=0
 }
 const model=f.finish(id)
 if(boss){
  const shield=new Forge()
  ring(shield,[0,1.807,.928],.431,.025,violet,1,8)
  ring(shield,[0,1.807,.96],.381,.009,ice,1,8)
  const mesh=shield.finish(id+'-shield').children[0]
  mesh.name='shield'
  model.add(mesh)
 }
 for(const s of [-1,1]){
  model.add(leg(id,s,plate,trim,boss),arm(id,s,plate,trim,boss))
  if(boss)model.add(drapery(id,s,trim))
  if(emperor)model.add(wing(id,s))
 }
 model.scale.setScalar(emperor?3.92:boss?3.12:1)
 return model
}

export function abyssModel(id:string){
 if(id==='abyss_ward')return ward()
 if(id==='dread_rider')return rider('hellbeast')
 return demon(id)
}

const smooth=T.MathUtils.smoothstep
const sides=[-1,1]
export function abyssPose(m:T.Group,e:Enemy,reduced:boolean){
 const t=reduced?0:e.age
 if(e.id==='dread_rider'){
  m.scale.setScalar(1.28)
  gait(m,t,!reduced&&e.z< -12)
  return
 }
 m.rotation.x=0
 if(e.id==='abyss_ward'){
  m.rotation.x=Math.atan2(e.y-7,-e.z)
  // One extra revolution during the warning ends at the normal orbit angle.
  const spin=!reduced&&e.critical?smooth(abyss.warning-e.attack,0,abyss.warning):0
  m.getObjectByName('wheel')!.rotation.z=e.track*(t*.46+spin*2*Math.PI)
  m.getObjectByName('weak')!.visible=e.weak
  return
 }
 const boss=e.def.isBoss,emperor=e.id==='demon_emperor'
 const stride=!reduced?smooth(-(e.stop??0)-e.z,0,1.45):0
 const step=t*e.def.speed/m.scale.y*Math.PI/.844+e.track*.29
 const pace=stride*Math.sin(step)
 const charge=e.critical&&!reduced?smooth(abyss.warning-e.attack,0,1)*smooth(e.attack,0,.31):0
 const recoil=reduced?0:1-smooth(e.age-(e.lastSurge??-10),.055,.61)
 const bob=.054*pace*pace
 m.position.y-=bob*m.scale.y
 m.rotation.x=.061*recoil
 m.rotation.z=.036*pace
 if(boss){
  m.getObjectByName('weak')!.visible=e.weak
  m.getObjectByName('shield')!.visible=!!e.seals
 }
 for(const s of sides){
  // Solve the two equal leg links from a planted/raised ankle target.
  const z=s*.422*pace,lift=.146*stride*Math.max(0,s*Math.cos(step))
  const h=1.142-bob-lift+s*.281*m.rotation.z
  const flex=Math.acos(Math.min(1,Math.hypot(h,z)/1.16))
  const hip=-Math.atan2(z,h)-flex
  m.getObjectByName('leg'+s)!.rotation.x=hip
  m.getObjectByName('shin'+s)!.rotation.x=2*flex
  if(boss)m.getObjectByName('boot'+s)!.rotation.x=-hip-2*flex-z*lift*3
  const hand=m.getObjectByName('arm'+s)!
  hand.rotation.x=s*pace*.231-charge*(s<0&&emperor?.85:1.22)+recoil*.49
  hand.rotation.z=s*(.064+.352*charge)
  if(!boss)continue
  if(!emperor||s>0){
   const pole=m.getObjectByName('weapon'+s)!
   pole.rotation.x=.96*charge+.43*recoil
   pole.rotation.z=-s*(.174+(emperor?.876:.326)*charge)
  }
  const cloth=m.getObjectByName('robe'+s)!
  cloth.rotation.x=.171+.058*Math.sin(t*3+s)+.187*charge-.121*recoil
  cloth.rotation.z=s*(.069+.042*Math.sin(t*2.6+s)+.133*charge)
  if(emperor){
   const fan=m.getObjectByName('wing'+s)!
   fan.rotation.y=s*(.04+.062*Math.sin(t*1.92)+.197*charge-.13*recoil)
   fan.rotation.z=s*(.044*Math.sin(t*1.62)+.191*charge-.162*recoil)
   fan.rotation.x=.134*recoil-.149*charge
  }
 }
}
