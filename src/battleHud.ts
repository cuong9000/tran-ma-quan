import type {Game} from './game'
import {icon} from './treasure'
import {roman} from './workshop'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'
import './battleHud.css'

const spellKeys=['q','e']
const shortNames=['Băng','Lôi']
const glyph=(shape:string)=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${shape}</svg>`

export function battleHud(root:HTMLElement){
 root.innerHTML=`<header>
  <div class="fortress brass">
   <i class="emblem"></i>
   <div><strong>Hải Long Quan</strong><b id="hp"><span>Thành </span><span></span></b></div>
   <div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Độ bền thành"><i></i></div>
  </div>
  <div id="wave"><strong></strong> <span></span></div>
  <div id="money" class="brass">${icon('coin')}<b title="Kim Nguyên"></b>${icon('gem')}<b title="Linh Thạch"></b></div>
  <button data-a="pause" class="brass" aria-label="Tạm dừng" title="Tạm dừng (Esc)">${glyph('<path fill="currentColor" d="M9 7h3v18H9zm11 0h3v18h-3z"/>')}</button>
 </header>
 <div id="alert" role="status"></div><div id="left"></div><div id="right"></div>
 <div id="target"></div><div id="cross"></div><div id="hit"></div>
 <footer>
  <div class="loadout">
   <div id="ammo" class="brass"><strong></strong> <b></b><i></i></div>
   <div class="rack">
    ${weapons.map((w,i)=>`<button class="brass" data-a="${i+1}" aria-label="${w.name}" title="${w.name} (${i+1})"><i class="emblem"></i><kbd>${i+1}</kbd></button>`).join('')}
    <button data-a="r" class="brass" aria-label="Nạp đạn" title="Nạp đạn (R)">${icon('reload')}<kbd>R</kbd></button>
   </div>
  </div>
  <div class="spells">
   <div class="casts">
    ${spellKeys.map((key,j)=>`<button data-a="${key}" title="${skills[j].name} (${key.toUpperCase()})"><i class="emblem"></i><span></span>
      <kbd>${key.toUpperCase()}</kbd><b>${shortNames[j]}</b><em>${skills[j].manaCost}</em>
    </button>`).join('')}
   </div>
   <div id="mana" class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Linh lực"><i></i><span></span></div>
  </div>
 </footer>
 <aside>
  <button data-a="zoom" aria-label="Phóng to">${glyph('<circle cx="16" cy="16" r="10"/><path d="M1 16h10m10 0h10M16 1v10m0 10v10"/><circle cx="16" cy="16" r="1"/>')}</button>
  <button data-a="fire" aria-label="Bắn">Bắn</button>
 </aside>`
 const el=(s:string)=>root.querySelector<HTMLElement>(s)!
 const hp=el('#hp span:last-child'),bar=el('.fortress .gauge'),mana=el('#mana'),mp=el('#mana span')
 const wave=el('#wave strong'),left=el('#wave span'),gold=el('#money b'),jade=el('#money b:last-child')
 const ammo=el('#ammo'),name=el('#ammo strong'),rounds=el('#ammo b'),reload=el('[data-a=r]'),zoom=el('[data-a=zoom]')
 const slots=weapons.map((_,j)=>el('[data-a="'+(j+1)+'"]'))
 const casts=spellKeys.map(k=>({button:el('[data-a='+k+']'),timer:el('[data-a='+k+'] span')}))
 function write(node:HTMLElement,value:string){
  if(node.textContent!==value)node.textContent=value
 }
 function meter(node:HTMLElement,value:number){
  if(node.getAttribute('aria-valuenow')===String(value))return
  node.setAttribute('aria-valuenow',String(value))
  node.style.setProperty('--fill',value+'%')
 }
 function pressed(node:HTMLElement,active:boolean){
  if(node.getAttribute('aria-pressed')!==String(active))node.setAttribute('aria-pressed',String(active))
 }
 let weapon=-1
 return (game:Game,magnified:boolean,quiet:boolean)=>{
  const health=Math.ceil(game.hp/10),power=Math.floor(game.mana)
  write(hp,health+'%')
  meter(bar,health);meter(mana,power)
  root.classList.toggle('wounded',health<=30)
  root.classList.toggle('still',quiet)
  write(mp,'Linh lực '+power)
  write(wave,'Đợt '+game.wave+'/10');write(left,'Còn '+game.remaining)
  write(gold,String(game.gold));write(jade,String(game.gems))
  const i=game.weapon,w=weapons[i],loading=game.reloadLeft>0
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
  casts.forEach(({button,timer},j)=>{
   const cd=game.cooldowns[j],s=skills[j],dry=power<s.manaCost
   const time=cd?Math.ceil(cd)+'s':''
   write(timer,time)
   const label=s.name+', '+s.manaCost+' linh lực'+(cd?', hồi sau '+time:dry?', thiếu linh lực':'')
   if(button.ariaLabel!==label)button.ariaLabel=label
   button.classList.toggle('dry',dry&&!cd)
   const cover=Math.ceil(cd/s.cooldownSeconds*100)+'%'
   if(button.style.getPropertyValue('--cool')!==cover)button.style.setProperty('--cool',cover)
  })
 }
}
