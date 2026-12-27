import type {Game} from './game'
import {retryTip} from './tutor'
import {icon} from './treasure'
import {accuracy,clockText,grade} from './honours'
import './outcome.css'

// One coat of arms for the pass. A lost battle splits the same shield along its fault line.
function crest(won:boolean){
 const gold='url(#pass-gold)'
 const flank=won?`
  <path d="M160 134Q117 156 74 124L92 125Q53 112 39 87L53 91Q21 65 5 24Q42 50 119 46L160 75Z" fill="#44210c"/>
  <path d="M160 118Q103 143 57 96L104 105Q41 90 27 55L133 77Z"/>
  <path d="M153 128Q116 151 75 122Q107 126 128 113Z"/>
  <path d="M160 98C126 78 44 109 5 22C52 57 120 27 160 67Z" stroke="#ffd67d"/>
  <path d="M128 64Q45 72 15 33Q36 57 118 52ZM110 83Q73 92 43 70Q72 85 102 78ZM133 131Q121 140 97 130Z" fill="#89410b"/>
  <path d="M48 56Q86 68 118 52L144 61L153 102L115 117Q84 104 71 89L91 94Q63 80 48 56Z" fill="#082f39" stroke="#ffdd80" stroke-width="3"/>
  <path d="M65 65Q90 72 118 61L118 78Q92 91 65 65ZM85 80Q115 90 128 74L120 102Q99 100 85 80Z" fill="url(#pass-enamel)"/>
  <path d="M148 65Q87 31 83 86Q82 107 109 102Q128 91 108 80Q116 94 101 94Q85 88 99 74Q118 65 151 97Z" stroke="#6c3815" stroke-width="1.5"/>
  <path d="M86 85Q91 52 128 62M36 88Q61 110 94 109M16 32Q40 47 75 46" fill="none" stroke="#fff7cd" stroke-width="2"/>
  <path d="M69 40L72 53L84 55L72 58L69 70L66 58L54 55L66 53Z" fill="#fff7ce"/>`:`
  <path d="M152 57Q113 70 61 23Q84 72 127 94Q93 100 60 75Q90 120 150 123Z" fill="#631e1a"/>
  <path d="M141 61L91 47L117 67L130 71ZM110 84L99 80L118 99ZM72 103L110 112L114 121ZM88 126L105 132L92 141ZM121 138L132 149L109 156ZM91 86L67 71L84 91ZM54 48L70 54L63 68Z" stroke="#6a270f"/>
  <path d="M125 122L66 96L105 101ZM108 77L81 67L68 44ZM81 113L65 122L57 115ZM103 26L107 15L114 36ZM45 87L34 82L36 94Z" fill="#f38647"/>
  <path d="M96 114L72 103L110 112ZM59 118L72 119L66 122ZM116 68L91 47L131 61Z" fill="#fff3ac"/>`
 const shield=won?'<use href="#pass-shield"/>':`
  <clipPath id="pass-left"><path d="M0 0H201L182 70L201 77L177 100L198 109L177 180H0Z"/></clipPath>
  <clipPath id="pass-right"><path d="M400 0H201L182 70L201 77L177 100L198 109L177 180H400Z"/></clipPath>
  <g transform="translate(-7 5) rotate(-12 166 86)" clip-path="url(#pass-left)">
   <use href="#pass-shield"/>
   <path d="M200 26L182 70L201 77L177 100L198 109L177 180M181 69L151 52L166 70L142 69" stroke="#ffc685" fill="none" stroke-width="5"/>
  </g>
  <g transform="translate(9 6) rotate(9 234 86)" clip-path="url(#pass-right)">
   <use href="#pass-shield"/>
   <path d="M201 0L182 70L201 77L177 100L198 109L177 180M196 110L234 81L223 101L263 82" stroke="#ffb479" fill="none" stroke-width="4"/>
  </g>`
 return `<svg class="result-crest" viewBox="0 0 400 180" aria-hidden="true">
  <defs>
   <linearGradient id="pass-gold" x1=".3" x2=".62" y2="1">
    <stop stop-color="#ffedac"/><stop offset=".22" stop-color="#b06517"/><stop offset=".39" stop-color="#fff0ac"/>
    <stop offset=".6" stop-color="#e99b32"/><stop offset=".76" stop-color="#854116"/><stop offset="1" stop-color="#ffe792"/>
   </linearGradient>
   <linearGradient id="pass-enamel" x2=".22" y2="1">
    <stop stop-color="${won?'#42ffe1':'#a24c32'}"/><stop offset=".58" stop-color="${won?'#006873':'#54242a'}"/><stop offset="1" stop-color="#061527"/>
   </linearGradient>
   <g id="pass-flank" fill="${gold}">${flank}</g>
   <g id="pass-shield" fill="${gold}">
    <path d="M200 13Q227 42 265 36Q263 138 200 169Q137 138 135 36Q173 42 200 13Z" stroke="#542909" stroke-width="4"/>
    <path d="M200 26Q224 47 255 46Q247 132 200 156Q153 132 145 46Q176 47 200 26Z" fill="#492716" stroke="#ffe5a3" stroke-width="2"/>
    <path d="M200 33Q222 54 249 51Q242 124 200 150Q158 124 151 51Q178 54 200 33Z" fill="url(#pass-enamel)" stroke="${gold}" stroke-width="3"/>
    <path d="M200 33V149Q157 119 151 51Q178 54 200 33" fill="#fff" opacity=".12"/>
    <path d="M200 5L218 22L200 39L182 22Z" stroke="#693008" stroke-width="1.8"/>
    <path d="M200 11L210 22L200 33L190 22Z" fill="url(#pass-enamel)" stroke="#ffefa8"/>
    <path d="M200 11V22H190Z" fill="#fffbc0"/>
    <g stroke="#3c190d" stroke-width="2" stroke-linejoin="round">
     <path d="M174 108L179 74H221L226 108ZM185 74V60H215V74Z"/>
     <path d="M171 51Q186 58 200 42Q214 58 229 51L221 65H179ZM158 68Q179 76 200 57Q221 76 242 68L231 85H169Z"/>
     <path d="M170 104H230L234 114H166Z"/>
    </g>
    <path d="M190 106V96A10 10 0 0 1 210 96V106Z" fill="#14303d" stroke="#ffeb97" stroke-width="2"/>
    <path d="M170 76Q181 79 200 68Q219 79 230 76M175 107H225" fill="none" stroke="#fff2b3" stroke-width="2"/>
    <path d="M181 119L200 127L219 119L200 140Z"/>
   </g>
  </defs>
  <g fill="none" stroke="currentColor">
   <circle cx="200" cy="90" r="86" stroke-opacity=".46"/>
   <circle cx="200" cy="90" r="81" stroke-dasharray="1 7" stroke-width="5"/>
   <circle cx="200" cy="90" r="75" stroke-opacity=".72"/>
  </g>
  <use href="#pass-flank"/><use href="#pass-flank" transform="translate(400 0) scale(-1 1)"/>
  ${shield}
 </svg>`
}

// The three stars show the total. Criteria below explain how to earn the
// remaining ones, even when accuracy, but not wall health, won the bonus.
function honours(game:Game){
 const score=grade(game)
 const wall=game.hp*2>=game.maxHp
 const precise=game.run.shots>0&&game.run.hits*100>=game.run.shots*60
 return `<div class="result-stars" role="img" aria-label="${score} trên 3 sao">
  ${[1,2,3].map(i=>`<span class="honour-star${i<=score?' earned':''}" aria-hidden="true"></span>`).join('')}
 </div>
 <div class="star-guide">
  <span class="met">1 sao khi thắng</span>
  <span class="${wall?'met':''}">+1 máu thành ≥ 50%</span>
  <span class="${precise?'met':''}">+1 bắn trúng ≥ 60%</span>
 </div>`
}

function statistics(game:Game){
 const {seconds,shots,hits,weakHits,fromWave}=game.run
 return `${fromWave>1?`<div class="measured-from">Thống kê từ đợt ${fromWave}</div>`:''}
 <dl class="combat-stats">
  <div><dt>Thời gian</dt><dd>${clockText(seconds)}</dd></div>
  <div><dt>Bắn trúng</dt><dd>${accuracy(game.run)}${shots?`<small>${hits}/${shots}</small>`:''}</dd></div>
  <div><dt>Trúng điểm yếu</dt><dd>${weakHits}</dd></div>
 </dl>`
}

export function outcome(game:Game,canRetry:boolean,personalBest=false):string {
 const won=game.state==='victory'
 const bonus=game.challenge.bonus+50*game.challenge.elites
 const trial=game.unified?'<br>'+game.challenge.rules.name:''
 const tally=won?(bonus?' · Thưởng +'+bonus+' Kim Nguyên':''):' · Tổng '+game.kills+' địch'
 const retry=(!game.assault||game.unified)&&!won&&canRetry
 const progress=game.assault&&!game.unified?'Liên chiến':`Đợt ${game.wave}/${game.stage.waves.length}`
 const tip=game.unified?
  !won?`Đợt này đã hạ ${game.waveKills}/${game.waveTarget} địch. ${retryTip(game)}`:
  game.bossSlain?`${game.bossName} đã gục ngã. Tổng cộng đã hạ ${game.kills} địch!`:
  `Đã hạ ${game.kills} địch qua ${game.wave} đợt. ${game.regionName} đứng vững!`:
  game.assault?
  !won?`Đã hạ ${game.kills}/${game.quota} địch. `+(game.mountain?'Đóng băng khi quái leo thành. Dùng pháo diệt hộ vệ xe đá.':'Hãy dồn hỏa lực vào quân áp sát thành.'):
  game.bossSlain?`${game.bossName} đã gục ngã. Quân địch tháo chạy!`:
  `Đã hạ đủ ${game.quota} địch. Thành vẫn đứng vững!`:
  game.abyss?(won?'Ma Đế đã gục ngã. Phong ấn Ma Vực đã được khôi phục!':'Phá Ma Ấn tím trước khi đánh trùm. Dùng nỏ bắn liên tiếp vào lõi vàng.') :
  game.heaven?(won?'Thiên Hỏa Phượng đã gục ngã. Thiên Tiên Đài bình yên trở lại!':'Bắn lõi vàng giữa kiếm trận. Dùng nỏ hoặc đóng băng để chặn phi kiếm.') :
  game.grove?(won?'Mộc Yêu Vương đã gục ngã. Sương độc tan khỏi U Minh Cốc!':'Canh vòng tím để chặn phục kích. Bắn lõi vàng để ngắt sương độc.') :
  game.mountain?(won?'Thiết Giáp Vương đã gục ngã. Sơn Môn đứng vững!':'Dùng pháo dẹp hàng đầu, bắn vỡ đá lửa và nhắm vào lõi vàng.') :
  won?'Hải Long Vương đã bị đánh bại.':game.stage.waves[game.wave-1].isBossWave?
  'Bắn vào lõi vàng khi Hải Long Vương gọi sóng.':'Dùng Băng Phong Trận để chặn quân địch.'
 const restart=game.assault&&!game.unified?'Chơi lại':'Chơi lại từ đầu'
 const resume=game.unified?'Tiếp tục từ mốc lưu':'Thử lại đợt này'
 const ranked=game.unified&&won
 return `<div class="result-banner">
  ${ranked?`<div class="result-medal">${crest(true)}${personalBest?'<strong class="new-best">Kỷ lục mới</strong>':''}</div>`:crest(won)}
  <div class="result-wave">${game.regionName} <i></i> ${progress}</div>
  <h2>${won?'Đại thắng':'Thất thủ'}</h2>
  ${ranked?honours(game):''}
  <p>${tip}${trial&&trial+tally}</p>
 </div>
 <div class="result-summary">
  <dl class="spoils">
   <div><dt>Máu thành${ranked?' · '+Math.floor(game.hp*100/game.maxHp)+'%':''}</dt><dd><span aria-hidden="true"></span>${game.hp}</dd></div>
   <div><dt>Kim Nguyên</dt><dd>${icon('coin')}${game.gold}</dd></div>
   <div><dt>Linh Thạch</dt><dd>${icon('gem')}${game.gems}</dd></div>
  </dl>
  ${game.unified?statistics(game):''}
  <button class="result-action" data-a="${retry?'continue':'restart'}">${retry?resume:restart}</button>
  <div class="result-links">
   ${ranked?'<button data-a="world">Bản đồ thế giới</button>':''}
   ${retry?`<button data-a="restart">${restart}</button>`:''}
   <button data-a="menu">Về trang chủ</button>
  </div>
 </div>`
}
