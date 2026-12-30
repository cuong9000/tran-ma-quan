import type {Game} from './game'
import {arts,towers,formations,type Art,type Tower,type Formation} from './command'
import {towerPower,wardPower,maxSiteLevel,type Site,type Structure} from './garrison'
import {campaignNames} from './campaigns'
import {icon} from './treasure'

const ranks=['','I','II','III']
export const realms=['Khai Linh','Tụ Linh','Hóa Thần']
const wing=(i:number)=>i<2?'Cánh trái':'Cánh phải'
const label=(s:Site)=>s.kind==='tower'?'Tháp '+arts[s.art].name:s.art==='blades'?'Kiếm Trận':'Trận '+arts[s.art].name
const mark=(v:boolean)=>'aria-pressed="'+v+'"'
const btn=(a:string,text:string,cls='',extra='')=>`<button type="button" class="${cls}" data-a="${a}" ${extra}>${text}</button>`
const orderIcon='<svg viewBox="0 0 32 32" class="order-token" aria-hidden="true"><g transform="rotate(35 16 16)" stroke="#ffd989"><path fill="#9d5616" stroke-width="2" d="M9 4h14v25H9z"/><path fill="#fac264" d="M11 6h10v21H11z"/><path stroke="#a2571a" fill="none" d="M13 9h6m-6 15h6m-3-13 2 5-2 5-2-5z"/></g></svg>'
const soulIcon='<svg viewBox="0 0 32 32" class="order-token" aria-hidden="true"><path d="M16 1 28 17 16 31 4 17Z" fill="#7934c4" stroke="#e9baff"/><path d="M16 1 18 17 4 17Z" fill="#d69fff"/><path d="M16 31 18 17 28 17Z" fill="#b480ff"/></svg>'
const costs=(n:number)=>orderIcon+`<span>${n} Lệnh xây</span>`
const name=(k:Structure)=>k==='tower'?'Tháp':'Trận pháp'
export const wardOrder=['ward','blades','lotus'] as const
const cloud=`<svg class="ward-cloud" viewBox="0 0 86 62" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
 <path d="M1 61V16h6v-6h6V4h7V1h66M2 12V2h9v5M12 54V35h18c9 0 11-9 4-9h-6c-9 0-6-10 1-10h16l6-6h22M14 43h6m13-22h19c7 0 8-6 5-6h-3M18 30h8"/>
 </svg>`
const corners=cloud.repeat(4)
function wardCards(g:Game,active:Art){
 const cards=wardOrder.map((id,i)=>{
  const {name,info,cost}=formations[id],price=g.command.learned(id)?0:cost
  return btn('element-'+id,`<span class="ward-art" aria-hidden="true"></span>
   <span class="ward-copy"><strong>${name}</strong><span>${info}</span>
    <b>${price?soulIcon+price:'Chọn'}</b></span>${corners}`,'ward-card',
    mark(id===active)+` aria-keyshortcuts="${i+1}"`)
 }).join('')
 return `<div class="ward-deck">${cards}</div>`+btn('detail',icon('back'),'ward-back','aria-label="Trở lại" aria-keyshortcuts="Escape"')
}

// UI previews never mutate a slot, spend orders or learn an art.
export class DefensePlan{
 selected=-1
 magic=false
 choosing=false
 kind:Structure='tower'
 art:Art='arrow'
 preview=true
 revision=0

 reset(magic=false){
  this.selected=-1
  this.magic=magic
  this.choosing=false
  this.preview=true
 }
 select(g:Game,i:number){
  if(!Number.isInteger(i)||i<0||i>3)return
  const site=g.garrison.sites[i]
  if(this.magic&&!site)return
  this.selected=i
  this.kind=site?.kind??'tower'
  this.choosing=this.magic&&this.kind==='ward'
  this.art=site?.art??'arrow'
  this.preview=!site||site.level<3
 }
 current(g:Game):Site|null{
  if(this.selected<0)return null
  const site=g.garrison.sites[this.selected]
  if(!site)return {kind:this.kind,level:1,art:this.kind==='tower'?'arrow':'ward'}
  if(this.magic)return {...site,art:this.art}
  return {...site,level:Math.min(3,site.level+Number(this.preview))}
 }
 handle(a:string,g:Game){
  const [action,k]=a.split('-'),site=g.garrison.sites[this.selected]
  if(a==='construct'||a==='arts')this.reset(a==='arts')
  else if(action==='site')this.select(g,Number(k))
  else if(a==='overview')this.reset(this.magic)
  else if(this.selected>=0){
   if(a==='change'&&site){this.magic=true;this.art=site.art;this.choosing=site.kind==='ward'}
   if(a==='detail'&&site){this.magic=false;this.choosing=false;this.preview=site.level<3}
   if(a==='inspect'&&site&&site.level<3)this.preview=!this.preview
   if(action==='choose'&&!site&&(k==='tower'||k==='ward'))this.kind=k
   if(this.magic&&site&&action==='element'&&Object.hasOwn(site.kind==='tower'?towers:formations,k)){
    this.art=k as Art
    this.choosing=false
   }
   if(action==='attune'&&this.magic&&site&&site.art!==this.art&&this.art===k&&g.command.attune(g,this.art,this.selected)){
    this.revision++
    return true
   }
   if(action==='build'&&!this.magic&&this.preview&&k===this.kind&&g.garrison.build(g,this.kind,this.selected)){
    this.art=g.garrison.sites[this.selected]!.art
    this.preview=false
    this.revision++
    return true
   }
  }
  return false
 }

 html(g:Game,warning:string,fromCity=false){
  const orders=g.garrison.orders(g),bank=g.command.souls(g),i=this.selected
  const site=g.garrison.sites[i],view=this.current(g)
  if(this.choosing&&site)return wardCards(g,site.art)
  const back=i<0?'cards':'overview'
  const title=`<div class="fort-title brass"><strong>Phòng tuyến</strong><small>${campaignNames[g.campaign]}</small></div>`
  const backLabel=i<0&&fromCity?'Nội thành':'Trở lại'
  const header=`<header class="fort-top">${btn(back,icon('back')+'<span>'+backLabel+'</span>','return brass')}${title}
   <div class="fort-bank brass" role="status">${costs(orders)}<i></i>${soulIcon}<span>${bank} Ma Hồn</span></div></header>`
  const note=`<div id="note" role="status">${warning}</div>`
  if(!view){
   const pins=g.garrison.sites.map((s,j)=>{
    const title=wing(j)+' · '+(j===0||j===3?'Bệ ngoài':'Bệ trong')+' · '+(s?label(s)+' '+ranks[s.level]:'Chưa xây')
    return btn('site-'+j,`<b><span>${s?ranks[s.level]:'+'}</span></b>`,'fort-pin '+(s?'built '+s.kind:'empty'),
     `data-pin="${j}" title="${title}" aria-label="${title}" aria-keyshortcuts="${j+1}" ${this.magic&&!s?'disabled':''}`)
   }).join('')
   const prompt=this.magic?(g.garrison.sites.some(Boolean)?'Chọn công trình để đổi hệ':'Cần xây trước'):''
   return header+pins+`<span class="wing brass" data-wing="0">Cánh trái</span><span class="wing brass" data-wing="1">Cánh phải</span>
    <div class="fort-nav">${prompt?'<span class="brass">'+prompt+'</span>':''}
    ${btn('construct',icon('forge')+'Xây dựng','seal',mark(!this.magic))}
    ${btn('arts',icon('swirl')+'Pháp thuật','seal',mark(this.magic))}</div>`+note
  }
  const preview=site&&!this.magic&&site.level<3?btn('inspect',this.preview?'Xem trước bậc '+ranks[view.level]:'Xem bậc tiếp theo','brass fort-compare',mark(this.preview)):''
  const skill=view.kind==='tower'?towers[view.art as Tower].skills[view.level-1]:formations[view.art as Formation].info
  const feature=`<div class="fort-ability"><b>${realms[view.level-1]}</b> · <span>${skill}</span></div>`
  const open=`<aside class="fort-panel brass" aria-live="polite"><div class="fort-wing">${wing(i)}</div><h3>${label(view)}</h3>`
  if(site&&this.magic){
   const cost=g.command.learned(this.art)?0:arts[this.art].cost
   const active=site.art===this.art
   const items=view.kind==='ward'?feature+btn('change',icon('back')+'Trận pháp','brass minor'):(Object.keys(towers) as Tower[]).map(id=>{
    const price=g.command.learned(id)?0:arts[id].cost
    const skill=towers[id].skills[view.level-1]
    return btn('element-'+id,`<strong>${arts[id].name}</strong><small>${skill}</small>
     <em>${site.art===id?'Đang dùng':price?soulIcon+price:'Đã mở'}</em>`,'art-option',mark(this.art===id))
   }).join('')
   return header+open+`${view.kind==='ward'?items:'<div class="fort-options">'+items+'</div>'}<small>Mở một lần, đổi miễn phí</small>
   ${btn('attune-'+this.art,active?'Đang dùng':cost>bank?'Thiếu '+(cost-bank)+' Ma Hồn':cost?'Mở hệ · '+cost+' Ma Hồn':'Đổi hệ','seal',active||cost>bank?'disabled':'')}
   ${btn('detail',icon('citadel')+'Xây dựng','brass minor')}</aside>`+note
  }
  const tier=site?.level??0,next=Math.min(tier+1,3),max=tier===3
  const tower=view.kind==='tower'
  const others=tower?0:g.garrison.sites.reduce((n,s,j)=>n+(j!==i&&s?.art===view.art?s.level:0),0)
  const power=tower?towerPower:(level:number)=>wardPower(Math.min(maxSiteLevel,others+level))*(view.art==='lotus'?1.5:1)
  const blocked=!orders||max
  const cta=max?'Đã đạt bậc tối đa':!orders?'Hết lệnh':!tier?'Xây bậc I':this.preview?'Nâng bậc '+ranks[next]:'Xem bậc tiếp theo'
  const row=(sym:Parameters<typeof icon>[0],key:string,value:string)=>`<div>${icon(sym)}<span>${key}</span><b>${value}</b></div>`
  return header+preview+open+
   (site?`<div class="fort-level"><b>${ranks[tier]}</b>${max?'':' → <b>'+ranks[next]+'</b>'}</div>`:
    `<div class="fort-kind">${(['tower','ward'] as const).map(k=>btn('choose-'+k,name(k),'brass',mark(k===this.kind))).join('')}</div>`)+
    feature+`<div class="fort-stats">
    ${row(tower?'attack':'swirl',tower?'Sát thương':others?'Khiên cùng hệ':'Điểm khiên',power(tier)+(max?'':' → <strong>'+power(next)+'</strong>'))}
    ${tower?row('speed','Tầm bắn','65 m')+row('reload','Nhịp bắn','2 giây'):row('reload','Hồi khiên','14 giây')}
    ${max?'':row('upgrade','Chi phí',costs(1))}
    </div>
    ${tower?'':'<small>Cùng hệ cộng tối đa 3 bậc</small>'}
    ${btn(this.preview?'build-'+this.kind:'inspect',cta,'seal',blocked?'disabled':'')}
    ${site?btn('change',icon('swirl')+'Đổi hệ','brass minor'):''}
    </aside>`+note
 }
}
