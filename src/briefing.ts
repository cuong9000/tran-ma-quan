import type {Game} from './game'
import stage from '../tran-ma-quan-spec/specs/waves-hai-long-quan.json'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {enemies} from '../tran-ma-quan-spec/specs/enemies.json'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'
import {icon} from './treasure'
import {collected,roman} from './workshop'
import './briefing.css'

const ornament=`<svg aria-hidden="true" viewBox="0 0 110 28" fill="currentColor">
 <path d="M0 14L70 12 85 14 70 16ZM22 9Q52 10 67 0L61 7 79 10 54 9ZM22 19L54 19 79 18 61 21 67 28Q52 18 22 19Z"/>
 <path d="M83 14l12-8 12 8-12 8Z" fill="none" stroke="currentColor" stroke-width="2"/>
 <path d="M90 14l5-3 5 3-5 3Z"/></svg>`
const colors=['#54f7de','#ffb753','#ce9fff']
const names=new Map(enemies.map(e=>[e.id,e.name]))

function orders(wave:typeof stage.waves[number]){
 if(wave.isBossWave)return 'Khi sóng thần dâng, bắn vào lõi vàng trên ngực rồng. Dùng Băng Phong Trận để có thêm thời gian.'
 const has=(id:string)=>wave.groups.some(g=>g.enemyId===id)
 if(has('transport_ship'))return 'Bắn chìm thuyền vận binh trước khi quân địch đổ bộ.'
 if(has('sea_drake'))return 'Ngắm sẵn mặt biển. Bắn ngay khi thủy quái trồi lên.'
 if(has('cavalry'))return 'Dùng Băng Phong Trận để chặn kỵ binh khi chúng tăng tốc.'
 if(has('light_warship'))return 'Dùng Pháo Linh Lực để xuyên giáp chiến thuyền.'
 if(has('archer'))return 'Hạ cung thủ từ xa trước khi chúng bắn vào thành.'
 return 'Giữ nút bắn và rê tâm ngắm dọc theo hàng bộ binh.'
}

export function briefing(game:Game):string{
 const wave=stage.waves[game.wave-1]
 const lanes=new Set(wave.groups.map(g=>g.lane))
 const front=wave.isBossWave?'Hải Long Vương':lanes.size===2?'Sơn đạo & Hải cảng':lanes.has('land')?'Sơn đạo':'Hải cảng'
 const tabs=weapons.map((w,i)=>{
  const selected=game.weapon===i,damage=Math.round(game.stats(i).damage)
  const title=w.name+' '+roman[game.tiers[i]]
  return `<button type="button" data-a="${i+1}" aria-pressed="${selected}" aria-keyshortcuts="${i+1}"
   aria-label="${title}, ${damage} sát thương">
   <i style="background-position:${50*i}% 100%"></i>
   <span>${selected?'✓ ':''}${title} <span class="dot">·</span> <b>${icon('attack')}${damage}</b></span>
  </button>`
 }).join('')
 const scouts=wave.groups.map(g=>`<span>${names.get(g.enemyId)} <b>×${g.count}</b></span>`).join('')
 const spells=skills.slice(0,2).map((skill,i)=>`
  <div><i style="background-position:${50*(i+1)}% 0"></i><kbd>${i?'E':'Q'}</kbd>${skill.name}
   <b aria-label="${skill.manaCost} linh lực">${skill.manaCost}</b></div>`).join('')
 return `<div class="work-top">
  <button type="button" data-a="menu" class="return">${icon('back')}Trở lại</button>
  <div class="purse walls"><i></i>Thành <b>${game.hp} / ${stage.fortressMaxHp}</b></div>
 </div>
 <div class="forge-title">
  <h2>${ornament}<span>Đợt ${game.wave} · ${front}</span>${ornament}</h2>
  <div class="tabs" role="group" aria-label="Chọn vũ khí và xem sát thương mỗi phát">${tabs}</div>
 </div>
 <div class="forge-body" style="--aura:${colors[game.weapon]}">
  <div class="viewer">
   <div id="showcase" tabindex="0" role="group"
    aria-label="${weapons[game.weapon].name} bậc ${roman[game.tiers[game.weapon]]}. Kéo hoặc dùng phím mũi tên để xoay. Nhấn Home để đặt lại."></div>
   <div class="orbit-actions"><span>${icon('swirl')}Kéo để xoay</span>
    <button type="button" data-view="reset" aria-label="Đặt lại góc nhìn" title="Đặt lại góc nhìn">↺</button>
   </div>
   ${collected(game)}
  </div>
  <div class="recipe">
   <div class="weapon-title">
    <div class="milestone"><i></i> Quân địch <i></i></div>
    <h3>${scouts}</h3>
   </div>
   <div class="orders">${orders(wave)}</div>
   <div class="compare cast">${spells}</div>
   <div class="mouse-help">
    <span>Di chuột để ngắm</span>
    <span><kbd>Trái</kbd> Bắn</span><span><kbd>Phải</kbd> Phóng to</span>
    <span><kbd>1–3</kbd> Đổi vũ khí</span><span><kbd>R</kbd> Nạp đạn</span><span><kbd>Esc</kbd> Tạm dừng</span>
   </div>
   <div class="swipe-help">Vuốt để ngắm · Giữ BẮN để tấn công</div>
   <div class="decision"><button type="button" data-a="next" class="seal">Vào trận</button></div>
  </div>
 </div>
 <div id="note" role="status"></div>`
}
