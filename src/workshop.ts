import type {Game} from './game'
import {cards, maxTier, tierCost} from './progression'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {fortress} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import balance from './balance.json'
import './workshop.css'

export const roman=['','I','II','III','IV','V']
const tones=['#28dbdf','#c187ff','#ff8234','#78e353','#ffcc54','#59adff']
const colors=['#005768','#491485','#8e280e','#126246','#9b5911','#154db3']
const trim=(v:number)=>Number(v.toFixed(2)).toLocaleString('vi-VN')
const button=(a:string,label:string,cl='',extra='')=>`<button class="${cl}" data-a="${a}" ${extra}>${label}</button>`
const pressed=(active:boolean)=>'aria-pressed="'+active+'"'
const gem=(n:number)=>`<span class="gem" title="Linh Thạch">♦ ${n}</span>`
const coin=(n:number)=>`<span class="coin" title="Kim Nguyên">${n}</span>`
const art=(id:number)=>`<i class="spell" style="background-position:${id%3*50}% ${id>2?100:0}%"></i>`

export function collected(game:Game){
 return '<div class="collected">'+game.ranks.map((n,id)=>n?
  `<span title="${cards[id].description(n)}">${art(id)}${cards[id].name} ${roman[n]}</span>`:'').join('')+'</div>'
}

export class Workshop {
 forging=false
 weapon=0
 tier=1
 chosen=-1
 forged=false

 reset(game:Game){
  this.forging=this.forged=false
  this.weapon=game.weapon
  this.tier=Math.min(maxTier,game.tiers[this.weapon]+1)
  this.chosen=game.picked<0?game.offers[1]:game.picked
 }

 handle(a:string,game:Game,save:()=>void){
  const [kind,value]=a.split('-')
  const id=Number(value)
  this.forged=false
  if(kind==='forge')this.forging=true
  if(kind==='cards')this.forging=false
  if(kind==='select'&&game.picked<0&&game.offers.includes(id))this.chosen=id
  if(kind==='claim'&&!this.forging&&game.pickCard(this.chosen))save()
  if(kind==='weapon'&&weapons[id]){
   this.weapon=id
   this.tier=Math.min(maxTier,game.tiers[id]+1)
  }
  if(kind==='tier'&&roman[id])this.tier=id
  if(kind==='evolve'&&this.forging&&this.tier===game.tiers[this.weapon]+1&&game.evolve(this.weapon)){
   this.forged=true
   save()
  }
 }

 html(game:Game,earned:number,warning:string){
  const back=this.forging?button('cards','« Trở lại'):button('menu','« Trang chủ')
  return `<div class="work-top">${back}<div class="purse">${coin(game.gold)} ${gem(game.gems)}</div></div>
   ${this.forging?this.forge(game):this.reward(game,earned)}
   <div id="note" role="status">${warning}</div>`
 }

 private reward(game:Game,earned:number){
  const claimed=game.picked!==-1
  const choice=game.offers.map(id=>{
   const selected=this.chosen===id
   const rank=game.ranks[id]+Number(game.picked!==id)
   const badge=claimed&&selected?'✓ Đã nhận':'Bậc '+roman[rank]
   return button('select-'+id,`<span class="shell">${art(id)}
    <span class="detail"><b>${cards[id].name}</b><span>${cards[id].description(rank)}</span></span>
    <span class="filigree"></span></span><em>${badge}</em>`,
    'blessing',`style="--tone:${tones[id]};--ink:${colors[id]}" ${pressed(selected)} ${claimed?'disabled':''}`)
  }).join('')
  const headline=claimed?'Đã nhận '+cards[game.picked].name:'Chọn nâng cấp'
  return `<div class="reward-title"><h2>${headline}</h2>
   <div>Đợt ${game.wave} · +${earned} Kim Nguyên <span>◆</span> ${claimed?'Hiệu lực đến hết trận':'Chọn 1 trong 3 thẻ miễn phí'}</div></div>
   <div class="deck ${claimed?'claimed':''}">${choice}</div>
   <div class="decision">${claimed?button('next','Vào đợt '+(game.wave+1)+' »','seal'):button('claim','Xác nhận','seal')}</div>
   <div class="camp">
   ${button('forge','Tiến hóa vũ khí','forge-link')}
   ${button('repair',`Sửa thành +${fortress.repairAmount}　${coin(fortress.repairCost)}<sub>Thành ${game.hp} / ${fortress.maxHp}</sub>`,'',game.hp>=fortress.maxHp||game.gold<fortress.repairCost?'disabled':'')}
   ${button('upgrade',`Tăng sát thương　${coin(game.upgradeCost)}<sub>Cấp ${game.level} · +${balance.damagePerLevel*100}% cơ bản</sub>`,'',game.gold<game.upgradeCost?'disabled':'')}
   ${claimed?'':button('next','Bỏ qua thẻ »','skip')}
   </div>`
 }

 private forge(game:Game){
  const i=this.weapon,t=this.tier,current=game.tiers[i]
  const tabs=weapons.map((w,j)=>button('weapon-'+j,w.name+' '+roman[game.tiers[j]],'',pressed(i===j))).join('')
  const strip=Array.from({length:maxTier},(_,j)=>{
   const n=j+1,owned=n<=current
   const state=n===current?'Đang dùng':owned?'Đã mở':'Xem trước'
   return button('tier-'+n,`<img alt=""><b>${roman[n]}</b>${n>current+1?'<i aria-hidden="true"></i>':''}`,
    n>current+1?'locked':owned?'owned':'',pressed(t===n)+' aria-label="Bậc '+roman[n]+' · '+state+'"')
  }).join('')
  const before=game.stats(i),after=game.stats(i,t)
  const stat=(label:string,from:number,to:number,unit='')=>
   `<div>${label}<b>${trim(from)}${unit}${from===to?'':` <span>→ ${trim(to)}${unit}</span>`}</b></div>`
  const cost=tierCost(t)
  const enough=cost.gold<=game.gold&&cost.gems<=game.gems
  const allowed=t===current+1&&enough
  const missing=[cost.gold>game.gold?(cost.gold-game.gold)+' Kim Nguyên':'',cost.gems>game.gems?(cost.gems-game.gems)+' Linh Thạch':''].filter(Boolean)
  const hint=t<current?'Đã mở · Đang dùng bậc '+roman[current]:
   t===current?(this.forged?'Đã tiến hóa lên bậc ':'Đang dùng bậc ')+roman[t]+(current===maxTier?' · Tối đa':''):
   t>current+1?'Cần mở bậc '+roman[t-1]+' trước':enough?'Từ bậc '+roman[current]+' lên bậc '+roman[t]:'Còn thiếu '+missing.join(' và ')
  const costLabel=coin(cost.gold)+(cost.gems?' '+gem(cost.gems):'')
  const cta=t<=current?(current===maxTier?button('cards','Trở lại','seal'):button('tier-'+(current+1),'Xem bậc '+roman[current+1],'seal')):
   button('evolve','Tiến hóa　'+costLabel,'seal',allowed?'':'disabled')
  return `<div class="forge-title"><h2>Tiến hóa vũ khí</h2><div class="tabs">${tabs}</div></div>
   <div id="showcase" class="${this.forged?'success':''}" aria-label="${weapons[i].name} bậc ${roman[t]}"></div>
   <div class="compare ${t<current?'past':''}">
    ${stat('Sát thương',before.damage,after.damage)}
    ${stat('Tốc độ bắn',before.fireRatePerSecond,after.fireRatePerSecond,'/s')}
    ${stat('Nạp đạn',before.reloadSeconds,after.reloadSeconds,'s')}
   </div>
   <div class="tiers">${strip}</div>
   <div class="condition" role="status">${hint}</div><div class="decision">${cta}</div>`
 }
}
