import type {Preferences} from './preferences'
import {icon} from './treasure'
import './settings.css'

type Slider='volume'|'music'|'sfx'|'sensitivity'
type Toggle='muted'|'invert'|'reduced'|'shake'

const symbols={
 sound:'<path d="M4 14h7l10-9v30l-10-9H4zM27 12q8 8 0 16M32 7q12 13 0 26"/>',
 aim:'<circle cx="20" cy="20" r="14"/><path d="M2 20h10m16 0h10M20 2v10m0 16v10M20 15l5 5-5 5-5-5z"/>',
 listen:'<path d="M5 17v6m6-13v20m6-26v32m6-24v16m6-20v24m6-15v6"/>'
}
const mark=(symbol:keyof typeof symbols)=>`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor"
 stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[symbol]}</svg>`

function scale(key:Slider,value:number){
 if(key==='sensitivity')return {fill:(value-.2)/2.8*100,text:value.toFixed(2).replace('.',',')+'×'}
 const percent=Math.round(value*100)
 return {fill:percent,text:percent+'%'}
}

function silent(prefs:Preferences){
 return prefs.muted||prefs.volume===0||prefs.sfx===0
}

export function settingsPanel(prefs:Preferences):string{
 const slider=(key:Slider,title:string)=>{
  const value=prefs[key],{fill,text}=scale(key,value)
  const limits=key==='sensitivity'?'min=".2" max="3" step=".05"':'min="0" max="1" step=".01"'
  return `<label class="opt-slider"><span>${title}</span>
   <input type="range" data-pref="${key}" ${limits} value="${value}" aria-label="${title}"
    aria-valuetext="${text}" style="--fill:${fill}%">
   <b aria-hidden="true">${text}</b></label>`
 }
 const toggle=(key:Toggle,title:string)=>`<label>
  <span>${title}${key==='muted'?'<kbd aria-hidden="true">M</kbd>':''}</span>
  <input type="checkbox" data-pref="${key}" ${prefs[key]?'checked':''}
   ${key==='muted'?'aria-keyshortcuts="M"':''}>
 </label>`
 return `<div class="setting-scroll" role="dialog" aria-labelledby="opt-title">
  <h2 id="opt-title">Thiết lập</h2>
  <div class="opt-groups">
   <div role="group" aria-labelledby="opt-sound">
    <h3 id="opt-sound">${mark('sound')}Âm thanh</h3>
    ${slider('volume','Âm lượng tổng')}
    ${slider('music','Nhạc nền')}
    ${slider('sfx','Hiệu ứng')}
    <div class="opt-audio">
     ${toggle('muted','Tắt tiếng')}
     <button data-a="test-sound" type="button" ${silent(prefs)?'disabled':''}>${mark('listen')}Nghe thử</button>
    </div>
   </div>
   <div role="group" aria-labelledby="opt-game">
    <h3 id="opt-game">${mark('aim')}Điều khiển &amp; hình ảnh</h3>
    ${slider('sensitivity','Độ nhạy')}
    ${toggle('invert','Đảo trục Y')}
    <label><span>Đồ họa</span><select data-pref="quality">
      ${['Thấp','Vừa','Cao'].map((name,index)=>`<option value="${index}" ${prefs.quality===index?'selected':''}>${name}</option>`).join('')}
    </select></label>
    ${toggle('shake','Rung màn hình')}
    ${toggle('reduced','Giảm hiệu ứng')}
   </div>
  </div>
  <div role="status" id="audio-note"></div>
  <div class="opt-actions">
   <button data-a="reset-settings" type="button" aria-label="Khôi phục thiết lập mặc định">${icon('reload')}Mặc định</button>
   <button data-a="settings" type="button" class="gate-action">Trở lại</button>
  </div>
 </div>`
}

// Retain the active pointer and keyboard focus during a drag, a mute shortcut or a reset.
export function refreshSettings(root:HTMLElement,prefs:Preferences,reduceMotion:boolean):void{
 root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-pref]').forEach(el=>{
  const key=el.dataset.pref as keyof Preferences
  if(el instanceof HTMLInputElement&&el.type==='checkbox'){
   el.checked=Boolean(prefs[key])
   if(key==='shake'){
    // Preserve the player's choice while either accessibility override is active.
    el.disabled=prefs.reduced||reduceMotion
    if(el.disabled)el.checked=false
    const reason=reduceMotion?'Đã tắt rung theo thiết lập giảm chuyển động của thiết bị.':
     prefs.reduced?'Tắt Giảm hiệu ứng để chỉnh độ rung.':''
    el.setAttribute('aria-description',reason)
    el.closest('label')!.title=reason
   }
   return
  }
  const value=Number(prefs[key])
  if(Number(el.value)!==value)el.value=String(value)
  if(el.type!=='range')return
  const {text,fill}=scale(key as Slider,value)
  el.style.setProperty('--fill',fill+'%')
  el.setAttribute('aria-valuetext',text)
  el.nextElementSibling!.textContent=text
 })
 const preview=root.querySelector<HTMLButtonElement>('[data-a=test-sound]')
 if(preview)preview.disabled=silent(prefs)
}
