import type {Game,Enemy} from './game'
import {regions} from './omens'
import type {Campaign} from './campaigns'

export const trials={
 normal:{name:'Thường',life:1,power:1,pace:1,bonus:0,jade:0,rare:.05},
 nightmare:{name:'Ác Mộng',life:1.17,power:1.32,pace:1.09,bonus:24,jade:1,rare:.13},
 calamity:{name:'Thiên Kiếp',life:1.52,power:1.75,pace:1.18,bonus:45,jade:2,rare:.23}
}
export type Trial=keyof typeof trials
export const trialIds=Object.keys(trials) as Trial[]
export const isTrial=(v:unknown):v is Trial=>typeof v==='string'&&Object.hasOwn(trials,v)
export const eliteArts={
 barrier:['Kim Giáp','Bắn hai lần để phá giáp'],
 mend:['Hồi Nguyên','Dồn sát thương trước khi tự hồi'],
 fury:['Cuồng Kích','Đóng băng để dập cuồng kích']
}
export type Elite=keyof typeof eliteArts
export const bossArts={
 ambush:'Phục binh', iron:'Thiết giáp', drain:'Hút sinh'
}
export type Tactic=keyof typeof bossArts
const tactics=Object.keys(bossArts) as Tactic[]
const arts=Object.keys(eliteArts) as Elite[]
// Separate, deterministic streams for elite and boss abilities, independent of frame count.
function draw(seed:number,salt:number){
 let x=Math.imul(seed^Math.imul(salt,0x9e3779b1),0x45d9f3b)
 x=Math.imul(x^(x>>>16),0x45d9f3b)
 return ((x^(x>>>16))>>>0)/4294967296
}
const noviceWard:Record<Campaign,number>={mountain:.25,coast:.37,grove:.60,heaven:.73,abyss:.26}
// A naval landing and a mountain column already put more bodies on the wall.
const veteranLife:Record<Campaign,number>={mountain:1.39,coast:1.06,grove:2.26,heaven:2.30,abyss:2.04}
const parSeconds:Record<Campaign,number>={mountain:215,coast:125,grove:155,heaven:180,abyss:175}
export type ChallengeRecord={mode:Trial,casts:number,elites:number,bonus:number}
export function validChallenge(c:ChallengeRecord){
 return !!c&&isTrial(c.mode)&&Number.isInteger(c.casts)&&c.casts>=0&&c.casts<=15&&
  Number.isInteger(c.elites)&&c.elites>=0&&c.elites<=50&&Number.isSafeInteger(c.bonus)&&c.bonus>=0&&c.bonus<=10000
}
export class Challenge {
 mode:Trial='normal'
 casts=0
 elites=0
 bonus=0
 intensity:'learning'|'steady'|'veteran'='steady'
 private wallScale=1
 private recovery=false
 private rallyUsed=false
 private rallyUntil=0
 get rules(){return trials[this.mode]}
 get pace(){return this.rules.pace*(this.intensity==='veteran'?1.08:1)}
 get rare(){return this.rules.rare+(this.intensity==='veteran'?.09:0)}
 record():ChallengeRecord{
  const {mode,casts,elites,bonus}=this
  return {mode,casts,elites,bonus}
 }
 assess(g:Game){
  const {seconds,shots,hits}=g.run
  // A timed defence can outlast the old quota several times over. Judge
  // pressure against local kill pace rather than the previous finish line.
  const par=g.battle?g.kills/g.battle.expectedRate:
   parSeconds[g.campaign]*(.10+.9*g.kills/g.quota)
  const active=shots>=10&&hits>0
  const struggling=active&&seconds>par*1.24&&g.wave>=2&&(hits/shots<.65||seconds>par*1.48)
  this.recovery=g.director.failures>=2
  const expert=active&&g.wave>=4&&seconds<par*(g.beach||g.mountain?1.20:1.30)&&g.healthPercent>=42&&!this.recovery
  this.intensity=expert?'veteran':struggling&&this.mode==='normal'?'learning':'steady'
  const base=g.wave<=3&&this.mode==='normal'&&(hits||g.kills||this.casts)?.72:1
  const support=this.intensity==='learning'?(g.battle&&g.beach?.56:noviceWard[g.campaign]):1
  // A new ship can land a full squad in seconds. Do not amplify the entire
  // landing as much as a longer, staggered march in the inland regions.
  const surge=g.beach?1.08:g.mountain?1.4:g.wave>=7?1.72:1.38
  this.wallScale=Math.min(base,support)*(this.recovery?.78:expert?surge:1)
 }
 // Rally once per leg. A card pause never renews it, and idle defence cannot trigger it.
 depart(){this.rallyUsed=false;this.rallyUntil=0}
 incoming(g:Game,power:number){
  if(power<=0)return 0
  if(this.recovery&&!this.rallyUsed&&g.healthPercent<=42&&g.run.hits>0){
   this.rallyUsed=true
   this.rallyUntil=g.run.seconds+7
   g.mana=g.maxMana
   g.announce('Hộ thành · Miễn sát thương 7 giây')
  }
  if(g.run.seconds<this.rallyUntil)return 0
  return Math.max(1,Math.round(power*this.rules.power*this.wallScale))
 }
 wardLeft(g:Game){return Math.max(0,this.rallyUntil-g.run.seconds)}
 recruit(g:Game,e:Enemy){
  if(e.def.isBoss)e.strategy=tactics[Math.floor(draw(g.director.seed,100)*tactics.length)]
  const waveScale=this.intensity==='veteran'?(g.wave>=7?1:.65)*(this.mode==='normal'?1.08:.64):0
  // Cap stacking between the two pressure sources on the most crowded fronts.
  const hp=this.rules.life
  const base=g.beach||g.mountain?1+(hp-1)*.52:hp
  const life=base*(1+(veteranLife[g.campaign]-1)*waveScale)
  if(life!==1)e.hp=e.maxHp=Math.ceil(e.maxHp*life)
 }
 promote(g:Game,e:Enemy){
  if(g.wave<4||this.recovery)return
  const rate=this.mode==='calamity'?1:this.mode==='nightmare'?.8:this.intensity==='veteran'?.75:.45
  if(draw(g.director.seed,g.wave+20)>=rate)return
  const art=arts[Math.floor(draw(g.director.seed,g.wave+40)*(e.def.fortressDamage?arts.length:2))]
  e.elite={art,charges:2}
  e.def={...e.def,name:e.def.name+' · '+eliteArts[art][0]}
  e.hp=e.maxHp=Math.max(150,Math.ceil(e.maxHp*1.3))
  e.omenScale=Math.max(e.omenScale??1,1.24)
  if(art==='fury')e.def.fortressDamage*=2
  return art
 }
 mitigate(e:Enemy,power:number){
  if(e.strategy==='iron'&&e.awakening?.left)return Math.max(1,Math.round(power*.55))
  const a=e.elite
  if(!a||power<=0)return power
  if(a.art==='barrier'&&a.charges>0){a.charges--;return Math.max(1,Math.round(power*.35))}
  if(a.art==='mend'&&a.charges>0&&power<e.hp&&e.hp-power<=e.maxHp*.5)a.healIn??=3
  return power
 }
 tick(e:Enemy,dt:number){
  const a=e.elite!
  if(e.frozen>0){
   if(a.art==='fury'&&a.charges){a.charges=0;e.def.fortressDamage/=2}
   return
  }
  if(a.healIn!==undefined&&(a.healIn-=dt)<=0){
   e.hp=Math.min(e.maxHp,e.hp+Math.ceil(e.maxHp*.24))
   a.healIn=undefined;a.charges--
  }
 }
 ritual(g:Game,e:Enemy){
  if(e.strategy==='drain')e.hp=Math.min(e.maxHp,e.hp+Math.round(e.maxHp*.08))
  if(e.strategy==='ambush'){
   const unit=regions[g.campaign].sky[2]
   for(const side of [-1,1] as const)g.eventUnit(unit,side,0)
  }
 }
 reward(g:Game,final=false){
  const gold=this.rules.bonus+(final&&g.bossSlain?150:0)
  this.bonus+=gold
  g.gold+=gold
  if(final||g.wave%3===0)g.gems+=this.rules.jade+Number(final&&g.bossSlain)
 }
}
