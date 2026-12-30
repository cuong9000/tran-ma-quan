import type {Game} from './game'
import {language} from './i18n'
import {cards,weaponStats,burnDamage,burnTicks,burnInterval} from './progression'
import balance from './balance.json'

const labels=['Mục tiêu phụ','Mục tiêu sét lan','Sát thương lửa','Thời gian nạp (giây)','Tốc độ bắn (phát/giây)','Hồi linh lực mỗi giây']
const colours=['#59ffee','#db98ff','#ffa35a','#abff9e','#ffda7c','#8cdaff']
const roman=['','I','II','III']

// Work from a copy, including when revisiting an already absorbed card.
function amount(g:Game,id:number,rank:number){
 if(id===0||id===1)return rank
 if(id===2)return rank*burnDamage*burnTicks
 if(id===5)return balance.manaPerSecond+rank
 const ranks=g.ranks.slice()
 ranks[id]=rank
 const stats=weaponStats(g.weapon,g.tiers[g.weapon],g.level,ranks)
 return id===3?stats.reloadSeconds:stats.fireRatePerSecond
}

const symbols=`<defs>
 <linearGradient id="rd-gold" x2=".23" y2="1"><stop stop-color="#ffefb6"/><stop offset=".52" stop-color="#d18b3c"/><stop offset=".72" stop-color="#ffdb8e"/><stop offset="1" stop-color="#895224"/></linearGradient>
 <g id="rd-archer">
  <path d="M13 0L60 -56Q24 -50 31 -34Q63 -14 56 0Q63 14 31 34Q24 50 60 56Z" fill="none" stroke="#ffe8ac" stroke-width="2"/>
  <path d="M60 -56Q23 -52 34 -34Q66 -9 53 0Q66 9 34 34Q23 52 60 56L42 39Q66 15 65 0Q66 -15 42 -39Z" fill="url(#rd-gold)"/>
  <path d="M48 0L58 -11L70 0L58 11Z" fill="currentColor" stroke="#fff1c4" stroke-width="2"/>
 </g>
 <g id="rd-bolt">
  <path d="M0 0L-19 -8L-14 -2H-74L-84 -7H-94L-88 0L-94 7H-84L-74 2H-14L-19 8Z" fill="currentColor"/>
  <path d="M-7 0H-90" fill="none" stroke="#fffbd5" stroke-width="2"/>
 </g>
 <g id="rd-board">
  <path d="M-19 35L-13 30L-3 28V11H3V28L13 30L19 35Z" fill="url(#rd-gold)"/>
  <circle r="25" fill="#43281b" stroke="url(#rd-gold)" stroke-width="4"/>
  <circle r="20" fill="#9d3822" stroke="#eed3a3" stroke-width="4"/>
  <circle r="10" fill="#451c1c" stroke="#ffc68c" stroke-width="4"/>
  <circle r="5" fill="#ffec8c"/>
 </g>
 <path id="rd-cloud" d="M0 27H56C90 27 81 9 68 15Q59 -8 35 9Q25 -3 11 3M36 20Q60 22 57 14Q54 7 47 14M79 22H117M9 31H37" fill="none" stroke="#eed19a" stroke-width="2"/>
 <path id="rd-spark" d="M0 -28L4 -6L21 -19L6 -3L28 0L6 4L14 18L2 8L0 29L-4 6L-23 17L-7 2L-26 0L-5 -4L-15 -21L-2 -7Z" fill="currentColor"/>
</defs>
<g opacity=".32">
 <path fill="#276874" d="M0 88L47 36L64 54L97 31L122 75L149 63L197 91L276 31L323 67L348 53L393 79L451 27L480 62V170H0Z"/>
 <path fill="#04192d" d="M0 102L66 65L139 112L161 90L193 108L246 80L301 120L335 108L457 70L480 99V170H0Z"/>
 <use href="#rd-cloud" x="3" y="8"/><use href="#rd-cloud" transform="translate(477 10) scale(-1 1)"/>
</g>
<g stroke="#b0e4da" opacity=".19" fill="none">
 <path d="M0 118H480M0 142H480M0 165H480M38 170L117 107M442 170L363 107M175 107L125 170M308 170L284 107"/>
 <ellipse cx="240" cy="142" rx="146" ry="22"/><ellipse cx="240" cy="142" rx="127" ry="17"/>
</g>`

function board(x:number,y:number,size:number,delay:number){
 return `<g transform="translate(${x} ${y}) scale(${size})">
  <use href="#rd-board"/><g class="rd-flash" style="animation-delay:${delay}s"><use href="#rd-spark"/></g>
 </g>`
}

function spread(rank:number,chain:boolean){
 const centre=chain?210-20*rank:206
 let result=`<use href="#rd-archer" y="85"/>${board(centre,85,1,.52)}
  <g transform="translate(${centre} 85)"><g class="rd-shot"><use href="#rd-bolt"/></g></g>`
 let sx=centre,sy=85
 for(let j=0;j<rank;j++){
  const x=chain?centre+(235+20*rank)*(j+1)/rank:398
  const y=rank===1?85:chain?j%2?115:49:85+50*(j-(rank-1)/2)
  const delay=.52+(chain?.27*j:0)
  result+=board(x,y,.796,delay+.27)
  // Split rays all leave the primary target. A chain continues at the last target.
  let d='M'+sx+' '+sy
  if(chain)for(let n=1;n<8;n++)d+='L'+(sx+(x-sx)*n/8)+' '+(sy+(y-sy)*n/8+(n%2?1:-1)*(n%3?9:16))
  d+='L'+x+' '+y
  result+=`<g class="rd-ray" style="animation-delay:${delay}s">
   <path d="${d}" pathLength="1" stroke="currentColor" stroke-width="6"/>
   <path d="${d}" pathLength="1" stroke="white" stroke-width="2"/>
   ${chain?'':`<g transform="translate(${x} ${y}) rotate(${Math.atan2(y-sy,x-sx)*180/Math.PI})"><use href="#rd-bolt"/></g>`}
  </g>`
  if(chain){sx=x;sy=y}
 }
 return result
}

function burn(rank:number){
 const ticks=Array.from({length:burnTicks},(_,i)=>`<g transform="translate(${240+66*(i-(burnTicks-1)/2)} 136)">
  <path d="M-31 0L-19 -14H19L31 0L19 14H-19Z" fill="#491e0e" stroke="#fbac55"/>
  <text text-anchor="middle" y="6" font-size="17" font-weight="bold" fill="#ffe5ae">−${rank*burnDamage}</text>
  <path class="rd-tick" style="animation-delay:${i*burnInterval}s" d="M-31 0L-19 -14H19L31 0L19 14H-19Z" fill="none" stroke="currentColor" stroke-width="3"/>
 </g>`).join('')
 return `${board(240,66,1.34,0)}
  <g class="rd-flames">
   <path fill="#f54d15" d="M242 104Q169 112 192 39Q197 57 209 61Q193 38 216 11Q209 35 228 40Q226 24 242 6Q237 29 263 42Q275 39 270 18Q292 31 283 60L298 37Q304 103 242 104Z"/>
   <path fill="#ffb52c" d="M226 102Q194 87 206 64Q227 83 220 46Q245 62 247 36Q267 53 260 75L275 58Q281 89 254 103Z"/>
   <path fill="#fffacc" d="M241 102Q221 97 226 78L235 84L241 62Q265 97 241 102Z"/>
  </g>${ticks}`
}

function reload(before:number,after:number){
 const clocks=[before,after].map((seconds,i)=>`<g transform="translate(${130+i*220} 85)" style="color:${i?'var(--rd-tone)':'#f7ce8b'};--rd-speed:${seconds}s">
  <circle r="63" stroke="url(#rd-gold)" stroke-width="5" fill="#08192d"/>
  <circle r="56" stroke-dasharray="2 4" fill="none" stroke="#d9c08b" stroke-width="4"/>
  <circle class="rd-gauge" r="47" fill="none" stroke="currentColor" stroke-width="7" pathLength="1" transform="rotate(-90)"/>
  <g class="rd-hand"><path fill="currentColor" d="M-4 8L0 -44L4 8L0 17Z"/></g>
  <circle r="6" fill="currentColor" stroke="white"/>
 </g>`).join('')
 return clocks+'<path d="M216 83H258L247 72M258 83L247 94" stroke="#ffdc88" stroke-width="5" fill="none"/>'
}

function volley(rate:number){
 return `<use href="#rd-archer" y="85"/>
 <g style="--rd-speed:${1/rate}s" transform="translate(397 85)">
  ${board(0,0,1.42,0)}
  <g opacity=".36"><use href="#rd-bolt" x="-248"/></g>
  <g opacity=".65"><use href="#rd-bolt" x="-148"/></g>
  <g class="rd-repeat"><use href="#rd-bolt"/></g>
 </g>`
}

function fountain(rate:number){
 const drops=Array.from({length:rate},(_,i)=>`<g transform="translate(${240+(i-(rate-1)/2)*48} 52)">
  <g class="rd-drop" style="animation-delay:${-i/rate}s">
   <path d="M0 -23Q-32 15 0 21Q32 15 0 -23" fill="currentColor" stroke="#c7ffff" stroke-width="2"/>
   <path d="M0 -15Q-17 8 -4 11" fill="none" stroke="#fff" stroke-width="3"/>
  </g>
 </g>`).join('')
 return drops+`<path d="M98 95Q240 133 382 95Q358 135 278 139L291 154H189L202 139Q122 135 98 95Z" fill="#075263" stroke="url(#rd-gold)" stroke-width="4"/>
  <ellipse cx="240" cy="95" rx="144" ry="15" fill="#246699" stroke="#ffdf95" stroke-width="4"/>
  <ellipse class="rd-ripple" cx="240" cy="94" rx="129" ry="9" fill="currentColor" stroke="#d5ffff" stroke-width="2"/>
  <path d="M240 103L259 127L240 152L221 127Z" fill="currentColor" stroke="url(#rd-gold)" stroke-width="5"/>`
}

export function relicDemo(g:Game,id:number,rank:number){
 const before=amount(g,id,rank-1),after=amount(g,id,rank)
 const format=(n:number)=>n.toLocaleString(language()==='en'?'en-US':'vi-VN',{maximumFractionDigits:4})
 const effect=id<2?spread(rank,id===1):id===2?burn(rank):id===3?reload(before,after):id===4?volley(after):fountain(after)
 const weapon=id===3||id===4?`<span>${g.stats(g.weapon).name}</span>`:''
 return `<dialog class="relic-demo" aria-labelledby="rd-title" aria-describedby="rd-copy rd-change" style="--rd-tone:${colours[id]};--rd-burn:${burnTicks*burnInterval}s">
  <h3 id="rd-title"><span>${cards[id].name}</span> <b>${roman[rank]}</b></h3>
  <svg class="rd-range" viewBox="0 0 480 170" aria-hidden="true">${symbols}${effect}</svg>
  <p id="rd-copy">${cards[id].description(rank)}</p>
  <div id="rd-change">
   <div><span>${labels[id]}</span>${weapon}</div>
   <div translate="no">${format(before)} <span>→</span> <strong>${format(after)}</strong></div>
  </div>
  <button type="button" data-a="relic-close" autofocus>Đóng</button>
 </dialog>`
}
