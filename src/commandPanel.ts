import type {Enemy,Game} from './game'
import {summons,summonsList,orders,arts,towers,formations,soulRates,lifetime,recall,type SummonId,type Art,type Order} from './command'
import './commandPanel.css'

const gem='<svg class="soul" viewBox="0 0 32 36" aria-hidden="true"><path fill="#603e99" stroke="#edbbff" d="M16 2 29 19 16 34 3 19Z"/><path fill="#ae72ff" d="M16 3 28 19 16 21Z"/><path fill="#d5b4ff" d="M16 3 5 19 16 21Z"/><path fill="#fff6ff" d="M16 9 19 18 16 27 13 18Z"/></svg>'
const titles:Record<SummonId,string>={
 dragon:'Thần thú hệ Lôi',tiger:'Thần thú hệ Kim',phoenix:'Thần thú hệ Hỏa',
 turtle:'Thần thú hệ Thủy',immortal:'Kiếm tu ngự phong'
}
const symbols={
 defend:'M12 2 21 6v5q0 7-9 11-9-4-9-11V6ZM12 5 6 8v3q0 5 6 8Z',
 attack:'M3 2 6 3l12 13 2-2 1.5 1.5-2 2 3 3-2 2-3-3-2 2L14 20l2-2L3 6ZM21 2l1 4-7 7-3-3 6-7ZM2 21l4-4-2-2 1.5-1.5 2 2 3-3 2 2-3 3 2 2-1.5 1.5-2-2-4 4Z',
 focus:'M12 3a9 9 0 1 0 .01 0M12 5a7 7 0 1 0 .01 0M11 0h2v8h-2ZM11 16h2v8h-2ZM0 11h8v2H0ZM16 11h8v2h-8ZM12 10a2 2 0 1 0 .01 0',
 strike:'M2 22 6 11l2 6L21 2l-4 10 6-2-10 8 7 2ZM3 3l4 7-3 2ZM10 9l3-8 1 4Z',
 time:'M12 2a10 10 0 1 0 .01 0M12 4a8 8 0 1 0 .01 0M11 6h2v5l4 3-1 2-5-4Z',
 cooldown:'M6 2H3v8h8V7H7a7 7 0 1 1-2 7H2A10 10 0 1 0 6 4ZM11 7h2v5l3 2-1 2-4-3Z',
 spark:'M14 0 3 14h8L8 24 22 9h-9Z',
 turn:'M2 12q0-8 14-8V0l6 5-6 5V6Q5 6 5 12ZM22 12q0 8-14 8v4l-6-5 6-5v4q11 0 11-6Z'
}
const icon=(key:keyof typeof symbols)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${symbols[key]}"/></svg>`
const portrait=(id:SummonId)=>`<i class="guardian-art" data-face="${id}" aria-hidden="true"></i>`

function dossier(g:Game,id:SummonId){
 const c=g.command,s=summons[id],missing=s.cost-c.souls(g)
 const reason=c.active?`${summons[c.active.id].name} đang trợ chiến · ${Math.ceil(c.active.duration-c.active.age)} giây`:
  c.cooldown>0?`Hồi chiêu · Còn ${Math.ceil(c.cooldown)} giây`:g.musterLeft>0?'Đợi kết thúc tập kết':
  missing>0?`Thiếu ${missing} Ma Hồn · Hạ ${Math.ceil(missing/soulRates[g.campaign])} địch nữa`:''
 return `<div class="guardian-name"><h3>${s.name}</h3><em>${titles[id]}</em></div>
  <dl>
   <dt>${icon('strike')}Sát thương</dt><dd>${s.power}</dd>
   <dt>${icon('time')}Trợ chiến</dt><dd>${lifetime} giây</dd>
   <dt>${icon('cooldown')}Hồi chiêu</dt><dd>${recall} giây</dd>
  </dl>
  <div class="guardian-skill">${icon('spark')}${s.info}</div>
  <button data-a="summon-${id}" class="call-guardian" ${reason?'disabled':''} aria-label="Triệu hồi ${s.name}, ${s.cost} Ma Hồn">Triệu hồi <b>${gem}${s.cost}</b></button>
  ${reason?`<div class="guardian-status">${reason}</div>`:''}`
}

export function commandPanel(g:Game,target?:Enemy){
 const c=g.command,selected=c.active?.id??'dragon'
 const tactics:Record<Order,string>={defend:'Ưu tiên địch áp thành',attack:'Bắn xa, bỏ qua cổng',focus:target?.def.name??'Cần địch trong tầm nhìn'}
 return `<div class="command-sheet" role="dialog" aria-modal="true" aria-label="Chỉ huy">
  <header><button data-a="command-close" aria-label="Trở về trận"><i>‹</i><span>Trở về</span></button>
   <h2>Thần Thú Hộ Thành</h2><div>${gem}${c.souls(g)} <span>Ma Hồn</span></div></header>
  <div class="tactics" role="group" aria-label="Quân lệnh">${(['defend','attack','focus'] as const).map((key,i)=>
   `<button data-a="order-${key}" aria-pressed="${c.order===key}" ${key==='focus'&&!target?'disabled':''}
    aria-keyshortcuts="${'DAT'[i]}" title="${tactics[key]} (${'DAT'[i]})">${icon(key)}
    <span>${orders[key]}<small>${tactics[key]}</small></span><kbd>${'DAT'[i]}</kbd></button>`).join('')}</div>
  <div class="guardian-stage" tabindex="0" role="group" aria-label="Kéo hoặc dùng phím mũi tên để xoay mô hình, Home để đặt lại">
   <span>${icon('turn')}Kéo để xoay</span>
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
 btn.innerHTML=gem+'<b></b><span>Chỉ huy</span><kbd>C</kbd><i class="guardian-timer" hidden></i>'
 btn.hidden=true
 root.querySelector('header')!.append(btn)
 const count=btn.querySelector('b')!,caption=btn.querySelector('span')!,ring=btn.querySelector<HTMLElement>('.guardian-timer')!
 let last='',progress=-1
 return (g:Game)=>{
  btn.hidden=!g.unified
  if(btn.hidden)return
  const c=g.command,n=c.souls(g),s=c.active
  const label=s?summons[s.id].name+' · '+Math.ceil(s.duration-s.age)+'s':c.cooldown?'Hồi · '+Math.ceil(c.cooldown)+'s':c.order==='defend'?'Chỉ huy':orders[c.order]
  if(caption.textContent!==label||count.textContent!==String(n)){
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
