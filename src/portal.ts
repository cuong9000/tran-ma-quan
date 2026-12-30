import type * as T from 'three'
import {createAtlas} from './atlas'
import {gateScene} from './gate'
import {arsenal} from './arsenal'
import {icon} from './treasure'
import type {CampaignRecord} from './save'
import {campaignNames,type Campaign} from './campaigns'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {maxTier} from './progression'
import {finalWave} from './pass'
import {clockText} from './honours'
import {trials} from './challenge'
import './portal.css'
import './atlas.css'
import {atlasProgress,type AtlasProgress} from './atlasProgress'
import {languageSwitch} from './languageUI'

const glyphs={
 map:`<path d="M3 11l13-6 16 6 13-6v32l-13 6-16-6-13 6zM16 5v32m16-26v32"/>
 <path d="M6 30l6-10 4 5 6-11 7 12M7 34l7-4 13 2"/>
 <circle cx="38" cy="18" r="3"/><path d="M38 21v6"/>`,
 arsenal:`<path d="M7 3l8 4 21 22-7 7L7 14zM5 5l28 28M24 37l13-13 3 2-14 14zM33 36l8 8 3-3-8-8M27 16l9-10 7-2-2 8-9 10M21 31L12 40m-2 4-5-5 10-10m-4-5 13 13-2 3L8 26z"/>`,
 settings:`<path d="M20 3h8l2 6 4 2 6-2 4 7-5 5v6l5 5-4 7-6-2-4 2-2 6h-8l-2-6-4-2-6 2-4-7 5-5v-6l-5-5 4-7 6 2 4-2z"/>
 <circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="5"/>`,
 new:`<path d="M24 4L43 24 24 44 5 24zM24 14v20m-10-10h20"/>`,
}
export const hallLink=(key:keyof typeof glyphs,title:string)=>`<button type="button" data-a="${key}" class="hall-link">
 <svg viewBox="0 0 48 48" fill="#aa63231f" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[key]}</svg>${title}</button>`
const title=`<h1 translate="no">
 <img lang="vi" src="${import.meta.env.BASE_URL}title.webp" alt="Trấn Ma Quan" width="2172" height="724">
 <img lang="en" src="${import.meta.env.BASE_URL}title-en.webp" alt="Demonhold" width="2172" height="724">
 <span lang="en">Demonhold</span>
 <span lang="vi">TRẤN MA QUAN</span>
</h1>`
const regions=[
 ['Sơn Môn','Khe núi âm u','Chặn Ma Trảo, kỵ binh cưỡi sói và Ngưu Ma tràn xuống từ khe núi.'],
 ['Hải Long Quan','Bãi biển','Đánh chìm thuyền vận binh của Hải Long Vương. Chặn quân đổ bộ vượt bãi cát tiến vào thành.'],
 ['U Minh Cốc','Rừng độc','Quỷ dữ phục kích giữa rừng cổ thụ. Sương độc phủ kín lối vào thung lũng.'],
 ['Thiên Tiên Đài','Thiên giới','Đàn yêu thú lượn trên những đền đài nổi, giữa các trận kiếm trên không.'],
 ['Ma Vực','Thành trì ma quân','Đạo quân tinh nhuệ canh giữ thành lũy cuối cùng bên kia phong ấn.']
]
const cta=(a:string,label:string)=>`<button type="button" class="gate-action" data-a="${a}">${label}</button>`
const play=(s?:CampaignRecord)=>s?cta('continue','Tiếp tục'):cta('start','Xuất trận')
function progress(s:CampaignRecord){
 const mode=s.version===2&&s.challenge?.mode
 const prefix=(s.version!==2||!s.battle?'Bản cũ · ':'')+(mode&&mode!=='normal'?trials[mode].name+' · ':'')
 return prefix+(s.version===2&&s.intermission?'Sau đợt ':'Đợt ')+s.wave+' / '+finalWave
}
const back=`<button type="button" data-a="home" class="go-back">${icon('back')}Trang chủ</button>`

function home(s:CampaignRecord|undefined,warning:string,active:Campaign){
 return `<div class="home-menu">
 ${title}
 ${s||active!=='coast'?`<div class="saved-at">${campaignNames[active]}${s?' · '+progress(s):''}</div>`:''}
 ${play(s)}
 <nav aria-label="Trấn Ma Quan">
 ${hallLink('map','Bản đồ thế giới')}${hallLink('arsenal','Kho vũ khí')}${hallLink('settings','Thiết lập')}${s?hallLink('new','Chơi mới'):''}
 </nav>
 </div>
 ${languageSwitch()}
 <button class="sound-switch" type="button" aria-keyshortcuts="M">
  <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
   <path d="M3 12h5l9-7v22l-9-7H3z" fill="#ffc76533"/>
   <path class="waves" d="M21 11q5 5 0 10M25 7q9 9 0 18"/>
   <path class="quiet" d="M22 13l6 6m0-6-6 6"/>
  </svg>
 </button>${warning?`<p role="alert" id="note">${warning}</p>`:''}`
}
// One crest per destination. The same buttons move into a compact switcher
// in the close view, so touch and keyboard always have access to all five.
const crests=[
 'M2 25 11 8l4 7 5-11 10 21H2Zm8-3 6-8 5 8M6 28h20',
 'M2 22c6 1 8-14 18-14 6 0 10 5 9 10-4-5-12-4-11 1 0 4 6 3 9 2M3 26q5-4 9-1t9 0q4-2 9 0',
 'M16 29V11m0 9L9 14m7 9 7-8M9 22Q3 21 4 15 2 10 9 9q0-6 7-6t7 6q7 1 5 7 0 6-6 6M10 29h12',
 'M1 23h24q6 0 4-5t-7-3Q21 5 13 7 7 8 8 15q-6-1-6 4m8 0h6q5 0 3-4t-6 0M8 27h13',
 'M15 29C4 26 2 17 9 11q0 4 3 5Q10 10 18 2q-1 6 4 10 2-1 2-4 9 17-5 21 3-6-2-10-5 5-2 10Z'
]
const crest=(i:number)=>`<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${crests[i]}"/></svg>`

function worldMap(index:number,records:AtlasProgress[],close:boolean){
 const {save:s,best,completed}=records[index]
 const [name,terrain,summary]=regions[index]
 const victories=records.filter(r=>r.best).length
 return `<div class="map-head">${back}<h2>Bản đồ thế giới</h2>
  <div class="atlas-score"><span>Đã chinh phục</span><b>${victories} / ${regions.length}</b></div>
 </div>
 <div id="relief" class="${close?'atlas-close':''}" role="group" aria-label="Các vùng">
 ${close?`<button type="button" data-a="atlas-wide">${icon('back')}Toàn cảnh</button>`:''}
 <div class="map-pins">
 ${regions.map(([label],i)=>{
   const {best,save}=records[i]
   return `<button data-a="region-${i}" type="button" aria-pressed="${i===index}" aria-label="${label}" title="${label}" class="map-pin">
    <span class="landmark"></span>${crest(i)}<span class="pin-name">${label}</span>
    ${best?`<span class="pin-medal" role="img" aria-label="${best.stars} trên 3 sao">${'★'.repeat(best.stars)}</span>`:save?`<small>${save.wave}/${finalWave}</small>`:''}
   </button>`
  }).join('')}
 </div></div>
 <div class="map-info" aria-live="polite">
 <div class="atlas-crest" aria-hidden="true">${crest(index)}</div>
 <span class="land-kind">${terrain}</span><h3>${name}</h3>
 <p>${summary}</p>
 ${best?`<div class="map-best">
  <strong>${best.legacy?'Kỷ lục cũ':'Kỷ lục'}${best.mode==='normal'?'':' · '+trials[best.mode].name}</strong>
  <span role="img" aria-label="${best.stars} trên 3 sao">${'★'.repeat(best.stars)}<b>${'☆'.repeat(3-best.stars)}</b></span>
  ${best.seconds===null?'':`<div>Thời gian <time>${clockText(best.seconds)}</time> · Bắn trúng ${best.accuracy}</div>`}
 </div>`:''}
 <div class="itinerary">${s?progress(s):finalWave+' đợt liên tiếp'}
 <div class="stages" aria-hidden="true">${Array.from({length:finalWave},(_,i)=>`<i class="${i<completed?'won':i===completed&&s?'here':''}"></i>`).join('')}</div></div>
 ${s?`<div class="map-play">${play(s)}<button type="button" data-a="raid">Xuất trận</button></div>`:play()}
 </div>`
}

const preference='tmqStartingWeapon'
function starter(){
 try{
  const n=Number(localStorage.getItem(preference))
  if(Number.isInteger(n)&&weapons[n])return n
 }catch{}
 return 0
}

// Menu choices never hold a mutable campaign. Continue restores its own weapon.
export class Portal{
 page:'home'|'map'|'arsenal'|'new'='home'
 region=1
 close=false
 equipped=starter()
 weapon=this.equipped
 tier=1
 private atlas?:ReturnType<typeof createAtlas>
 private gate:ReturnType<typeof gateScene>
 private panel:HTMLElement|null=null
 private pins:HTMLButtonElement[]=[]
 private elapsed=0
 private reduced=matchMedia('(prefers-reduced-motion:reduce)')
 private temporary=false

 constructor(private environment:T.Texture){this.gate=gateScene(environment)}

 handle(a:string,s?:CampaignRecord){
  const [kind,value]=a.split('-')
  const id=Number(value)
  if(a==='home'||a==='menu')this.page='home'
  if(a==='map'){this.page='map';this.region=1;this.close=false;this.atlas?.reset()}
  if(this.page==='map'&&a==='atlas-wide')this.close=false
  if(a==='new'&&s)this.page='new'
  if(a==='arsenal'){this.page='arsenal';this.weapon=this.equipped;this.tier=1}
  if(this.page==='map'&&kind==='region'&&regions[id]){this.region=id;this.close=true}
  if(this.page!=='arsenal')return
  if(kind==='weapon'&&weapons[id]){this.weapon=id;this.tier=1}
  if(kind==='tier'&&Number.isInteger(id)&&id>=1&&id<=maxTier)this.tier=id
  if(a==='equip'){
   this.equipped=this.weapon
   try{localStorage.setItem(preference,String(this.weapon));this.temporary=false}
   catch{this.temporary=true}
  }
 }

 show(root:HTMLElement,s:CampaignRecord|undefined,warning:string,still:boolean,active:Campaign,slots:Partial<Record<Campaign,CampaignRecord>>){
  const name=campaignNames[active]
  const section=root.querySelector('section')!
  const focus=document.activeElement
  const keep=focus instanceof HTMLButtonElement&&focus.matches(':focus-visible')?focus.dataset.a:undefined
  this.panel=null
  this.pins=[]
  root.className='portal '+this.page+(still?' still':'')
  if(this.page==='new'&&s){
   root.className='portal overlay'
   const message=s.version===2&&s.unified?
    'Trận mới bắt đầu từ đợt 1. Mốc lưu hiện tại được giữ cho đến khi bạn vượt qua đợt 3.':
    `Trận mới gồm ${finalWave} đợt liên tiếp. Bản lưu cũ được giữ riêng.`
   section.innerHTML=`<div class="hall-modal"><h2>Chơi mới?</h2>
    <p>${name} · ${progress(s)}. ${message}</p>
    ${cta('start','Chơi mới')}<button data-a="home" type="button">Quay lại</button></div>`
  }else if(this.page==='arsenal'){
   root.className='workshop forging armory'+(still?' still':'')
   section.innerHTML=arsenal(this.weapon,this.tier,this.equipped,s)+(this.temporary?'<div id="note">Chỉ áp dụng cho phiên này</div>':'')
  }else if(this.page==='map'){
   this.atlas??=createAtlas(this.environment)
   section.innerHTML=worldMap(this.region,atlasProgress(slots),this.close)
   this.panel=section.querySelector('#relief')
   this.pins=Array.from(section.querySelectorAll('.map-pin'))
  }else section.innerHTML=home(s,warning,active)
  if(keep){
   const next=section.querySelector<HTMLElement>('[data-a="'+keep+'"]:enabled')??
    section.querySelector<HTMLElement>('[aria-pressed=true], [data-a=home], input, .gate-action')
   next?.focus()
  }
 }

 resetView(){this.atlas?.reset()}
 render(renderer:T.WebGLRenderer,dt:number,still:boolean,quality:number,departure?:number){
  const quiet=still||this.reduced.matches
  if(!quiet)this.elapsed+=dt
  const time=quiet?0:this.elapsed
  renderer.info.reset()
  if(!this.panel||!this.atlas){this.gate.render(renderer,time,quiet,quality);return}
  const frame=this.panel.getBoundingClientRect()
  const {width,height}=frame
  if(width<1||height<1)return
  const arrived=this.atlas.render(renderer,innerWidth,innerHeight,frame,this.region,this.close,time,dt,quiet,quality===0,departure)
  if(this.close||departure!==undefined)return
  this.panel.classList.toggle('returning',!arrived)
  if(!arrived)return
  this.pins.forEach((b,i)=>{
   const pin=this.atlas!.pins[i]
   const half=b.offsetWidth/2
   const x=Math.round(Math.max(half,Math.min(width-half,pin.x)))
   const y=Math.round(Math.max(22,Math.min(height-22,pin.y+b.offsetHeight*.38)))
   // Translate before the button press scale so a distant pin stays under the pointer.
   b.style.translate=`calc(${x}px - 50%) calc(${y}px - 50%)`
  })
 }
 dispose(){this.gate.dispose();this.atlas?.dispose()}
}
