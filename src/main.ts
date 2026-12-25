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
import {Workshop} from './workshop'
import {Portal} from './portal'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'
import {camera as cfg} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import {battleHud} from './battleHud'
import {briefing} from './briefing'
import {outcome} from './outcome'
import {pausePanel} from './pause'
import {defaults,readPreferences} from './preferences'
import {settingsPanel,refreshSettings} from './settings'
import {soundtrack} from './sound'
import {ImpactRoll,panOf} from './impact'
import {createSalvo} from './salvo'

const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const main=$('main'),hud=$('#hud'),canvas=document.querySelector('canvas')!
function fatal(){
 hud.hidden=true;main.hidden=false
 main.innerHTML='<section>Không thể hiển thị WebGL 2. Hãy bật tăng tốc đồ họa và thử lại.<br><button onclick="location.reload()">Tải lại</button></section>'
}
if(!canvas.getContext('webgl2',{antialias:true,alpha:true})){fatal();throw Error('WebGL2 unavailable')}
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);sound.dispose();document.exitPointerLock();fatal()})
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
const salvo=createSalvo(post.root)
const tsunami=createTsunami(post.root,post.depth)
const aura=dragonAura(post.root)
const drawHud=battleHud(hud)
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
const workshop=new Workshop(),display=showcase(renderer,forge,workshop,scene.environment)
const portal=new Portal(scene.environment)
const animateWeapon=weaponMotion(guns)
const game=new Game()
const prefs=readPreferences()
const sound=soundtrack(prefs,message=>{
 const note=document.getElementById('audio-note')
 if(note)note.textContent=message
})
const roll=new ImpactRoll()
const stillMotion=matchMedia('(prefers-reduced-motion:reduce)')
game.onThreat=(kind,enemy)=>{
 if(last!=='combat')return
 const pan=panOf(enemy,yaw)
 if(kind==='strike'){
  sound.play('gate',pan)
  roll.kick(enemy.def.isBoss?1:.57)
 }else sound.play(enemy.def.isBoss?'danger':enemy.def.lane==='land'?'march':'sea',pan)
}
function resize(){
 renderer.shadowMap.enabled=prefs.quality===2
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.65,1,1.65][prefs.quality]))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 post.resize(prefs.quality,prefs.reduced)
}
window.onresize=resize;resize()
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
function show(){
 const previousState=last,arrived=game.state!==last
 const s=last=game.state
 const resting=s==='intermission'
 sound.scene(s,game.wave,settings)
 if(arrived){
  if(s==='defeat')sound.play('loss')
  if(resting&&previousState==='combat')sound.play('loot')
  if(s==='preparation'||s==='combat')sound.prepare(game.wave)
 }
 if(s==='victory'&&(arrived||main.hidden))sound.play('win')
 if(resting&&arrived)workshop.reset(game)
 main.className=resting?'workshop '+(workshop.forging?'forging':'rewards')+(prefs.reduced?' still':''):''
 const browsing=s==='menu'&&portal.page==='arsenal'&&!settings
 canvas.classList.toggle('cartography',s==='menu'&&portal.page==='map')
 if(!resting&&!browsing&&s!=='preparation')display.clear()
 if(arrived)forge.sync(game.tiers)
 hud.hidden=s!=='combat';main.hidden=!hud.hidden
 if(!hud.hidden)return
 firing=tap=zoom=false
 if(document.pointerLockElement)document.exitPointerLock()
 if(resting){
  const focused=document.activeElement instanceof HTMLButtonElement?document.activeElement.dataset.a:null
  const wasKeyboard=document.activeElement?.matches(':focus-visible')
  $('section').innerHTML=workshop.html(game,earned,warning)
  display.refresh()
  if(wasKeyboard&&focused){
   const next=main.querySelector<HTMLButtonElement>('[data-a="'+focused+'"]:enabled')??
    main.querySelector<HTMLButtonElement>('.seal:enabled, .tabs [aria-pressed=true], .blessing[aria-pressed=true]:enabled')
   next?.focus({preventScroll:true})
  }
  return
 }
 const still=prefs.reduced?' still':''
 const section=$('main section')
 if(s==='preparation'){
  const focused=document.activeElement?.matches(':focus-visible')?(document.activeElement as HTMLElement).dataset.a:null
  main.className='workshop forging preparation'+still
  section.innerHTML=briefing(game)
  $('#note').textContent=warning
  display.refresh({weapon:game.weapon,tier:game.tiers[game.weapon]})
  if(focused)section.querySelector<HTMLButtonElement>('[data-a="'+focused+'"]')?.focus({preventScroll:true})
  return
 }
 if(settings){
  main.className='portal overlay options'+still
  section.innerHTML=settingsPanel(prefs)
  refreshSettings(main,prefs,stillMotion.matches)
  $('#audio-note').textContent=sound.notice
  return
 }
 if(s==='menu'){
  portal.show(main,saved,warning,prefs.reduced)
  if(browsing)display.refresh(portal)
  if(portal.page==='home')updateSoundButton()
  return
 }
 if(s==='paused'){
  main.className='portal overlay paused'+still
  section.innerHTML=pausePanel(game)
 }else{
  main.className='battle-screen '+s+still
  section.innerHTML=outcome(game,!!saved)
 }
 if(warning){
  const note=document.createElement('div')
  note.id='note';note.role='status';note.textContent=warning
  if(s==='paused')section.firstElementChild?.append(note)
  else section.append(note)
 }
}
function updateSoundButton(){
 const button=main.querySelector<HTMLButtonElement>('.sound-switch')
 if(!button)return
 const enabled=sound.started&&!prefs.muted&&prefs.volume>0&&(prefs.music>0||prefs.sfx>0)
 const label=enabled?'Tắt tiếng':'Bật âm thanh'
 button.dataset.a=enabled?'mute':'listen'
 button.title=label+' (M)'
 button.setAttribute('aria-label',label)
 button.setAttribute('aria-pressed',String(enabled))
}
stillMotion.addEventListener('change',()=>{
 if(settings)refreshSettings(main,prefs,stillMotion.matches)
})
function applyPreferences(graphics=false){
 if(graphics)resize()
 sound.mix()
 updateSoundButton()
 if(settings){
  main.classList.toggle('still',prefs.reduced)
  refreshSettings(main,prefs,stillMotion.matches)
 }
 try{localStorage.setItem('tmqSettings',JSON.stringify(prefs))}
 catch{if(settings)$('#audio-note').textContent='Thiết lập chỉ có hiệu lực trong lần chơi này.'}
}
main.oninput=e=>{
 const el=e.target as HTMLInputElement
 const key=el.dataset.pref
 if(!key||!Object.hasOwn(defaults,key))return
 Object.assign(prefs,{[key]:el.type==='checkbox'?el.checked:Number(el.value)})
 applyPreferences(key==='quality'||key==='reduced')
}
const projected=new T.Vector3()
function visible(e:Enemy){
 projected.set(e.x,e.y+1.6,e.z).project(camera)
 return Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1&&projected.z<1
}
function action(a:string){
 if(a==='mute'||a==='listen'){
  prefs.muted=a==='mute'
  if(!prefs.muted){
   if(!prefs.volume)prefs.volume=defaults.volume
   if(!prefs.music&&!prefs.sfx)prefs.sfx=defaults.sfx
  }
  applyPreferences()
  if(!prefs.muted)sound.play('tap')
  return
 }
 if(a==='test-sound'){sound.play('ice');return}
 if(a==='reset-settings'){
  Object.assign(prefs,defaults)
  applyPreferences(true)
  sound.play('back')
  return
 }
 const beforeWeapon=game.weapon
 const beforeCard=game.picked
 const keyboardSettings=a==='settings'&&document.activeElement?.matches(':focus-visible')
 if(a==='menu'||game.state==='menu')portal.handle(a,saved)
 if(a==='settings')settings=!settings
 if(a==='start'||a==='restart'||a==='continue'){
 game.start()
 earned=0
 if(a==='continue'&&saved)earned=restore(game,saved)
 else if(preview)preparePreview()
 else game.switchWeapon(portal.equipped)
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
 if(game.wave===10){yaw=-20.8;pitch=.65}
 }
 if(['next','resume'].includes(a)&&game.state==='combat'&&matchMedia('(pointer:fine)').matches)
 canvas.requestPointerLock?.()?.catch(()=>{})
 if(a==='repair'||a==='upgrade'){
 if(!game[a]()){ $('#note').textContent=game.gold<(a==='repair'?100:game.upgradeCost)?'Chưa đủ Kim Nguyên':'Thành đã đầy máu';return }
 save()
 }
 if(['1','2','3'].includes(a))game.switchWeapon(+a-1)
 if(a==='r'&&!game.reloadLeft){
  game.reload()
  if(game.reloadLeft)sound.play('load')
 }
 if(a==='zoom')zoom=!zoom
 if(a==='f'||a==='g'){
  game.skill(a==='f'?2:3,visible,e=>{
   projected.set(e.x,e.y+1.6,e.z).project(camera)
   return (projected.x*camera.aspect)**2+projected.y**2
  })
 }
 if(a==='q'||a==='e'){
 const ice=a==='q'
 const before=game.enemies.map(e=>({e,hp:e.hp}))
 if(game.skill(ice?0:1,visible)){
 sound.play(ice?'ice':'thunder')
 if(!prefs.reduced)for(const {e,hp} of before)if(ice?e.frozen>0:e.hp<hp){
  effects.cast(e,ice)
  if(!e.hp)fall.begin(e)
 }
 }
 }
 if((game.state==='intermission'||game.state==='victory')&&last==='combat')return
 show()
 if(keyboardSettings)main.querySelector<HTMLElement>(settings?'[data-pref=volume]':'[data-a=settings]')?.focus({preventScroll:true})
 if(a==='next'){
  if(game.wave===10)sound.play('boss')
  else{
   const land=game.enemies.find(e=>e.def.lane==='land')
   const sea=game.enemies.find(e=>e.def.lane==='sea')
   if(land)sound.play('march',panOf(land,yaw))
   if(sea)sound.play('sea',panOf(sea,yaw))
  }
 }else if(a==='claim'&&beforeCard!==game.picked)sound.play('loot')
 else if((a==='evolve'&&workshop.forged)||a==='repair'||a==='upgrade')sound.play('forge')
 else if(beforeWeapon!==game.weapon||a.startsWith('weapon-')||a==='equip')sound.play('draw')
 else if(['home','menu','cards','pause'].includes(a)||a==='settings'&&!settings)sound.play('back')
 else if(a==='resume'||game.state!=='combat')sound.play('tap')
}
document.onclick=e=>{
 const a=(e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a
 if(a&&a!=='fire')action(a)
 else if(game.state==='menu')updateSoundButton()
}
window.onkeydown=e=>{
 if(e.repeat)return
 const a=e.key.toLowerCase()
 if(a==='m'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  action(prefs.muted||!prefs.volume||(!prefs.music&&!prefs.sfx)||main.querySelector('.sound-switch[data-a=listen]')?'listen':'mute')
  return
 }
 if(game.state==='menu')updateSoundButton()
 if(settings){if(a==='escape')action('settings');return}
 if(game.state==='menu'){
  if(a==='escape'&&portal.page!=='home')action('home')
  if(portal.page==='arsenal'&&['1','2','3'].includes(a))action('weapon-'+(+a-1))
  if(portal.page==='map'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   action('region-'+((portal.region+(e.key==='ArrowLeft'?4:1))%5))
   document.querySelector<HTMLButtonElement>('.map-pin[aria-pressed=true]')?.focus()
  }
  return
 }
 if(game.state==='combat')action(a==='escape'?'pause':a)
 else if(game.state==='paused'&&a==='escape')action('resume')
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
game.onSalvo=(i,targets)=>{
 if(!prefs.reduced)salvo.cast(i,targets)
 sound.play(i===2?'thunder':'draw',0,i===2?.79:1.25)
}
game.onSpellHit=(enemy,amount,first)=>{
 if(!prefs.reduced){
  if(!enemy.hp)fall.begin(enemy)
  if(first)salvo.critical(enemy)
 }
 sound.play(first?'critical':'hit',panOf(enemy,yaw))
 if(visible(enemy)){
  mark.textContent='−'+amount
  mark.classList.remove('critical')
  hitTime=0;hitDuration=.52
  contactPoint.set(enemy.x,enemy.y+2,enemy.z)
 }
}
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
 sound.play(hit.weak?'critical':'hit',panOf(hit.enemy,yaw))
 if(hit.weak&&!prefs.reduced)salvo.critical(hit.enemy)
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
function drawThreat(id:string,enemy:Enemy|undefined,arrow:string){
 const el=$(id)
 if(!enemy){if(el.textContent)el.textContent='';return}
 const label=enemy.def.isBoss?'Rồng':enemy.def.lane==='sea'?'Biển':'Bộ'
 const direction=id==='#left'?arrow+' '+label:label+' '+arrow
 if(el.textContent!==direction)el.textContent=direction
 el.classList.toggle('sea',enemy.def.lane==='sea')
 el.classList.toggle('urgent',enemy.critical)
}
const threatPriority=(e:Enemy)=>Number(e.critical)*2+Number(!!e.def.isBoss)
function combat(dt:number){
 let left:Enemy|undefined,right:Enemy|undefined,vertical='',danger='',boss:Enemy|undefined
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
   label.style.left='clamp(9px,'+(projected.x+1)*50+'%,100% - 9px)'
   label.style.top=(1-projected.y)*50+'%'
   label.style.color=e.frozen?'#82ffff':e.critical?'#ff6351':'#ffd679'
   const symbol=e.frozen?'❄':e.critical?'!':'▾'
   if(label.textContent!==symbol)label.textContent=symbol
  }else{
   // A later unit in the same lane must not mask an imminent attack.
   if(projected.x>1){
    if(!right||threatPriority(e)>threatPriority(right))right=e
   }else if(!left||threatPriority(e)>threatPriority(left)){
    left=e;vertical=projected.x< -1?'':projected.y>0?'▲':'▼'
   }
  }
 }
 for(;count<markers.length;count++)markers[count].hidden=true
 const i=game.weapon,w=weapons[i]
 ray.setFromCamera(center,camera)
 const h=trace(w.range)
 cross.classList.toggle('weak',!!h?.weak)
 if((firing||tap)&&game.fire()){
  sound.play(i===1?'blast':i===2?'bow':'bolt',0,1+(game.ammo%3-1)*.035)
  if(i===1)roll.kick(.83)
  if(game.reloadLeft)sound.play('load')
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
 drawThreat('#left',left,vertical||'◀');drawThreat('#right',right,'▶')
 write('#alert',notice&&notice!=='Đợt '+game.wave?notice:danger)
 drawHud(game,zoom,prefs.reduced)
}
let previous=performance.now(),time=0,captureFrozen=false
if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_TEST_HOOKS__:{
 setPausedForScreenshot(value:boolean){captureFrozen=value},
 setState(state:string){
  if(['preparation','boss-brief','low-health','pause','paused-settings','victory','defeat'].includes(state)){
   zoom=firing=tap=settings=false
   game.start();show();stepFrame(0)
   if(state==='preparation')return {state}
   if(state==='boss-brief'){
    game.wave=10;game.switchWeapon(2);show()
    return {state}
   }
   // Isolated visual fixtures. Do not call save() or overwrite a player's checkpoint.
   demoReward(3);game.pickCard(game.offers[0])
   if(state==='victory')game.wave=9
   game.next()
   saved=snapshot(game,0)
   if(state==='victory'){
    const fx=game.onEffect
    game.onEffect=undefined
    for(let n=0;n<300&&game.remaining;n++){
     for(const enemy of [...game.enemies])if(!enemy.hidden)game.hit(enemy,2,true)
     game.update(.1)
    }
    game.onEffect=fx
    if(String(game.state)!=='victory')throw Error('Victory capture did not finish')
    saved=undefined
   }else if(state==='defeat'){
    game.update(240)
    if(String(game.state)!=='defeat')throw Error('Defeat capture did not finish')
   }else{
    game.update(10)
    if(state==='pause'||state==='paused-settings'){
     game.pause()
     settings=state==='paused-settings'
    }
    else{
     game.hp=237;game.mana=19;game.cooldowns[0]=7
     game.fire();game.reload();game.update(.6)
    }
   }
   pitch=-9;yaw=0;time=10;show();stepFrame(0)
   return {state}
  }
  if(['home','home-save','world-map','other-region','arsenal','arsenal-cannon','arsenal-bow','settings'].includes(state)){
   settings=false
   action('menu')
   saved=undefined
   if(state==='home-save'){
    demoReward(5)
    saved=snapshot(game,earned)
    action('menu')
   }
   portal.equipped=0
   if(state.includes('arsenal')){
    action('arsenal')
    if(state!=='arsenal'){
     action(state==='arsenal-bow'?'weapon-2':'weapon-1');action('tier-5')
    }
   }else if(state==='world-map'||state==='other-region'){
    action('map')
    if(state==='other-region')action('region-3')
   }else if(state==='settings')action('settings')
   else show()
   return {state}
  }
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
  if(['rewards','evolution','second-draw','forge-cannon','forge-bow','received','forged'].includes(state)){
   demoReward(state==='second-draw'?2:5)
   show()
   if(state==='received')action('claim')
   if(['evolution','forge-cannon','forge-bow','forged'].includes(state))action('forge')
   if(state==='forged')action('evolve')
   if(state==='forge-cannon'||state==='forge-bow'){
    action(state==='forge-cannon'?'weapon-1':'weapon-2')
    action('tier-5')
   }
   return {state}
  }
  const dragonStates=['boss','critical','weak-point','breach','tsunami','summon','rage','plunge','last-shot','last-stand','duel']
  const boss=dragonStates.includes(state)
  if(!boss&&!['active-play','harbor','siege','ice','lightning','ship-fire','splash','broadside','meteor','blades','combo'].includes(state))throw Error(state)
  zoom=firing=tap=settings=false
  game.start();show();stepFrame(0)
  const cannon=state==='harbor'||state==='ship-fire'||state==='splash'||state==='broadside'
  game.wave=boss?10:state==='harbor'?3:state==='siege'?9:4
  game.next()
  const age=state==='breach'?1.04:state==='tsunami'?27.54:state==='boss'?26.65:state==='duel'?25.23:state==='summon'?17:state==='rage'?24:boss?26:10
  game.update(state==='combo'?3:age)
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
  if(['meteor','blades','combo'].includes(state)){
   action(state==='meteor'?'f':'g')
   step(state==='combo'?.73:.38)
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
 // Slow the simulation and the fall together, including surviving reinforcements.
 if(fall.snapshot&&fall.progress<.12&&!prefs.reduced&&!stillMotion.matches)dt*=.37
 const active=game.state==='combat'
 const elapsed=game.state==='paused'?0:dt,clear=game.state==='menu'||game.state==='preparation'
 if(game.state!=='paused')time+=dt
 // Preserve a view of the two approaches in portrait without moving the aim ray.
 const narrowFov=2*Math.atan(.636/camera.aspect)*180/Math.PI
 const hp=game.hp,loading=game.reloadLeft>0
 game.update(dt)
 if(active&&loading&&!game.reloadLeft&&game.state==='combat')sound.play('ready')
 const kick=roll.update(elapsed,active&&prefs.shake&&!prefs.reduced&&!stillMotion.matches)
 camera.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,kick,'YXZ')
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
 salvo.update(elapsed,clear||prefs.reduced||game.state==='intermission')
 post.update(elapsed,clear||prefs.reduced)
 feedback(elapsed,clear)
 return elapsed
}
renderer.setAnimationLoop(now=>{
 const dt=captureFrozen?0:Math.min(.1,Math.max(0,(now-previous)/1000));previous=now
 if(game.state==='menu'){
  if(!display.render(dt,prefs.reduced,captureFrozen))portal.render(renderer,dt,prefs.reduced||captureFrozen)
 }else{
  const resting=game.state==='intermission'&&last==='intermission'
  if(resting)game.update(dt)
  const elapsed=resting?dt:stepFrame(dt)
  if(!display.render(elapsed,prefs.reduced,captureFrozen)&&game.state!=='intermission')post.render(elapsed)
 }
 if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_DIAGNOSTICS__:{
  renderer:{...renderer.info.render,...renderer.info.memory},
  depth:post.depth.uHasDepth.value,activeEffects:post.root.children.filter(c=>c.visible).length
 }})
})
if(import.meta.hot)import.meta.hot.dispose(()=>{
 renderer.setAnimationLoop(null)
 sound.dispose()
 salvo.dispose()
 display.dispose()
 portal.dispose()
 tsunami.dispose()
 aura.dispose()
 effects.dispose()
 post.dispose()
 renderer.dispose()
})
