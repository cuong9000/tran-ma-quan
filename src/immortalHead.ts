import * as T from 'three'
import type {guardianKit} from './guardianModels'

// V is the vertical position on the portrait. Each contour describes
// half-width, ear plane, front and back of the skull in local +X.
const profile=[
 [0,.018,-.038,-.014,-.064],[.061,.136,-.035,.115,-.191],
 [.14,.165,-.025,.156,-.217],[.23,.173,-.021,.172,-.22],
 [.31,.174,-.017,.174,-.211],[.346,.173,-.014,.175,-.207],
 [.377,.171,-.012,.169,-.207],[.405,.17,-.01,.163,-.204],
 [.433,.171,-.009,.164,-.201],[.464,.172,-.007,.167,-.196],
 [.51,.173,-.006,.17,-.188],[.555,.171,-.004,.169,-.177],
 [.585,.169,-.002,.165,-.168],[.608,.166,0,.163,-.154],
 [.628,.164,.002,.163,-.146],[.642,.163,.002,.165,-.143],
 [.658,.161,.005,.166,-.137],[.671,.16,.008,.166,-.129],
 [.69,.158,.011,.167,-.122],[.72,.154,.014,.168,-.113],
 [.74,.152,.016,.17,-.104],[.755,.149,.018,.172,-.095],
 [.768,.147,.02,.171,-.088],[.784,.145,.024,.172,-.079],
 [.8,.142,.027,.171,-.07],[.82,.137,.036,.168,-.057],
 [.85,.129,.045,.164,-.041],[.889,.111,.058,.166,-.022],
 [.926,.087,.078,.164,.007],[.956,.063,.094,.155,.042],
 [.975,.038,.104,.138,.071],[.981,.009,.112,.12,.104]
]
const bell=(x:number)=>Math.exp(-x*x)
export function immortalHead(portrait:boolean){
 const xyz:number[]=[],uv:number[]=[],index:number[]=[]
 const n=portrait?72:36
 const rows=portrait?profile:profile.filter((_,i)=>![5,6,8,12,14,16,18,20,22,24,28].includes(i))
 for(const [j,[v,r,mid,front,back]] of rows.entries()){
  for(let i=0;i<n;i++){
   // Spend more samples on the face than on the nape under the hair.
   const a=i*2*Math.PI/n,angle=a-.45*Math.sin(a)
   const c=Math.cos(angle),s=Math.sin(angle),z=r*s
   const u=Math.abs(z)/.484
   const at=(center:number,width:number)=>bell((v-center)/width)
   const eye=bell((u-.159)/.084)
   const bridge=.03*bell(u/.054)*at(.534,.135)
   const tip=.023*bell(u/.056)*at(.614,.044)
   const ala=.017*bell((u-.059)/.027)*at(.632,.032)
   const orbit=eye*(.006*at(.331,.038)-.009*at(.394,.033)+.004*at(.412,.022))
   const cheek=.008*bell((u-.206)/.066)*at(.521,.088)
   const mouth=bell(u/.108)*(.008*at(.747,.032)+.007*at(.79,.021)-.002*at(.841,.026))
   const x=c<0?mid+(mid-back)*c:mid+(front-mid)*Math.sqrt(1-Math.pow(Math.abs(s),2.35))
    +c*(bridge+tip+ala+orbit+cheek+mouth+.007*bell(u/.094)*at(.913,.052))
   xyz.push(x,(.5-v)*.495,z)
   // Taper the cheeks inside the portrait boundary and keep the ear and
   // background out of the jaw. No projected eyes on the back of the head.
   const limit=.322-.048*at(.808,.106)-.107*at(.957,.079)
   const mapped=Math.min(u,limit)
   uv.push(.5-Math.sign(z)*(c>=0?mapped:Math.max(.14,limit)),1-(c>=0?v:Math.min(v,.71)))
   if(j){
    const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
    index.push(p,q,p+n,q,q+n,p+n)
   }
  }
 }
 // Sculpted ears share the skin material, but use the corresponding ear
 // islands of the portrait rather than stretching the cheek texture.
 for(const side of [-1,1]){
  const base=xyz.length/3,steps=portrait?16:10
  for(let j=0;j<=8;j++)for(let i=0;i<steps;i++){
   const b=(j/8-.5)*Math.PI,a=i*2*Math.PI/steps
   const h=Math.sin(b),x=Math.cos(b)*Math.cos(a),z=Math.cos(b)*Math.sin(a)
   xyz.push(-.018+.039*x-.012*h,-.013+.071*h,side*(.17+.012*h+.025*z-.016*x))
   uv.push(.5-side*(.39-.046*x+.009*h),.501+.114*h)
   if(j){
    const p=base+(j-1)*steps+i,q=base+(j-1)*steps+(i+1)%steps
    if(side===1)index.push(p,p+steps,q,q,p+steps,q+steps)
    else index.push(p,q,p+steps,q,q+steps,p+steps)
   }
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.setIndex(index);mesh.computeVertexNormals()
 return mesh
}

type Knot=[number,number,number,number,number?]
export function coiffure(k:ReturnType<typeof guardianKit>,power:number,low:boolean,portrait:boolean){
 const yaw=-.25,tilt=-.024*power,c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(tilt),v=Math.sin(tilt)
 const dark=0x131627,blue=0x303349,gold=0xe3ad55
 // Crown, temples and wisps move with the face. The long ponytail remains
 // attached at the nape and can flutter independently of the head.
 function lock(knots:Knot[],radius=8,base=dark,end=blue,metal=false){
  for(const p of knots){
   const [x,y,z]=p,a=u*x-v*y
   p[0]=.035+c*a+s*z;p[1]=1.065+v*x+u*y;p[2]=c*z-s*a
  }
  k.path(base,knots,radius,metal?'gilt':'mane',end,portrait?3:2)
 }
 k.face(false,.035,1.065,0,yaw,tilt,k.awakening,portrait)
 lock([[-.072,-.174,0,.07,.136],[-.115,-.054,0,.117,.166],[-.102,.098,0,.147,.194],
  [-.032,.179,0,.179,.2],[-.061,.258,0,.136,.135],[-.099,.282,0,.022,.051]],18)
 // High knot with a gold cage and jade pin.
 lock([[-.095,.239,0,.086],[-.115,.349,0,.105],[-.142,.421,0,.083],[-.17,.438,0,.01]],13)
 lock([[-.099,.247,0,.125],[-.103,.264,0,.128],[-.113,.297,0,.11],[-.117,.307,0,.119]],16,gold,0xffedb6,true)
 lock([[-.109,.305,-.248,.005],[-.117,.312,-.16,.012],[-.117,.32,.18,.011],[-.117,.325,.222,.004]],7,gold,0xffe2a4,true)
 for(const side of [-1,1]){
  const z=(a:number)=>side*a
  lock([[.007,.268,z(.065),.022],[.032,.329,z(.058),.017],[.004,.374,z(.029),.009],[-.01,.411,0,.002]],7,gold,0xffedb6,true)
  lock([[.152,.174,z(.003),.004],[.131,.199,z(.053),.022],[.078,.189,z(.121),.035],
   [-.033,.133,z(.167),.052],[-.163,.09,z(.113),.036],[-.18,.047,z(.088),.009]],10)
  lock([[.079,.154,z(.091),.032],[-.007,.116,z(.142),.059],[-.08,.048,z(.151),.044],
   [-.108,-.029,z(.142),.039],[-.132,-.149,z(.114),.005]],9)
  lock([[.134,.188,z(.061),.027],[.083,.134,z(.139),.044],[.047,.049,z(.168),.024],
   [.036,-.052,z(.164),.008],[.051,-.093,z(.155),.001]],8)
  lock([[.147,.176,z(.012),.003],[.144,.158,z(.098),.012],[.12,.082,z(.151),.008],
   [.117,.008,z(.169),.004],[.079,-.063,z(.179),.001]],6)
  if(low&&!portrait)continue
  for(let i=0;i<(low?2:4);i++){
   const h=i*.019
   lock([[.154-.5*h,.18,z(.011+h),.003],[.076,.22-h,z(.126+h*.47),.017],
    [-.055,.23-h*2,z(.136+h*.96),.019],[-.128,.257-h,z(.065+h),.018],
    [-.132,.3,z(.042),.002]],7,i%2?0x212236:dark,0x42445b)
  }
  lock([[-.012,.154,z(.179),.005],[.084,.106,z(.173),.006],[.121,.034,z(.192),.003],
    [.112,-.043,z(.198),.001]],5)
  lock([[-.058,.067,z(.169),.027],[-.082,-.08,z(.157),.024],[-.103,-.174,z(.165),.012],
   [-.158,-.344,z(.222),.002]],7)
 }
 lock([[.012,.268,0,.016],[.028,.319,0,.026],[.033,.367,0,.001]],8,0x087078,0x72f1eb,true)
}
