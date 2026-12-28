import type {Game} from './game'
import {icon} from './treasure'
import {hallLink} from './portal'
import {collected} from './workshop'
import {finalWave} from './pass'
import './pause.css'

export function pausePanel(game:Game){
 return `<div class="hall-modal truce">
  <div class="truce-summary">
   <div class="truce-seal"></div>
   <div class="land-kind">${game.regionName}${game.unified?' · '+game.challenge.rules.name:''}</div>
   <h2>Tạm dừng</h2>
   <div class="truce-wave">${game.battle?
    `Đợt ${game.wave}/${finalWave} <i></i> Lượt ${game.battle.round}/${game.battle.rounds} · Hạ ${game.waveKills}/${game.waveTarget}`:game.unified?
    `Đợt ${game.wave}/${finalWave} <i></i> Hạ ${game.waveKills}/${game.waveTarget}${game.wave===finalWave?' hoặc hạ trùm':''}`:game.assault?
    `Liên chiến <i></i> Đã hạ ${game.kills}/${game.quota}`:
    `Đợt ${game.wave}/10 <i></i> Còn ${game.remaining} địch`}</div>
   <div class="truce-stats">
    <span aria-label="Độ bền thành"><i></i>${game.healthPercent}%</span>
    <span aria-label="Kim Nguyên">${icon('coin')}${game.gold}</span>
    <span aria-label="Linh Thạch">${icon('gem')}${game.gems}</span>
   </div>
   ${collected(game)}
  </div>
  <nav aria-label="Tạm dừng">
   <button class="gate-action" data-a="resume">Tiếp tục</button>
   ${hallLink('settings','Thiết lập')}
   <button class="hall-link" data-a="restart">${icon('reload')}Chơi lại từ đầu</button>
   <button class="hall-link" data-a="menu">${icon('back')}Về trang chủ</button>
  </nav>
 </div>`
}
