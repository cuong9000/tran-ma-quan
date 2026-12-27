import type {Enemy,Game} from './game'
import type {Campaign} from './campaigns'

type Role='blade'|'guard'|'chief'
type Side=-1|1
export type Warrior={
 role:Role
 side:Side
 age:number
 dodge:number
 rest:number
 baseX:number
 shift:number
 armor:number
 protected:boolean
 iced:boolean
}

// Only ordinary frontline bodies are eligible. The campaign's original
// navigation, reward table, hit mesh and objectives remain authoritative.
export const companies={
 mountain:{body:'vanguard',blade:'Liêm Trảo',guard:'Giáp Trảo',chief:'Xích Giác Vương'},
 coast:{body:'infantry',blade:'Giao Đao',guard:'Hải Giáp',chief:'Giao Long Đô Úy'},
 grove:{body:'thorn_imp',blade:'Thích Mộc',guard:'Thiết Thụ',chief:'Lộc Giác Tướng'},
 heaven:{body:'cloud_fox',blade:'Ảnh Hồ',guard:'Ngọc Hồ',chief:'Cửu Vĩ Hộ Pháp'},
 abyss:{body:'dread_guard',blade:'Ám Đao',guard:'Huyền Giáp',chief:'La Sát Thống Lĩnh'}
} as const
export const bandSize=9
export const sidestepTell=.22
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>{const u=clamp(t);return u*u*(3-2*u)}
const sideOf=(e:Enemy):Side=>e.x<0||!e.x&&e.track<0?-1:1
const spread:Record<Campaign,number>={mountain:2.15,coast:.44,grove:3.8,heaven:5.1,abyss:3.8}

function join(e:Enemy,id:Campaign,role:Role){
 const prev=e.warband
 const armor=prev?.armor??e.def.armor
 // Only a fresh recruit gets the elite health pool. Never heal a wounded
 // target in the middle of a volley when command changes hands.
 if(role==='chief'&&e.hp===e.maxHp)e.hp=e.maxHp*=2
 // Never mutate the shared definition. The spawn pool replaces this copy.
 e.def={...e.def,name:companies[id][role],armor}
 e.warband={role,side:prev?.side??sideOf(e),age:0,dodge:0,rest:0,baseX:e.x,shift:prev?.shift??0,armor,protected:false,iced:false}
}

// Captains raise a protective standard. The gold pennant rises before
// armour takes effect and collapses as soon as the bearer is frozen.
export function standard(w:Warrior){
 const t=w.age%9
 return t<1.6?0:t<3?1:t<6?2:0
}

export class Warband{
 private promoted=0
 private lastWarning=''
 private members:Enemy[]=[]
 get warning(){return this.lastWarning}

 beforeMove(game:Game){
  if(!game.unified)return
  // Restore path coordinates only after projectiles and spells have tested
  // the previous visible pose. Beach headings depend on this exact value.
  for(const e of this.members)if(e.warband){
   e.warband.iced=e.frozen>0
   e.x=e.warband.baseX
  }
 }

 dodge(game:Game,target:Enemy){
  if(!game.unified||game.state!=='combat'||target.frozen||target.hidden||!target.hp)return
  // Blades react to a shot on themselves or a neighbour. Never displace
  // the victim during resolution of the current cannon or piercing hit.
  let nearby:Warrior|undefined,dist=36
  for(const e of this.members){
   const w=e.warband
   if(!w||w.role!=='blade'||!e.hp||e.frozen||w.rest>0||e.critical||e.z> -15)continue
   if(e===target){
    w.dodge=.0001
    w.rest=3.8
   }else{
    const d=(target.x-e.x)**2+(target.y-e.y)**2+(target.z-e.z)**2
    if(d<dist){dist=d;nearby=w}
   }
  }
  if(nearby){nearby.dodge=.0001;nearby.rest=3.8}
 }

 update(game:Game,dt:number){
  if(!game.unified||game.state!=='combat'||dt<=0)return
  const members=this.members,id=game.campaign,body=companies[id].body
  members.length=0
  let chief:Enemy|undefined,left=0,right=0,leftBlades=0,rightBlades=0
  // References are held for a single step. Death may free an object and
  // give it a different UID before the next tick, so scan the current army.
  for(const e of game.enemies){
   const w=e.warband
   if(!w||!e.hp)continue
   members.push(e)
   if(w.role==='chief')chief=e
   else if(w.side<0){left++;if(w.role==='blade')leftBlades++}
   else {right++;if(w.role==='blade')rightBlades++}
  }
  const flankLimit=game.wave<4?2:game.wave<7?3:4
  if(left<flankLimit||right<flankLimit)for(const e of game.enemies){
   if(e.id!==body||e.omen||e.warband||!e.hp||e.hidden||e.frozen||e.arrival||e.reserve||e.route||e.guardFor||
    e.miniBoss||e.def.isBoss||e.launch||e.plunge||e.z< -74||e.beach&&e.z< -30)continue
   const side=sideOf(e),n=side<0?left:right
   if(n>=flankLimit)continue
   if(side<0)left++
   else right++
   const blade=(side<0?leftBlades:rightBlades)*2<=n
   if(blade){if(side<0)leftBlades++;else rightBlades++}
   join(e,id,blade?'blade':'guard')
   members.push(e)
   if(left===flankLimit&&right===flankLimit)break
  }
  if(game.wave>=3&&!chief&&this.promoted<game.wave){
   // Promote a guard already on the field, never a new unit that could
   // exceed a wave's troop cap or consume another objective slot.
   chief=members.find(e=>!e.frozen&&e.warband?.role==='guard')??members.find(e=>!e.frozen)
   if(chief){
    join(chief,id,'chief')
    this.promoted=game.wave
   }
  }
  for(const e of members){
   if(!e.frozen&&!e.warband!.iced)e.warband!.age+=dt
  }
  this.lastWarning=''
  const stage=chief&&!chief.frozen?standard(chief.warband!):0
  if(chief){
   if(stage===1)this.lastWarning=chief.def.name+' dựng cờ · Dùng Băng'
   if(stage===2)this.lastWarning='Giáp trận · Hạ '+chief.def.name
  }
  let closing=false
  for(const e of members){
   const w=e.warband!
   const boosted=!!chief&&chief!==e&&stage===2&&
    (chief.x-e.x)**2+(chief.z-e.z)**2<=24**2
   w.protected=boosted&&!e.frozen
   // Guards brace while supporting a wing. Isolated guards and enemies
   // frozen in place lose their bonus; charging blades stay vulnerable.
   const brace=w.role==='guard'&&(w.side<0?left:right)>1
   e.def.armor=w.armor+(e.frozen?0:(brace?.11:w.role==='chief'?.16:0)+(w.protected?.19:0))
   if(e.frozen||w.iced){
    e.x=w.baseX+w.shift
    continue
   }
   w.rest=Math.max(0,w.rest-dt)
   if(w.dodge>0){
    w.dodge+=dt
    if(w.dodge>=1.16)w.dodge=0
    else if(w.dodge<sidestepTell&&!this.lastWarning)this.lastWarning=e.def.name+' sắp né'
   }
   const entrance=smooth(w.age/.9)
   const depth=-e.z
   const close=smooth((depth-13)/11)
   const surge=entrance*close*smooth((76-depth)/28)
   const wing=w.side<0?left:right
   // A leading pair fans out, then cuts back inside as they reach the wall.
   // Losing the other wing draws the surviving flank back to support centre.
   const flank=left&&right?1:.24
   const arc=spread[id]*flank*(w.role==='blade'?1:w.role==='guard'?.56:.18)
   const s=w.dodge>sidestepTell?Math.sin(Math.PI*(w.dodge-sidestepTell)/.94):0
   const reach=id==='coast'?.62:id==='mountain'?1.38:2.65
   const goal=w.side*(arc*surge+s*reach*close)
   const shift=w.shift+Math.max(-9*dt,Math.min(9*dt,goal-w.shift))
   w.baseX=e.x
   w.shift=shift
   e.x+=shift
   if(surge>.68&&wing>0&&w.age<2.6)closing=true
  }
  if(closing&&left&&right&&!this.lastWarning)this.lastWarning='Tập kích hai cánh'
 }
}
