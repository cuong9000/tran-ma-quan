import {pose,Departures,DragonFall} from './actors'
import {createTsunami} from './tsunami'
import {heart} from './longvuong'
import {bossHud} from './bossHud'
import {dragonAura} from './dragonAura'
import {weaponMotion} from './weaponMotion'
import {spindrift} from './spindrift'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createEffects} from './atmosphere'
import {createPost} from './post'
import * as T from 'three'
import {world} from './world'
import {enemyModel,weaponModel} from './models'
import {Game,type Enemy} from './game'
import {checkpoint,restore,snapshot,type CampaignRecord} from './save'
import {createForge} from './evolution'
import {showcase} from './showcase'
import {Workshop,roman,collected} from './workshop'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {camera as cfg} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import stage from '../tran-ma-quan-spec/specs/waves-hai-long-quan.json'

const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const main=$('main'),hud=$('#hud'),canvas=document.querySelector('canvas')!
function fatal(){
 hud.hidden=true;main.hidden=false
 main.innerHTML='<section>Không thể hiển thị WebGL 2. Hãy bật tăng tốc đồ họa và thử lại.<br><button onclick="location.reload()">Tải lại</button></section>'
}
if(!canvas.getContext('webgl2',{antialias:true,alpha:true})){fatal();throw Error('WebGL2 unavailable')}
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);document.exitPointerLock();fatal()})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(cfg.defaultFov,1,.05,550)
camera.position.set(0,7,0)
scene.add(camera)
// Avoid a blank sky on the first playable frame while the panorama decodes.
const sceneryReady=new Promise<void>(resolve=>{
 T.DefaultLoadingManager.onLoad=()=>{T.DefaultLoadingManager.onLoad=undefined;resolve()}
})
const animateWorld=world(scene), guns=weapons.map((_,i)=>weaponModel(i))
const pmrem=new T.PMREMGenerator(renderer)
const studio=new RoomEnvironment()
scene.environment=pmrem.fromScene(studio,.015).texture
studio.dispose()
pmrem.dispose()
scene.environmentIntensity=.52
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.94
const post=createPost(renderer,scene,camera)
const effects=createEffects(post)
const tsunami=createTsunami(post.root,post.depth)
const aura=dragonAura(post.root)
const drawBoss=bossHud(hud)
const weather={storm:0,flare:0,rage:0}
const ambientFX=spindrift(scene)
const sunlight=scene.children.find((x):x is T.DirectionalLight=>x instanceof T.DirectionalLight)!
sunlight.castShadow=true
sunlight.target.position.set(-8,0,-28)
scene.add(sunlight.target)
sunlight.position.set(62,60,2)
Object.assign(sunlight.shadow.camera,{left:-46,right:46,top:45,bottom:-45,near:1,far:170})
sunlight.shadow.camera.updateProjectionMatrix()
sunlight.shadow.mapSize.set(2048,2048)
sunlight.shadow.normalBias=.055
sunlight.shadow.bias=-.0002
renderer.shadowMap.type=T.PCFShadowMap
for(const m of scene.children)if(m instanceof T.InstancedMesh&&m.material instanceof T.MeshLambertMaterial)m.receiveShadow=m.castShadow=true
camera.add(...guns)
const forge=createForge(guns,scene.environment)
const workshop=new Workshop(),display=showcase(renderer,forge,workshop)
const animateWeapon=weaponMotion(guns)
const game=new Game()
const prefs={quality:1,sensitivity:1,invert:false,volume:.5,sfx:1,reduced:false}
try{Object.assign(prefs,JSON.parse(localStorage.tmqSettings||'{}'))}catch{}
function resize(){
 renderer.shadowMap.enabled=prefs.quality===2
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.65,1,1.65][prefs.quality]))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 post.resize(prefs.quality,prefs.reduced)
}
window.onresize=resize;resize()
const sounds=new Map<string,HTMLAudioElement[]>()
function play(name:string,speed=1){
 if(!prefs.volume||!prefs.sfx)return
 if(!sounds.has(name))sounds.set(name,Array.from({length:4},()=>new Audio(import.meta.env.BASE_URL+name+'.wav')))
 const pool=sounds.get(name)!,a=pool.shift()!
 pool.push(a);a.volume=prefs.volume*prefs.sfx;a.playbackRate=speed;a.currentTime=0
 a.play().catch(()=>{})
}
const requested=import.meta.env.DEV?new URLSearchParams(location.search).get('preview'):null
const preview=requested==='4'?4:requested==='10'?10:requested==='forge'?5:0
let earned=0
function demoReward(wave:number){
 // Earn the preview's gold, stones and cards through the campaign rules.
 game.start()
 const onEffect=game.onEffect
 game.onEffect=undefined
 for(let n=1;n<=wave;n++){
  const initial=game.gold
  game.next()
  for(let j=0;j<600&&game.state==='combat';j++){
   for(const e of [...game.enemies])if(!e.hidden)game.hit(e,1,false)
   game.update(.1)
  }
  earned=game.gold-initial
  if(n<wave){
   game.pickCard([0,3,5,4][n-1])
   if(n===1||n===3)game.evolve(0)
  }
 }
 game.onEffect=onEffect
 workshop.reset(game)
}
function preparePreview(){
 if(!preview)return
 if(preview===5){demoReward(5);warning='Chơi thử · Không ghi vào chiến dịch';return}
 game.wave=preview
 if(preview===10)game.switchWeapon(2)
 warning='Chơi thử đợt '+preview+' · Không ghi đè chiến dịch'
}
let saved:CampaignRecord|undefined,warning=''
function failed(){warning='Không thể lưu tiến độ trên thiết bị này.'}
try{if(!preview)saved=await checkpoint()}catch{failed()}
function save(){
 saved=game.state==='victory'?undefined:snapshot(game,earned)
 if(!preview)checkpoint(saved??null).catch(failed)
}

let yaw=0,pitch=-8,zoom=false,firing=false,tap=false,settings=false,last='',startGold=0
const btn=(id:string,label:string,primary=false)=>`<button data-a="${id}" class="${primary?'primary':''}">${label}</button>`
function show(){
 const arrived=game.state!==last
 const s=last=game.state
 const resting=s==='intermission'
 if(resting&&arrived)workshop.reset(game)
 main.className=resting?'workshop '+(workshop.forging?'forging':'rewards')+(prefs.reduced?' still':''):''
 if(!resting)display.clear()
 if(arrived)forge.sync(game.tiers)
 hud.hidden=s!=='combat';main.hidden=!hud.hidden
 if(!hud.hidden)return
 firing=tap=zoom=false
 if(document.pointerLockElement)document.exitPointerLock()
 if(resting){
  $('section').innerHTML=workshop.html(game,earned,warning)
  display.refresh()
  return
 }
 let html=''
 const stats=`<p>Thành ${game.hp} / 1000　◆ ${game.gold} Kim Nguyên　◇ ${game.gems} Linh Thạch</p>`
 if(settings){
 const range=(key:'volume'|'sfx'|'sensitivity',label:string,max=1)=>`<label>${label}<input type="range" data-pref="${key}" min="${max===1?0:.2}" max="${max}" step=".05" value="${prefs[key]}"></label>`
 html='<h2>Thiết lập</h2>'+range('sensitivity','Độ nhạy',3)+range('volume','Âm lượng tổng')+range('sfx','Hiệu ứng âm thanh')+
 `<label>Đồ họa<select data-pref="quality">${['Thấp','Vừa','Cao'].map((x,i)=>`<option value="${i}" ${i===prefs.quality?'selected':''}>${x}</option>`).join('')}</select></label>
 <label>Đảo trục Y<input type="checkbox" data-pref="invert" ${prefs.invert?'checked':''}></label>
 <label>Giảm hiệu ứng<input type="checkbox" data-pref="reduced" ${prefs.reduced?'checked':''}></label>`+btn('settings','Trở lại')
 }else if(s==='menu'){
 html='<h1>Trấn Ma Quan</h1><small>IMMORTAL SIEGE</small><p>Giữ vững cửa ải trước 10 đợt ma quân<br>từ sơn đạo và biển Đông.</p>'+
 (saved?btn('continue',saved.version===2&&saved.intermission?'Tiếp tục · Sau đợt '+saved.wave:'Tiếp tục · Đợt '+saved.wave,true):'')+btn('start',saved?'Chơi mới':'Xuất trận',!saved)+btn('settings','Thiết lập')
 }else if(s==='preparation'){
 html='<h2>Đợt '+game.wave+' · '+(game.wave===10?'Hải Long Vương':[...new Set(stage.waves[game.wave-1].groups.map(g=>g.lane==='land'?'Sơn đạo':'Hải cảng'))].join(' & '))+'</h2>'+
 (game.wave===10?'<p>Ngắm lõi vàng trên ngực rồng khi sóng thần dâng. Dùng Băng Phong Trận để kéo dài thời gian ngắm.</p>':'')+
 weapons.map((w,i)=>btn(String(i+1),(game.weapon===i?'✓ ':'')+w.name+' '+roman[game.tiers[i]]+' · '+Math.round(game.stats(i).damage))).join('')+collected(game)+
 '<p>Di chuột để ngắm · Chuột trái bắn · Chuột phải phóng to<br>1–3 Đổi vũ khí · R Nạp đạn · Esc Tạm dừng<br>Q Băng Phong Trận (35) · E Thiên Lôi Giáng Thế (50)<br>Điện thoại · Vuốt để ngắm, giữ BẮN để tấn công.</p>'+btn('next','Vào trận',true)+btn('menu','Trở lại')
 }else if(s==='paused'){
 html='<h2>Tạm dừng</h2>'+stats+collected(game)+btn('resume','Tiếp tục',true)+btn('settings','Thiết lập')+btn('restart','Chơi lại từ đầu')+btn('menu','Về trang chủ')
 }else html='<h2>'+(s==='victory'?'Đại thắng':'Thất thủ')+' · Đợt '+game.wave+'</h2>'+stats+(saved?btn('continue','Thử lại đợt này',true):'')+btn('restart','Chơi lại từ đầu')+btn('menu','Về trang chủ')
 $('section').innerHTML='<small>◆　HẢI LONG QUAN　◆</small>'+html+'<p id="note">'+warning+'</p>'
}
main.oninput=e=>{
 const el=e.target as HTMLInputElement
 if(el.dataset.pref)Object.assign(prefs,{[el.dataset.pref]:el.type==='checkbox'?el.checked:Number(el.value)})
 resize();try{localStorage.tmqSettings=JSON.stringify(prefs)}catch{}
}
const projected=new T.Vector3()
function visible(e:Enemy){
 projected.set(e.x,e.y+1.6,e.z).project(camera)
 return Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1&&projected.z<1
}
function action(a:string){
 if(a==='settings')settings=!settings
 if(a==='start'||a==='restart'||a==='continue'){
 game.start()
 earned=0
 if(a==='continue'&&saved)earned=restore(game,saved)
 else preparePreview()
 }
 if(game.state==='intermission')workshop.handle(a,game,save)
 if(a==='menu'){game.start();game.state='menu'}
 if(a==='pause')game.pause()
 if(a==='resume')game.resume()
 if(a==='next'){
 effects.update(0,true);feedback(0,true)
 for(const p of shots){p.left=0;p.ball.visible=false}
 game.next();startGold=game.gold;save()
 const first=game.enemies[0]
 const mixed=!first?.def.isBoss&&game.enemies.some(e=>e.def.lane!==first?.def.lane)
 yaw=mixed?0:first?.def.lane==='sea'? -20:21;pitch=mixed?-9:-4
 if(game.wave===10){yaw=-20.8;pitch=.65;play('boss')}
 else if(game.enemies.some(e=>e.def.lane==='sea'))play('sea')
 }
 if(['next','resume'].includes(a)&&game.state==='combat'&&matchMedia('(pointer:fine)').matches)
 canvas.requestPointerLock?.()?.catch(()=>{})
 if(a==='repair'||a==='upgrade'){
 if(!game[a]()){ $('#note').textContent=game.gold<(a==='repair'?100:game.upgradeCost)?'Chưa đủ Kim Nguyên':'Thành đã đầy máu';return }
 save()
 }
 if(['1','2','3'].includes(a))game.switchWeapon(+a-1)
 if(a==='r')game.reload()
 if(a==='zoom')zoom=!zoom
 if(a==='q'||a==='e'){
 const ice=a==='q'
 const before=game.enemies.map(e=>({e,hp:e.hp}))
 if(game.skill(ice?0:1,visible)){
 play('blast',a==='q'?1.7:.8)
 if(!prefs.reduced)for(const {e,hp} of before)if(ice?e.frozen>0:e.hp<hp){
  effects.cast(e,ice)
  if(!e.hp)fall.begin(e)
 }
 }
 }
 if((game.state==='intermission'||game.state==='victory')&&last==='combat')return
 show()
}
document.onclick=e=>{
 const a=(e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a
 if(a&&a!=='fire')action(a)
}
window.onkeydown=e=>{
 if(e.repeat||settings)return
 const a=e.key.toLowerCase()
 if(game.state==='combat')action(a==='escape'?'pause':a)
 else if(game.state==='preparation'&&['1','2','3'].includes(a))action(a)
 else if(game.state==='intermission'){
  if(a==='escape'&&workshop.forging)action('cards')
  if(['1','2','3'].includes(a))action(workshop.forging?'weapon-'+(+a-1):'select-'+game.offers[+a-1])
 }
}
function pause(){if(game.state==='combat')action('pause')}
document.onvisibilitychange=()=>{if(document.hidden)pause()}
document.onpointerlockchange=()=>{if(!document.pointerLockElement)pause()}
canvas.oncontextmenu=e=>e.preventDefault()
let drag=-1,dx=0,dy=0,fireId=-1
document.onpointerdown=e=>{
 if(game.state!=='combat')return
 if(e.target===canvas&&e.pointerType==='touch'){drag=e.pointerId;dx=e.clientX;dy=e.clientY}
 else if(e.target===canvas||(e.target as HTMLElement).dataset.a==='fire'){
 if(e.button===0){fireId=e.pointerId;tap=firing=true}
 if(e.button===2)zoom=true
 }
}
document.onpointerup=document.onpointercancel=(e:PointerEvent)=>{
 if(e.pointerId===drag)drag=-1
 if(e.pointerId===fireId&&e.button===0)firing=false
 if(e.button===2)zoom=false
}
document.onpointermove=e=>{
 if(game.state!=='combat')return
 const touch=e.pointerType==='touch'
 if(touch&&drag!==e.pointerId)return
 const k=prefs.sensitivity*(zoom?.06:.105)*(touch?2:1)
 yaw=T.MathUtils.clamp(yaw-(touch?e.clientX-dx:e.movementX)*k,cfg.yawMin,cfg.yawMax)
 pitch=T.MathUtils.clamp(pitch-(touch?e.clientY-dy:e.movementY)*k*(prefs.invert?-1:1),cfg.pitchMin,cfg.pitchMax)
 dx=e.clientX;dy=e.clientY
}
await sceneryReady
if(preview){game.start();preparePreview()}
show()
const markers:HTMLElement[]=[]
const ray=new T.Raycaster(),center=new T.Vector2(),targets:T.Object3D[]=[]
const models=new Map<number,T.Group>(),pool=new Map<string,T.Group[]>()
function recycle(m:T.Group){
 scene.remove(m)
 pool.get(m.name)!.push(m)
}
const departures=new Departures(recycle)
const fall=new DragonFall(recycle)
const contact=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.035,.05,.13,.69*(1.-smoothstep(.05,1.,dot(v,v))));}`
}),64)
contact.frustumCulled=false
scene.add(contact)
const footprint=new T.Object3D()
const muzzle=new T.Vector3(),endPoint=new T.Vector3()
// Combine hits of the same type from one shot so crowded lanes stay legible.
const bonusHits=['split','chain','burn'].map((kind,row)=>{
 const label=hud.appendChild(document.createElement('span'))
 label.hidden=true
 label.className='bonus-hit'
 label.dataset.effect=kind
 return {kind,label,row,left:0,amount:0}
})
game.onEffect=(kind,source,target,damage,index)=>{
 if(!prefs.reduced){
  effects.muzzle(guns[index],index,muzzle)
  effects.blessing(kind,source,target,muzzle)
  if(!target.hp)fall.begin(target)
 }
 const hit=bonusHits.find(h=>h.kind===kind)!
 hit.amount=damage+(hit.left===.62?hit.amount:0)
 hit.left=.62
 hit.label.textContent=(kind==='chain'?'Sét ':kind==='burn'?'Đốt ':'Tiễn ')+hit.amount
}
const shots=Array.from({length:4},()=>{
 const ball=new T.Mesh(new T.SphereGeometry(.22),new T.MeshBasicMaterial({color:0x52ffff}))
 ball.visible=false;scene.add(ball)
 return {ball,dir:new T.Vector3(),position:new T.Vector3(),left:0}
})
function sync(){
 targets.length=0
 contact.count=0
 const clear=prefs.reduced||game.state==='menu'||game.state==='preparation'
 departures.update(time,clear)
 for(const [uid,m] of models)if(!game.enemies.some(e=>e.uid===uid)){
  models.delete(uid)
  if(!fall.take(m,uid))departures.retire(m,uid,time,!clear)
 }
 for(const e of game.enemies){
  let m=models.get(e.uid)
  if(!m){
   if(!pool.has(e.id))pool.set(e.id,[])
   m=pool.get(e.id)!.pop()??enemyModel(e.id)
   m.traverse(child=>{if(child instanceof T.Mesh)child.castShadow=true})
   m.name=e.id;m.userData.enemy=e;scene.add(m);models.set(e.uid,m)
  }
  m.visible=!e.hidden
  if(e.hidden)continue
  const land=e.def.lane==='land',radius=land?(e.id==='cavalry'?1.15:.82):(e.def.isBoss?6:2.7)
  footprint.position.set(e.x,land?1.035:.045,e.z)
  footprint.rotation.y=Math.atan2(-e.x,-e.z)
  footprint.scale.set(radius,1,radius*(land?1.35:1.85))
  footprint.updateMatrix()
  if(contact.count<64)contact.setMatrixAt(contact.count++,footprint.matrix)
  pose(m,e,prefs.reduced)
  m.updateMatrixWorld()
  targets.push(m)
 }
 contact.instanceMatrix.needsUpdate=true
}
function trace(range:number){
 ray.far=range
 const hit=ray.intersectObjects(targets,true).find(h=>h.object.visible)
 if(!hit)return
 let obj=hit.object
 while(obj.parent&&obj.parent!==scene)obj=obj.parent
 const enemy:Enemy=obj.userData.enemy
 return {enemy,point:hit.point,weak:enemy.weak&&hit.object.name==='weak'}
}
const mark=$('#hit'),cross=$('#cross')
const contactPoint=new T.Vector3()
let hitTime=0,hitDuration=0
function impact(hit:ReturnType<typeof trace>,index:number){
 if(!hit)return
 const damage=game.hit(hit.enemy,index,hit.weak)
 if(!damage)return
 if(!prefs.reduced){
  effects.hit(hit.enemy,hit.point,index,hit.weak)
  if(!hit.enemy.hp)fall.begin(hit.enemy)
 }
 if(hit.weak)mark.innerHTML='<b>CHÍ MẠNG</b>'+damage
 else mark.textContent='× '+damage
 mark.classList.toggle('critical',hit.weak)
 hitTime=0;hitDuration=hit.weak?.74:.34
 contactPoint.copy(hit.point)
}
function feedback(dt:number,clear:boolean){
 for(const hit of bonusHits){
  if(hit.left<=0)continue
  hit.left=clear?0:hit.left-dt
  hit.label.hidden=hit.left<=0
  if(!hit.label.hidden){
   hit.label.style.top='calc(50% + '+(hit.row*21-12)+'px)'
   hit.label.style.opacity=String(Math.min(1,hit.left*6))
  }
 }
 if(clear)hitDuration=0
 if(!hitDuration){mark.hidden=true;return}
 hitTime+=dt
 const k=Math.min(1,hitTime/hitDuration)
 projected.copy(contactPoint).project(camera)
 mark.hidden=k>=1||projected.z>1||projected.z< -1
 if(k>=1)hitDuration=0
 if(mark.hidden)return
 mark.style.left=(1+projected.x)*50+'%'
 mark.style.top=(1-projected.y)*50+'%'
 mark.style.opacity=String(1-T.MathUtils.smoothstep(k,.51,1))
 const rise=prefs.reduced?0:k*15,scale=prefs.reduced?1:1+.16*Math.sin(Math.min(1,k*3)*Math.PI)
 const offset=projected.x<-.46?'calc(0% + 38px)':'calc(-100% - 38px)'
 mark.style.transform='translate('+offset+',calc(-50% - '+rise+'px)) scale('+scale+')'
}
function write(id:string,value:string){
 const element=$(id)
 if(element.textContent!==value)element.textContent=value
}
function combat(dt:number){
 let left='',right='',danger='',boss:Enemy|undefined
 let count=0
 for(const e of game.enemies){
  if(e.hidden)continue
  if(e.def.isBoss)boss=e
  else if(e.critical)danger='⚠ '+e.def.name+' sắp tấn công'
  if(visible(e)){
   if(e.def.isBoss)continue
   const label=markers[count++]??hud.appendChild(document.createElement('span'))
   if(count>markers.length)markers.push(label)
   const height=e.id==='transport_ship'?9.3:e.id==='light_warship'?10.6:e.def.lane==='sea'?6:e.id==='cavalry'?3.7:2.7
   projected.set(e.x,e.y+height,e.z).project(camera)
   label.className='marker'
   label.hidden=false
   label.style.left=(projected.x+1)*50+'%'
   label.style.top=(1-projected.y)*50+'%'
   label.style.color=e.frozen?'#82ffff':e.critical?'#ff6351':'#ffd679'
   const symbol=e.frozen?'❄':e.critical?'!':'▾'
   if(label.textContent!==symbol)label.textContent=symbol
  }else{
   const label=(e.critical?'⚠ ':'')+(e.def.lane==='sea'?'Biển':'Bộ')
   if(projected.x< -1)left='◀ '+label
   else if(projected.x>1)right=label+' ▶'
   else left=(projected.y>0?'▲ ':'▼ ')+label
  }
 }
 for(;count<markers.length;count++)markers[count].hidden=true
 const i=game.weapon,w=weapons[i]
 ray.setFromCamera(center,camera)
 const h=trace(w.range)
 cross.classList.toggle('weak',!!h?.weak)
 if((firing||tap)&&game.fire()){
  play(i===1?'blast':'bolt',i===2?.72:1)
  effects.muzzle(guns[i],i,muzzle)
  if(i===1){
   const p=shots.find(p=>!p.left)!
   p.left=w.range;p.ball.visible=true;p.position.copy(camera.position);p.dir.copy(ray.ray.direction)
   p.ball.position.copy(muzzle)
   if(!prefs.reduced)effects.fire(muzzle,ray.ray.at(5,endPoint),1)
  }else {
   if(!prefs.reduced)effects.fire(muzzle,h?.point??ray.ray.at(w.range,endPoint),i)
   impact(h,i)
  }
 }
 tap=false
 for(const p of shots)if(p.left&&dt>0){
  const step=Math.min(84*dt,p.left)
  ray.set(p.position,p.dir)
  const hit=trace(step+.1)
  if(hit){impact(hit,1);p.left=0}
  else {
   const y=p.position.y
   p.position.addScaledVector(p.dir,step);p.left-=step
   if(!prefs.reduced&&y>0&&p.position.y<=0){
    ray.ray.at(-y/p.dir.y,endPoint)
    if(Math.abs(endPoint.x-.4*endPoint.z)>5&&endPoint.z> -85)effects.splash(endPoint)
   }
   if(p.left<=weapons[1].range-1.2){
    if(!prefs.reduced)effects.trail(p.ball.position,p.position)
    p.ball.position.copy(p.position)
   }
  }
  p.ball.visible=p.left>0
 }
 const target=h?.enemy
 write('#target',!target||!target.hp||target.def.isBoss?'':target.def.name+' · '+target.hp+'/'+target.maxHp+(h?.weak?' ✧':''))
 const notice=fall.snapshot||boss&&(boss.critical||boss.age<2||boss.phase===2)?'':game.message
 write('#left',left);write('#right',right);write('#alert',notice||danger)
 write('#hp','Thành '+Math.ceil(game.hp/10)+'%')
 $('#hp').style.setProperty('--w',game.hp/10+'%')
 write('#wave','Đợt '+game.wave+'/10 · Còn '+game.remaining)
 write('#money','◆ '+game.gold+'　◇ '+game.gems)
 write('#ammo',w.name+(game.tiers[i]>1?' '+roman[game.tiers[i]]:'')+'　'+(game.reloadLeft?'Nạp '+(Math.ceil(game.reloadLeft*10)/10).toFixed(1)+'s':game.ammo+' / '+w.magazineSize))
 write('#mana','Linh lực '+Math.floor(game.mana))
 $('#mana').style.setProperty('--w',game.mana+'%')
 for(let j=0;j<3;j++)$('[data-a="'+(j+1)+'"]').classList.toggle('on',i===j)
 game.cooldowns.forEach((c,j)=>write(j?'[data-a=e]':'[data-a=q]',(j?'E Lôi ':'Q Băng ')+(c?Math.ceil(c)+'s':j?'50':'35')))
}
let previous=performance.now(),time=0,captureFrozen=false
if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_TEST_HOOKS__:{
 setPausedForScreenshot(value:boolean){captureFrozen=value},
 setState(state:string){
  if(state==='imbued'){
   demoReward(5)
   game.pickCard(1)
   game.evolve(0)
   game.next()
   game.update(8)
   const enemy=game.enemies.find(e=>e.def.lane==='land')!
   const aim=new T.Vector3(enemy.x,enemy.y+1,enemy.z).sub(camera.position).normalize()
   yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
   pitch=Math.asin(aim.y)*180/Math.PI
   forge.sync(game.tiers)
   time=8;show();stepFrame(0);tap=true;stepFrame(.015)
   if(!hitDuration)throw Error('Missed imbued shot')
   return {state}
  }
  if(state==='rewards'||state==='evolution'||state==='second-draw'){
   demoReward(state==='second-draw'?2:5)
   show()
   if(state==='evolution')action('forge')
   return {state}
  }
  const dragonStates=['boss','critical','weak-point','breach','tsunami','summon','rage','plunge','last-shot','last-stand','duel']
  const boss=dragonStates.includes(state)
  if(!boss&&!['active-play','harbor','siege','ice','lightning','ship-fire','splash','broadside'].includes(state))throw Error(state)
  zoom=firing=tap=settings=false
  game.start();show();stepFrame(0)
  const cannon=state==='harbor'||state==='ship-fire'||state==='splash'||state==='broadside'
  game.wave=boss?10:state==='harbor'?3:state==='siege'?9:4
  game.next()
  const age=state==='breach'?1.04:state==='tsunami'?27.54:state==='boss'?26.65:state==='duel'?25.23:state==='summon'?17:state==='rage'?24:boss?26:10
  game.update(age)
  if(['summon','rage','plunge','last-shot','last-stand'].includes(state)){
   const dragon=game.enemies.find(e=>e.def.isBoss)!
   const cap=state==='summon'?2000:state==='rage'?950:120
   while(dragon.hp>cap)game.hit(dragon,2,false)
   game.update(.05)
   if(state==='last-stand'){
    for(const enemy of [...game.enemies])if(enemy!==dragon)while(enemy.hp)game.hit(enemy,1,false)
   }
  }
  game.switchWeapon(boss?2:cannon?1:0)
  pitch=boss?1:-9;yaw=boss?-20.8:cannon?-20:0
  time=10;show();stepFrame(0)
  const step=(seconds:number)=>{
   for(let remaining=seconds;remaining>1e-8;remaining-=1/60)stepFrame(Math.min(1/60,remaining))
  }
  if(state==='ice'||state==='lightning'){
   action('q');step(.43)
   if(state==='lightning'){action('e');step(.16)}
  }
  if(['critical','ship-fire','broadside','weak-point','plunge','last-shot','last-stand'].includes(state)){
   const e=game.enemies.find(e=>boss?e.def.isBoss:e.id==='light_warship')!
   const target=boss?models.get(e.uid)!.localToWorld(heart.clone()):new T.Vector3(e.x,e.y+3.7,e.z)
   const aim=target.sub(camera.position).normalize()
   yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI;pitch=Math.asin(aim.y)*180/Math.PI
   stepFrame(0)
   if(['broadside','weak-point','last-shot','last-stand'].includes(state))return {state}
   if(!boss){action('q');action('e')}
   tap=true;step(state==='plunge'?1.09:boss?.125:.7)
   if(state==='plunge'){
    if(!fall.snapshot)throw Error('Fatal shot missed')
    return {state}
   }
   if(boss?(!hitDuration||!mark.classList.contains('critical')):e.hp!==0)throw Error('Shot missed in '+state)
  }
  if(state==='splash'){pitch=-14;yaw=-4;tap=true;step(.57)}
  return {state}
 }
}})
function stepFrame(dt:number){
 const active=game.state==='combat'
 const elapsed=game.state==='paused'?0:dt,clear=game.state==='menu'||game.state==='preparation'
 if(game.state!=='paused')time+=dt
 if(game.state==='menu'){yaw=-5+Math.sin(time*.15)*5;pitch=-8}
 camera.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,0,'YXZ')
 // Preserve a view of the two approaches in portrait without moving the aim ray.
 const narrowFov=2*Math.atan(.636/camera.aspect)*180/Math.PI
 const hp=game.hp
 game.update(dt)
 fall.update(elapsed,clear||prefs.reduced)
 const dragon=game.enemies.find(e=>e.def.isBoss)??fall.snapshot
 const closeUp=dragon&&!prefs.reduced&&!fall.snapshot?1-T.MathUtils.smoothstep(dragon.age,1.5,3.1):0
 camera.fov=zoom?cfg.zoomFov:Math.max(cfg.defaultFov-21*closeUp,Math.min(96,narrowFov))
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const sinking=fall.progress
 const storm=game.wave===10&&!clear
 weather.storm=storm?1:0
 weather.rage=dragon?.phase===2?1-T.MathUtils.smoothstep(sinking,.14,.83):0
 weather.flare=dragon&&!prefs.reduced?Math.max(
  1-T.MathUtils.smoothstep(Math.abs(dragon.age-.91),.025,.32),
  1-T.MathUtils.smoothstep(Math.abs(dragon.attack-.56),.03,.41),
  1-T.MathUtils.smoothstep(Math.abs(sinking-.32),.02,.15)):0
 animateWorld(time,game.enemies,weather)
 tsunami.update(dragon,sinking,prefs.reduced)
 drawBoss(dragon,!!fall.snapshot)
 ambientFX(game.enemies,prefs.reduced)
 if(game.hp<hp){
  play('gate')
  if(!prefs.reduced)hud.animate([{boxShadow:'inset 0 0 100px #c32'},{boxShadow:'none'}],400)
 }
 sync()
 aura.update(dragon,dragon&&models.get(dragon.uid),sinking,prefs.reduced)
 if(active)combat(dt)
 guns.forEach((g,i)=>{g.visible=active&&game.weapon===i})
 if(active)animateWeapon(game,prefs.reduced)
 if(game.state!==last){
  if(game.state==='intermission')earned=game.gold-startGold
  if(game.state==='intermission'||game.state==='victory')save()
  if(game.state==='victory'&&fall.snapshot){
   firing=tap=zoom=false
   last='victory'
   hud.hidden=main.hidden=true
   if(document.pointerLockElement)document.exitPointerLock()
  }else show()
 }
 if(game.state==='victory'&&main.hidden&&!fall.snapshot)show()
 if(!active&&game.state!=='paused')for(const p of shots){p.left=0;p.ball.visible=false}
 effects.update(elapsed,clear||prefs.reduced)
 post.update(elapsed,clear||prefs.reduced)
 feedback(elapsed,clear)
 return elapsed
}
renderer.setAnimationLoop(now=>{
 const dt=captureFrozen?0:Math.min(.1,Math.max(0,(now-previous)/1000));previous=now
 const elapsed=stepFrame(dt)
 if(!display.render(prefs.reduced?0:time)&&game.state!=='intermission')post.render(elapsed)
 if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_DIAGNOSTICS__:{
  renderer:{...renderer.info.render,...renderer.info.memory},
  depth:post.depth.uHasDepth.value,activeEffects:post.root.children.filter(c=>c.visible).length
 }})
})
if(import.meta.hot)import.meta.hot.dispose(()=>{
 renderer.setAnimationLoop(null)
 tsunami.dispose()
 aura.dispose()
 effects.dispose()
 post.dispose()
 renderer.dispose()
})
