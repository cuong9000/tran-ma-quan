import {displayed} from './i18n'
import type {Enemy,Game} from './game'
import {traits,empowered,survivalThreshold} from './guardianCombat'
import {summons,summonsList,orders,arts,towers,formations,lifetime,recall,type SummonId,type Art,type Order} from './command'
import './commandPanel.css'

const gem='<svg class="soul" viewBox="0 0 32 36" aria-hidden="true"><path fill="#603e99" stroke="#edbbff" d="M16 2 29 19 16 34 3 19Z"/><path fill="#ae72ff" d="M16 3 28 19 16 21Z"/><path fill="#d5b4ff" d="M16 3 5 19 16 21Z"/><path fill="#fff6ff" d="M16 9 19 18 16 27 13 18Z"/></svg>'
const titles:Record<SummonId,string>={
 dragon:'Thần thú hệ Lôi',tiger:'Thần thú hệ Kim',phoenix:'Thần thú hệ Hỏa',
 turtle:'Thần thú hệ Thủy',immortal:'Kiếm tu ngự phong'
}
const symbols={
 boss:'M2 5 8 11 12 2 16 11 22 5 19 17H5ZM5 19H19V22H5Z',
 back:'M18 1 13 12 18 23 4 12Z',
 defend:'M12 2 21 6v5q0 7-9 11-9-4-9-11V6ZM12 5 6 8v3q0 5 6 8Z',
 attack:'M3 2 6 3l12 13 2-2 1.5 1.5-2 2 3 3-2 2-3-3-2 2L14 20l2-2L3 6ZM21 2l1 4-7 7-3-3 6-7ZM2 21l4-4-2-2 1.5-1.5 2 2 3-3 2 2-3 3 2 2-1.5 1.5-2-2-4 4Z',
 focus:'M12 3a9 9 0 1 0 .01 0M12 5a7 7 0 1 0 .01 0M11 0h2v8h-2ZM11 16h2v8h-2ZM0 11h8v2H0ZM16 11h8v2h-8ZM12 10a2 2 0 1 0 .01 0',
 strike:'M2 22 6 11l2 6L21 2l-4 10 6-2-10 8 7 2ZM3 3l4 7-3 2ZM10 9l3-8 1 4Z',
 time:'M12 2a10 10 0 1 0 .01 0M12 4a8 8 0 1 0 .01 0M11 6h2v5l4 3-1 2-5-4Z',
 cooldown:'M6 2H3v8h8V7H7a7 7 0 1 1-2 7H2A10 10 0 1 0 6 4ZM11 7h2v5l3 2-1 2-4-3Z',
 spark:'M14 0 3 14h8L8 24 22 9h-9Z',
 metal:'M12 1 23 12 12 23 1 12ZM12 4v8H4Zm0 8h8l-8 8Z',
 claw:'M0 17Q4 7 15 2L4 15ZM2 24Q8 10 22 4L7 20ZM10 24Q16 13 24 10L15 21Z',
 fire:'M11 1Q18 5 17 12L20 8C26 18 18 23 12 23S0 17 6 9L8 13Q12 8 11 1ZM12 11Q5 20 12 21T12 11Z',
 water:'M12 1Q9 6 5 11A8 8 0 1 0 19 11Q15 6 12 1ZM6 14Q9 19 14 20Q7 22 6 14Z',
 sword:'M2 22 6 16 3 13 4 12 7 14 18 2 23 1 22 6 10 17 12 20 11 21 8 18Z',
 play:'M5 2 22 12 5 22Z',
 zoom:'M10 1a9 9 0 1 0 .01 0M10 3a7 7 0 1 0 .01 0M15 17l2-2 7 7-2 2ZM5 9h4V5h2v4h4v2h-4v4H9v-4H5Z',
 shrink:'M10 1a9 9 0 1 0 .01 0M10 3a7 7 0 1 0 .01 0M15 17l2-2 7 7-2 2ZM5 9h10v2H5Z',
 turn:'M2 12q0-8 14-8V0l6 5-6 5V6Q5 6 5 12ZM22 12q0 8-14 8v4l-6-5 6-5v4q11 0 11-6Z'
}
const elements={dragon:'spark',tiger:'metal',phoenix:'fire',turtle:'water',immortal:'sword'} as const
const icon=(key:keyof typeof symbols)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${symbols[key]}"/></svg>`
const portrait=(id:SummonId)=>`<i class="guardian-art" data-face="${id}" aria-hidden="true"></i>`

function survival(id:SummonId){
 const {skill,detail}=traits[id]
 const trigger=id==='phoenix'?'Khi cạn HP':`Một lần khi HP ≤ ${survivalThreshold}%`
 return `<strong>${skill}</strong><small>${trigger}</small><span>${detail}</span>`
}
function dossier(g:Game,id:SummonId){
 const c=g.command,s=summons[id],missing=s.cost-c.souls(g)
 const kit=traits[id]
 const current=c.active?.id===id?c.active:undefined
 const reason=c.active?`${summons[c.active.id].name} · ${c.active.hp}/${c.active.maxHp} HP · ${Math.ceil(c.active.duration-c.active.age)}s`:
  c.cooldown>0?`Hồi chiêu · Còn ${Math.ceil(c.cooldown)} giây`:g.musterLeft>0?'Đợi kết thúc tập kết':
  missing>0?`Thiếu ${missing} Ma Hồn · Hạ ${c.killsNeeded(g,id)} địch nữa`:''
 return `<div class="guardian-name"><h3>${s.name}</h3><em title="${titles[id]}">${icon(elements[id])}${kit.hp} HP · Giáp ${kit.armor}%</em></div>
  <dl>
   <dt>${icon('strike')}Sát thương</dt><dd>${s.power}</dd>
   <dt>${icon('time')}Trợ chiến</dt><dd>${current?.duration??lifetime} giây</dd>
   <dt>${icon('cooldown')}Hồi chiêu</dt><dd>${current?c.recallTime:recall} giây</dd>
  </dl>
  <div class="guardian-skill" title="${s.info}">${icon(id==='tiger'?'claw':elements[id])}${s.info}</div>
  <div class="guardian-actions">
   <button data-a="guardian-skill" class="play-skill" aria-pressed="false" title="Xem kỹ năng ${s.name} miễn phí">${icon('play')}<span>Xem kỹ năng</span></button>
   <button data-a="summon-${id}" class="call-guardian" ${reason?'disabled':''} aria-label="Triệu hồi ${s.name}, ${s.cost} Ma Hồn">Triệu hồi <b>${gem}${s.cost}</b></button>
  </div>
  ${reason?`<div class="guardian-status">${reason}</div>`:''}`
}

export function commandPanel(g:Game,target?:Enemy,boss?:Enemy){
 const c=g.command,selected=c.active?.id??'dragon'
 const locked=!!boss&&c.focusedOn(boss)
 const tactics:Record<Order,string>={defend:'Bảo vệ cổng, chặn địch gần thành',attack:'Tiến lên, ưu tiên trùm',focus:target?.def.name??'Cần địch trong tầm nhìn'}
 return `<div class="command-sheet" role="dialog" aria-modal="true" aria-label="Chỉ huy">
  <header><button data-a="command-close" aria-label="Trở về trận">${icon('back')}<span>Trở về</span></button>
   <h2>Thần Thú Hộ Thành</h2><div>${gem}${c.souls(g)} <span>Ma Hồn</span></div></header>
  <div class="tactics${c.active?' deployed':''}${boss?' has-boss':''}" role="group" aria-label="Quân lệnh">${(['defend','attack','focus'] as const).map((key,i)=>
   `<button data-a="order-${key}" aria-pressed="${c.order===key&&!locked}" ${key==='focus'&&!target?'disabled':''}
    aria-keyshortcuts="${'DAT'[i]}" title="${tactics[key]} (${'DAT'[i]})">${icon(key)}
    <span>${orders[key]}<small>${tactics[key]}</small></span><kbd>${'DAT'[i]}</kbd></button>`).join('')}
    ${boss?`<button class="boss-lock" data-a="order-boss" aria-pressed="${locked}" aria-keyshortcuts="B" title="Khóa ${boss.def.name} (B)">
     ${icon('boss')}<span>Khóa trùm<small>${boss.def.name}</small></span><kbd>B</kbd></button>`:''}
    ${c.active?`<button class="withdraw" data-a="withdraw" title="Thu hồi ngay, giữ nguyên hồi chiêu và phí triệu hồi" aria-keyshortcuts="R">${icon('back')}Thu hồi<kbd>R</kbd></button>`:''}</div>
  <div class="guardian-display">
   <div class="guardian-stage" tabindex="0" role="group" aria-label="Kéo hoặc dùng phím mũi tên để xoay mô hình, Home để đặt lại"></div>
   <button class="survival-trait" data-a="guardian-art" aria-pressed="false">
    <span class="art-copy">${survival(selected)}</span><b>Xem tuyệt kỹ</b>
   </button>
   <div class="guardian-tools">
    <span>${icon('turn')}Kéo để xoay</span>
    <button data-a="guardian-zoom" aria-pressed="false"><span>${icon('zoom')}Phóng to</span><span>${icon('shrink')}Thu nhỏ</span></button>
   </div>
  </div>
  <div class="guardian-info" aria-live="polite">${dossier(g,selected)}</div>
  <div class="spirits" role="group" aria-label="Chọn trợ thủ để xem. Phím 1 đến 5 để triệu hồi nhanh">${summonsList.map((id,i)=>
   `<button data-a="inspect-${id}" aria-pressed="${id===selected}" title="Xem ${summons[id].name} · Phím ${i+1} gọi nhanh · ${summons[id].cost} Ma Hồn">
    ${portrait(id)}<kbd>${i+1}</kbd><strong>${summons[id].name}</strong></button>`).join('')}</div>
 </div>`
}

export function selectGuardian(main:HTMLElement,g:Game,id:SummonId){
 const info=main.querySelector<HTMLElement>('.guardian-info')!
 if(!info.querySelector('[data-a="summon-'+id+'"]')){
  info.innerHTML=dossier(g,id)
  main.querySelector('.art-copy')!.innerHTML=survival(id)
  for(const btn of main.querySelectorAll<HTMLButtonElement>('.spirits button'))
   btn.setAttribute('aria-pressed',String(btn.dataset.a==='inspect-'+id))
 }
 return info.querySelector<HTMLButtonElement>('.call-guardian')!
}

export function commandHud(root:HTMLElement){
 const btn=document.createElement('button')
 btn.className='brass command-toggle'
 btn.dataset.a='command'
 btn.setAttribute('aria-keyshortcuts','C')
 btn.innerHTML=gem+'<b></b><span>Chỉ huy</span><kbd>C</kbd><div class="ally-health" hidden><div></div><i></i><small></small></div><i class="guardian-timer" hidden></i>'
 const panel=btn.querySelector<HTMLElement>('.ally-health')!
 const name=panel.querySelector('div')!,health=panel.querySelector('small')!
 const mark=document.createElement('div')
 mark.className='ally-marker'
 mark.hidden=true
 mark.innerHTML='<i></i><strong></strong>'
 const loss=mark.querySelector('strong')!
 root.append(mark)
 btn.hidden=true
 root.querySelector('header')!.append(btn)
 const count=btn.querySelector('b')!,caption=btn.querySelector('span')!,ring=btn.querySelector<HTMLElement>('.guardian-timer')!
 let last='',progress=-1
 return (g:Game,point:{x:number,y:number,z:number})=>{
  btn.hidden=!g.unified
  if(!g.unified||!g.command.active)mark.hidden=panel.hidden=true
  if(btn.hidden)return
  const c=g.command,n=c.souls(g),s=c.active
  const exit=c.departure
  const label=s?summons[s.id].name+' · '+Math.ceil(s.duration-s.age)+'s':exit?
   (exit.reason==='fallen'?'Đã bị hạ':exit.reason==='recalled'?'Đã thu hồi':'Hết thời gian')+' · '+Math.ceil(c.cooldown)+'s':
   c.cooldown?'Hồi · '+Math.ceil(c.cooldown)+'s':c.order==='defend'?'Chỉ huy':orders[c.order]
  if(caption.textContent!==displayed(label)||count.textContent!==String(n)){
   caption.textContent=label
   count.textContent=String(n)
   btn.title=`Chỉ huy · ${n} Ma Hồn · ${label} (C)`
   btn.setAttribute('aria-label',btn.title)
  }
  if((s?.id??'')!==last){
   last=s?.id??''
   ring.hidden=!s
   ring.innerHTML=s?portrait(s.id):''
  }
  if(s){
   panel.hidden=false
   const fraction=s.hp/s.maxHp
   const tone=fraction<=.3?'#ff5142':fraction<=.6?'#ffca52':'#4af6a5'
   const hp=s.hp+'/'+s.maxHp+' HP'+(s.shield?' +'+s.shield:'')
   const text=summons[s.id].name+' · '+Math.ceil(s.duration-s.age)+'s'
   if(name.textContent!==displayed(text))name.textContent=text
   if(health.textContent!==displayed(hp)){
    health.textContent=hp
    for(const el of [panel,mark]){
     el.style.setProperty('--life',fraction*100+'%')
     el.style.setProperty('--health',tone)
    }
   }
   const state=empowered(s)?traits[s.id].skill:orders[c.order]
   const title=text+' · '+hp+' · '+state+(s.target?' · '+s.target:'')+' (C)'
   if(btn.title!==displayed(title)){btn.title=title;btn.setAttribute('aria-label',title)}
   mark.hidden=point.z>1||point.z< -1||Math.abs(point.x)>.9||Math.abs(point.y)>.87||s.age<.2
   if(!mark.hidden){
    mark.style.left=(point.x+1)*50+'%'
    mark.style.top=(1-point.y)*50+'%'
    mark.classList.toggle('tight',point.y>.35)
    const message=s.age-s.evadedAt<.55?'Né':s.skillAt>=0&&s.age-s.skillAt<1.55?traits[s.id].skill:
     s.age-s.hurtAt<.52?(s.loss?'−'+s.loss:'Chặn'):s.shield?'Khiên '+s.shield:''
    if(loss.textContent!==displayed(message))loss.textContent=message
    loss.classList.toggle('damaged',message.startsWith('−'))
   }
   const remaining=Math.ceil((s.duration-s.age)*100/s.duration)
   if(remaining!==progress){
    ring.style.setProperty('--remaining',remaining+'%')
    progress=remaining
   }
  }
  btn.classList.toggle('ready',n>=summons.immortal.cost&&!c.cooldown&&!g.musterLeft)
 }
}

export function artPanel(g:Game){
 const c=g.command,bank=c.souls(g)
 function group(title:string,type:'tower'|'ward',opts:typeof towers|typeof formations){
  const built=g.garrison[type]>0
  return `<div class="art-set"><h3>${title} · ${built?'Bậc '+g.garrison[type]:'Cần xây trước'}</h3>
   <div>${(Object.keys(opts) as Art[]).map(key=>{
    const {name,cost,info}=arts[key],learned=c.learned(key)
    const equipped=built&&(c.towerType===key||c.formation===key)
    return `<button data-a="attune-${key}" aria-pressed="${equipped}" ${!built||(!learned&&cost>bank)?'disabled':''}>
      <strong>${name}</strong><small>${info}</small><b>${equipped?'Đang dùng':learned?'Chọn':gem+cost}</b></button>`
   }).join('')}</div></div>`
 }
 return `<div class="art-board"><div class="art-bank">${gem} ${bank} Ma Hồn · Mở một lần, đổi miễn phí</div>
  ${group('Tháp','tower',towers)}${group('Trận pháp','ward',formations)}
 </div>`
}
