import type {Game} from './game'
import {validChallenge,type ChallengeRecord,type Trial} from './challenge'
import {copyFate,validFate,BattleDirector,type Fate} from './director'
import {arts,formations,soulIncome,towers,validCommand,type CommandRecord} from './command'
import {buildBudget,maxSiteLevel,siteCount,type Site} from './garrison'
import {isCampaign,saveKeys,type Campaign} from './campaigns'
import {cards,offerIds} from './progression'
import {campAfter,campaigns} from './pass'
import {BattlePlan} from './battlePlan'
import {restoreRun,type Run} from './honours'
import {branches,initialTraining,training,trainingValue,type Training} from './training'

type Base={wave:number,hp:number,gold:number,gems:number,level:number,mana:number,campaign?:Exclude<Campaign,'coast'>}
export type RecordV1=Base & {version:1}
type Fortifications={tower:number,ward:number,sites?:(Site|null)[]}
type RecordV2=Base & {
 unified?:true, battle?:true, kills?:number, run?:Run,
 fate?:Fate,
 challenge?:ChallengeRecord,
 fortifications?:Fortifications,
 command?:CommandRecord,
 version:2, intermission:boolean, earned:number, weapon:number, tiers:number[],
 ranks:number[], picked:number, cooldowns:number[], ultimate?:number, training?:Training
}
export type CampaignRecord=RecordV1|RecordV2

// Until P44 the two watchtowers took turns using *one* purchased weapon.
// Move it to the left and the shared ward to the right, exactly once.
function copySites(fort:Fortifications,command?:CommandRecord):(Site|null)[]{
 if(fort.sites)return fort.sites.map(site=>site&&{kind:site.kind,level:site.level,art:site.art})
 return [
  fort.tower?{kind:'tower',level:fort.tower,art:command?.towerType??'arrow'}:null,
  null,null,
  fort.ward?{kind:'ward',level:fort.ward,art:command?.formation??'ward'}:null
 ]
}

export function snapshot(game:Game,earned:number):RecordV2{
 const {wave,hp,gold,gems,level,mana,weapon,tiers,ranks,picked,cooldowns,state}=game
 const intermission=state==='intermission'
 const {tower,ward}=game.garrison
 const command=game.unified?game.command.record():undefined
 return {version:2,wave,hp,gold,gems,level,mana,weapon,intermission,earned:intermission?earned:0,
  ...(game.unified?{unified:true,kills:game.kills,run:{...game.run}}:{}),
  ...(game.battle?{battle:true}:{}),
  ...(game.unified&&game.director.seed?{fate:game.director.record()}:{}),
  ...(game.unified?{challenge:game.challenge.record()}:{}),
  ...(game.unified&&(tower||ward)?{fortifications:{tower,ward,sites:copySites(game.garrison)}}:{}),
  ...(command?{command}:{}),
  tiers:[...tiers],ranks:[...ranks],picked:intermission?picked:-1,cooldowns:[...cooldowns],ultimate:game.ultimate,
  training:{...game.training},...(game.campaign==='coast'?{}:{campaign:game.campaign})}
}

// Call after start(). A V1 checkpoint already points to the upcoming wave.
export function restore(game:Game,data:CampaignRecord){
 const {wave,hp,gold,gems,level,mana}=data
 Object.assign(game,{wave,hp,gold,gems,level,mana,campaign:data.campaign??'coast'})
 if(data.version===1)return 0
 if(data.unified)Object.assign(game,{unified:true,assault:true,kills:data.kills,run:restoreRun(data.run,wave)})
 if(data.unified){
  game.battle=data.battle?new BattlePlan(game.campaign):undefined
  game.director=new BattleDirector()
  if(data.challenge)Object.assign(game.challenge,data.challenge)
  if(data.fate)game.director.restore(data.fate)
  else game.director.seed=0x31a107+data.wave+(data.kills??0)
 }
 if(data.command&&data.unified)game.command.restore(data.command,game.run.seconds,game.campaign)
 if(data.unified&&data.fortifications){
  game.garrison.sites=copySites(data.fortifications,data.command)
  game.garrison.shield=game.garrison.maxShield
 }
 const {tiers,ranks,picked,weapon,cooldowns,intermission,earned}=data
 Object.assign(game,{tiers:[...tiers],ranks:[...ranks],picked,weapon,ultimate:data.ultimate??0,
  training:data.training?{...data.training}:initialTraining(),
  cooldowns:game.cooldowns.map((_,i)=>cooldowns[i]??0)})
 if(intermission)game.state='intermission'
 return earned
}

function inRange(n:number,max:number,min=0){return Number.isSafeInteger(n)&&n>=min&&n<=max}
function validFort(fort:Fortifications,wave:number,command?:CommandRecord){
 if(!fort||!inRange(fort.tower,buildBudget(wave))||!inRange(fort.ward,buildBudget(wave)))return false
 // An old save earned a single order per camp. Don't allow a damaged
 // four-site record to claim the new allowance by dropping its sites.
 if(fort.sites===undefined)return fort.tower+fort.ward<=wave/3
 if(!Array.isArray(fort.sites)||fort.sites.length!==siteCount)return false
 let tower=0,ward=0
 for(const site of fort.sites){
  if(site===null)continue
  if(!site||!inRange(site.level,maxSiteLevel,1)||typeof site.art!=='string')return false
  if(site.kind==='tower'&&Object.hasOwn(towers,site.art))tower+=site.level
  else if(site.kind==='ward'&&Object.hasOwn(formations,site.art))ward+=site.level
  else return false
  if(arts[site.art].cost&&(!Array.isArray(command?.unlocked)||!command.unlocked.includes(site.art)))return false
 }
 return tower===fort.tower&&ward===fort.ward&&tower+ward<=buildBudget(wave)
}
function list(v:unknown,n:number,test:(x:number)=>boolean):v is number[]{
 return Array.isArray(v)&&v.length===n&&Array.from(v).every(test)
}
export function migrate(value:unknown):CampaignRecord|undefined{
 if(!value||typeof value!=='object')return
 const v=value as CampaignRecord
 const campaign:unknown=v.campaign
 if(campaign!==undefined&&(v.version!==2||!isCampaign(campaign)||campaign==='coast'))return
 const {wave,hp,gold,gems,level,mana}=v
 const levels=initialTraining()
 if(v.version===2&&v.training!==undefined){
  if(!v.training||typeof v.training!=='object'||Array.isArray(v.training))return
  for(const key of branches){
   const rank=v.training[key]
   if(!inRange(rank,training[key].cost.length))return
   levels[key]=rank
  }
 }
 if(![wave,level,gold,gems].every(Number.isSafeInteger)||![hp,mana].every(Number.isFinite)||wave<1||wave>10||level<1||gold<0||gems<0||
    hp<=0||hp>trainingValue('walls',levels.walls)||mana<0||mana>trainingValue('mana',levels.mana))return
 if(v.version===1)return {version:1,wave,hp,gold,gems,level,mana}
 if(v.version!==2)return
 const {intermission,earned,weapon,tiers,ranks,picked,cooldowns}=v
 if(typeof intermission!=='boolean'||(intermission&&wave===10)||!Number.isSafeInteger(earned)||earned<0||
   !inRange(weapon,2)||!list(tiers,3,t=>inRange(t,5,1))||!list(ranks,cards.length,r=>inRange(r,3))||
   ![2,4].includes(cooldowns?.length)||!list(cooldowns,cooldowns.length,c=>Number.isFinite(c)&&c>=0)||
   !inRange(v.ultimate??0,100)||!inRange(picked,cards.length-1,-1))return
 const taken=ranks.reduce((a,b)=>a+b,0)
 const fort=v.fortifications
 if(v.battle!==undefined&&(v.battle!==true||!v.unified))return
 if(fort!==undefined&&(!v.unified||!validFort(fort,wave,v.command)))return
 if(v.unified!==undefined){
  const {totals}=campaigns[v.campaign??'coast']
  // The old counter had to sit between two quotas. Timed waves allow extra
  // kills until the final column, and can be defended below the speed target.
  const validKills=v.battle?inRange(v.kills!,100000):inRange(v.kills!,totals[wave+1]-1,totals[wave])
  if(v.unified!==true||!intermission||!campAfter(wave)||!validKills||taken>wave||
    (picked!==-1)!==(taken===wave))return
 }else if((!intermission&&(earned||picked!==-1))||taken>wave-1+Number(picked!==-1))return
 if(picked!==-1&&(!ranks[picked]||!offerIds(wave,ranks,picked).includes(picked)))return
 const command=v.command
 if(v.challenge!==undefined&&(!v.unified||!validChallenge(v.challenge)))return
 if(v.fate!==undefined&&(!v.unified||!validFate(v.fate,wave)))return
 if(command!==undefined&&(!v.unified||!validCommand(command,soulIncome(v.campaign??'coast',v.kills!,v.battle),restoreRun(v.run,wave).seconds,fort)))return
 return {version:2,wave,hp,gold,gems,level,mana,intermission,earned,weapon,tiers:[...tiers],ranks:[...ranks],picked,cooldowns:[...cooldowns],ultimate:v.ultimate??0,training:levels,
  ...(v.fate?{fate:copyFate(v.fate)}:{}),
  ...(v.battle?{battle:true}:{}),
  ...(v.challenge?{challenge:{mode:v.challenge.mode,casts:v.challenge.casts,bonus:v.challenge.bonus,elites:v.challenge.elites}}:{}),
  ...(command?{command:{...command,unlocked:[...command.unlocked],...(command.last?{last:{...command.last}}:{}),
   ...(command.vital?{vital:{...command.vital}}:{})}}:{}),
  ...(fort?{fortifications:{tower:fort.tower,ward:fort.ward,sites:copySites(fort,command)}}:{}),
  ...(v.unified?{unified:true,kills:v.kills,run:restoreRun(v.run,wave)}:{}),...(v.campaign?{campaign:v.campaign}:{})}
}
function recordMode(data?:CampaignRecord|null):Trial{
 return data?.version===2?data.challenge?.mode??'normal':'normal'
}
export async function checkpoint(data?:CampaignRecord|null,campaign:Campaign=data?.campaign??'coast',unified=data?.version===2&&!!data.unified,mode:Trial=recordMode(data)){
 // Keep the original coast key in place so old v1 and v2 checkpoints still work.
 const key=unified?campaign+'-unified'+(mode==='normal'?'':'-'+mode):saveKeys[campaign]
 if(data&&recordMode(data)!==mode)throw Error('Wrong difficulty slot')
 if(data&&((data.campaign??'coast')!==campaign||(data.version===2&&!!data.unified)!==unified))throw Error('Wrong campaign slot')
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
 const req=indexedDB.open('hai-long-quan',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('campaign')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>resolve(req.result)
 })
 return new Promise<CampaignRecord|undefined>((resolve,reject)=>{
 const tx=db.transaction('campaign',data===undefined?'readonly':'readwrite')
 const store=tx.objectStore('campaign')
 const req=data===undefined?store.get(key):data?store.put(data,key):store.delete(key)
 tx.oncomplete=()=>{
  const record=migrate(req.result)
  resolve(record&&recordMode(record)===mode&&(record.campaign??'coast')===campaign&&(record.version===2&&!!record.unified)===unified?record:undefined)
 }
 tx.onabort=()=>reject(tx.error)
 db.close()
 })
}
