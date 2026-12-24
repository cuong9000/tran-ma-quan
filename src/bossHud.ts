import type {Enemy} from './game'
import balance from './balance.json'

export function bossHud(hud:HTMLElement){
 const bar=document.createElement('div')
 bar.id='bossBar'
 bar.innerHTML=`<strong>HẢI LONG VƯƠNG</strong><span class="life" role="meter" aria-label="Máu Hải Long Vương" aria-valuemin="0"><i></i><b></b></span><span class="phase"></span>`
 bar.hidden=true
 hud.appendChild(bar)
 const life=bar.querySelector('.life')!,hp=bar.querySelector('b')!,phase=bar.querySelector<HTMLElement>('.phase')!
 const {summonAt,rageAt}=balance.boss
 bar.style.setProperty('--summon',summonAt*100+'%')
 bar.style.setProperty('--rage',rageAt*100+'%')
 return (boss:Enemy|undefined,dying:boolean)=>{
  hud.classList.toggle('duel',!!boss)
  bar.hidden=!boss
  if(!boss)return
  const {hp:value,maxHp,attack,critical,frozen}=boss
  if(value<0||!maxHp)return
  const text=value+' / '+maxHp
  if(hp.textContent!==text){
   hp.textContent=text
   life.setAttribute('aria-valuemax',String(maxHp))
   life.setAttribute('aria-valuenow',String(value))
   bar.style.setProperty('--life',100*value/maxHp+'%')
  }
  const title=['I · Thức tỉnh','II · Viện binh','III · Cuồng nộ'][boss.phase]
  const timer=(Math.ceil(attack*10)/10).toFixed(1).replace('.',',')+' s'
  bar.dataset.mode=dying?'dead':frozen?'ice':critical?'danger':boss.phase===2?'rage':'calm'
  const message=dying?'Đã hạ Hải Long Vương':frozen?'Đóng băng · '+Math.ceil(frozen)+' s':
   critical?'Sóng thần · '+timer+'  ◆  Bắn lõi vàng':title
  if(phase.textContent!==message)phase.textContent=message
 }
}
