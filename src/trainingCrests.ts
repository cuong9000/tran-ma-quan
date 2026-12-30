import * as T from 'three'
import type {Training} from './training'
import {Surface} from './gateCitadel'

const bronze=0x934d21,gold=0xffcd72,ink=0x17263b
// Paired finials on the gate and firing step. The same five rank tracks
// are rebuilt only on a purchase, a restored save or a campaign reset.
export function trainingCrests(inset=false){
 const root=new T.Group()
 root.name='Fort and spell ranks'
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.36,side:T.DoubleSide})
 const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
 let last=0
 const clear=()=>{
  for(const m of root.children)(m as T.Mesh).geometry.dispose()
  root.clear()
 }
 return {root,update(ranks?:Training){
  const stamp=ranks?ranks.walls+4*ranks.repair+16*ranks.mana+64*ranks.power+256*ranks.haste:0
  if(stamp===last)return
  last=stamp
  clear()
  if(!stamp||!ranks)return
  const base=new Surface(),jewels=new Surface()
  for(const s of [-1,1]){
   const x=s*2.16
   const r1=s<0?ranks.repair:ranks.power,r2=s<0?ranks.mana:ranks.haste
   if(!r1&&!r2&&!ranks.walls)continue
   // In first person, set the same gold courses and gemstones into the
   // existing cap instead of adding any height near the player's aim.
   if(inset){
    for(let i=0;i<ranks.walls;i++){
     base.block(x,.399-i*.103,0,.441,.053,.423,bronze)
     base.block(x,.407-i*.103,0,.446,.019,.43,gold)
    }
    for(const side of [-1,1]){
     const n=side===s?r1:r2
     if(!n)continue
     const hue=s<0?side===s?0xff782a:0x4debff:side===s?0xd288ff:0xffde55
     for(const [dx,dz] of [[-s,0],[0,1]]){
      const a=x+dx*.23+dz*side*.084,b=dz*.224+dx*side*.084
      base.block(a,.266,b,dx?.019:.126,.325,dx?.126:.019,ink)
      for(const d of [-1,1])base.block(a+dz*d*.062,.266,b+dx*d*.062,.018,.331,.018,gold)
      for(let i=0;i<n;i++)for(const d of [-1,1]){
       const y=.367-.1*i
       jewels.rod([a,y,b],[a,y+d*.046,b],.043,hue,.001)
      }
     }
    }
    continue
   }
   const course=(y:number,h:number,r:number,to:number,c:number)=>base.rod([x,y,0],[x,y+h,0],r,c,to,8)
   course(-.05,.14,.246,.19,bronze)
   course(.066,.46,.19,.136,ink)
   course(.52,.067,.18,.202,gold)
   course(.587,.11,.2,.098,bronze)
   course(.686,.116,.095,.003,gold)
   for(let i=0;i<ranks.walls;i++)course(.112+i*.139,.033,.198-i*.016,.198-i*.016,gold)
   for(const side of [-1,1]){
    const n=side===s?r1:r2
    if(!n)continue
    const color=s<0?side===s?0xff782a:0x4debff:side===s?0xd288ff:0xffde55
    const tip=x+side*.247
    base.rod([x,.025,0],[tip,.25,0],.057,bronze,.037)
    base.rod([tip,.24,0],[tip,.34+n*.082,0],.048,gold,.003)
    for(let i=0;i<n;i++){
     const y=.285+.092*i
     for(const d of [-1,1])jewels.rod([tip,y,-.004],[tip,y+d*.051,-.004],.065,color,.004)
    }
   }
  }
  root.add(base.mesh('Gilded courses',metal))
  if(ranks.mana||ranks.haste||ranks.power||ranks.repair)root.add(jewels.mesh('Branch gems',glow))
 },dispose(){clear();root.removeFromParent();metal.dispose();glow.dispose()}}
}
