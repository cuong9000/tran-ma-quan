import type * as T from 'three'
import {createAtlas} from './atlas'
import {gateScene} from './gate'
import {arsenal} from './arsenal'
import {icon} from './treasure'
import type {CampaignRecord} from './save'
import {campaignNames,mapCampaigns,type Campaign} from './campaigns'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {maxTier} from './progression'
import {finalWave} from './pass'
import {clockText,readBest} from './honours'
import {trials,trialIds} from './challenge'
import './portal.css'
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
function worldMap(index:number,s?:CampaignRecord){
 const active=mapCampaigns[index]
 const paced=s?.version===2?!!s.battle:!!active&&trialIds.some(id=>readBest(active,id,true))
 const bestMode=active&&[...trialIds].reverse().find(id=>readBest(active,id,paced))||'normal'
 const best=active&&readBest(active,bestMode,paced)
 const [name,terrain,summary]=regions[index]
 const completed=s?s.wave-1+Number(s.version===2&&s.intermission):0
 return `<div class="map-head">${back}<h2>Bản đồ thế giới</h2></div>
 <div class="map-layout">
 <div id="relief" role="group" aria-label="Các vùng">
 ${regions.map(([label],i)=>`<button data-a="region-${i}" type="button" aria-pressed="${i===index}" aria-label="${label}${mapCampaigns[i]?'':' · Chưa mở'}" class="map-pin ${mapCampaigns[i]?'open':''}"><span class="landmark"></span>${mapCampaigns[i]?'<i></i>':icon('lock')}${label}</button>`).join('')}
 </div>
 <div class="map-info" aria-live="polite">
 <span class="land-kind">${terrain}</span><h3>${name}</h3>
 <p>${summary}</p>
 ${best?`<div class="map-best">
  <strong>Kỷ lục${bestMode==='normal'?'':' · '+trials[bestMode].name}</strong>
  <span role="img" aria-label="${best.stars} trên 3 sao">${'★'.repeat(best.stars)}<b>${'☆'.repeat(3-best.stars)}</b></span>
  ${best.seconds===null?'':`<div>Thời gian <time>${clockText(best.seconds)}</time> · Bắn trúng ${best.accuracy}</div>`}
 </div>`:''}
 ${active?`<div class="itinerary">${s?`${progress(s)}
 <div class="stages" aria-hidden="true">${Array.from({length:finalWave},(_,i)=>`<i class="${i<completed?'won':i===completed?'here':''}"></i>`).join('')}</div>`:finalWave+' đợt liên tiếp'}</div>
 ${s?`<div class="map-play">${play(s)}<button type="button" data-a="raid">Xuất trận</button></div>`:play()}`:`<div class="sealed">${icon('lock')}Chưa mở</div><button type="button" data-a="region-1" class="to-port">${icon('back')}Hải Long Quan</button>`}
 </div></div>`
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
  if(a==='map'){this.page='map';this.region=1}
  if(a==='new'&&s)this.page='new'
  if(a==='arsenal'){this.page='arsenal';this.weapon=this.equipped;this.tier=1}
  if(this.page==='map'&&kind==='region'&&regions[id])this.region=id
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
   const selected=mapCampaigns[this.region]
   section.innerHTML=worldMap(this.region,selected?slots[selected]:undefined)
   this.panel=section.querySelector('#relief')
   this.pins=Array.from(section.querySelectorAll('.map-pin'))
  }else section.innerHTML=home(s,warning,active)
  if(keep){
   const next=section.querySelector<HTMLElement>('[data-a="'+keep+'"]:enabled')??
    section.querySelector<HTMLElement>('[aria-pressed=true], [data-a=home], input, .gate-action')
   next?.focus()
  }
 }

 render(renderer:T.WebGLRenderer,dt:number,still:boolean,quality:number){
  const quiet=still||this.reduced.matches
  if(!quiet)this.elapsed+=dt
  const time=quiet?0:this.elapsed
  renderer.info.reset()
  if(!this.panel||!this.atlas){this.gate.render(renderer,time,quiet,quality);return}
  const {width,height,left,bottom}=this.panel.getBoundingClientRect()
  if(width<1||height<1)return
  renderer.setViewport(left,innerHeight-bottom,width,height)
  this.atlas.render(renderer,width,height,this.region,time)
  renderer.setViewport(0,0,innerWidth,innerHeight)
  this.pins.forEach((b,i)=>{
   const pin=this.atlas!.pins[i]
   const edge=i===3?Math.max(65,Math.min(100,innerWidth*.08)):50
   const x=Math.round(Math.max(edge,Math.min(width-edge,pin.x*width)))
   const y=Math.round(Math.min(height-32,pin.y*height))
   b.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
  })
 }
 dispose(){this.gate.dispose();this.atlas?.dispose()}
}
