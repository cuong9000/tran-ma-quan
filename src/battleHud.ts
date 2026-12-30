import {displayed} from './i18n'
import type {Game} from './game'
import {icon} from './treasure'
import {roman} from './workshop'
import {boltGoal,rapidCount} from './repeater'
import {finalWave} from './pass'
import {suggestedSpell} from './tutor'
import {spellKeys,shortNames,spellArt} from './spellDisplay'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'
import './battleHud.css'

const emblems=spellArt('battle')
const glyph=(shape:string)=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${shape}</svg>`

export function battleHud(root:HTMLElement){
 root.innerHTML=`<header>
  <div class="fortress brass">
   <i class="emblem"></i>
   <div><strong>Hải Long Quan</strong><b id="hp"><span>Thành </span><span></span></b></div>
   <div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Độ bền thành"><i></i><span class="ward-charge" hidden></span></div>
  </div>
  <div id="wave">
   <strong></strong> <b class="sortie"></b> <time role="timer" aria-label="Thời gian trong đợt"></time>
   <i role="meter" aria-label="Tiến độ đợt" aria-valuemin="0" hidden></i>
   <div class="objective" aria-live="polite"></div> <span></span>
  </div>
  <div id="money" class="brass">${icon('coin')}<b title="Kim Nguyên"></b>${icon('gem')}<b title="Linh Thạch"></b></div>
  <button data-a="pause" class="brass" aria-label="Tạm dừng" title="Tạm dừng (Esc)">${glyph('<path fill="currentColor" d="M9 7h3v18H9zm11 0h3v18h-3z"/>')}</button>
  <button type="button" data-a="choices" class="brass" aria-keyshortcuts="U" title="Chọn pháp bảo (U)" hidden>
   ${glyph('<path d="M10 3h17v24H10zM6 6H4v23h15"/><path fill="currentColor" d="m18.5 8 4 7-4 7-4-7z"/>')}
   Pháp bảo <b></b><kbd>U</kbd>
  </button>
 </header>
 <div id="alert" role="status"></div><div id="left"></div><div id="right"></div>
 <div id="target"></div><div id="cross">
  <svg viewBox="0 0 100 48" aria-hidden="true" fill="currentColor">
   <path d="M0 24L19 22 29 14 24 24 29 34 19 26ZM100 24L81 22 71 14 76 24 71 34 81 26Z"/>
   <path fill="none" stroke="currentColor" stroke-width="1.5" d="M36 6Q17 24 36 42M64 6Q83 24 64 42"/>
   <path fill="#ffe196" d="M14 24L19 21 22 24 19 27ZM86 24L81 21 78 24 81 27Z"/>
  </svg>
 </div><div id="hit"></div>
 <footer>
  <div class="loadout">
   <div class="weapon-signals">
    <div id="combo" hidden><strong></strong><b></b>${icon('coin')}<i></i></div>
    <div id="repeater" role="meter" aria-valuemin="0" hidden>
     <strong></strong><i></i><b></b>
    </div>
   </div>
   <div id="ammo" class="brass"><strong></strong> <b></b><i></i></div>
   <div class="rack">
    ${weapons.map((w,i)=>`<button class="brass" data-a="${i+1}" aria-label="${w.name}" title="${w.name} (${i+1})"><i class="emblem"></i><kbd>${i+1}</kbd></button>`).join('')}
    <button data-a="r" class="brass" aria-label="Nạp đạn" title="Nạp đạn (R)">${icon('reload')}<kbd>R</kbd></button>
   </div>
  </div>
  <div class="spells">
   <div class="casts">
    ${spellKeys.map((key,j)=>`<button data-a="${key}" title="${skills[j].name} (${key.toUpperCase()})"><i class="emblem">${emblems[j]}</i><span></span>
      <kbd>${key.toUpperCase()}</kbd><b>${shortNames[j]}</b><em>${skills[j].manaCost}</em>
    </button>`).join('')}
   </div>
   <div class="reserves">
    <div id="mana" class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Linh lực"><i></i><span></span></div>
    <div id="ultimate" class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Tuyệt kỹ Vạn Kiếm"><i></i><span></span></div>
   </div>
  </div>
 </footer>
 <aside>
  <button data-a="zoom" aria-label="Phóng to">${glyph('<circle cx="16" cy="16" r="10"/><path d="M1 16h10m10 0h10M16 1v10m0 10v10"/><circle cx="16" cy="16" r="1"/>')}</button>
  <button data-a="fire" aria-label="Bắn">Bắn</button>
 </aside>`
 const el=(s:string)=>root.querySelector<HTMLElement>(s)!
 const region=el('.fortress strong'),hp=el('#hp span:last-child'),bar=el('.fortress .gauge'),mana=el('#mana'),mp=el('#mana span')
 const ult=el('#ultimate'),charge=el('#ultimate span')
 const ward=el('.ward-charge')
 const combo=el('#combo'),count=el('#combo strong'),bonus=el('#combo b')
 const repeater=el('#repeater'),mode=el('#repeater strong'),remaining=el('#repeater b'),cross=el('#cross')
 const wave=el('#wave strong'),left=el('#wave span'),gold=el('#money b'),jade=el('#money b:last-child')
 const banner=el('#wave'),sortie=el('#wave .sortie'),clock=el('#wave time'),objective=el('#wave .objective')
 const progress=el('#wave i'),choices=el('[data-a=choices]'),pending=el('[data-a=choices] b')
 const ammo=el('#ammo'),name=el('#ammo strong'),rounds=el('#ammo b'),reload=el('[data-a=r]'),zoom=el('[data-a=zoom]')
 const slots=weapons.map((_,j)=>el('[data-a="'+(j+1)+'"]'))
 const casts=spellKeys.map(k=>({button:el('[data-a='+k+']'),timer:el('[data-a='+k+'] span'),cost:el('[data-a='+k+'] em')}))
 function write(node:HTMLElement,value:string){
  if(node.textContent!==displayed(value))node.textContent=value
 }
 function meter(node:HTMLElement,value:number,max=100){
  if(node.getAttribute('aria-valuenow')===String(value)&&node.getAttribute('aria-valuemax')===String(max))return
  node.setAttribute('aria-valuemax',String(max))
  node.setAttribute('aria-valuenow',String(value))
  node.style.setProperty('--fill',value*100/max+'%')
 }
 function pressed(node:HTMLElement,active:boolean){
  if(node.getAttribute('aria-pressed')!==String(active))node.setAttribute('aria-pressed',String(active))
 }
 let weapon=-1
 return (game:Game,magnified:boolean,quiet:boolean)=>{
  write(region,game.regionName)
  const health=game.healthPercent,power=Math.floor(game.mana)
  write(hp,health+'%')
  meter(bar,health);meter(mana,power,game.maxMana)
  const {shield,ward:level}=game.garrison
  ward.hidden=!level
  if(level){
   const max=game.garrison.maxShield
   ward.style.width=100*shield/max+'%'
   const shieldText=health+'% · Khiên '+shield+'/'+max
   if(bar.getAttribute('aria-valuetext')!==displayed(shieldText))bar.setAttribute('aria-valuetext',shieldText)
  }else bar.removeAttribute('aria-valuetext')
  root.classList.toggle('wounded',health<=30)
  root.classList.toggle('still',quiet)
  write(mp,'Linh lực '+power+'/'+game.maxMana)
  const energy=Math.floor(game.ultimate),full=energy>=100
  meter(ult,energy)
  ult.classList.toggle('charged',full)
  write(charge,full?'Kiếm miễn phí':'Tuyệt kỹ '+energy+'%')
  if(combo.hidden!==(game.combo<2))combo.hidden=game.combo<2
  if(!combo.hidden){
   write(count,'Liên trảm ×'+game.combo)
   write(bonus,game.comboBonus?'+'+game.comboBonus:'')
   combo.style.setProperty('--left',Math.ceil(game.comboLeft*25)+'%')
  }
  root.classList.toggle('assault',game.assault)
  root.classList.toggle('unified',game.unified)
  root.classList.toggle('final-wave',game.unified&&game.wave===finalWave)
  const cards=game.pendingCards
  if(choices.hidden!==(cards===0))choices.hidden=cards===0
  if(cards)write(pending,String(cards))
  if(progress.hidden===game.unified)progress.hidden=!game.unified
  const battle=game.battle
  banner.classList.toggle('paced',!!battle)
  banner.classList.toggle('brass',!!battle)
  if(game.unified){
   write(wave,'Đợt '+game.wave+'/'+finalWave)
   write(left,'Hạ '+game.waveKills+'/'+game.waveTarget+(!battle&&game.wave===finalWave?' hoặc hạ trùm':''))
   if(battle){
    const seconds=Math.floor(battle.elapsed+1e-7)
    write(sortie,'Lượt '+battle.round+'/'+battle.rounds)
    write(clock,String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'))
    banner.classList.toggle('regroup',battle.rest>0)
    write(objective,battle.rest>0?'Lượt kế sau '+Math.ceil(battle.rest)+'s':battle.objective)
    if(progress.style.getPropertyValue('--rounds')!==String(battle.rounds))
     progress.style.setProperty('--rounds',String(battle.rounds))
    meter(progress,Math.floor(battle.progress*100))
   }else meter(progress,game.waveKills,game.waveTarget)
  }else if(game.assault){
   write(wave,'Đã hạ '+game.kills+'/'+game.quota)
   write(left,game.kills<game.bossAt?'Trùm sau '+(game.bossAt-game.kills):'Hoặc hạ trùm')
  }else{
   const shots=game.mountain||game.heaven?game.enemies.reduce((n,e)=>n+Number(!!e.launch),0):0
   write(wave,'Đợt '+game.wave+'/10')
   write(left,shots&&game.remaining===shots?(game.heaven?'Phi kiếm ×':'Đá lửa ×')+shots:'Còn '+(game.remaining-shots))
  }
  write(gold,String(game.gold));write(jade,String(game.gems))
  const i=game.weapon,w=weapons[i],loading=game.reloadLeft>0
  const hideRepeater=!game.assault||i!==0,rapid=!hideRepeater&&game.rapidLeft>0
  if(repeater.hidden!==hideRepeater)repeater.hidden=hideRepeater
  cross.classList.toggle('rapid',rapid)
  if(!hideRepeater){
   const value=rapid?game.rapidLeft:game.boltCharge,max=rapid?rapidCount:boltGoal
   const label=rapid?'Số phát Liên Xạ còn lại':'Số lần bắn trúng để kích hoạt Liên Xạ'
   if(repeater.ariaLabel!==displayed(label)){
    repeater.classList.toggle('rapid',rapid)
    repeater.style.setProperty('--steps',String(max))
    repeater.ariaLabel=label
    write(mode,rapid?'Liên Xạ':'Tụ khí')
   }
   meter(repeater,value,max)
   write(remaining,rapid?String(value):value+'/'+max)
  }
  if(weapon!==i){
   weapon=i
   slots.forEach((b,j)=>pressed(b,i===j))
   ammo.style.setProperty('--capacity',String(w.magazineSize))
  }
  pressed(zoom,magnified)
  write(name,w.name+' '+roman[game.tiers[i]])
  write(rounds,loading?'Nạp '+(Math.ceil(game.reloadLeft*10)/10).toFixed(1)+'s':game.ammo+' / '+w.magazineSize)
  ammo.classList.toggle('loading',loading)
  reload.classList.toggle('loading',loading)
  const fill=Math.round(100*(loading?1-game.reloadLeft/game.stats(i).reloadSeconds:game.ammo/w.magazineSize))+'%'
  if(ammo.style.getPropertyValue('--fill')!==fill)ammo.style.setProperty('--fill',fill)
  const guided=suggestedSpell(game)
  casts.forEach(({button,timer,cost},j)=>{
   button.classList.toggle('guided',j===guided)
   const cd=game.cooldowns[j]??0,s=skills[j],free=game.director.free||j===3&&full,dry=!free&&power<s.manaCost
   write(cost,free?'0':String(s.manaCost))
   const time=cd?Math.ceil(cd)+'s':''
   write(timer,time)
   const label=s.name+', '+(free?'miễn phí':s.manaCost+' linh lực')+(cd?', hồi sau '+time:dry?', thiếu linh lực':'')
   button.classList.toggle('charged',free&&!cd)
   if(button.ariaLabel!==displayed(label))button.ariaLabel=label
   button.classList.toggle('dry',dry&&!cd)
   const cover=Math.min(100,Math.ceil(cd/game.cooldown(j)*100))+'%'
   if(button.style.getPropertyValue('--cool')!==cover)button.style.setProperty('--cool',cover)
  })
 }
}
