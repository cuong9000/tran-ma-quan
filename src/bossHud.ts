import {displayed} from './i18n'
import type {Enemy} from './game'
import balance from './balance.json'
import {ritualName} from './ascension'
import {bossArts} from './challenge'

// A mini-boss retains its normal attack cycle. A hawk's diving phase is
// unrelated to the final boss's health-triggered rage.
function miniOrder(e:Enemy){
 switch(e.def.behavior){
  case 'dive_emerge_attack':
   return e.hidden?'Đang lặn · Chờ trồi lên':e.weak?'Tiểu tướng · Bắn lõi vàng':'Tiểu tướng · Canh lúc trồi lên'
  case 'poison':return 'Tiểu tướng · Bắn lõi để ngắt độc'
  case 'sky_dive':return 'Tiểu tướng · Canh lúc bổ nhào'
  case 'abyss_slam':return 'Tiểu tướng · Canh lúc vung rìu'
  case 'maul':return 'Tiểu tướng · Bắn lõi vàng'
  default:return 'Tiểu tướng'
 }
}

function warning(e:Enemy,timer:string){
 switch(e.def.behavior){
  case 'abyss_slam':return 'Phá thành · '+timer+'  ◆  Bắn lõi ×'+e.breakHits
  case 'sword_fan':return 'Kiếm ×'+e.blades+' · '+timer+'  ◆  Bắn lõi vàng'
 }
 const attack=e.def.behavior==='poison'?'Sương độc':e.def.behavior==='sky_dive'?'Bổ nhào':
  e.def.behavior==='maul'?'Vung chùy':e.def.behavior==='siege_ram'?'Phá thành':'Sóng thần'
 return attack+' · '+timer+'  ◆  Bắn lõi vàng'
}

export function bossHud(hud:HTMLElement){
 const bar=document.createElement('div')
 bar.id='bossBar'
 bar.innerHTML=`<strong>HẢI LONG VƯƠNG</strong><span class="life" role="meter" aria-label="Máu Hải Long Vương" aria-valuemin="0"><i></i><b></b></span><span class="phase"></span>`
 bar.hidden=true
 hud.appendChild(bar)
 const life=bar.querySelector('.life')!,hp=bar.querySelector('b')!,phase=bar.querySelector<HTMLElement>('.phase')!
 const name=bar.querySelector('strong')!
 const {summonAt,rageAt}=balance.boss
 bar.style.setProperty('--summon',summonAt*100+'%')
 bar.style.setProperty('--rage',rageAt*100+'%')
 return (boss:Enemy|undefined,dying:boolean,locked=false)=>{
  hud.classList.toggle('duel',!!boss)
  bar.hidden=!boss
  if(!boss)return
  const siege=boss.id==='mountain_king'
  bar.classList.toggle('mini',!!boss.miniBoss)
  bar.classList.toggle('locked',locked)
  const label=(locked?'◎ ':'')+boss.def.name.toUpperCase()
  if(name.textContent!==displayed(label)){
   name.textContent=label
   name.setAttribute('aria-label',(locked?'Đã khóa · ':'')+boss.def.name)
   life.setAttribute('aria-label','Máu '+boss.def.name)
  }
  const {hp:value,maxHp,attack,critical,frozen}=boss
  if(value<0||!maxHp)return
  const text=value+' / '+maxHp
  if(hp.textContent!==displayed(text)){
   hp.textContent=text
   life.setAttribute('aria-valuemax',String(maxHp))
   life.setAttribute('aria-valuenow',String(value))
   bar.style.setProperty('--life',100*value/maxHp+'%')
  }
  const title=boss.miniBoss?miniOrder(boss):boss.strategy?['I','II','III'][boss.phase]+' · '+bossArts[boss.strategy]:
   [siege?'I · Công thành':'I · Thức tỉnh','II · Viện binh','III · Cuồng nộ'][boss.phase]
  const timer=(Math.ceil(attack*10)/10).toFixed(1).replace('.',',')+' s'
  const reduction=boss.def.isBoss?balance.abyss.bossReduction:balance.abyss.shieldReduction
  const a=boss.awakening
  const ritual=a&&a.left>0?(a.phase===2?'III':'II')+' · '+ritualName(boss)+' · '+(Math.ceil(a.left*10-1e-8)/10).toFixed(1).replace('.',',')+' s · Bắn ×'+a.hits:''
  const broken=a&&a.flash>0&&a.broken?'Đã phá '+ritualName(boss):''
  bar.dataset.mode=dying?'dead':frozen?'ice':critical||ritual?'danger':!boss.miniBoss&&boss.phase===2?'rage':'calm'
  const message=dying?'Đã hạ '+boss.def.name:frozen?
   (broken?broken+' · Băng ':a&&a.left>0?'Bắn ×'+a.hits+' · Băng ':'Đóng băng · ')+Math.ceil(frozen)+' s':
   ritual?ritual:broken?broken:
   boss.seals?'Phá Ma Ấn ×'+boss.seals+' · '+(critical?'Phá thành sau '+timer:'Giảm '+Math.round(reduction*100)+'% sát thương'):
   critical?warning(boss,timer):boss.id==='demon_emperor'&&boss.seals===0&&hud.classList.contains('unified')?
    title+' · Phá ấn +'+Math.round(100*balance.campaignPressure.abyss.exposedBonus)+'% sát thương':title
  if(phase.textContent!==displayed(message))phase.textContent=message
 }
}
