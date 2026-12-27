import type {Enemy,Game} from './game'
import {summons,summonsList,orders,arts,towers,formations,soulRates,lifetime,recall,type SummonId,type Art,type Order} from './command'
import './commandPanel.css'

// Personal seals for the five allies. The cutouts stay readable when the
// scroll collapses into a narrow landscape or portrait layout.
const seals={
 dragon:'M50 3 33 17 17 12l8 11L8 20l13 9-12 6 17 6-6-6 13-2 5 8C12 46 9 64 20 77l12 5-4-9 13 4-4-8c12-14 35-5 41 5L58 85l10-11-28 17c52-1 59-39 24-44l13-6-11-5 18-5-21-6 14-13-24 9 10-17-22 16ZM31 24l12 1-6 5Z',
 tiger:'M10 13l21 7L50 9l19 11 21-7-6 24 8 14-9-2 5 16-13-5-7 19-18 12-18-12-7-19-13 5 5-16-9 2 8-14ZM45 15l1 8-16-1 16 7 1 4-19-3 20 10 2 7 2-7 20-10-19 3 1-4 16-7-16 1 1-8ZM20 40l17 5 7 12-15-4Zm60 0-17 5-7 12 15-4ZM34 63l8 15 2-9 6 4 6-4 2 9 8-15-16-5Z',
 phoenix:'M50 4l5 17 14-8-12 17 1 10 31-25-8 23-18 11 29-10-17 18-17 2 15 10-16-2 3 19-10-14-10 22-1-26-17 4 18-14-19-1L8 39l29 10-18-11-8-23 31 25 1-10-12-17 14 8Zm0 34-5 17 5 9 5-9Z',
 turtle:'M42 7h16l6 14 11 5 14-7-4 16-7 4 8 13-7 13 9 9-6 11-14-9-15 7-3 11-5-11-14-7-14 9-6-11 9-9-7-13 8-13-7-4-4-16 14 7 11-5ZM50 24 26 38v27l24 12 24-12V38ZM50 30l17 10-7 4-10-6-10 6-7-4ZM31 45l6 5v10l10 6v6l-16-9ZM69 45l-6 5v10l-10 6v6l16-9ZM50 43l9 5v10l-9 5-9-5V48Z',
 immortal:'M50 4l8 26-5 32 17-7-9 13-8 1v15l4 5-7 7-7-7 4-5V69l-8-1-9-13 17 7-5-32ZM12 17l16 13 10 22-9-4-3 8-11-23ZM88 17 72 30 62 52l9-4 3 8 11-23ZM50 19l-2 10 2 22 2-22Z'
}
const hue:Record<SummonId,string>={dragon:'#7df8d2',tiger:'#ffeac5',phoenix:'#ff9e64',turtle:'#80cfff',immortal:'#d4b5ff'}
const gem='<svg class="soul" viewBox="0 0 32 36" aria-hidden="true"><path fill="#603e99" stroke="#edbbff" d="M16 2 29 19 16 34 3 19Z"/><path fill="#ae72ff" d="M16 3 28 19 16 21Z"/><path fill="#d5b4ff" d="M16 3 5 19 16 21Z"/><path fill="#fff6ff" d="M16 9 19 18 16 27 13 18Z"/></svg>'
const seal=(id:SummonId)=>`<svg class="seal-icon" viewBox="0 0 100 100" aria-hidden="true">
 <circle cx="50" cy="50" r="48" fill="#071424" stroke="currentColor" stroke-width="1.6"/>
 <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-dasharray="33 2"/>
 <path d="${seals[id]}" transform="translate(6 6) scale(.88)" fill="currentColor" fill-rule="evenodd"/></svg>`

export function commandPanel(g:Game,target?:Enemy){
 const c=g.command,bank=c.souls(g)
 const tactics:Record<Order,string>={defend:'Ưu tiên địch áp thành',attack:'Bắn xa, bỏ qua cổng',focus:target?.def.name??'Cần địch trong tầm nhìn'}
 const tips=c.active?summons[c.active.id].name+' đang xuất chiến · Còn '+Math.ceil(c.active.duration-c.active.age)+' giây':c.cooldown?'Gọi tiếp sau '+Math.ceil(c.cooldown)+' giây':
  g.musterLeft?'Đợi kết thúc tập kết':`Mỗi địch hạ được +${soulRates[g.campaign]} Ma Hồn · Trợ chiến ${lifetime} giây · Hồi ${recall} giây`
 return `<div class="command-sheet">
  <header><button data-a="command-close" aria-label="Trở về trận">‹ Trở về</button><h2>Chỉ huy</h2><div>${gem}${bank} <span>Ma Hồn</span></div></header>
  <div class="tactics" aria-label="Quân lệnh">${(['defend','attack','focus'] as const).map((key,i)=>
   `<button data-a="order-${key}" aria-pressed="${c.order===key}" ${key==='focus'&&!target?'disabled':''}>
   <kbd>${'DAT'[i]}</kbd>${orders[key]}<small>${tactics[key]}</small></button>`).join('')}</div>
  <h3>Triệu hồi</h3>
  <div class="spirits">${summonsList.map((id,i)=>{
   const s=summons[id]
   const busy=c.cooldown>0||g.musterLeft>0
   return `<button style="--hue:${hue[id]}" data-a="summon-${id}" ${busy||bank<s.cost?'disabled':''}>
    <kbd>${i+1}</kbd>${seal(id)}<strong>${s.name}</strong>
    <small>${s.info}</small><b>${gem}${c.active?.id===id?'Đang gọi':!busy&&bank<s.cost?'Thiếu '+(s.cost-bank):s.cost}</b></button>`
  }).join('')}</div>
  <footer>${tips}</footer>
 </div>`
}

export function commandHud(root:HTMLElement){
 const header=root.querySelector('header')!
 const btn=document.createElement('button')
 btn.className='brass command-toggle'
 btn.dataset.a='command'
 btn.setAttribute('aria-keyshortcuts','C')
 btn.innerHTML=gem+'<b></b><span>Chỉ huy</span><kbd>C</kbd>'
 btn.hidden=true
 header.append(btn)
 const count=btn.querySelector('b')!,caption=btn.querySelector('span')!
 return (g:Game)=>{
  btn.hidden=!g.unified
  if(btn.hidden)return
  const c=g.command,n=c.souls(g),s=c.active
  const label=s?summons[s.id].name+' '+Math.ceil(s.duration-s.age)+'s':c.order==='defend'?'Chỉ huy':orders[c.order]
  if(caption.textContent!==label)caption.textContent=label
  if(count.textContent!==String(n)){
   count.textContent=String(n)
   btn.title='Chỉ huy · '+n+' Ma Hồn (C)'
   btn.setAttribute('aria-label',btn.title)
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
