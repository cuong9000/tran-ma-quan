import type {Game} from './game'
import {arrowLimit} from './pierce'
import {boltGoal,rapidCount} from './repeater'
import {mountainNames,type Campaign} from './campaigns'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {enemies} from '../tran-ma-quan-spec/specs/enemies.json'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'
import {spellKeys,shortNames,spellArt} from './spellDisplay'
import {icon} from './treasure'
import {collected,roman} from './workshop'
import {readBest} from './honours'
import {finalWave} from './pass'
import {trialIds,trials} from './challenge'
import './briefing.css'

const ornament=`<svg aria-hidden="true" viewBox="0 0 110 28" fill="currentColor">
 <path d="M0 14L70 12 85 14 70 16ZM22 9Q52 10 67 0L61 7 79 10 54 9ZM22 19L54 19 79 18 61 21 67 28Q52 18 22 19Z"/>
 <path d="M83 14l12-8 12 8-12 8Z" fill="none" stroke="currentColor" stroke-width="2"/>
 <path d="M90 14l5-3 5 3-5 3Z"/></svg>`
const colors=['#54f7de','#ffb753','#ce9fff']
const names=new Map(enemies.map(e=>[e.id,e.name]))
const emblems=spellArt('brief')
const spells=skills.map((skill,i)=>`
 <div data-spell="${spellKeys[i]}" title="${skill.name} · ${skill.manaCost} linh lực">
  <i aria-hidden="true">${emblems[i]}</i><kbd>${spellKeys[i].toUpperCase()}</kbd>
  <span>${shortNames[i]}</span><b aria-label="${skill.manaCost} linh lực">${skill.manaCost}</b>
 </div>`).join('')
const opening:Record<Campaign,string>={
 coast:'Bắn chìm thuyền trước khi lính đổ bộ.',
 mountain:'Ngắm thấp để chặn Ma Trảo.',
 grove:'Canh hai cánh rừng.',
 heaven:'Đón đầu Vân Hồ bay thấp.',
 abyss:'Dùng pháo xuyên giáp Hắc Vệ.'
}
function orders(wave:Game['stage']['waves'][number],mountain:boolean){
 if(wave.groups.some(g=>g.enemyId==='demon_emperor'))return 'Phá hai Ma Ấn. Bắn lõi vàng của Ma Đế hai lần để ngắt đòn. Hắn sẽ gọi lại ấn.'
 if(wave.groups.some(g=>g.enemyId==='blood_marshal'))return 'Phá hai Ma Ấn để gỡ giáp Huyết Tướng. Bắn lõi vàng khi hắn vung rìu.'
 if(wave.groups.some(g=>g.enemyId==='abyss_ward'))return 'Phá Ma Ấn trên không trước. Khi còn ấn, quân mặt đất chỉ nhận một nửa sát thương.'
 if(wave.groups.some(g=>g.enemyId==='dread_guard'))return 'Dùng pháo xuyên giáp Hắc Vệ. Chuyển sang nỏ khi kẻ địch áp sát.'
 if(wave.groups.some(g=>g.enemyId==='sky_phoenix'))return 'Bắn lõi vàng trên ngực Thiên Hỏa Phượng. Mỗi phát chặn hai kiếm. Bắn hạ số còn lại.'
 if(wave.groups.some(g=>g.enemyId==='sword_circle'))return 'Bắn lõi vàng để phá kiếm trận. Nếu kiếm đã phóng, đổi sang nỏ để bắn hạ từng thanh.'
 if(wave.groups.some(g=>g.enemyId==='cloud_fox'))return 'Vân Hồ lượn thấp giữa các đài mây. Bắn lõi vàng trước khi nó lao tới hoặc dùng Băng Phong Trận.'
 if(wave.groups.some(g=>g.enemyId==='grove_lord'))return 'Bắn lõi vàng trên ngực Mộc Yêu Vương để chặn sương độc. Coi chừng hai bên sườn.'
 if(wave.groups.some(g=>g.enemyId==='venom_bloom'))return 'Bắn lõi vàng giữa Độc Hoa để ngắt sương độc. '+(wave.groups.some(g=>g.enemyId==='shade')?'Vòng tím báo chỗ Ảnh Quỷ xuất hiện.':'Đóng băng để có thêm thời gian ngắm.')
 if(wave.groups.some(g=>g.enemyId==='shade'))return 'Canh vòng tím hai bên đường. Bắn ngay khi Ảnh Quỷ hiện hình.'
 if(wave.groups.some(g=>g.enemyId==='thorn_imp'))return 'Hạ Mộc Quỷ trước khi chúng vượt qua rừng. Giữ nút bắn và rê tâm theo mặt nạ.'
 if(mountain&&wave.isBossWave)return 'Ngắm lõi vàng của Thiết Giáp Vương bên phải. Chặn viện binh bên trái.'
 if(wave.isBossWave)return 'Khi sóng thần dâng, bắn vào lõi vàng trên ngực rồng. Dùng Băng Phong Trận để có thêm thời gian.'
 const has=(id:string)=>wave.groups.some(g=>g.enemyId===id)
 if(has('bull_demon'))return 'Hạ quân áp sát. Bắn vỡ đá lửa và ngắm lõi vàng trên ngực Ngưu Ma.'
 if(has('catapult'))return 'Phá xe bắn đá bên trái. Bắn vỡ đá lửa đang bay để bảo vệ thành.'
 if(has('siege_ram'))return 'Dùng pháo xuyên giáp xe. Bắn lõi vàng khi xe chuẩn bị húc thành.'
 if(mountain)return 'Dùng pháo khi quái vật tập kết. Hạ tâm ngắm sát đất để chặn Ma Trảo.'
 if(has('blood_hawk'))return 'Bắn lõi vàng ở ngực khi ưng dừng trên không. Dùng Băng để giữ mục tiêu.'
 if(has('transport_ship'))return 'Bắn chìm thuyền vận binh trước khi quân địch đổ bộ.'
 if(has('sea_drake'))return 'Ngắm sẵn mặt biển. Bắn ngay khi thủy quái trồi lên.'
 if(has('cavalry'))return 'Dùng Băng Phong Trận để chặn kỵ binh khi chúng tăng tốc.'
 if(has('light_warship'))return 'Dùng Pháo Linh Lực để xuyên giáp chiến thuyền.'
 if(has('archer'))return 'Hạ cung thủ từ xa trước khi chúng bắn vào thành.'
 return 'Giữ nút bắn và rê tâm ngắm dọc theo hàng bộ binh.'
}

export function briefing(game:Game,zoomHint='Phóng to',camp?:number):string{
 const tactic=game.weapon===1?'Ngắm vào giữa nhóm địch. Dấu xanh chỉ vùng nổ.':
  game.weapon===2?`${zoomHint} để bắn Long Tiễn xuyên tối đa ${arrowLimit} địch.`:
  `Bắn trúng ${boltGoal} lần để mở ${rapidCount} phát Liên Xạ. Trong loạt này, mỗi lần trúng hồi 1 linh lực.`
 const wave=game.stage.waves[game.wave-1]
 const lanes=new Set(wave.groups.map(g=>g.lane))
 const front=game.campaign!=='coast'?game.regionName:wave.isBossWave?'Hải Long Vương':lanes.has('sky')?'Không chiến':lanes.size===2?'Sơn đạo & Hải cảng':lanes.has('land')?'Sơn đạo':'Hải cảng'
 const {mode,rules}=game.challenge
 const best=game.unified?readBest(game.campaign,mode,!!game.battle):undefined
 const milestone=game.battle?`${finalWave} đợt · 10–12 phút${best?' · '+'★'.repeat(best.stars):''}`:
  game.unified?(best?rules.name+' · '+'★'.repeat(best.stars):`${finalWave} đợt liên tiếp`):game.assault?'Liên chiến':'Quân địch'
 const modePicker=game.unified?`<div class="mode-picker trials" role="group" aria-label="Độ khó" data-trial="${mode}">
  ${trialIds.map(id=>`<button type="button" data-a="trial-${id}" aria-pressed="${id===mode}">${trials[id].name}</button>`).join('')}
 </div>`:game.canChooseMode?`<div class="mode-picker" role="group" aria-label="Chọn chế độ">
  <button type="button" data-a="assault" aria-pressed="${game.assault}">Liên chiến</button>
  <button type="button" data-a="classic" aria-pressed="${!game.assault}">10 đợt</button>
 </div>`:''
 const tabs=weapons.map((w,i)=>{
  const selected=game.weapon===i,damage=Math.round(game.stats(i).damage)
  const title=w.name+' '+roman[game.tiers[i]]
  return `<button type="button" data-a="${i+1}" aria-pressed="${selected}" aria-keyshortcuts="${i+1}"
   aria-label="${title}, ${damage} sát thương">
   <i style="background-position:${50*i}% 100%"></i>
   <span>${selected?'✓ ':''}${title} <span class="dot">·</span> <b>${icon('attack')}${damage}</b></span>
  </button>`
 }).join('')
 const scouts=wave.groups.map(g=>{
  const name=game.mountain?mountainNames[g.enemyId]??names.get(g.enemyId):names.get(g.enemyId)
  return `<span>${name} <b>×${g.count}</b></span>`
 }).join('')
 return `<div class="work-top">
  <button type="button" data-a="menu" class="return">${icon('back')}Trở lại</button>
  <div class="purse walls"><i></i>Thành <b>${game.hp} / ${game.maxHp}</b></div>
 </div>
 <div class="forge-title">
  <h2>${ornament}<span>${game.assault?game.regionName:`Đợt ${game.wave} · ${front}`}</span>${ornament}</h2>
  <div class="tabs" role="group" aria-label="Chọn vũ khí và xem sát thương mỗi phát">${tabs}</div>
 </div>
 <div class="forge-body" style="--aura:${colors[game.weapon]}">
  <div class="viewer">
   <div id="showcase" tabindex="0" role="group"
    aria-label="${weapons[game.weapon].name} bậc ${roman[game.tiers[game.weapon]]}. Kéo hoặc dùng phím mũi tên để xoay. Nhấn Home để đặt lại."></div>
   <div class="orbit-actions">${modePicker}<span>${icon('swirl')}Kéo để xoay</span>
    <button type="button" data-view="reset" aria-label="Đặt lại góc nhìn" title="Đặt lại góc nhìn">↺</button>
   </div>
   ${collected(game)}
  </div>
  <div class="recipe">
   <div class="weapon-title${game.battle?' paced-title':''}">
    <div class="milestone"><i></i> ${milestone} <i></i></div>
    ${game.battle?`<h3 class="assault-goal"><b>3–5 lượt</b> mỗi đợt</h3>`:
     game.unified?`<h3 class="assault-goal">Đợt ${game.wave} · Hạ <b>${game.waveTarget} địch</b>${game.wave===finalWave?' hoặc <b>hạ trùm</b>':''}</h3>`:
     game.assault?`<h3 class="assault-goal">Hạ <b>${game.quota} địch</b> hoặc <b>hạ trùm</b></h3>`:
     `<h3 class="${wave.groups.length>4?'many-enemies':''}">${scouts}</h3>`}
   </div>
   <div class="orders" aria-live="polite">${game.unified?`${game.director.failures>=2?'Có trợ lực hộ thành.':mode==='normal'?'Ba đợt đầu giảm sát thương lên thành.':`Địch đánh mạnh hơn ${Math.round((rules.power-1)*100)}%.`} ${mode==='normal'?opening[game.campaign]:`+${rules.bonus}&nbsp;Kim&nbsp;Nguyên mỗi đợt, +${rules.jade}&nbsp;Linh&nbsp;Thạch mỗi trại.`} ${game.battle?'Hạ địch nhanh để rút ngắn đợt. ':''}Lưu sau đợt 3, 6, 9.`:
    game.assault?`${tactic} ${game.bossName} xuất hiện khi hạ ${game.bossAt} địch.`:orders(wave,game.mountain)}</div>
   <div class="compare cast" role="group" aria-label="Phép và chi phí linh lực">${spells}
    <small>Kiếm miễn phí khi đầy Tuyệt kỹ</small>
   </div>
   <div class="mouse-help">
    <span>Di chuột để ngắm${game.unified?' · <kbd>U</kbd> Chọn thẻ':''}</span>
    <span><kbd>Trái</kbd> Bắn</span><span><kbd>Phải</kbd> Phóng to</span>
    <span><kbd>1–3</kbd> Đổi vũ khí</span><span><kbd>R</kbd> Nạp đạn</span><span><kbd>Esc</kbd> Tạm dừng</span>
   </div>
   <div class="swipe-help">Vuốt để ngắm · Giữ BẮN để tấn công</div>
   <div class="decision">
    ${camp?`<button class="resume-trial" type="button" data-a="continue">Tiếp tục <span>sau đợt ${camp} · ${rules.name}</span></button>`:''}
    <button type="button" data-a="next" class="seal">${camp?'Chơi từ đầu':'Vào trận'}</button>
   </div>
  </div>
 </div>
 <div id="note" role="status"></div>`
}
