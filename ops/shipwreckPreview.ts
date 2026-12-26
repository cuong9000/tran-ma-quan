import * as T from 'three'
import {beachWorld} from '../src/beachWorld'
import {createPost} from '../src/post'
import {replay,start,impact,end,type SceneId} from './shipwreckReplay'

const label=document.querySelector('output')!
const bar=document.querySelector('progress')!
const pause=document.querySelector<HTMLButtonElement>('#pause')!
const slow=document.querySelector<HTMLButtonElement>('#slow')!
const scenes=document.querySelectorAll<HTMLButtonElement>('[data-scene]')
let view:SceneId='thuyen-chim'
async function show(){
 const image=document.querySelector('img')!
 await image.decode()
 const sky=new T.Texture(image)
 sky.needsUpdate=true
 const scene=new T.Scene(),coast=new T.Group()
 scene.fog=new T.FogExp2(0xbacadd,.0068)
 const sun=new T.DirectionalLight(0xffdfb8,3.05),rim=new T.DirectionalLight(0xbbe0f7,1.78)
 sun.position.set(62,60,30)
 rim.position.set(-3,3,-8)
 scene.add(sun,rim,new T.HemisphereLight(0xc5e1ff,0x69596b,1.14),coast)
 let seed=71
 const noise=new T.DataTexture(Uint8Array.from({length:65536},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24)),256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.generateMipmaps=true
 noise.minFilter=T.LinearMipmapLinearFilter
 noise.magFilter=T.LinearFilter
 noise.needsUpdate=true
 const tide=beachWorld(coast,noise,sky,sky)
 const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas')!,antialias:true})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=.94
 const low=matchMedia('(pointer:coarse)').matches
 const camera=new T.PerspectiveCamera(40,1,.05,550)
 const post=createPost(renderer,scene,camera)
 const clip=replay(scene,post.root,post.depth,camera)
 const weather={storm:0,flare:0,rage:0}
 let playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,rate=1,last=0
 const resize=()=>{
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.6))
  renderer.setSize(innerWidth,innerHeight,false)
  post.resize(low?0:1,false)
 }
 resize()
 function draw(dt:number){
  const army=clip.frame(dt,innerWidth/innerHeight,low)
  tide(clip.time,army,weather)
  post.update(dt,false)
  post.render(dt)
  const elapsed=clip.time-impact
  bar.value=(clip.time-start)/(end-start)
  const next=view==='cung-thu'?
   elapsed<0?'Cung thủ vào vị trí':elapsed<2.2?'Giương cung bắn thành':'Loạt tên từ bờ biển':
   view==='do-bo'?
   elapsed<-.78?'Kỵ binh trên boong':elapsed<.36?'Xuống cầu ván':elapsed<2.85?'Tách hàng trên bãi cát':'Kỵ binh áp sát thành':
   elapsed<-.72?'Thuyền vận binh áp sát':elapsed<0?'Hạ cầu ván':elapsed<1.25?'Trúng pháo · Chặn 6 lính':elapsed<3.35?'Hai lính lội vào bờ':'Tàn tích trên biển'
  if(label.textContent!==next)label.textContent=next
  if(clip.time>=end)play(false)
 }
 function play(run:boolean){
  if(run&&clip.time>=end)clip.reset()
  playing=run
  last=0
  pause.textContent=run?'Tạm dừng':clip.time>=end?'Phát lại':'Phát'
 }
 pause.onclick=()=>play(!playing)
 slow.onclick=()=>{
  rate=rate===1?.35:1
  slow.setAttribute('aria-pressed',String(rate<1))
  if(clip.time>=end)play(true)
 }
 document.querySelector<HTMLButtonElement>('#restart')!.onclick=()=>{clip.reset();play(true)}
 function selectScene(){
  const key=location.hash.slice(1)
  view=key==='do-bo'||key==='cung-thu'?key:'thuyen-chim'
  scenes.forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.scene)))
  clip.reset(view)
  play(!matchMedia('(prefers-reduced-motion:reduce)').matches)
  draw(0)
 }
 scenes.forEach(b=>b.onclick=()=>{location.hash=b.dataset.scene!})
 addEventListener('hashchange',selectScene)
 addEventListener('resize',()=>{resize();draw(0)})
 document.addEventListener('visibilitychange',()=>{last=0})
 selectScene()
 renderer.setAnimationLoop(now=>{
  if(playing&&!document.hidden)draw(last?Math.min(.085,(now-last)/1000)*rate:0)
  last=now
 })
}
show().catch(e=>{label.textContent='Không thể mở cảnh 3D. Cần trình duyệt hỗ trợ WebGL 2.';console.error(e)})
