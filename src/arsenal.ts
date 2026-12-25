import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {cards,maxTier,weaponStats} from './progression'
import type {CampaignRecord} from './save'
import {roman} from './workshop'
import {icon} from './treasure'
import './arsenal.css'

const types=[
 {short:'Nỏ',purpose:'Bắn liên tiếp để chặn bộ binh.',aura:'#44f2dd'},
 {short:'Pháo',purpose:'Phá giáp chiến thuyền bằng đạn pháo.',aura:'#ffb246'},
 {short:'Cung',purpose:'Bắn tỉa vào điểm yếu của rồng.',aura:'#d1a0ff'}
]
const blade=`<svg viewBox="0 0 122 30" aria-hidden="true" fill="currentColor">
 <path d="M0 14L90 11l12 4-12 4zM51 10Q75 7 83 0l-4 6 20 4-21-1zM53 20l28 2 18-2-20 4 4 6Q74 23 53 20z"/>
 <path d="M103 15l9-6 9 6-9 6z" fill="none" stroke="currentColor" stroke-width="2"/>
 <path d="M109 15l3-2 3 2-3 2z"/></svg>`
const format=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2})
const ranks=cards.map(()=>0)
// Bars compare unmodified weapons at level one against the full catalog.
const catalog=weapons.flatMap((_,i)=>Array.from({length:maxTier},(_,t)=>weaponStats(i,t+1,1,ranks)))
const damage=Math.max(...catalog.map(w=>w.damage))
const speed=Math.max(...catalog.map(w=>w.fireRatePerSecond))
const reload=Math.max(...catalog.map(w=>w.reloadSeconds))
const meter=(symbol:'attack'|'speed'|'reload',label:string,n:number,unit:string,max:number)=>
 `<div class="stat">${icon(symbol)}<span>${label}</span>
  <i aria-hidden="true" style="--value:${100*n/max}%"></i><strong>${format.format(n)}${unit}</strong></div>`

export function arsenal(weapon:number,tier:number,equipped:number,saved:CampaignRecord|undefined):string{
 const chosen=weapon===equipped
 const w=weaponStats(weapon,tier,1,ranks)
 const savedTier=saved?.version===2?saved.tiers[weapon]:saved?1:0
 const tabs=weapons.map((entry,i)=>
  `<button type="button" data-a="weapon-${i}" aria-pressed="${i===weapon}" aria-label="${entry.name}">
   <i style="background-position:${50*i}% 100%"></i><span class="long-name">${entry.name}</span>
   <span class="short-name">${types[i].short}</span></button>`).join('')
 const strip=Array.from({length:maxTier},(_,i)=>{
  const n=i+1,recorded=n===savedTier
  return `<button type="button" data-a="tier-${n}" aria-pressed="${tier===n}"
   aria-label="Xem bậc ${roman[n]}${recorded?' · Bậc đã lưu':''}">
   <img alt=""><b>${roman[n]}</b>${recorded?icon('check'):''}</button>`
 }).join('')
 const action=chosen?'Đã chọn':'Chọn khởi đầu'
 return `<div class="work-top">
  <button type="button" data-a="home" class="return">${icon('back')}Trang chủ</button>
  <div class="purse starter" role="status">${icon('check')}<div>Lượt mới<b>${weapons[equipped].name} · I</b></div></div>
 </div>
 <div class="forge-title">
  <h2>${blade}<span>Kho vũ khí</span>${blade}</h2>
  <div class="tabs" role="group" aria-label="Vũ khí">${tabs}</div>
 </div>
 <div class="forge-body" style="--aura:${types[weapon].aura}">
  <div class="viewer">
   <div id="showcase" tabindex="0" role="group"
    aria-label="${w.name} bậc ${roman[tier]}. Kéo hoặc dùng phím mũi tên để xoay. Nhấn Home để đặt lại."></div>
   <div class="orbit-actions"><span>${icon('swirl')}Kéo để xoay</span>
    <button type="button" data-view="reset" aria-label="Đặt lại góc nhìn" title="Đặt lại góc nhìn">↺</button>
    ${savedTier?`<span class="recorded">${icon('check')}Đã lưu bậc ${roman[savedTier]}</span>`:''}
   </div>
   <div class="tiers" role="group" aria-label="Xem trước bậc vũ khí">${strip}</div>
  </div>
  <div class="recipe">
   <div class="weapon-title"><h3>${w.name}</h3><div class="grade">Xem bậc ${roman[tier]}</div></div>
   <div class="purpose">${types[weapon].purpose}</div>
   <div class="compare" role="group" aria-label="Chỉ số cơ bản, cấp 1, chưa có thẻ">
    ${meter('attack','Sát thương',w.damage,'',damage)}
    ${meter('speed','Tốc độ bắn',w.fireRatePerSecond,'/s',speed)}
    ${meter('reload','Nạp đạn',w.reloadSeconds,' s',reload)}
    <div class="capacities"><span>Cơ số đạn <b>${w.magazineSize}</b></span><span>Xuyên giáp <b>${format.format(w.armorPenetration*100)}%</b></span></div>
   </div>
   <div class="loadout">
    <span id="entry-rule">Lượt mới bắt đầu từ bậc I</span>
    <div class="decision"><button type="button" data-a="equip" class="seal" aria-describedby="entry-rule" ${chosen?'disabled':''}>${action}</button></div>
   </div>
  </div>
 </div>`
}
