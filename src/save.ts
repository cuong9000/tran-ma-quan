import type {Game} from './game'
import {cards,offerIds} from './progression'

type Base={wave:number,hp:number,gold:number,gems:number,level:number,mana:number}
export type RecordV1=Base & {version:1}
type RecordV2=Base & {
 version:2, intermission:boolean, earned:number, weapon:number, tiers:number[],
 ranks:number[], picked:number, cooldowns:number[], ultimate?:number
}
export type CampaignRecord=RecordV1|RecordV2

export function snapshot(game:Game,earned:number):RecordV2{
 const {wave,hp,gold,gems,level,mana,weapon,tiers,ranks,picked,cooldowns,state}=game
 const intermission=state==='intermission'
 return {version:2,wave,hp,gold,gems,level,mana,weapon,intermission,earned:intermission?earned:0,
  tiers:[...tiers],ranks:[...ranks],picked:intermission?picked:-1,cooldowns:[...cooldowns],ultimate:game.ultimate}
}

// Call after start(). A V1 checkpoint already points to the upcoming wave.
export function restore(game:Game,data:CampaignRecord){
 const {wave,hp,gold,gems,level,mana}=data
 Object.assign(game,{wave,hp,gold,gems,level,mana})
 if(data.version===1)return 0
 const {tiers,ranks,picked,weapon,cooldowns,intermission,earned}=data
 Object.assign(game,{tiers:[...tiers],ranks:[...ranks],picked,weapon,ultimate:data.ultimate??0,
  cooldowns:game.cooldowns.map((_,i)=>cooldowns[i]??0)})
 if(intermission)game.state='intermission'
 return earned
}

function inRange(n:number,max:number,min=0){return Number.isSafeInteger(n)&&n>=min&&n<=max}
function list(v:unknown,n:number,test:(x:number)=>boolean):v is number[]{
 return Array.isArray(v)&&v.length===n&&Array.from(v).every(test)
}
export function migrate(value:unknown):CampaignRecord|undefined{
 if(!value||typeof value!=='object')return
 const v=value as CampaignRecord
 const {wave,hp,gold,gems,level,mana}=v
 if(![wave,level,gold,gems].every(Number.isSafeInteger)||![hp,mana].every(Number.isFinite)||wave<1||wave>10||level<1||gold<0||gems<0||hp<=0||hp>1000||mana<0||mana>100)return
 if(v.version===1)return {version:1,wave,hp,gold,gems,level,mana}
 if(v.version!==2)return
 const {intermission,earned,weapon,tiers,ranks,picked,cooldowns}=v
 if(typeof intermission!=='boolean'||(intermission&&wave===10)||!Number.isSafeInteger(earned)||earned<0||
   !inRange(weapon,2)||!list(tiers,3,t=>inRange(t,5,1))||!list(ranks,cards.length,r=>inRange(r,3))||
   ![2,4].includes(cooldowns?.length)||!list(cooldowns,cooldowns.length,c=>Number.isFinite(c)&&c>=0)||
   !inRange(v.ultimate??0,100)||!inRange(picked,cards.length-1,-1))return
 if((!intermission&&(earned||picked!==-1))||ranks.reduce((a,b)=>a+b,0)>wave-1+Number(picked!==-1))return
 if(picked!==-1&&(!ranks[picked]||!offerIds(wave,ranks,picked).includes(picked)))return
 return {version:2,wave,hp,gold,gems,level,mana,intermission,earned,weapon,tiers:[...tiers],ranks:[...ranks],picked,cooldowns:[...cooldowns],ultimate:v.ultimate??0}
}
export async function checkpoint(data?:CampaignRecord|null){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('hai-long-quan',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('campaign')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>resolve(req.result)
 })
 return new Promise<CampaignRecord|undefined>((resolve,reject)=>{
 const tx=db.transaction('campaign',data===undefined?'readonly':'readwrite')
 const store=tx.objectStore('campaign')
 const req=data===undefined?store.get(1):data?store.put(data,1):store.delete(1)
 tx.oncomplete=()=>resolve(migrate(req.result))
 tx.onabort=()=>reject(tx.error)
 db.close()
 })
}
