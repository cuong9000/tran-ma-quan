import type {Game} from './game'
import {cards, maxTier, tierCost} from './progression'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {fortress} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import balance from './balance.json'
import {icon} from './treasure'
import {branches,training,trainingValue,type Branch} from './training'
import type {Absorption} from './relicStage'
import './workshop.css'
import './relicCards.css'
import './training.css'
import {DefensePlan} from './defensePlan'
import './construction.css'
import './wardCards.css'

export const roman=['','I','II','III','IV','V']
const trim=(v:number)=>Number(v.toFixed(2)).toLocaleString('vi-VN')
const button=(a:string,label:string,cl='',extra='')=>`<button type="button" class="${cl}" data-a="${a}" ${extra}>${label}</button>`
const pressed=(active:boolean)=>'aria-pressed="'+active+'"'
const gem=(n:number)=>`<span class="gem" title="Linh Thạch" aria-label="${n} Linh Thạch">${icon('gem')}${n}</span>`
const coin=(n:number)=>`<span class="coin" title="Kim Nguyên" aria-label="${n} Kim Nguyên">${icon('coin')}${n.toLocaleString('vi-VN')}</span>`
const art=(id:number)=>`<i class="spell" style="background-position:${id%3*50}% ${id>2?100:0}%"></i>`
const flourish=`<svg aria-hidden="true" viewBox="0 0 144 32" fill="none" stroke="currentColor">
 <path d="M0 17H65Q77 17 79 10T73 3C62 3 63 14 77 14C91 14 89 2 105 2Q91 7 99 12Q106 17 125 16M61 22Q95 29 110 15M38 13Q96 12 86 24C80 33 74 25 80 24" />
 <path fill="currentColor" stroke="none" d="M7 17Q60 18 91 15Q75 21 47 18ZM49 9C72 12 83 2 96 2C78 6 81 16 49 9ZM69 20Q104 27 110 8Q121 2 128 7Q114 6 111 14Q99 32 69 20ZM125 16L135 10L144 16L135 22ZM111 16L117 13L123 16L117 19Z"/>
 </svg>`
const heading=(text:string)=>`<h2>${flourish}<span>${text}</span>${flourish}</h2>`
const names=['Nỏ','Pháo','Cung']
const grades=['','Linh phẩm','Tiên phẩm','Thần phẩm']
const tints=['#4ff2e4','#ce98ff','#ffac4c','#95ec89','#ffe07b','#7fcdff']
export function collected(game:Game){
 return '<div class="collected">'+game.ranks.map((n,id)=>n?
  `<span title="${cards[id].description(n)}">${art(id)}${cards[id].name} ${roman[n]}</span>`:'').join('')+'</div>'
}

const tracks = {
 walls:  ['Tường thành','citadel','Máu tối đa','Mỗi bậc tăng cả máu hiện tại và máu tối đa của thành.'],
 repair: ['Tu bổ','repair','Máu mỗi lần sửa',`Mỗi lần sửa vẫn tốn ${fortress.repairCost} Kim Nguyên. Máu hồi không vượt quá giới hạn của thành.`],
 mana:   ['Linh lực','gem','Linh lực tối đa','Nhận ngay phần linh lực tăng thêm. Thẻ Linh Tuyền vẫn tăng tốc độ hồi.'],
 power:  ['Pháp lực','attack','Sát thương kỹ năng','Tăng sát thương của Lôi, Hỏa và Kiếm, kể cả các lần đốt cháy của Thiên Hỏa.'],
 haste:  ['Hồi chiêu','reload','Giảm thời gian hồi','Áp dụng cho cả bốn kỹ năng. Các chiêu đang hồi giữ nguyên phần trăm tiến độ.']
} as const

const crests=(level:number)=>`<span class="marks" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=level?'lit':''}"></i>`).join('')}</span>`
const siteNames:Record<Branch,string>={
 walls:'Cổng thành',repair:'Tiệm rèn',mana:'Tụ Linh Tháp',power:'Điện Ngự Pháp',haste:'Đài Quan Tinh'
}
const grade=(n:number)=>n?'Bậc '+roman[n]:'Cơ bản'
function successBanner(item:string,tier:number,gain:string,built=false){
 return `<div class="upgrade-success" role="status">
  <div class="success-medal" aria-hidden="true">${icon('check')}</div>
  <div><b>${built?'Xây dựng thành công':'Nâng bậc thành công'}</b><div><span>${item}</span> · <span>${grade(tier)}</span></div>${gain}</div>
 </div>`
}

function trainingPanel(game:Game,key:Branch,bought:boolean,detail:boolean){
 const title=`<div class="training-title">${heading(game.unified?'Nội thành':'Thành & Phép')}<span>${game.regionName}</span></div>`
 if(!detail){
  const choices=branches.map((id,i)=>{
   const name=tracks[id][0],rank=game.training[id]
   const plus=id!=='walls'&&!rank?'<i class="site-plus" aria-hidden="true">+</i>':''
   return button('branch-'+id,`${plus}<span class="site-label"><span>${name}</span>${rank?`<b>${roman[rank]}</b>`:''}</span>`,
    'branch',`data-site="${id}" aria-label="${name}, bậc ${rank}" aria-keyshortcuts="${i+1}"`)
  }).join('')
  const district=game.unified?button('preview-dragon','<span>Điện thần thú</span>','city-sanctum','aria-keyshortcuts="6"')+
   game.garrison.sites.map((site,i)=>{
    const place=(i<2?'Cánh trái':'Cánh phải')+' · '+(i===0||i===3?'Bệ ngoài':'Bệ trong')
    const label='Phòng tuyến · '+place+' · '+(site?'Bậc '+roman[site.level]:'Chưa xây')
    return button('citypost-'+i,`<b><span>${site?roman[site.level]:'+'}</span></b>`,
     'city-pad'+(site?' occupied':''),`data-pad="${i}" aria-label="${label}" title="${label}"`)
   }).join(''):''
  return `${title}<div id="training-view" class="city-overview">
   <div class="branches" role="group" aria-label="Chọn nâng cấp">${choices}${district}</div>
  </div>`
 }
 const [name,,label,description]=tracks[key]
 const rank=game.training[key],price=training[key].cost[rank],max=price===undefined
 const building=rank===0&&key!=='walls'
 const stat=(n:number)=>{
  const value=trainingValue(key,n)
  return key==='haste'?(100-value)+'%':key==='power'?value+'%':trim(value)
 }
 const message=max?'Đã đạt bậc tối đa':price>game.gold?'Thiếu '+trim(price-game.gold)+' Kim Nguyên':''
 const route=key==='repair'?button('cityforge',icon('forge')+'<span>Lò rèn</span>','city-service','aria-keyshortcuts="8"'):
  key==='walls'&&game.unified?button('cityfort',icon('citadel')+'<span>Phòng tuyến</span><b>'+game.garrison.orders(game)+'</b>','city-service','aria-keyshortcuts="7"'):''
 const benefit=bought?`<div class="received"><span>${label}</span> ${stat(rank-1)} → <strong>${stat(rank)}</strong></div>`:''
 return `${title}
  <div class="training-body">
   <div id="training-view">
    ${button('wide','Toàn cảnh','wide','aria-keyshortcuts="Escape"')}
    ${route}
    ${bought?successBanner(siteNames[key],rank,benefit,key!=='walls'&&rank===1):`<div class="demonstration"><span>${max?'Đang minh họa':building?'Xem trước xây dựng':'Xem trước nâng bậc'}</span><i></i></div>`}
   </div>
   <div class="training-info" data-branch="${key}">
    <span class="city-function">${name}</span>
    <h3>${siteNames[key]}</h3>${crests(rank)}
    <div class="rank-line"><span>${building?'Nền móng':grade(rank)}</span>${max?'':` → ${roman[rank+1]}`}</div>
    <div class="training-stat"><span>${label}</span><b>${stat(rank)}${max?'':` → <strong>${stat(rank+1)}</strong>`}</b></div>
    <p>${description}</p>
    ${key==='power'&&!message?'<em class="spell-types">Lôi · Hỏa · Kiếm</em>':''}
    ${message?`<div class="train-hint" role="status">${message}</div>`:''}
    ${max?button('wide','Toàn cảnh','seal'):button('train-'+key,`<span>${building?'Xây dựng':'Nâng bậc'}</span> ${coin(price)}`,'seal',game.gold<price?'disabled':'')}
    <small>Nâng cấp có hiệu lực đến hết chiến dịch</small>
   </div>
  </div>`
}

export class Workshop {
 page:'rewards'|'forging'|'training'|'construction'='rewards'
 get forging(){return this.page==='forging'}
 branch:Branch='walls'
 detail=false
 trainingCue=0
 bought=false
 weapon=0
 tier=1
 chosen=-1
 absorbed?:Absorption
 plan=new DefensePlan()
 forged=false
 cityReturn=false

 reset(game:Game){
  this.plan.reset()
  this.absorbed=undefined
  this.cityReturn=false
  this.page='rewards'
  this.branch='walls'
  this.detail=false
  this.trainingCue++
  this.forged=this.bought=false
  this.weapon=game.weapon
  this.tier=Math.min(maxTier,game.tiers[this.weapon]+1)
  this.chosen=game.picked<0?game.offers[1]:game.picked
 }

 handle(a:string,game:Game,save:()=>void){
  const [kind,value]=a.split('-')
  const id=Number(value)
  this.forged=this.bought=false
  this.absorbed=undefined
  if(game.cardBreak&&kind!=='select'&&kind!=='claim')return
  if(this.page==='training'){
   if(a==='cityforge'){
    this.cityReturn=true
    this.page='forging'
    return
   }
   if(game.unified&&(a==='cityfort'||kind==='citypost'&&Number.isInteger(id)&&id>=0&&id<4)){
    this.cityReturn=true
    this.page='construction'
    this.plan.reset()
    if(kind==='citypost')this.plan.select(game,id)
    return
   }
  }
  if(kind==='forge')this.page='forging'
  if(kind==='training'||kind==='cards'&&this.cityReturn){
   this.cityReturn=false
   this.page='training';this.branch='walls';this.detail=false;this.trainingCue++
   return
  }
  if(kind==='cards')this.page='rewards'
  if((kind==='construct'||kind==='arts')&&game.unified){
   this.page='construction'
  }
  if(this.page==='construction'){
   this.bought=this.plan.handle(a,game)
   if(this.bought)save()
   return
  }
  if(this.page==='training'){
   const key=branches.find(k=>k===value)
   if(kind==='branch'&&key){this.branch=key;this.detail=true;this.trainingCue++}
   if(kind==='wide'){this.branch='walls';this.detail=false;this.trainingCue++}
   if(kind==='train'&&this.detail&&key===this.branch&&game.train(key)){
    this.bought=true
    this.trainingCue++
    save()
   }
   return
  }
  if(kind==='select'&&game.picked<0&&game.offers.includes(id))this.chosen=id
  if(kind==='claim'&&this.page==='rewards'){
   const index=game.offers.indexOf(this.chosen)
   if(index<0||!game.pickCard(this.chosen))return
   this.absorbed={id:this.chosen,index,rank:game.ranks[this.chosen]}
   if(game.pendingCards)this.chosen=game.offers[1]
   save()
  }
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
  if(this.page==='construction')return this.plan.html(game,warning,this.cityReturn)
  const back=game.cardBreak?button('next',icon('back')+'Trở lại trận','return'):
   this.page!=='rewards'?button('cards',icon('back')+(this.cityReturn?'Nội thành':'Trở lại'),'return'):button('menu',icon('back')+'Trang chủ','return')
  return `<div class="work-top">${back}
   <div class="purse">${coin(game.gold)}${gem(game.gems)}</div></div>
   ${this.page==='training'?trainingPanel(game,this.branch,this.bought,this.detail):this.forging?this.forge(game):this.reward(game,earned)}
   <div id="note" role="status">${warning}</div>`
 }

 private reward(game:Game,earned:number){
  const claimed=game.picked!==-1
  const choice=game.offers.map((id,index)=>{
   const selected=this.chosen===id
   const rank=game.ranks[id]+Number(game.picked!==id)
   const badge=grades[rank]
   const description=cards[id].description(rank).replace(/(\d+%?)/g,'<strong>$1</strong>')
   return button('select-'+id,`
    <span class="inscription">
     <span class="rank"><i>${roman[rank]}</i><span>${badge}</span></span>
     <span class="detail"><b>${cards[id].name}</b><span>${description}</span></span>
     <span class="pick-mark" aria-hidden="true">${icon('check')}</span>
    </span>`,
    'blessing',`style="--tone:${tints[id]}" data-art="${id}" data-rank="${rank}" aria-keyshortcuts="${index+1}" ${pressed(selected)} ${claimed?'disabled':''}`)
  }).join('')
  const service=(a:'repair'|'upgrade',label:string,summary:string,price:number,disabled:boolean)=>
   button(a,icon(a)+`<span>${label}<small>${summary}</small></span>`+coin(price),'service',disabled?'disabled':'')
  const full=game.hp>=game.maxHp
  const next=game.cardBreak?'Tiếp tục chiến đấu':'Vào đợt '+(game.wave+1)
  const later=game.unified?(game.cardBreak?'Để sau':'Giữ thẻ · '+next):'Bỏ qua thẻ'
  const entry=game.cardBreak?'Đợt '+game.wave+' · Tạm dừng':`Đợt ${game.wave} hoàn thành <i></i> +${earned} Kim Nguyên`
  return `<div class="reward-title">
   <div class="milestone">${entry}</div>
   ${heading(claimed?'Đã nhận '+cards[game.picked].name:'Chọn pháp bảo')}
   <div class="guidance">${claimed&&game.garrison.orders(game)?'Còn lệnh xây dựng · Dựng tháp để hỗ trợ bắn':claimed?'Hiệu lực đến hết chiến dịch':game.unified?'Chọn 1 trong 3 · Còn '+game.pendingCards+' lượt':'Chọn 1 trong 3 pháp bảo miễn phí'}</div></div>
   <div class="deck ${claimed?'claimed':''}">${choice}</div>
   <div class="decision">
    ${button('relic-preview','<i aria-hidden="true"></i><span>Xem thử</span>','relic-try','aria-keyshortcuts="V" aria-haspopup="dialog"')}
    ${claimed?button('next',next,'seal'):button('claim','Hấp thụ','seal')}
    ${claimed?'':button('next',later+icon('back'),'skip')}</div>
   ${game.cardBreak?'':`<div class="camp${game.unified?' fortified':''}">
   ${game.unified?button('construct',icon('citadel')+'<span>Xây dựng · '+game.garrison.orders(game)+'</span>','forge-link builder'):''}
   ${button('forge',icon('forge')+'<span>Tiến hóa vũ khí</span>'+icon('back'),'forge-link')}
   ${button('training',icon('citadel')+'<span>Thành & Phép</span>'+icon('back'),'forge-link')}
   ${service('repair','Sửa thành',full?'Thành đã đầy máu':game.hp+'/'+game.maxHp+' +'+Math.min(game.repairAmount,game.maxHp-game.hp),fortress.repairCost,full||game.gold<fortress.repairCost)}
   ${service('upgrade','Tăng sát thương','Cấp '+game.level+' · +'+balance.damagePerLevel*100+'% cơ bản',game.upgradeCost,game.gold<game.upgradeCost)}
   </div>`}`
 }

 private forge(game:Game){
  const i=this.weapon,t=this.tier,current=game.tiers[i]
  const tabs=weapons.map((w,j)=>button('weapon-'+j,`<i style="background-position:${50*j}% 100%"></i><span class="long-name">${w.name}</span><span class="short-name">${names[j]}</span>`,'',pressed(i===j)+' aria-label="'+w.name+' bậc '+roman[game.tiers[j]]+'"')).join('')
  const strip=Array.from({length:maxTier},(_,j)=>{
   const n=j+1,owned=n<=current
   const state=n===current?'Đang dùng':owned?'Đã mở':n===current+1?'Xem trước':'Còn khóa'
   const symbol=n>current+1?'lock':owned?'check':null
   return button('tier-'+n,`<img alt=""><b>${roman[n]}</b>${symbol?icon(symbol):''}`,
    n>current+1?'locked':owned?'owned':'',pressed(t===n)+' aria-label="Bậc '+roman[n]+' · '+state+'"')
  }).join('')
  const before=game.stats(i),after=game.stats(i,t)
  const stat=(symbol:'attack'|'speed'|'reload',label:string,from:number,to:number,unit='')=>
   `<div class="stat">${icon(symbol)}<span>${label}</span><b>${trim(from)}${unit}</b>${from===to?'':`<i>→</i><strong>${trim(to)}${unit}</strong>`}</div>`
  const cost=tierCost(t)
  const enough=cost.gold<=game.gold&&cost.gems<=game.gems
  const allowed=t===current+1&&enough
  const missing=[cost.gold>game.gold?(cost.gold-game.gold)+' Kim Nguyên':'',cost.gems>game.gems?(cost.gems-game.gems)+' Linh Thạch':''].filter(Boolean)
  const hint=t<current?'Đã mở · Đang dùng bậc '+roman[current]:
   t===current?(this.forged?'Đã tiến hóa lên bậc ':'Đang dùng bậc ')+roman[t]+(current===maxTier?' · Tối đa':''):
   t>current+1?'Cần mở bậc '+roman[t-1]+' trước':enough?'':'Thiếu '+missing.join(' và ')
  const costLabel=coin(cost.gold)+(cost.gems?gem(cost.gems):'')
  const cta=t<=current?(current===maxTier?button('cards','Trở lại','seal'):button('tier-'+(current+1),'Xem bậc '+roman[current+1],'seal')):
   button('evolve','Tiến hóa','seal',allowed?'':'disabled')
  return `<div class="forge-title">${heading('Tiến hóa vũ khí')}<div class="tabs">${tabs}</div></div>
   <div class="forge-body" style="--aura:${['#1cdada','#ffa93c','#b084ff'][i]}">
    <div class="viewer">
     <div id="showcase" class="${this.forged?'success':''}" tabindex="0" role="group" aria-label="${weapons[i].name} bậc ${roman[t]}. Kéo hoặc dùng phím mũi tên để xoay."></div>
     ${this.forged?successBanner(weapons[i].name,current,''):''}
     <div class="orbit-actions"><span>${icon('swirl')}Kéo để xoay</span></div>
     <div class="tiers">${strip}</div>
    </div>
    <div class="recipe ${t<current?'past':''} ${this.forged?'finished':''}">
     <div class="weapon-title"><h3>${weapons[i].name}</h3>
     <div class="grade">Bậc ${roman[current]}${t===current?'':` <i>→</i> <strong>Bậc ${roman[t]}</strong>`}</div></div>
     <div class="compare">
      ${stat('attack','Sát thương',before.damage,after.damage)}
      ${stat('speed','Tốc độ bắn',before.fireRatePerSecond,after.fireRatePerSecond,'/s')}
      ${stat('reload','Nạp đạn',before.reloadSeconds,after.reloadSeconds,'s')}
     </div>
     <div class="cost-area">${t>current?`<div class="cost"><span>Chi phí</span>${costLabel}</div>`:''}
     <div class="condition" role="status">${hint}</div></div>
     <div class="decision">${cta}</div>
    </div>
   </div>`
 }
}
