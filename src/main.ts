import {installLanguage} from './languageUI'
import {createPassage} from './passage'
import {displayed} from './i18n'
import {pose,Departures,DragonFall} from './actors'
import {adornBoss,animateBoss} from './bossRegalia'
import {bossSignature} from './bossSignature'
import {applyImpulse,shockMarks} from './wound'
import {createTsunami} from './tsunami'
import {heart} from './longvuong'
import {bossHud} from './bossHud'
import {dragonAura} from './dragonAura'
import {weaponMotion} from './weaponMotion'
import {spindrift} from './spindrift'
import {broadsideFx} from './broadsideFx'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createEffects} from './atmosphere'
import {createPost} from './post'
import * as T from 'three'
import {OmenFx} from './omenFx'
import {isTrial,eliteArts,trialIds,type Trial} from './challenge'
import {world} from './world'
import {BattleAssets} from './battleAssets'
import {beachEye,shoreDepth} from './shore'
import {cargoLabel} from './landing'
import {enemyModel,weaponModel} from './models'
import {junk} from './junk'
import {marine} from './marines'
import {unitRanks,usesRanks} from './unitRanks'
import {bindBattleInput} from './touchInput'
import {Game,frostDuration,type Enemy} from './game'
import {frostFx} from './frostFx'
import {aimHeight,creature,mapCampaigns,maxTroops,isCampaign,saveKeys,stages,type Campaign} from './campaigns'
import {legion} from './legion'
import {reserveModels} from './reserveModels'
import {dress,lightSpirits,disposeSpiritSurfaces} from './spiritSurface'
import {spiritFx} from './spiritFx'
import {checkpoint,restore,snapshot,type CampaignRecord} from './save'
import {countsForVictory} from './assault'
import {grade,keepBest,landed} from './honours'
import {createForge} from './evolution'
import {showcase} from './showcase'
import {Workshop} from './workshop'
import {relicDemo} from './relicDemo'
import './relicDemo.css'
import {trainingGallery} from './trainingGallery'
import {branches} from './training'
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
import {swordRainFx} from './swordRainFx'
import {rainTimes} from './swordRain'
import {impactAt,fireSeconds,shockDelay} from './meteor'
import {victoryTour} from './victoryTour'
import {capacities} from './invasion'
import {incursionFx} from './incursionFx'
import {battlement} from './battlement'
import {centre,fraction,fuse,shellSpeed,surface,type Fuse,type Blast} from './cannon'
import {PiercingLine,arrowLimit} from './pierce'
import {cannonFx} from './cannonFx'
import {showRecovery} from './contextRecovery'
import {relics} from './relics'
import {warbandModels} from './warbandModels'
import {regalia} from './regalia'
import {fortressFx} from './fortressFx'
import {defenceFx} from './defenceFx'
import {guardianFx} from './guardianFx'
import {passLens,passPitch} from './guardianFormation'
import {fieldRelics} from './fieldRelics'
import {weaponLight} from './weaponLight'
import {cinematic} from './cinematic'
import {wind} from './wind'
import {commandPanel,commandHud,selectGuardian} from './commandPanel'
import {guardianPreview} from './guardianPreview'
import {summonsList,type Order,type SummonId} from './command'
import {wardOrder} from './defensePlan'
import {dayWeather} from './dayWeather'
import {campaigns} from './pass'

const $=(s:string)=>document.querySelector<HTMLElement>(s)!
const main=$('main'),hud=$('#hud'),canvas=document.querySelector('canvas')!
installLanguage()
await bootGame()

async function bootGame(){
let contextLost=false
if(!canvas.getContext('webgl2',{antialias:true,alpha:true})){
 main.hidden=true
 showRecovery()
 return
}
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(contextLost)return
 contextLost=true
 renderer.setAnimationLoop(null)
 // Input is bound after the initial save read, before combat is possible.
 if(game.state==='combat')releaseBattleInput()
 game.pause()
 window.onresize=null
 // Disconnect the trigger so a pending region load cannot start a game.
 main.querySelector('[aria-busy=true]')?.remove()
 main.hidden=hud.hidden=true
 tour.dispose()
 passage.dispose()
 sound.dispose()
 if(document.pointerLockElement)document.exitPointerLock()
 showRecovery(game.campaign,!!preview)
})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(cfg.defaultFov,1,.05,550)
camera.position.set(0,7,0)
scene.add(camera)
// Wait for the horizon, silk and stone textures before revealing the home scene.
const gateReady=new Promise<void>(resolve=>{
 T.DefaultLoadingManager.onLoad=()=>{T.DefaultLoadingManager.onLoad=undefined;resolve()}
})
const assets=new BattleAssets()
const environment=world(scene,assets)
const {animate:animateWorld,ready}=environment
const prepare=(zone:Campaign)=>environment.prepare(zone,prefs.quality===0)
const landmarks=fieldRelics(scene)
const breeze=wind(scene)
const daylight=dayWeather(scene,camera)
const guns=weapons.map((_,i)=>weaponModel(i))
const pmrem=new T.PMREMGenerator(renderer)
const studio=new RoomEnvironment()
scene.environment=pmrem.fromScene(studio,.015).texture
studio.dispose()
pmrem.dispose()
scene.environmentIntensity=.52
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.94
const post=createPost(renderer,scene,camera)
const weaponFx=weaponLight(post.root,post.depth)
const film=cinematic(scene,camera,environment,post.film)
const sight=new T.Vector3()
const defence=defenceFx(scene,camera,post,sight)
const guardians=guardianFx(scene,camera,post)
const shrine=guardianPreview(renderer,scene.environment)
const volleys=broadsideFx(post.root)
const tour=victoryTour(scene,camera,()=>{post.root.visible=true;show()})
const effects=createEffects(post)
const cannon=cannonFx(post.root)
const spirits=spiritFx(post.root,post.depth,assets.texture('spirit'))
const salvo=createSalvo(post.root)
const rainFx=swordRainFx(post.root)
const snowAtlas=assets.texture('frost')
snowAtlas.magFilter=T.NearestFilter
snowAtlas.minFilter=T.LinearFilter
snowAtlas.generateMipmaps=false
const iceFx=frostFx(post.root,post.depth,snowAtlas)
const tsunami=createTsunami(post.root,post.depth)
const aura=dragonAura(post.root)
const drawHud=battleHud(hud)
const omens=new OmenFx(post.root,post.depth)
const omenSound=(cue:'danger'|'blast'|'critical'|'loot')=>sound.play(cue)
const defeats=new Map<string,number>()
const trialKey=()=>game.campaign+'/'+game.challenge.mode
const drawCommand=commandHud(hud)
const lockMark=hud.appendChild(document.createElement('div'))
lockMark.id='command-mark'
lockMark.hidden=true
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
const passage=createPassage(main,scene,environment,landmarks,breeze,portal)
let academy:ReturnType<typeof trainingGallery>|undefined
const animateWeapon=weaponMotion(guns)
const game=new Game()
const prefs=readPreferences()
const troopLimit=()=>capacities[matchMedia('(pointer:coarse)').matches&&prefs.quality===1?0:prefs.quality]
const sound=soundtrack(prefs,message=>{
 const note=document.getElementById('audio-note')
 if(note)note.textContent=message
})
const roll=new ImpactRoll()
const stillMotion=matchMedia('(prefers-reduced-motion:reduce)')
game.onThreat=(kind,enemy)=>{
 if(last!=='combat')return
 if(kind!=='warning'&&!prefs.reduced&&(models.has(enemy.uid)||creature(enemy)==='crawler'))spirits.strike(enemy,game.campaign)
 const pan=panOf(enemy,yaw)
 if(kind==='launch'){sound.play(game.heaven?'draw':'blast',pan,.77);return}
 if(enemy.id==='vanguard'&&kind==='warning')return
 if(kind==='strike'){
  sound.play('gate',pan)
  if((enemy.def.behavior==='siege_ram'||enemy.id==='bull_demon'||enemy.def.behavior==='abyss_slam')&&!prefs.reduced)effects.ramStrike(enemy)
  roll.kick(enemy.id==='vanguard'?.11:enemy.def.isBoss?1:.57)
 }else if(enemy.def.behavior==='sword_fan'||enemy.id==='abyss_ward')sound.play('danger',pan,enemy.def.isBoss?.79:1.12)
 else if(enemy.def.behavior==='siege_ram'||enemy.id==='catapult')sound.play('ratchet',pan,enemy.def.isBoss?.76:1)
 else if(enemy.id==='bull_demon')sound.play('danger',pan,.7)
 else if(enemy.def.lane==='sky')sound.play('screech',pan,enemy.id==='storm_hawk'?.78:1)
 else sound.play(enemy.def.isBoss?'danger':enemy.def.lane==='land'?'march':'sea',pan)
}
function resize(){
 renderer.shadowMap.enabled=prefs.quality===2
 renderer.setPixelRatio(Math.min(devicePixelRatio,[.65,1,1.65][prefs.quality]))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 post.resize(prefs.quality,prefs.reduced)
}
window.onresize=resize;resize()
const params=new URLSearchParams(location.search)
const requested=import.meta.env.DEV?params.get('preview'):null
function previewRegion(key:string){
 if(!import.meta.env.DEV)return
 return Object.keys(stages).filter(isCampaign).find(id=>stages[id].stageId.replace(/_01$/,'').replaceAll('_','-')===params.get(key))
}
const unifiedPreview=previewRegion('pass')
const assaultPreview=unifiedPreview??previewRegion('assault')
const passPreview=requested?.match(/^son-mon(?:-([1-9]|10))?$/)
const grovePreview=requested?.match(/^u-minh-coc(?:-([1-9]|10))?$/)
const heavenPreview=requested?.match(/^thien-tien-dai(?:-([1-9]|10))?$/)
const abyssPreview=requested?.match(/^ma-vuc(?:-([1-9]|10))?$/)
const volleyPreview=import.meta.env.DEV&&requested==='volleys'
const guardianDemo=import.meta.env.DEV&&requested==='guardians'
const previewCampaign:Campaign=assaultPreview??(abyssPreview?'abyss':heavenPreview?'heaven':grovePreview?'grove':passPreview||volleyPreview?'mountain':'coast')
const regionPreview=abyssPreview||heavenPreview||grovePreview||passPreview
const towerPreview=import.meta.env.DEV&&requested==='towers'
const flankPreview=volleyPreview||import.meta.env.DEV&&(requested==='flanks'||requested==='flanks-right')
const wardPreview=import.meta.env.DEV&&requested?.match(/^wards(?:-([123]))?$/)
const relicPreview=import.meta.env.DEV&&requested==='relics'
const cityPreview=import.meta.env.DEV&&requested==='city'
const fortPreview=cityPreview||flankPreview||wardPreview||towerPreview||import.meta.env.DEV&&requested==='defenses'
const preview=relicPreview?5:guardianDemo?4:flankPreview||towerPreview||wardPreview?9:fortPreview?6:assaultPreview?1:regionPreview?Number(regionPreview[1]??1):['4','7','9','10'].includes(requested??'')?Number(requested):requested==='forge'||requested==='training'?5:0
let earned=0
function demoReward(wave:number){
 // Earn the preview's gold, stones and cards through the campaign rules.
 game.start('coast')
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
 if(relicPreview){
  const support=params.get('set')==='support'
  game.startCampaign(previewCampaign,55)
  game.state='intermission'
  const queued=params.has('queue')
  game.ranks=support?[1,1,0,2,1,0]:queued?[0,1,2,0,0,1]:[0,1,2,1,2,2]
  game.wave=support===queued?9:6
  game.gold=530;game.gems=4;game.kills=125;earned=115
  warning='Chơi thử · Không ghi vào chiến dịch'
  return
 }
 if(guardianDemo){
  game.startCampaign(previewCampaign,49)
  game.wave=preview
  game.kills=200
  game.next(troopLimit())
  game.update(game.beach?15:8)
  yaw=0;pitch=passPitch[game.campaign]
  game.pause()
  commanding=true
  return
 }
 if(fortPreview){
  game.startCampaign(previewCampaign,45)
  game.wave=preview
  game.kills=flankPreview?410:towerPreview?200:70
  game.state='intermission'
  if(cityPreview){
   // Isolated, playable camp for inspecting both bare and completed districts.
   game.gold=3000;game.gems=12;game.kills=240
   warning='Chơi thử · Không ghi vào chiến dịch'
   if(params.get('built')==='1'){
    for(const id of branches)for(let k=0;k<3;k++)game.train(id)
    const arts=['thunder','lotus','blades','flame'] as const
    arts.forEach((art,i)=>{
     game.garrison.build(game,i===0||i===3?'tower':'ward',i)
     game.command.attune(game,art,i)
    })
   }
   return
  }
  if(flankPreview){
   const arts=volleyPreview?['arrow','thunder','ice','flame'] as const:['thunder','lotus','blades','flame'] as const
   arts.forEach((art,i)=>{
    const kind=art==='lotus'||art==='blades'?'ward':'tower'
    game.garrison.build(game,kind,i)
    if(i===1||i===3)game.garrison.build(game,kind,i)
    game.command.attune(game,art,i)
   })
   game.next(troopLimit())
   yaw=requested==='flanks-right'?-84:84
   pitch=game.campaign==='coast'?-12:-3
   return
  }
  if(wardPreview){
   for(let i=0;i<Number(wardPreview[1]??3);i++)game.garrison.build(game,'ward',0)
   return
  }
  if(towerPreview){
   // Four spent orders, leaving two to test either upgrade path.
   const elements=['arrow','thunder','flame','ice'] as const
   elements.forEach((art,i)=>{
    game.garrison.build(game,'tower',i)
    game.command.attune(game,art,i)
   })
   return
  }
  game.garrison.build(game,'tower',0)
  game.garrison.build(game,'ward',3)
  return
 }
 if(assaultPreview){
  if(unifiedPreview)game.startCampaign(unifiedPreview,Number(params.get('seed'))||undefined)
  else game.assault=game.canChooseMode=true
  if(game.mountain)game.switchWeapon(1)
  return
 }
 if(preview===5&&!regionPreview){demoReward(5);warning='Chơi thử · Không ghi vào chiến dịch';return}
 game.wave=preview
 if(passPreview&&preview>4)game.switchWeapon(1)
 else if(abyssPreview||grovePreview||heavenPreview||[7,9,10].includes(preview))game.switchWeapon(2)
 warning='Chơi thử đợt '+preview+' · Không ghi đè chiến dịch'
}
let saved:CampaignRecord|undefined,warning=''
let personalBest=false
const legacy:Partial<Record<Campaign,CampaignRecord>>={}
const slots:Partial<Record<Campaign,CampaignRecord>>={}
const camps=new Map<string,CampaignRecord>()
function latest(campaign:Campaign,preferred:Trial){
 const at=(mode:Trial)=>camps.get(campaign+'/'+mode)
 return at(preferred)??trialIds.map(at).find(Boolean)??legacy[campaign]
}
function failed(){warning='Không thể lưu tiến độ trên thiết bị này.'}
if(!preview){
 try{
  await Promise.all(Object.keys(saveKeys).filter(isCampaign).map(async campaign=>{
   const [original,...records]=await Promise.all([checkpoint(undefined,campaign),...trialIds.map(id=>checkpoint(undefined,campaign,true,id))])
   legacy[campaign]=original
   records.forEach((r,i)=>{if(r)camps.set(campaign+'/'+trialIds[i],r)})
   const preferred=localStorage.getItem('tmqTrial.'+campaign)
   slots[campaign]=latest(campaign,isTrial(preferred)?preferred:'normal')
  }))
  const active=localStorage.getItem('tmqCampaign')
  if(isCampaign(active))game.campaign=active
 }catch{failed()}
 saved=slots[game.campaign]
}
function save(){
 // A quick card choice isn't a checkpoint. Retry must restore the last camp.
 if(game.assault&&(!game.unified||game.cardBreak||!['intermission','victory'].includes(game.state)))return
 const record=game.state==='victory'?undefined:snapshot(game,earned)
 if(!game.unified)legacy[game.campaign]=record
 else if(record)camps.set(trialKey(),record)
 else camps.delete(trialKey())
 const mode=game.challenge.mode
 saved=record??latest(game.campaign,mode)
 slots[game.campaign]=saved
 if(!preview){
  checkpoint(record??null,game.campaign,game.unified,mode).catch(failed)
  try{
   localStorage.setItem('tmqCampaign',game.campaign)
   if(game.unified)localStorage.setItem('tmqTrial.'+game.campaign,mode)
  }catch{failed()}
 }
}

let yaw=0,pitch=-8,zoom=false,firing=false,tap=false,settings=false,last='',startGold=0
// Browsing a guardian before deployment never enters the battle command state.
let galleryId:SummonId|undefined
let commanding=false,commandAim:Enemy|undefined,commandBoss:Enemy|undefined
const zoomHint=matchMedia('(pointer:coarse)').matches?'Chạm nút ngắm':'Giữ chuột phải'
function show(){
 if(contextLost)return
 const previousState=last,arrived=game.state!==last
 camera.position.y=game.beach?beachEye:7
 const s=last=game.state
 const resting=s==='intermission'
 sound.scene(s,game.wave,settings)
 if(arrived){
  if(s==='defeat')sound.play('loss')
  if(resting&&previousState==='combat')sound.play('loot')
  if(s==='preparation'||s==='combat')sound.prepare(game.wave)
 }
 if(s==='victory'&&arrived)sound.play('win')
 if(resting&&arrived){
  workshop.reset(game)
  if(fortPreview&&game.wave===preview&&!game.cardBreak){
   workshop.page=cityPreview?'training':'construction'
   if(wardPreview){workshop.plan.reset(true);workshop.plan.select(game,0)}
  }
  if(requested==='training'&&game.campaign==='coast'&&game.wave===5)workshop.page='training'
 }
 const trainingBefore=main.classList.contains('training')
 const returnTo=main.classList.contains('construction')?'construct':main.classList.contains('forging')?'forge':'training'
 main.className=resting?'workshop '+workshop.page+(prefs.reduced?' still':''):''
 const browsing=s==='menu'&&portal.page==='arsenal'&&!settings
 canvas.classList.toggle('pass-rewards',game.unified&&resting)
 canvas.classList.toggle('battle-view',s==='combat'||(s==='paused'&&!commanding)||s==='victory'||s==='defeat')
 if(s!=='preparation'&&!(resting&&workshop.page==='training'))galleryId=undefined
 if(!commanding&&!galleryId)shrine.close()
 canvas.dataset.region=game.campaign
 if(!resting&&!browsing&&s!=='preparation')display.clear()
 if(arrived)forge.sync(game.tiers)
 hud.hidden=s!=='combat';main.hidden=!hud.hidden
 if(!hud.hidden)return
 releaseBattleInput()
 if(document.pointerLockElement)document.exitPointerLock()
 if(galleryId){
  const section=$('main section')
  display.clear()
  main.className='command-view'+(prefs.reduced?' still':'')
  section.innerHTML=commandPanel(game,undefined,undefined,galleryId)
  shrine.open(section.querySelector<HTMLElement>('.guardian-stage')!,galleryId)
  section.scrollTop=0
  section.querySelector<HTMLButtonElement>('[data-a="command-close"]')?.focus({preventScroll:true})
  return
 }
 if(resting){
  const focused=document.activeElement instanceof HTMLButtonElement?document.activeElement.dataset.a:null
  const wasKeyboard=document.activeElement?.matches(':focus-visible')
  const lastSite=main.querySelector<HTMLElement>('.training-info')?.dataset.branch
  $('section').innerHTML=workshop.html(game,earned,warning)
  // Reduced motion disables all CSS animations, including the fade-out.
  // Remove just this receipt, even if a second purchase has followed it.
  const receipt=main.querySelector('.upgrade-success')
  if(receipt)window.setTimeout(()=>receipt.remove(),2600)
  // The next action occupies the same screen position. A double tap must
  // neither claim another relic nor send the player back into battle.
  if(workshop.absorbed){
   const seal=main.querySelector<HTMLButtonElement>('.decision .seal')
   if(seal){
    seal.disabled=true
    window.setTimeout(()=>{seal.disabled=false},prefs.reduced||stillMotion.matches?350:640)
   }
  }
  if(workshop.page==='construction'||workshop.page==='training'){
   display.clear()
   academy??=trainingGallery(scene.environment!)
   academy.refresh(workshop,!trainingBefore&&returnTo!=='construct')
  }else display.refresh()
  if(wasKeyboard&&focused){
   const target=focused==='cards'&&workshop.page==='rewards'?returnTo:
    lastSite&&workshop.page==='training'&&!workshop.detail?'branch-'+lastSite:focused
   const next=main.querySelector<HTMLButtonElement>('[data-a="'+target+'"]:enabled')??
    main.querySelector<HTMLButtonElement>('.ward-card[aria-pressed=true], .fort-kind button[aria-pressed=true], .fort-panel .seal:enabled, .fort-panel .minor, .fort-pin:enabled')??
    main.querySelector<HTMLButtonElement>('.branch[data-site=walls], .seal:enabled, .tabs [aria-pressed=true], .blessing[aria-pressed=true]:enabled')??
    main.querySelector<HTMLButtonElement>('.return')
   next?.focus({preventScroll:true})
  }
  return
 }
 const still=prefs.reduced?' still':''
 const section=$('main section')
 if(s==='preparation'){
  const focused=document.activeElement?.matches(':focus-visible')?(document.activeElement as HTMLElement).dataset.a:null
  main.className=(game.unified?'preparation celestial':'workshop forging preparation')+still
  section.innerHTML=briefing(game,zoomHint,game.unified&&!preview?camps.get(trialKey())?.wave:undefined)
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
  portal.show(main,saved,warning,prefs.reduced,game.campaign,slots)
  if(browsing)display.refresh(portal)
  if(portal.page==='home')updateSoundButton()
  return
 }
 if(s==='paused'){
  if(commanding){
   main.className='command-view'+still
   section.innerHTML=commandPanel(game,commandAim,commandBoss)
   shrine.open(section.querySelector<HTMLElement>('.guardian-stage')!,game.command.active?.id??'dragon')
   section.scrollTop=0
   section.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true})
   return
  }
  main.className='portal overlay paused'+still
  section.innerHTML=pausePanel(game)
 }else{
  main.className='battle-screen '+s+still
  const retry=game.unified?saved?.version===2&&!!saved.unified:!game.assault&&!!saved
  section.innerHTML=outcome(game,retry,personalBest)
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
function aimDistance(e:Enemy){
 projected.set(e.x,e.y+aimHeight(e),e.z).project(camera)
 return (projected.x*camera.aspect)**2+projected.y**2
}
function visible(e:Enemy){
 projected.set(e.x,e.y+aimHeight(e),e.z).project(camera)
 return Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1&&projected.z<1
}
async function loadEntry(campaign:Campaign,a:string){
 const trigger=main.querySelector<HTMLButtonElement>('[data-a="'+a+'"]')
 if(!trigger||trigger.disabled)return
 const buttons=main.querySelectorAll<HTMLButtonElement>('[data-a=start],[data-a=continue],[data-a=raid]')
 buttons.forEach(b=>b.disabled=true)
 trigger.setAttribute('aria-busy','true')
 trigger.textContent='Đang tải…'
 try{
  await prepare(campaign)
 }catch{
  buttons.forEach(b=>b.disabled=false)
  trigger.removeAttribute('aria-busy')
  trigger.textContent='Tải lại'
  trigger.setAttribute('aria-label','Không tải được chiến trường. Thử lại')
  return
 }
 // Changing region or leaving the menu replaces the button. Never start an
 // earlier selection or change the active save when its request finishes.
 if(trigger.isConnected){
  buttons.forEach(b=>b.disabled=false)
  trigger.removeAttribute('aria-busy')
  trigger.removeAttribute('aria-label')
  trigger.textContent=a==='continue'?'Tiếp tục':'Xuất trận'
  action(a)
 }
}
function action(a:string,landed=false){
 if(contextLost||tour.active)return
 if(passage.active){
  if(a==='passage-skip')passage.skip()
  else if(a==='passage-back'){passage.cancel();sound.play('back')}
  return
 }
 if(a==='passage-skip'||a==='passage-back')return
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
 if(a==='relic-close'){
  main.querySelector<HTMLDialogElement>('.relic-demo[open]')?.close()
  sound.play('back')
  return
 }
 if(a==='relic-preview'){
  if(game.state!=='intermission'||workshop.page!=='rewards'||main.querySelector('.relic-demo[open]'))return
  const id=workshop.chosen
  if(!game.offers.includes(id))return
  const rank=game.ranks[id]+Number(id!==game.picked)
  main.querySelector('section')!.insertAdjacentHTML('beforeend',relicDemo(game,id,rank))
  const dialog=main.querySelector<HTMLDialogElement>('.relic-demo:last-child')!
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
  sound.play('tap')
  return
 }
 const inCity=game.state==='intermission'&&workshop.page==='training'&&!workshop.detail
 if((game.state==='preparation'||inCity)&&game.unified&&a.startsWith('preview-')&&!galleryId){
  const selected=a.slice(8) as SummonId
  if(summonsList.includes(selected)){
   galleryId=selected
   show()
   sound.play('tap')
  }
  return
 }
 if(commanding||galleryId){
  const [kind,key]=a.split('-')
  if(a==='guardian-zoom'||a==='guardian-skill'||a==='guardian-art'){
   if(a==='guardian-zoom')shrine.zoom()
   else shrine.skill(a==='guardian-art')
   sound.play('tap')
   return
  }
  if(kind==='inspect'&&summonsList.includes(key as SummonId)){
   selectGuardian(main,game,key as SummonId,!!galleryId)
   if(galleryId)galleryId=key as SummonId
   shrine.select(key as SummonId)
   sound.play('tap')
   return
  }
  if(galleryId){
   if(a==='command-close'){
    const id=galleryId
    galleryId=undefined
    show()
    main.querySelector<HTMLButtonElement>(inCity?'.city-sanctum':'[data-a="preview-'+id+'"]')?.focus({preventScroll:true})
    sound.play('back')
   }
   return
  }
  if(kind!=='summon'&&kind!=='order'&&a!=='withdraw'&&a!=='command-close'&&a!=='resume')return
  // A quick key that can't summon still shows that ally and why it's unavailable.
  if(kind==='summon'&&summonsList.includes(key as SummonId)){
   const button=selectGuardian(main,game,key as SummonId)
   if(!button||button.disabled){shrine.select(key as SummonId);return}
  }
  if(a==='order-boss'&&!commandBoss)return
  game.resume()
  const applied=kind==='summon'?game.command.summon(game,key as SummonId):
   a==='order-boss'?game.command.issue(game,'focus',commandBoss):
   kind==='order'?game.command.issue(game,key as Order,commandAim):a==='withdraw'?game.command.withdraw(game):true
  if(!applied){game.pause();return}
  if(a==='order-boss'&&commandBoss)game.announce('Khóa trùm · '+commandBoss.def.name)
  commanding=false;commandAim=commandBoss=undefined
  if(kind==='summon'){
   sound.play('forge')
   if(key==='tiger')sound.play('boss',-.48,1.39)
   if(key==='phoenix')sound.play('screech',.58,1.19)
  }
  else if(kind==='order'||a==='withdraw')sound.play('draw')
  a='resume'
 }
 if((a==='command'||a==='c')&&game.unified&&game.state==='combat'){
  ray.setFromCamera(center,camera)
  const direct=trace(200)?.enemy
  commandAim=game.command.candidate(game,e=>e===direct?-1:visible(e)?aimDistance(e):Infinity)
  commandBoss=game.command.visibleBoss(game,visible)
  commanding=true
  game.pause()
  sound.play('tap')
  show()
  return
 }
 if(a==='world'&&game.state==='victory'){
  game.start()
  game.state='menu'
  a='map'
 }
 if(a==='choices'||a==='u'){
  if(game.cardBreak){action('next');return}
  if(game.openCards()){show();sound.play('tap')}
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
 const beforePending=game.pendingCards
 const cardBreak=game.cardBreak
 const keyboardSettings=a==='settings'&&document.activeElement?.matches(':focus-visible')
 if(game.state==='menu'&&(a==='start'||a==='continue'||a==='raid')){
  const campaign=portal.page==='map'?mapCampaigns[portal.region]:game.campaign
  if(!campaign)return
  if(!ready.has(campaign)){void loadEntry(campaign,a);return}
  if(portal.page==='map'&&!landed&&!prefs.reduced&&!stillMotion.matches){
   const record=slots[campaign]
   const unified=a!=='continue'||record?.version===2&&!!record.unified
   passage.begin(campaign,unified,()=>action(a,true))
   sound.play('draw',0,.81)
   return
  }
  game.campaign=campaign
  saved=slots[campaign]
 }
 if(a==='menu'||game.state==='menu')portal.handle(a,saved)
 if(a==='map')portal.region=Number(Object.keys(mapCampaigns).find(i=>mapCampaigns[Number(i)]===game.campaign)??1)
 if(a==='settings')settings=!settings
 if(game.unified&&game.state==='preparation'&&!preview&&(a==='next'||a==='continue')){
  saved=camps.get(trialKey())
  if(a==='continue'&&!saved)return
 }
 if(a==='start'||a==='restart'||a==='continue'||a==='raid'){
 const priorMode=game.challenge.mode
 personalBest=false
 if(!preview&&a!=='continue')game.startCampaign(game.campaign)
 else game.start(game.campaign)
 earned=0
 if(a==='continue'&&saved)earned=restore(game,saved)
 else if(preview&&game.campaign===previewCampaign)preparePreview()
 else game.switchWeapon(portal.equipped)
 if(a==='restart'&&game.unified)game.challenge.mode=priorMode
 if(game.unified)game.director.failures=defeats.get(trialKey())??0
 }
 if(a.startsWith('trial-')&&game.unified&&game.state==='preparation'){
  const mode=a.slice(6)
  if(!isTrial(mode))return
  game.challenge.mode=mode
  game.director.failures=defeats.get(trialKey())??0
 }
 if(game.state==='preparation'&&game.canChooseMode&&(a==='assault'||a==='classic'))game.assault=a==='assault'
 if(game.state==='intermission')workshop.handle(a,game,save)
 if(a==='menu'){game.start();game.state='menu';saved=slots[game.campaign]}
 if(a==='pause')game.pause()
 if(a==='resume')game.resume()
 if(a==='next'&&game.unified&&game.deployed){
  game.next()
  if(!cardBreak)startGold=game.gold
 }else if(a==='next'){
 effects.update(0,true);feedback(0,true)
 for(const p of shots){p.left=0;p.ball.visible=false}
 game.next(troopLimit());startGold=game.gold;save()
 const first=game.enemies[0]
 const mixed=!first?.def.isBoss&&game.enemies.some(e=>e.def.lane!==first?.def.lane)
 yaw=mixed?0:first?.def.lane==='sea'? -20:21;pitch=mixed?-9:-4
 if(game.enemies.some(e=>e.def.lane==='sky'))pitch=6
 if(game.mountain){yaw=0;pitch=-1.8}
 else if(game.abyss){yaw=0;pitch=first?.def.isBoss?1:-5}
 else if(game.heaven){yaw=0;pitch=game.wave===10?10:game.wave<3?8:11}
 else if(game.grove){yaw=0;pitch=game.wave===10?-3:game.wave<3?-4.6:-8}
 else if(game.wave===10){yaw=-20.8;pitch=.65}
 if(game.assault){
  if(game.campaign==='coast'&&!game.beach){yaw=3;pitch=-3}
  else if(game.beach||game.heaven||game.mountain){yaw=0;pitch=passPitch[game.campaign]}
 }
 }
 if(['next','resume'].includes(a)&&game.state==='combat'&&matchMedia('(pointer:fine)').matches)
 canvas.requestPointerLock?.()?.catch(()=>{})
 // Frame the dragon when leaving the last camp. Opening the cards in
 // mid-fight must never pull the player's aim back to the horizon.
 if(a==='next'&&!cardBreak&&game.beach&&game.wave===10){yaw=0;pitch=-16}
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
 if(a==='f'||a==='g')game.skill(a==='f'?2:3,visible,aimDistance)
 if(a==='q'&&game.assault){
  if(game.skill(0)){
   sound.play('ice')
   if(!prefs.reduced&&!stillMotion.matches){
    camera.getWorldDirection(projected)
    post.pulse(projected.multiplyScalar(40).add(camera.position),.56,.19)
   }
  }
 }else if(a==='e'&&game.assault){
  if(game.skill(1,visible,aimDistance))sound.play('draw',0,1.34)
 }else if(a==='q'||a==='e'){
 const ice=a==='q'
 const before=game.enemies.map(e=>({e,hp:e.hp}))
 if(game.skill(ice?0:1,visible)){
 sound.play(ice?'ice':'thunder')
 if(!prefs.reduced)for(const {e,hp} of before)if(ice?e.frozen>0:e.hp<hp){
  if(!ice||e.id!=='vanguard'&&!e.reserve)effects.cast(e,ice)
  if(!e.hp)fall.begin(e)
 }
 }
 }
 if((game.state==='intermission'||game.state==='victory')&&last==='combat')return
 show()
 if(keyboardSettings)main.querySelector<HTMLElement>(settings?'[data-pref=volume]':'[data-a=settings]')?.focus({preventScroll:true})
 if(a==='next'&&!cardBreak){
  if(game.wave===10&&!game.battle||game.abyss&&game.wave===5)sound.play(game.mountain?'ratchet':game.campaign==='coast'?'boss':'danger')
  else{
   const land=game.enemies.find(e=>e.def.lane==='land')
   const sea=game.enemies.find(e=>e.def.lane==='sea')
   if(game.heaven)sound.play('screech',0,.92)
   if(land)sound.play('march',panOf(land,yaw))
   if(sea)sound.play('sea',panOf(sea,yaw))
  }
 }else if(a==='claim'&&(beforeCard!==game.picked||beforePending!==game.pendingCards))sound.play('loot')
 else if((a==='evolve'&&workshop.forged)||((a.startsWith('train-')||a.startsWith('build-')||a.startsWith('attune-'))&&workshop.bought)||a==='repair'||a==='upgrade')sound.play('forge')
 else if(beforeWeapon!==game.weapon||a.startsWith('weapon-')||a==='equip')sound.play('draw')
 else if(['home','menu','cards','pause'].includes(a)||a==='settings'&&!settings)sound.play('back')
 else if(a==='resume'||game.state!=='combat')sound.play('tap')
}
// After a fast swipe Chrome may consume the next synthetic click. Commit a
// completed tap directly and cancel its mouse fallback to avoid double zoom.
const touchZoom=hud.querySelector<HTMLButtonElement>('button[data-a="zoom"]')!
touchZoom.addEventListener('touchend',e=>{
 if(game.state!=='combat'||!e.cancelable)return
 e.preventDefault()
 const finger=e.changedTouches[0]
 if(finger&&touchZoom.contains(document.elementFromPoint(finger.clientX,finger.clientY)))action('zoom')
},{passive:false})
document.onclick=e=>{
 const guide=main.querySelector<HTMLDetailsElement>('.cel-help[open]')
 if(guide&&!guide.contains(e.target as Node))guide.open=false
 const a=(e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a
 if(a&&a!=='fire')action(a)
 else if(!galleryId&&game.state==='intermission'&&workshop.page==='training'&&!workshop.detail&&academy){
  const site=academy.hit(e.clientX,e.clientY)
  if(site)action(site)
 }
 else if(game.state==='menu')updateSoundButton()
}
window.onkeydown=e=>{
 if(contextLost)return
 const a=e.key.toLowerCase()
 if(passage.active){
  if(e.repeat){if(a==='enter'||a===' ')e.preventDefault();return}
  if(a==='escape'){e.preventDefault();passage.cancel()}
  else if(a==='enter'||a===' '){
   e.preventDefault()
   if((e.target as HTMLElement)?.closest?.('[data-a=passage-back]'))passage.cancel()
   else passage.skip()
  }
  return
 }
 if(e.repeat)return
 if(tour.active){
  if(['escape','enter',' '].includes(a)){e.preventDefault();tour.skip()}
  return
 }
 if(a==='m'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  action(prefs.muted||!prefs.volume||(!prefs.music&&!prefs.sfx)||main.querySelector('.sound-switch[data-a=listen]')?'listen':'mute')
  return
 }
 if(main.querySelector('.relic-demo[open]'))return
 if(game.state==='menu')updateSoundButton()
 if(game.state==='preparation'&&a==='escape'){
  const guide=main.querySelector<HTMLDetailsElement>('.cel-help[open]')
  if(guide){guide.open=false;guide.querySelector('summary')?.focus();return}
 }
 if(galleryId){
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(a==='escape')action('command-close')
  else if(summonsList[+a-1])action('inspect-'+summonsList[+a-1])
  return
 }
 if(commanding){
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(a==='escape'||a==='c')action('command-close')
  else if(a==='r'&&game.command.active)action('withdraw')
  else if(a==='b'&&commandBoss)action('order-boss')
  else if(a==='d'||a==='a'||a==='t')action('order-'+(a==='d'?'defend':a==='a'?'attack':'focus'))
  else if(summonsList[+a-1])action('summon-'+summonsList[+a-1])
  return
 }
 if(settings){if(a==='escape')action('settings');return}
 if(game.state==='menu'){
  if(a==='escape'&&portal.page!=='home')action(portal.page==='map'&&portal.close?'atlas-wide':'home')
  if(portal.page==='arsenal'&&['1','2','3'].includes(a))action('weapon-'+(+a-1))
  if(portal.page==='map'&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   action('region-'+((portal.region+(e.key==='ArrowLeft'?4:1))%5))
   document.querySelector<HTMLButtonElement>('.map-pin[aria-pressed=true]')?.focus()
  }
  return
 }
 if(game.state==='combat'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)action(a==='escape'?'pause':a)
 else if(game.state==='paused'&&a==='escape')action('resume')
 else if(game.state==='preparation'&&['1','2','3'].includes(a))action(a)
 else if(game.state==='intermission'){
  if(a==='v'&&workshop.page==='rewards'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)action('relic-preview')
  else if((a==='escape'||a==='u')&&game.cardBreak)action('next')
  else if(a==='escape'&&workshop.page==='training'&&workshop.detail)action('wide')
  else if(a==='escape'&&workshop.page!=='rewards')action(workshop.page==='construction'&&workshop.plan.selected>=0?workshop.plan.choosing?'detail':'overview':'cards')
  else if(workshop.page==='construction'){
   if(!e.ctrlKey&&!e.metaKey&&/^[1-4]$/.test(a)){
    const index=+a-1
    if(!workshop.plan.choosing)action('site-'+index)
    else if(wardOrder[index])action('element-'+wardOrder[index])
   }
  }
  else if(workshop.page==='training'){
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
   if(branches[+a-1])action('branch-'+branches[+a-1])
   else if(a==='6'&&game.unified&&!workshop.detail)action('preview-dragon')
   else if(a==='7'&&game.unified)action('cityfort')
   else if(a==='8')action('cityforge')
  }else if(['1','2','3'].includes(a))action(workshop.forging?'weapon-'+(+a-1):'select-'+game.offers[+a-1])
 }
}
function pause(){if(game.state==='combat')action('pause')}
document.onvisibilitychange=()=>{if(document.hidden){releaseBattleInput();tour.pause();pause()}}
document.onpointerlockchange=()=>{if(!document.pointerLockElement)pause()}
canvas.oncontextmenu=e=>e.preventDefault()
const releaseBattleInput=bindBattleInput(document,window,canvas,{
 active:()=>!contextLost&&game.state==='combat',
 fire(down,cancelled){
  firing=down
  if(down||cancelled)tap=down
 },
 zoom:down=>{zoom=down},
 aim(x,y,touch){
  const k=prefs.sensitivity*(zoom?.06:.105)*(touch?2:1)
  yaw=T.MathUtils.clamp(yaw-x*k,cfg.yawMin,cfg.yawMax)
  pitch=T.MathUtils.clamp(pitch-y*k*(prefs.invert?-1:1),game.beach?-68:game.invasion?-36:cfg.pitchMin,cfg.pitchMax)
 }
})
await gateReady
if(preview&&!contextLost){
 try{
  await prepare(previewCampaign)
  if(!contextLost){
   game.start(previewCampaign)
   preparePreview()
  }
 }catch{
  game.campaign=previewCampaign
  warning='Không tải được chiến trường. Chọn Xuất trận để thử lại.'
 }
}
if(import.meta.env.DEV&&requested==='map'&&game.state==='menu')portal.handle('map')
if(!contextLost)show()
const markers:HTMLElement[]=[]
const ray=new T.Raycaster(),center=new T.Vector2(),targets:T.Object3D[]=[]
const models=new Map<number,T.Group>(),pool=new Map<string,T.Group[]>()
function recycle(m:T.Group){
 scene.remove(m)
 pool.get(m.name)!.push(m)
}
const departures=new Departures(recycle,true)
const jolts=shockMarks(scene)
const fall=new DragonFall(recycle)
const remains=relics(scene)
const escorts=warbandModels(scene,models)
const heraldry=regalia(scene)
const invocation=bossSignature(scene)
const walls=fortressFx(scene,post,sight)
let reactionAt=-1,reactionBursts=0
game.onRitual=(e,action)=>{
 sound.play(action==='begin'?'danger':action==='break'?'critical':'blast',panOf(e,yaw))
 if(prefs.reduced||stillMotion.matches)return
 walls.impact(e,'boss',action==='begin'?.56:1)
 if(action!=='begin'){
  roll.kick(action==='break'?.34:.76)
  post.pulse(projected.set(e.x,e.y+aimHeight(e),e.z),1.1,.045)
 }
}
game.onReaction=(e,element)=>{
 if(!visible(e))return
 if(Math.abs(time-reactionAt)>.14){
  reactionAt=time;reactionBursts=0
  if(game.unified&&!prefs.reduced&&!stillMotion.matches)film.ignite(projected.set(e.x,e.y+aimHeight(e),e.z),'spell')
  sound.play('critical',panOf(e,yaw),1.28)
  if(!prefs.reduced&&!stillMotion.matches)roll.kick(.32)
 }
 if(!prefs.reduced&&!stillMotion.matches&&reactionBursts++<4)walls.impact(e,element,.87)
}
game.onFallen=e=>{
 omens.fallen(e)
 if(prefs.reduced||stillMotion.matches||e.reserve||e.id==='light_warship'||e.id==='transport_ship')return
 ranks?.down(e,time)
 remains.hit(e,game.campaign,time)
 // Detach before the simulation can assign this record to a reinforcement.
 const m=models.get(e.uid)
 if(!m||e.id==='hai_long_vuong')return
 models.delete(e.uid)
 departures.retire(m,e.uid,time,true,usesRanks(e))
}
game.onSink=e=>{
 if(prefs.reduced||stillMotion.matches)return
 effects.sink(e,game.beach)
 // Detach at impact, before a reinforcement can reuse the Enemy record.
 const hull=models.get(e.uid)
 if(!hull)return
 pose(hull,e,false)
 models.delete(e.uid)
 // Live ship batches disappear on the next sync. Keep their own rig in
 // the scene for the sinking animation, outside the fallen infantry cap.
 if(!hull.parent)scene.add(hull)
 departures.retire(hull,e.uid,time,true)
}
game.onSalvo=(i,targets)=>{
 if(game.assault){
  if(i===3&&!prefs.reduced&&!stillMotion.matches)rainFx.cast(targets,camera,prefs.quality===0||matchMedia('(pointer:coarse)').matches)
 }else if(!prefs.reduced)salvo.cast(i,targets)
 sound.play(i===2?'thunder':'draw',0,i===2?.79:1.25)
}
game.onShatter=enemy=>{
 if(prefs.reduced||stillMotion.matches)return
 iceFx.shatter(enemy)
 if(visible(enemy))sound.play('ice',panOf(enemy,yaw),1.78)
}
game.onStormHit=(enemy,first)=>{
 sound.play(first?'thunder':'hit',panOf(enemy,yaw),first?1:1.26)
 if(prefs.reduced)return
 if(!enemy.hp)fall.begin(enemy)
 if(stillMotion.matches)return
 projected.set(enemy.x,enemy.y+aimHeight(enemy),enemy.z+1)
 spirits.hit(enemy,projected,false,game.campaign)
 if(first){
  if(game.unified)walls.impact(enemy,'storm',.75)
  roll.kick(.48)
  post.pulse(projected,.84,.042)
 }
}
let impactSource:typeof game.meteor,fireBursts=0
game.onSpellHit=(enemy,amount,first,rainWave)=>{
 const rain=rainWave!==undefined
 if(impactSource!==game.meteor){impactSource=game.meteor;fireBursts=0}
 if(game.unified&&first&&!prefs.reduced&&!stillMotion.matches&&(rain||fireBursts++<3))
  walls.impact(enemy,rain?'swords':'fire',.65)
 if(game.assault&&!rain){
  // Play one impact at the field centre, even if its original target moved.
  if(!prefs.reduced){
   if(!enemy.hp)fall.begin(enemy)
   if((first||!enemy.hp)&&!stillMotion.matches)
    spirits.hit(enemy,projected.set(enemy.x,enemy.y+aimHeight(enemy),enemy.z+1),false,game.campaign)
  }
  return
 }
 if(!prefs.reduced){
  if((first||!enemy.hp)&&(!rain||!stillMotion.matches))spirits.hit(enemy,projected.set(enemy.x,enemy.y+aimHeight(enemy),enemy.z+1),false,game.campaign)
  if(!enemy.hp)fall.begin(enemy)
  if(first&&(!rain||!stillMotion.matches))salvo.critical(enemy)
  if(rain&&first&&!stillMotion.matches){
   roll.kick(.51)
   post.pulse(projected.set(enemy.x,enemy.y+aimHeight(enemy),enemy.z),.72)
  }
 }
 if(rain){
  if(first)sound.play('critical',panOf(enemy,yaw),.92+rainWave*.1)
  // The tally covers the whole wave. Leave the weapon hit marker free
  // for the player even when a locked flyer crosses the top of the view.
  return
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
}),maxTroops)
contact.frustumCulled=false
scene.add(contact)
const footprint=new T.Object3D()
const reserves=reserveModels(scene)
const units=unitRanks(scene)
const visibleIds=new Set<number>()
let ranks:ReturnType<typeof legion>|undefined
let drawnRegion:Campaign|undefined
let incursion:ReturnType<typeof incursionFx>|undefined,wall:T.Group|undefined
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
 return {ball,dir:new T.Vector3(),position:new T.Vector3(),left:0,fuse:undefined as Fuse|undefined}
})
function sync(forceClear=false,elapsed=0){
 lightSpirits(game.campaign)
 targets.length=0
 if(drawnRegion!==game.campaign){
  // No enemy from another battlefield can be reused as a live target.
  // Free its instance and GPU buffers. The CPU templates remain reusable.
  if(drawnRegion!==undefined){
   fall.update(0,true)
   reserves.dispose()
   ranks?.dispose()
   ranks=undefined
   incursion?.dispose()
   incursion=undefined
   if(wall){
    wall.removeFromParent()
    wall.traverse(n=>{if(n instanceof T.Mesh)n.geometry.dispose()})
    wall=undefined
   }
   departures.update(time,true)
   for(const m of models.values())recycle(m)
   models.clear()
   const geometry=new Set<T.BufferGeometry>()
   for(const stack of pool.values())for(const rig of stack)rig.traverse(n=>{
    if(n instanceof T.Mesh)geometry.add(n.geometry)
    if(n instanceof T.InstancedMesh)n.dispose()
   })
   pool.clear()
   units.dispose(geometry)
  }
  drawnRegion=game.campaign
 }
 units.clear(camera,renderer.shadowMap.enabled?sunlight:undefined,canvas.height,prefs.quality===0)
 contact.count=0
 const clear=forceClear||prefs.reduced||game.state==='menu'||game.state==='preparation'
 if(game.mountain&&!ranks)ranks=legion(scene)
 const army=game.invasion
 if(army&&!incursion){
  incursion=incursionFx(scene,post.root,post.depth)
  wall=battlement()
  scene.add(wall)
 }
 if(wall)wall.visible=!!army&&!forceClear
 incursion?.update(army?game.enemies:[],army?.gate,time,prefs.reduced||stillMotion.matches)
 const reduced=prefs.reduced||stillMotion.matches,low=prefs.quality===0
 ranks?.update(game.enemies,time,reduced,clear,camera,canvas.height,army?game.scars:undefined,low)
 jolts.update(game.enemies,clear||reduced,low)
 reserves.update(game.enemies,prefs.reduced||stillMotion.matches,time,clear)
 remains.update(time,prefs.quality===0,clear||stillMotion.matches)
 departures.update(time,clear||stillMotion.matches,units.add,low)
 visibleIds.clear()
 for(const e of game.enemies)if(!e.reserve)visibleIds.add(e.uid)
 for(const [uid,m] of models)if(!visibleIds.has(uid)){
  models.delete(uid)
  if(!m.parent)scene.add(m)
  if(!fall.take(m,uid))departures.retire(m,uid,time,!clear&&!stillMotion.matches)
 }
 for(const e of game.enemies){
  if(e.reserve){
   if(e.def.lane==='land'){
    footprint.position.set(e.x,e.y+.055,e.z)
    footprint.rotation.y=Math.atan2(-e.x,-e.z)
    footprint.scale.set(1.2,1,1.36)
    footprint.updateMatrix()
    contact.setMatrixAt(contact.count++,footprint.matrix)
   }
   continue
  }
  const foot=e.beach&&e.id!=='cavalry'
  const kind=foot?'marine-'+e.id:e.landing?'carrier':creature(e)
  if(kind==='crawler'){
   if(e.climb||e.leap||e.z< -82)continue
   footprint.position.set(e.x,e.y-(e.toss?.lift??0)+.055,e.z)
   footprint.rotation.y=Math.atan2(-e.x,-e.z)
   footprint.scale.set(1.35,1,1.65)
   footprint.updateMatrix()
   contact.setMatrixAt(contact.count++,footprint.matrix)
   continue
  }
  let m=models.get(e.uid)
  const batched=usesRanks(e)||!!e.landing&&low
  const vessel=e.landing||e.id==='light_warship'
  const lowShip=!!vessel&&prefs.quality===0
  const poolKey=lowShip?kind+'-low':kind
  if(m&&vessel&&m.name!==poolKey){recycle(m);m=undefined}
  if(!m){
   if(!pool.has(poolKey))pool.set(poolKey,[])
   m=pool.get(poolKey)!.pop()??dress(foot?marine(e.id==='archer'):vessel?junk(!!e.landing,!!e.landing,lowShip):enemyModel(kind),kind)
   if(e.def.isBoss)adornBoss(m,kind)
   m.name=poolKey;m.userData.enemy=e
   if(!batched)scene.add(m)
   models.set(e.uid,m)
  }
  m.visible=!e.hidden
  if(e.hidden)continue
  if(m.userData.omenScaled){
   m.scale.copy(m.userData.omenBase)
   m.userData.omenScaled=false
  }
  pose(m,e,reduced)
  if(e.omenScale){
   m.userData.omenBase??=new T.Vector3()
   m.userData.omenBase.copy(m.scale)
   m.userData.omenScaled=true
   m.scale.multiplyScalar(e.omenScale)
  }
  if(e.def.isBoss){
   animateBoss(m,e,reduced,low)
   const base=m.userData.restScale??=m.scale.clone()
   const a=e.awakening
   const form=a?a.phase-1+(prefs.reduced||stillMotion.matches?1:T.MathUtils.smoothstep(a.age,0,.72)):0
   m.scale.set(base.x*(1+.071*form),base.y*(1+.05*form),base.z*(1+.05*form))
  }
  if(!clear&&!reduced)applyImpulse(m,e)
  m.updateMatrixWorld()
  if(batched)units.add(m,e)
  targets.push(m)
  if(e.def.lane==='sky'||e.id==='abyss_ward')continue
  const land=e.def.lane==='land',radius=e.def.behavior==='abyss_slam'?4.2:e.id==='dread_rider'?1.75:
   e.def.behavior==='poison'?(e.def.isBoss?4.2:2):e.id==='bull_demon'?4.5:e.id==='catapult'?3.8:e.def.behavior==='siege_ram'?(e.def.isBoss?3.8:2.5):land?(e.id==='cavalry'?1.45:.82):(e.def.isBoss?6:2.7)
  if(e.beach&&e.z< -37)continue
  footprint.position.set(e.x,(land?Math.max(0,e.y-(e.toss?.lift??0)):0)+.055,e.z)
  footprint.rotation.y=e.beach?-.96:Math.atan2(-e.x,-e.z)
  footprint.scale.set(radius,1,radius*(land?1.35:1.85))
  if(e.beach&&e.z> -34){
   // Project a long shadow away from the warm light, including the tidal slope.
   const slope=e.z< -14?.05:0
   const stretch=e.id==='cavalry'?1.63:1.09
   footprint.position.x-=stretch
   footprint.position.z+=stretch*.56
   footprint.position.y+=slope*stretch*.56
   footprint.rotation.set(-Math.atan(slope),-1.06,0)
   footprint.scale.set(stretch*.55,1,stretch*1.95)
  }
  footprint.updateMatrix()
  if(contact.count<maxTroops)contact.setMatrixAt(contact.count++,footprint.matrix)
  footprint.rotation.x=0
 }
 escorts.update(game,forceClear,reduced,low)
 const finalBoss=!forceClear&&(game.state==='combat'||game.state==='paused')
  ?game.enemies.find(e=>e.def.isBoss):undefined
 heraldry.update(finalBoss,game.campaign,reduced,low)
 invocation.update(finalBoss,game.campaign,reduced,low)
 walls.update(game,elapsed,forceClear,reduced,low)
 defence.update(game,forceClear,reduced,low)
 guardians.update(game,forceClear,reduced,low)
 contact.instanceMatrix.needsUpdate=true
}
const arrow=new PiercingLine()
type Contact={enemy:Enemy,point:T.Vector3,weak:boolean}
function trace(range:number,line?:PiercingLine):Contact|undefined{
 if(line){
  range=surface(game.campaign,ray.ray.origin,ray.ray.direction,range,game.beach)?.distance??range
  line.reset(range)
 }
 ray.far=range
 let nearest:Contact|undefined
 for(const hit of ray.intersectObjects(targets,true)){
  if(hit.object.userData.ornament)continue
  if(line&&hit.distance>line.limit)break
  let obj=hit.object
  while(obj.visible&&obj.parent&&obj.parent!==scene)obj=obj.parent
  if(!obj.visible)continue
  const enemy:Enemy=obj.userData.enemy
  if(!enemy.hp||enemy.hidden)continue
  const weak=enemy.weak&&hit.object.name==='weak'
  if(line)line.add(enemy,hit.point,hit.distance,weak)
  else{
   nearest={enemy,point:hit.point,weak}
   range=hit.distance
   break
  }
 }
 ray.far=line?.limit??range
 const guard=game.mountain?ranks?.trace(ray.ray,ray.far,line):reserves.trace(ray,ray.far,line)
 return line?line.hits[0]:guard??nearest
}
const mark=$('#hit'),cross=$('#cross')
const contactPoint=new T.Vector3()
let arrowInfo:{hits:number,total:number,kills:number}|undefined
function hitEffects({enemy,point}:Contact,index:number,critical:boolean){
 if(prefs.reduced)return
 effects.hit(enemy,point,index,critical)
 spirits.hit(enemy,point,critical,game.campaign)
 if(!enemy.hp)fall.begin(enemy)
 if(critical)salvo.critical(enemy)
}
function fireArrow(){
 const {contacts,total,kills}=game.pierce(arrow)
 const hits=contacts.length
 arrowInfo={hits,total,kills}
 const first=contacts[0]
 if(!first)return
 if(game.unified)landed(game.run,first.weak)
 for(const hit of contacts)hitEffects(hit,2,hit===first&&first.weak)
 if(!prefs.reduced&&hits>1&&!stillMotion.matches)effects.pierce(first.point,contacts[hits-1].point)
 sound.play(first.weak?'critical':'hit',panOf(first.enemy,yaw))
 const label=hits>1?'XUYÊN '+hits+(kills?' · HẠ '+kills:''):first.weak?'CHÍ MẠNG':''
 mark.innerHTML=(label?'<b>'+label+'</b>':'')+'−'+total
 mark.classList.toggle('critical',first.weak||hits>1)
 hitTime=0;hitDuration=hits>1?.94:first.weak?.74:.34
 contactPoint.copy(first.point)
}
let burstInfo:ReturnType<Game['detonate']>|undefined,coverage=0
const burstPoint=new T.Vector3()
function explodeShell(at:Blast,hit?:ReturnType<typeof trace>){
 const result=burstInfo=game.detonate(at,hit?.enemy,hit?.weak)
 if(game.unified&&result.hits)landed(game.run,!!hit?.weak&&result.direct>0)
 burstPoint.set(at.x,at.y+(at.lane==='sky'?1.3:.44),at.z)
 if(game.unified&&!prefs.reduced&&!stillMotion.matches)film.ignite(burstPoint,'blast')
 const critical=!!hit?.weak
 if(!prefs.reduced){
  if(!stillMotion.matches)cannon.burst(at,game.mountain,game.beach)
  if(game.unified&&hit&&!stillMotion.matches)walls.impact(hit.enemy,'cannon',1)
  if(hit)hitEffects(hit,1,critical)
  if(!hit||at.lane==='sea'||!hit.enemy.hp)effects.burst(burstPoint,at.lane==='sea')
 }
 sound.play(critical?'critical':result.hits?'hit':'blast',panOf(at,yaw),result.hits?.87:.73)
 if(!result.hits)return
 contactPoint.copy(hit?.point??burstPoint)
 const tally='Trúng '+result.hits+(result.kills?' · Hạ '+result.kills:'')
 mark.innerHTML=(result.hits>1?'<b>'+tally+'</b>':critical?'<b>CHÍ MẠNG</b>':'')+'−'+result.total
 mark.classList.toggle('critical',critical||result.hits>1)
 hitTime=0;hitDuration=result.hits>1?.94:.58
}
let hitTime=0,hitDuration=0
function intercept(distance:number,index:number){
 const damage=game.intercept(index)
 if(!damage)return
 const stopped=!game.breach.target
 ray.ray.at(distance,contactPoint)
 landed(game.run,false)
 sound.play(stopped?'critical':'hit')
 if(!prefs.reduced&&!stillMotion.matches)post.pulse(contactPoint,stopped?1.35:.65,.08)
 mark.textContent=stopped?'Đã chặn':'× '+damage
 mark.classList.toggle('critical',stopped)
 hitTime=0;hitDuration=stopped?.7:.34
}
function impact(hit:ReturnType<typeof trace>,index:number,rapid=false){
 if(!hit)return
 const before=game.mana
 const damage=game.hit(hit.enemy,index,hit.weak)
 if(!damage)return
 if(game.unified)landed(game.run,hit.weak)
 const activated=index===0&&!rapid&&game.rapidLeft>0
 if(activated)sound.play('ready',0,1.27)
 sound.play(hit.weak?'critical':'hit',panOf(hit.enemy,yaw))
 hitEffects(hit,index,hit.weak)
 if(hit.enemy.id==='naval_shell')mark.textContent='Đã phá Hỏa Châu'
 else if(activated)mark.innerHTML='<b>LIÊN XẠ</b>'+damage
 else if(hit.weak)mark.innerHTML='<b>CHÍ MẠNG</b>'+damage
 else if(rapid&&game.mana>=before+1)mark.innerHTML='× '+damage+'<b class="mana-return">+1 linh lực</b>'
 else mark.textContent='× '+damage
 mark.classList.toggle('critical',hit.weak||activated)
 hitTime=0;hitDuration=(hit.weak||activated)?.74:.34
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
 if(element.textContent!==displayed(value))element.textContent=value
}
function drawThreat(id:string,enemy:Enemy|undefined,arrow:string){
 const el=$(id)
 if(!enemy){if(el.textContent)el.textContent='';return}
 const label=game.abyss?enemy.def.name:game.heaven?(enemy.def.isBoss?'Phượng':enemy.def.name):
  game.grove&&enemy.def.lane==='land'?(enemy.def.isBoss?'Mộc Yêu':enemy.def.name):
  enemy.id==='naval_shell'?'Hỏa Châu':enemy.launch?'Đá':enemy.id==='bull_demon'?'Ngưu Ma':enemy.def.behavior==='siege_ram'||enemy.id==='catapult'?'Xe':enemy.def.isBoss?'Rồng':enemy.def.lane==='sky'?'Ưng':enemy.def.lane==='sea'?'Biển':enemy.field?(enemy.id==='cavalry'?'Kỵ thú':'Quái'):'Bộ'
 const direction=id==='#left'?arrow+' '+label:label+' '+arrow
 if(el.textContent!==displayed(direction))el.textContent=direction
 el.classList.toggle('sea',enemy.def.lane==='sea')
 el.classList.toggle('sky',enemy.def.lane==='sky')
 el.classList.toggle('urgent',enemy.critical)
}
const threatPriority=(e:Enemy)=>Number(e.critical&&!e.frozen)*4+Number(!!e.def.isBoss)*2+Number(e.def.lane==='sky')
function combat(dt:number){
 let left:Enemy|undefined,right:Enemy|undefined,vertical='',danger='',boss:Enemy|undefined,diver:Enemy|undefined
 let stone:Enemy|undefined,circle:Enemy|undefined,blade:Enemy|undefined
 let bladeCount=0
 let wardCount=0
 const front:Enemy[]=[]
 let raidThreat=''
 if(game.mountain||game.beach)for(const e of game.enemies){
  if(e.def.lane!=='land'||e.z<=-45||e.def.isBoss)continue
  if(e.climb!==undefined)raidThreat='Bích Trảo leo thành! · '+(e.x<0?'Bên trái':'Bên phải')
  else if(!raidThreat&&e.leap!==undefined)raidThreat='Quái nhảy vồ · '+(e.x<0?'Bên trái':'Bên phải')
  const range=e.x*e.x+e.z*e.z
  let n=0
  while(n<front.length&&front[n].x**2+front[n].z**2<=range)n++
  if(n>=3||!visible(e))continue
  front.splice(n,0,e)
  if(front.length>3)front.pop()
 }
 let count=0,nearSight=Infinity
 for(const e of game.enemies){
  if(e.hidden||e.reserve)continue
  // Include the back ranks even when their health markers are suppressed.
  // A small margin exposes targets just before the reticle lands on them.
  const onScreen=visible(e)
  if(game.unified&&onScreen&&(projected.x*camera.aspect)**2+projected.y**2<.01){
   const projection=camera.projectionMatrix.elements
   nearSight=Math.min(nearSight,projection[14]/(projected.z+projection[10]))
  }
  if(game.invasion&&e.id==='vanguard'&&!e.route&&!e.guardFor&&!front.includes(e))continue
  if(e.id==='abyss_ward')wardCount++
  else if(e.id==='sky_blade'){
   // When two volleys overlap, show only the number landing at this deadline.
   if(!blade||e.attack<blade.attack-1e-6){blade=e;bladeCount=1}
   else if(Math.abs(e.attack-blade.attack)<1e-6)bladeCount++
  }
  else if(e.launch){
   if(!stone||(!e.frozen&&stone.frozen)||(Boolean(e.frozen)===Boolean(stone.frozen)&&e.attack<stone.attack))stone=e
  }
  else if(e.def.isBoss||e.miniBoss&&!boss)boss=e
  else if(e.id==='sword_circle'&&e.critical){
   if(!circle||e.attack<circle.attack)circle=e
  }
  else if(e.critical&&!e.frozen){
   if(e.def.lane==='sky'){
    if(!diver||e.attack<diver.attack)diver=e
   }else if(e.id==='catapult')danger='Xe bắn đá đang lên dây!'
   else if(e.id==='bull_demon')danger='Ngưu Ma vung chùy! Bắn lõi vàng'
   else if(e.landing)danger='Địch đổ bộ · Bắn chìm thuyền!'
   else if(game.beach&&e.id==='light_warship')danger='Chiến thuyền bên '+(e.x<0?'trái':'phải')+' sắp bắn!'
   else if(!danger&&e.id!=='cavalry')danger='⚠ '+e.def.name+' sắp tấn công'
  }
  if(onScreen){
   if(e.def.isBoss)continue
   const ground=(game.mountain||game.beach)&&e.def.lane==='land'
   if(game.beach&&e.def.lane==='sea'&&!e.frozen&&e.hp===e.maxHp&&!e.miniBoss)continue
   if(e.beach&&!e.critical&&!e.frozen&&e.hp===e.maxHp)continue
   if(ground&&!front.includes(e)&&e.tactic!=='captain'&&!e.guardFor&&!(e.hp<e.maxHp&&['catapult','bull_demon','siege_ram'].includes(e.id)))continue
   if(e.launch)continue
   // The prison itself marks frozen units. Keep the fallback glyph when FX are off.
   if(!ground&&game.frost&&e.frozen&&!prefs.reduced&&!stillMotion.matches)continue
   if(e.id==='dread_guard'&&!e.critical&&!e.frozen&&e.hp===e.maxHp)continue
   // Low flyers often pass directly beneath the exposed centre of a sword seal.
   if(e.id==='cloud_fox'&&!e.critical&&!e.frozen)continue
   const label=markers[count++]??hud.appendChild(document.createElement('span'))
   if(count>markers.length)markers.push(label)
   const height=creature(e)==='crawler'?(e.id==='vanguard'?1.82:2.18):e.id==='bull_demon'?11.4:e.id==='catapult'?7.5:e.id==='siege_ram'?5.8:e.def.lane==='sky'?5:e.id==='transport_ship'?9.3:e.id==='light_warship'?10.6:e.def.lane==='sea'?6:e.id==='cavalry'?(e.field?4.7:3.7):2.85
   const marker=e.id==='abyss_ward'?4:e.id==='dread_guard'?4.1:e.id==='dread_rider'?5.1:
    e.id==='cloud_fox'?-1.55:e.id==='sword_circle'?7.46:game.grove&&e.def.lane==='land'?(e.id==='venom_bloom'?5.8:e.id==='shade'?4.3:3.7):height
   projected.set(e.x,e.y+marker,e.z).project(camera)
   label.className=ground?'marker enemy-hp'+(front[0]===e?' nearest':''):e.def.lane==='sky'?'marker air':'marker'
   label.hidden=false
   label.style.left='clamp(9px,'+(projected.x+1)*50+'%,100% - 9px)'
   label.style.top=(1-projected.y)*50+'%'
   if(ground){
    label.textContent=''
    label.style.setProperty('--hp',100*e.hp/e.maxHp+'%')
    label.style.setProperty('--bar',e.frozen?'#54defe':'#ef3923')
    continue
   }
   label.style.color=e.frozen?'#82ffff':e.critical?'#ff6351':'#ffd679'
   const symbol=e.frozen?'❄':e.critical?'!':e.def.lane==='sky'?'◆':'▾'
   if(label.textContent!==symbol)label.textContent=symbol
  }else{
   // A later unit in the same lane must not mask an imminent attack.
   const behind=projected.z>1
   if(behind?projected.x<0:projected.x>1){
    if(!right||threatPriority(e)>threatPriority(right))right=e
   }else if(!left||threatPriority(e)>threatPriority(left)){
    left=e;vertical=behind||projected.x< -1?'':projected.y>0?'▲':'▼'
   }
  }
 }
 for(;count<markers.length;count++)markers[count].hidden=true
 const i=game.weapon,w=weapons[i]
 ray.setFromCamera(center,camera)
 const piercing=i===2&&zoom&&game.assault
 if(!piercing&&arrow.hits.length)arrow.reset(0)
 if(i!==2)arrowInfo=undefined
 let h=trace(w.range,piercing?arrow:undefined)
 const near=game.breach.trace(ray.ray,h?camera.position.distanceTo(h.point):w.range)
 if(near!==undefined){h=undefined;arrow.reset(0)}
 const screen=post.depth.uScreen.value
 sight.set(screen.x,screen.y,near??(h?camera.position.distanceTo(h.point):isFinite(nearSight)?nearSight:0))
 const aligned=arrow.hits.length
 cross.classList.toggle('dragon',piercing)
 cross.classList.toggle('aligned',aligned>1)
 const artillery=i===1&&game.assault
 const plan=artillery&&near===undefined?fuse(game.campaign,camera.position,ray.ray.direction,w.range,game.enemies,h,game.beach):undefined
 if(plan&&h&&plan.distance<camera.position.distanceTo(h.point)-.001)h=undefined
 coverage=0
 if(plan)for(const e of game.enemies)if(e===h?.enemy||fraction(plan,e))coverage++
 cannon.aim(plan,game.mountain,coverage,game.beach)
 cross.classList.toggle('weak',near!==undefined||!!h?.weak)
 const rapid=i===0&&game.assault&&game.rapidLeft>0
 if((firing||tap)&&game.fire(firing&&!tap)){
  const dir=ray.ray.direction
  game.invasion?.evade(game.enemies,dir.x,dir.y,dir.z)
  sound.play(i===1?'blast':i===2?'bow':'bolt',0,(rapid?1.18:1)+(game.ammo%3-1)*.035)
  if(i===1)roll.kick(.83)
  if(game.reloadLeft)sound.play('load')
  effects.muzzle(guns[i],i,muzzle)
  if(game.unified&&!prefs.reduced&&!stillMotion.matches){
   if(i===0||i===1||i===2)film.ignite(muzzle,i)
   weaponFx.fire(muzzle,i===1?ray.ray.at(5,endPoint):h?.point??ray.ray.at(near??w.range,endPoint),i,rapid)
  }
  if(i===1){
   const p=shots.find(p=>!p.left)!
   p.fuse=plan
   p.left=plan?.distance??w.range;p.ball.visible=true;p.position.copy(camera.position);p.dir.copy(ray.ray.direction)
   p.ball.position.copy(muzzle)
   if(!prefs.reduced)effects.fire(muzzle,ray.ray.at(5,endPoint),1)
  }else {
   if(!prefs.reduced)effects.fire(muzzle,h?.point??ray.ray.at(near??w.range,endPoint),i,rapid&&!stillMotion.matches)
   if(near!==undefined)intercept(near,i)
   else if(piercing)fireArrow()
   else impact(h,i,rapid)
  }
 }
 tap=false
 for(const p of shots)if(p.left&&dt>0){
  const step=Math.min(shellSpeed*dt,p.left)
  ray.set(p.position,p.dir)
  const hit=trace(step+(game.assault?.001:.1))
  const breach=game.breach.trace(ray.ray,hit?p.position.distanceTo(hit.point):step)
  if(breach!==undefined){
   intercept(breach,1)
   p.left=0
  }else if(hit){
   if(game.assault&&!hit.enemy.launch)explodeShell(centre(hit.enemy),hit)
   else impact(hit,1)
   p.left=0
  }
  else {
   const y=p.position.y
   p.position.addScaledVector(p.dir,step);p.left-=step
   if(p.fuse&&!p.left)explodeShell(p.fuse)
   else if(!p.fuse&&!prefs.reduced&&y>0&&p.position.y<=0){
    ray.ray.at(-y/p.dir.y,endPoint)
    if(game.beach?endPoint.z<=-shoreDepth:game.campaign==='coast'&&Math.abs(endPoint.x-.4*endPoint.z)>5&&endPoint.z> -85)effects.splash(endPoint)
   }
   if(p.left<=(p.fuse?.distance??weapons[1].range)-1.2){
    if(!prefs.reduced)effects.trail(p.ball.position,p.position)
    p.ball.position.copy(p.position)
   }
  }
  p.ball.visible=p.left>0
 }
 const target=h?.enemy
 const field=game.meteor,storm=game.storm,frost=game.frost
 $('#target').classList.toggle('frost',!!frost&&!storm&&!game.rain&&!field)
 $('#target').classList.toggle('air',storm?storm.nodes[0].air:game.rain?game.heaven:field?field.at.lane==='sky':target?.def.lane==='sky'||plan?.lane==='sky')
 $('#target').classList.toggle('storm',!!storm)
 $('#target').classList.toggle('rain',!!game.rain&&!storm)
 $('#target').classList.toggle('fire-zone',!!field&&!game.rain&&!storm)
 const distant=game.assault&&!i&&!h&&!game.enemies.some(e=>!e.hidden&&Math.hypot(e.x,e.z)<w.range)
 const hint=game.beach&&game.musterLeft&&!target?'Ngắm thuyền vận binh để chặn đổ bộ':
  (game.musterLeft&&!i)||distant?'Ngoài tầm nỏ · Đổi sang pháo hoặc cung':''
 const tactical=!target?.hp?'':target.elite?
  eliteArts[target.elite.art][0]+' · '+target.hp+'/'+target.maxHp+(target.elite.healIn?' · Hồi sau '+Math.ceil(target.elite.healIn)+'s':''):
  target.landing?
  cargoLabel(target.landing)+' · '+target.hp+'/'+target.maxHp:
  target.warband?target.def.name+(target.warband.protected?' · Giáp trận':'')+' · '+target.hp+'/'+target.maxHp:
  target.reserve?target.def.name+' · Tiếp viện · '+target.hp+'/'+target.maxHp:
  target.tactic==='captain'?'Hạ Kỵ Tướng để làm chậm quân địch':
  target.guards?'Hạ Thiết Vệ ×'+target.guards+' để phá giáp xe':target.guardFor?'Thiết Vệ · '+target.hp+'/'+target.maxHp:''
 const preview=plan&&(coverage>1||!target)?(plan.lane==='sky'?'Nổ trên không':'Vùng nổ')+' · '+(coverage?coverage+' mục tiêu':Math.round(plan.distance)+' m'):''
 const order=tactical&&!target?.reserve?tactical:''
 const bowPreview=aligned<2?'':game.reloadLeft?'Phát tiếp theo · '+aligned+' mục tiêu':
  order?'Xuyên '+aligned+' · '+order:'Long Tiễn · Xuyên '+aligned+' mục tiêu'
 const bowHint=piercing?'Long Tiễn · Ngắm dọc hàng địch':i===2&&game.assault&&!target?zoomHint+' để bắn xuyên hàng':''
 const detail=!target||!target.hp||target.def.isBoss||front.includes(target)||target.id==='vanguard'||target.launch?
  bowHint:target.def.name+' · '+target.hp+'/'+target.maxHp+(h?.weak?' ✧':'')
 const rain=game.rain
 const tally=rain?(rain.wave?'Vạn Kiếm '+rain.wave+'/'+rainTimes.length+' · Trúng '+rain.hits+' · Hạ '+rain.kills:
  'Đã khóa '+rain.ids.length+' mục tiêu'):''
 const remaining=field?Math.max(0,impactAt+fireSeconds-field.age):0
 const fireTip=field?field.pulse===0?'Thiên Hỏa · Đã khóa vùng':
  'Thiên Hỏa'+(remaining?' '+(Math.ceil(remaining*10-1e-8)/10).toFixed(1)+'s':'')+' · Trúng '+field.hits+' · Hạ '+field.kills:''
 const stormTip=storm?(storm.pulse?'Thiên Lôi · Trúng '+storm.hits+'/'+storm.ids.length+' · Hạ '+storm.kills:
  'Thiên Lôi · Khóa '+storm.ids.length+' mục tiêu'):''
 const frozenTip=frost?'Đóng băng '+(frost.locked-frost.broken)+' · '+(Math.ceil((frostDuration-frost.age)*10-1e-8)/10).toFixed(1)+'s'+
  (frost.broken?' · Vỡ '+frost.broken:''):''
 const intercepted=game.intercepted
 const stopped=intercepted?'Đã chặn '+intercepted+' lính đổ bộ':''
 const chain=game.unified?game.elements.text(game.run.seconds,target??boss):''
 const resonance=!!chain&&game.elements.until>game.run.seconds
 $('#target').classList.toggle('resonance',resonance&&!stopped)
 const close=near!==undefined&&game.breach.target
 write('#target',close?'Lõi đột kích · '+close.hp+'/'+close.maxHp:
  stopped||(resonance?chain:'')||stormTip||tally||fireTip||chain||frozenTip||bowPreview||order||preview||tactical||hint||detail)
 const notice=fall.snapshot||boss&&(boss.critical||boss.age<2||boss.phase===2)?'':game.message
 drawThreat('#left',left,vertical||'◀');drawThreat('#right',right,'▶')
 const warning=stone?.id==='naval_shell'?(stone.frozen?'Hỏa Châu bị đóng băng':
  'Bắn vỡ Hỏa Châu · '+(Math.ceil(stone.attack*10-1e-8)/10).toFixed(1).replace('.',',')+' s'):
  stone?(stone.frozen?'Đá lửa bị đóng băng':'Bắn vỡ đá lửa! · '+Math.ceil(stone.attack)+'s'):diver?'⚠ '+diver.def.name+' bổ nhào · '+Math.ceil(diver.attack)+'s':''
 const muster=game.musterLeft?(game.beach?'Hạm đội':'Địch')+' tập kết · '+Math.max(1,Math.ceil(game.musterLeft-1e-9))+' giây nữa tiến công':''
 hud.classList.toggle('poisoned',game.poisoned)
 hud.classList.toggle('fleet',game.beach&&game.musterLeft>0)
 hud.classList.toggle('beach',game.beach)
 const swords=blade?(blade.frozen?'Phi kiếm đóng băng':'Bắn hạ phi kiếm')+' ×'+bladeCount+' · '+Math.ceil(blade.attack-1e-9)+' s':
  circle?'Phá kiếm trận · Bắn lõi vàng · '+Math.ceil(circle.attack-1e-9)+' s':''
 const wards=wardCount?'Phá Ma Ấn trên không ×'+wardCount+' để gỡ giáp':''
 const breach=game.breach.warning
 const severe=game.breach.target&&game.challenge.intensity==='veteran'&&!game.beach&&!game.mountain
 write('#alert',muster||(severe?'⚠ '+breach:breach)||swords||game.groveWarning||raidThreat||game.invasion?.warning||warning||game.warband.warning||wards||(notice&&notice!=='Đợt '+game.wave?notice:danger))
 drawHud(game,zoom,prefs.reduced)
 drawCommand(game,guardians.marker)
 const focus=game.command.focus(game)
 lockMark.hidden=!focus||!visible(focus)
 if(!lockMark.hidden){
  lockMark.style.left=(projected.x+1)*50+'%'
  lockMark.style.top=(1-projected.y)*50+'%'
 }
}
function beginEnding(lost:boolean){
 if(game.unified&&!preview)defeats.set(trialKey(),lost?(defeats.get(trialKey())??0)+1:0)
 if(!lost&&game.unified&&!preview){
  try{personalBest=keepBest(game)}
  catch{warning='Không thể lưu thành tích trên thiết bị này.'}
 }
 releaseBattleInput()
 last=game.state
 hud.hidden=main.hidden=true
 if(document.pointerLockElement)document.exitPointerLock()
 guns.forEach(g=>g.visible=false)
 for(const p of shots){p.left=0;p.ball.visible=false}
 fall.update(0,true)
 sync(!lost)
 if(lost)walls.update(game,0,true,true,true)
 daylight.update(game,true,true,true)
 landmarks.update(game.campaign,0,false,true,true)
 breeze.update(game.campaign,0,false,true,0)
 weaponFx.update(0,true,true)
 film.clear()
 environment.surfaceLight.value.set(0,0,0,0)
 cannon.update(0,true)
 drawBoss(undefined,false)
 ambientFX([],true)
 tsunami.update(undefined,0,true)
 aura.update(undefined,undefined,0,true)
 effects.update(0,true)
 spirits.update(0,true,game.enemies,models,game.campaign)
 salvo.update(0,true)
 rainFx.update(undefined)
 iceFx.update(0,undefined,game.enemies,camera,false,true)
 post.update(0,true)
 post.root.visible=false
 feedback(0,true)
 weather.flare=weather.rage=weather.storm=0
 sound.scene(game.state,game.wave,false)
 sound.play(lost?'loss':'win')
 tour.begin(game.campaign,game.wrecks,game.beach,prefs.quality===0||matchMedia('(pointer:coarse)').matches,lost,game.kills,game.wave,game.bossSlain)
}
let previous=performance.now(),time=0,captureFrozen=false
if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_TEST_HOOKS__:{
 setPausedForScreenshot(value:boolean){captureFrozen=value},
 p42View(view:{yaw?:number,pitch?:number,zoom?:boolean,level?:number,kind?:typeof game.command.towerType,hp?:number}={}){
  if(!captureFrozen||!game.unified)return
  yaw=T.MathUtils.clamp(view.yaw??yaw,cfg.yawMin,cfg.yawMax)
  pitch=T.MathUtils.clamp(view.pitch??pitch,game.beach?-68:game.invasion?-36:cfg.pitchMin,cfg.pitchMax)
  zoom=view.zoom??zoom
  if(view.level!==undefined)game.garrison.tower=view.level
  if(view.kind){
   game.command.towerType=view.kind
   const first=game.garrison.sites[0]
   if(first?.kind==='tower')first.art=view.kind
  }
  if(view.hp!==undefined)game.hp=Math.ceil(game.maxHp*view.hp)
  stepFrame(0)
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const posts=scene.getObjectByName('watchtowers')!.children.filter(node=>node instanceof T.Group).map(node=>{
   const rig=node.children[0].children.find(child=>child.name.startsWith('spirit-'))
   const muzzle=(rig?.getObjectByName('tower-muzzle')??node.getObjectByName('muzzle'))!.getWorldPosition(new T.Vector3())
   const visible=frustum.intersectsBox(new T.Box3().setFromObject(node,true))
   return {visible,floor:node.position.toArray(),muzzle:muzzle.toArray(),ndc:node.position.clone().project(camera).toArray()}
  })
  const effects:Record<string,number>={}
  for(const group of [scene,post.root])group.traverse(o=>{
   if(o instanceof T.InstancedMesh&&/^(shot-|casting-|plinth-sigils)/.test(o.name))effects[o.name]=o.count
  })
  return {posts,yaw,pitch,zoom,stage:walls.stage,masonry:walls.masonry,sight:sight.z,effects,seconds:game.run.seconds,
   shots:game.garrison.volleys.map(({age,x,y,z,tower,side,art,site})=>({age,x,y,z,tower,side,art,site}))}
 },
 // Stress fixture for the last campaign round, never included in the build.
 // Keep the gate alive while seeding a crowd. Combat after entry is live.
 async p41Boss(zone:Campaign){
  if(!captureFrozen||!isCampaign(zone))return
  if(tour.active){tour.reset();post.root.visible=true}
  await prepare(zone)
  zoom=firing=tap=settings=false
  game.startCampaign(zone,41,'calamity')
  game.wave=10
  game.kills=campaigns[zone].totals[9]
  game.garrison.tower=2;game.garrison.ward=1
  show();stepFrame(0)
  game.next(troopLimit())
  for(let i=0;i<108;i++){
   game.hp=game.maxHp
   game.update(1)
   const e=game.enemies.find(v=>v.def.isBoss)
   if(e&&!e.arrival)break
  }
  const boss=game.enemies.find(e=>e.def.isBoss)
  if(!boss||game.state!=='combat'||!game.battle?.bossReady)throw Error('Missing boss '+zone)
  boss.hp=Math.ceil(boss.maxHp*.32)
  game.update(1.23)
  game.mana=game.maxMana;game.ultimate=100;game.hp=game.maxHp
  const v=new T.Vector3(boss.x,boss.y+aimHeight(boss),boss.z).sub(camera.position).normalize()
  pitch=T.MathUtils.radToDeg(Math.asin(v.y))
  yaw=T.MathUtils.radToDeg(Math.atan2(-v.x,-v.z))
  show();stepFrame(0)
  return {uid:boss.uid,id:boss.id,hp:boss.hp,age:game.battle.elapsed}
 },
 p41Sink(){
  if(!captureFrozen||!game.beach||game.state!=='combat')return
  const ships=['light_warship','transport_ship'].map(id=>{
   const e=game.enemies.find(v=>v.id===id&&!v.reserve&&models.has(v.uid))!
   const uid=e.uid,hull=models.get(uid)!,batched=!hull.parent
   for(let i=0;e.uid===uid&&e.hp>0&&i<40;i++)game.hit(e,2,true)
   return {uid,hull,batched}
  })
  const snapshot=()=>ships.map(({uid,hull,batched})=>({uid,batched,alive:models.has(uid),
   visible:hull.visible&&hull.parent===scene,y:hull.position.y,bank:hull.rotation.z}))
  const start=snapshot()
  const advance=(frames:number)=>{for(let i=0;i<frames;i++)stepFrame(1/30)}
  advance(30)
  const sinking=snapshot()
  advance(42)
  return {start,sinking,end:snapshot()}
 },
 // Step the simulation between P34 captures without rendering intermediate
 // frames. Use the regular clock, troop stream and checkpoint path.
 p34Advance(seconds:number){
  if(!captureFrozen||!game.battle||!(seconds>0&&seconds<=120))return
  game.update(seconds)
  stepFrame(0)
  return {wave:game.wave,round:game.battle.round,state:game.state,elapsed:game.battle.elapsed,rest:game.battle.rest}
 },
 async p31Scene(zone:Campaign,wave:number,seed:number,mode='normal'){
  if(!captureFrozen||!isCampaign(zone)||wave<2||wave>10)return
  if(tour.active){tour.reset();post.root.visible=true}
  await prepare(zone)
  zoom=firing=tap=settings=false
  game.startPass(zone,seed,isTrial(mode)?mode:'normal')
  game.wave=wave
  game.kills=campaigns[zone].totals[wave-1]+Math.ceil(game.waveTarget*.4)
  show();stepFrame(0)
  game.next(troopLimit())
  game.run.seconds=wave*18
  yaw=0;pitch=game.beach?-20:game.heaven?10:game.mountain?0:-5
  show();stepFrame(.04)
  return game.director.active
 },
 p31Feed(count:number){
  if(!captureFrozen||!game.mountain||!game.director.hostUid)return
  for(let i=0;i<count;i++){
   const crawler=game.enemies.find(e=>e.id==='vanguard'&&!e.guardFor)
   if(!crawler)break
   game.hit(crawler,2,true)
  }
  stepFrame(.02)
 },
 drawGroups(byPart=false){
  const volumes=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const buckets:Record<string,{tris:number,hidden:number,calls:number}>={}
  const groups=new Map<T.BufferGeometry,string>()
  for(const model of models.values())model.traverse(n=>{
   if(n instanceof T.Mesh)groups.set(n.geometry,model.name)
  })
  const sphere=new T.Sphere(),matrix=new T.Matrix4()
  scene.traverseVisible(node=>{
   if(!(node instanceof T.Mesh)||node.frustumCulled&&!volumes.intersectsObject(node))return
   const g=node.geometry
   const group=groups.get(g)??(node.name||'static')
   const unit=byPart?group+' · '+node.name+' '+g.type+' '+g.id:group
   const b=buckets[unit]??={tris:0,hidden:0,calls:0}
   const n=Math.min(g.drawRange.count,(g.index?.count??g.attributes.position.count)-g.drawRange.start)/3
   const count=node instanceof T.InstancedMesh?node.count:1
   if(!count)return
   b.calls++;b.tris+=n*count
   if(node instanceof T.InstancedMesh){
    if(!g.boundingSphere)g.computeBoundingSphere()
    for(let i=0;i<count;i++){
     node.getMatrixAt(i,matrix)
     sphere.copy(g.boundingSphere!).applyMatrix4(matrix.premultiply(node.matrixWorld))
     if(!volumes.intersectsSphere(sphere))b.hidden+=n
    }
   }
  })
  return buckets
 },
 async p24Scene({zone,wave,seconds,age,aimAt=false,camp=false,trial=false}:{zone:Campaign,wave:number,seconds:number,age:number,aimAt?:boolean,camp?:boolean,trial?:boolean}){
  if(!captureFrozen||!isCampaign(zone))return
  if(tour.active){tour.reset();post.root.visible=true}
  await prepare(zone)
  zoom=firing=tap=settings=false
  if(trial)game.startCampaign(zone,39)
  else game.startPass(zone)
  game.wave=wave
  game.kills=trial?200:campaigns[zone].totals[camp?wave:wave-1]
  show();stepFrame(0)
  if(camp){
   game.state='intermission'
   show()
   return
  }
  if(wave>=4)game.garrison.tower=1
  if(wave>=7)game.garrison.ward=1
  game.next(troopLimit())
  game.update(age)
  if(!trial)game.run.seconds=seconds
  yaw=0;pitch=game.beach?-28:game.heaven?9:-6
  const t=game.breach.target
  if(aimAt&&t){
   const v=new T.Vector3(t.x,t.y,t.z).sub(camera.position).normalize()
   pitch=T.MathUtils.radToDeg(Math.asin(v.y))
   yaw=T.MathUtils.radToDeg(Math.atan2(-v.x,-v.z))
  }
  show();stepFrame(0)
 },
 async p22Scene({zone,form,integrity,entry=9,seed,ritual=.94}:{zone:Campaign,form:number,integrity:number,entry?:number,seed?:number,ritual?:number}){
  if(!captureFrozen||!isCampaign(zone))return
  if(tour.active){tour.reset();post.root.visible=true}
  await prepare(zone)
  zoom=firing=tap=settings=false
  game.startPass(zone,seed)
  game.wave=form?10:4
  game.kills=campaigns[zone].totals[game.wave-1]
  show();stepFrame(0)
  game.next(troopLimit())
  game.update(form?entry:zone==='coast'?16:12)
  const boss=game.enemies.find(e=>e.def.isBoss)
  if(boss&&form>1){
   boss.hp=Math.round(boss.maxHp*(form===2?.64:.32))
   game.update(ritual)
  }
  game.hp=Math.round(game.maxHp*integrity)
  const focus=boss??game.enemies.find(e=>e.warband?.role==='chief')
  yaw=0;pitch=game.beach?-10:game.heaven?7:-5
  if(focus){
   const v=new T.Vector3(focus.x,focus.y+aimHeight(focus),focus.z).sub(camera.position).normalize()
   pitch=T.MathUtils.radToDeg(Math.asin(v.y))
   yaw=T.MathUtils.radToDeg(Math.atan2(-v.x,-v.z))
  }
  show();stepFrame(0)
  return zone
 },
 // Deliver one normal crossbow hit to the current boss. Counter thresholds,
 // damage, break events and cooldowns remain owned by the simulation.
 p58Hit(){
  if(!captureFrozen||game.state!=='combat')return
  const target=game.enemies.find(e=>e.def.isBoss)
  if(target&&target.awakening?.left){
   game.hit(target,0,false)
   stepFrame(0)
  }
 },
 // Exercise real damage, card offers, camps and victory in an isolated browser
 // profile. Only accelerate attacks, never assign a wave or a kill count.
 passObjective(goal:'wave'|'boss'|'defeat'){
  if(!captureFrozen||!game.unified||game.state!=='combat')return
  const wave=game.wave
  for(let i=0;i<600&&game.state==='combat'&&game.wave===wave;i++){
   if(goal==='defeat'){game.update(1);continue}
   const enemy=game.enemies.find(e=>goal==='boss'?e.def.isBoss:
    game.mountain?e.id==='vanguard'&&!e.guardFor:!e.hidden&&!e.def.isBoss&&!e.miniBoss&&countsForVictory(e))
   if(enemy)game.hit(enemy,2,true)
   else game.update(1)
  }
  stepFrame(0)
 },
 advanceForScreenshot(seconds:number){
  if(!captureFrozen||!(seconds>0&&seconds<=5))return
  while(seconds>1e-9){
   const delta=Math.min(1/30,seconds)
   if(commanding||galleryId)shrine.render(delta,prefs.reduced||stillMotion.matches,prefs.quality===0)
   else stepFrame(delta)
   seconds-=delta
  }
 },
 // Focus a live formation member without changing its path, HP or cooldowns.
 focusEnemy(kind:string){
  if(!captureFrozen||game.state!=='combat')return
  const candidates=game.enemies.filter(e=>!e.hidden&&!e.reserve&&e.z< -6&&
   (kind==='shore'?e.beach&&e.id==='infantry'&&e.z> -30:creature(e)===kind))
  const target=candidates.sort((a,b)=>b.z-a.z+.35*(Math.abs(a.x)-Math.abs(b.x)))[0]
  if(!target)return
  const v=new T.Vector3(target.x,target.y+aimHeight(target),target.z).sub(camera.position).normalize()
  pitch=T.MathUtils.radToDeg(Math.asin(v.y))
  yaw=T.MathUtils.radToDeg(Math.atan2(-v.x,-v.z))
  zoom=true
  stepFrame(0)
  return {uid:target.uid,id:target.id,hp:target.hp,z:target.z}
 },
 async setState(state:string){
  // Inspector scenes can bypass the menu or follow a different region.
  async function enter(campaign:Campaign,assault=false){
   await prepare(campaign)
   game.start(campaign,assault)
  }
  if(tour.active){tour.reset();post.root.visible=true}
  if(state==='p45-overview'||state==='p45-upgrade'||state==='p45-west'){
   const frozen=captureFrozen
   captureFrozen=true
   try{
    await this.p24Scene({zone:'coast',wave:6,seconds:5,age:5,trial:true,camp:true})
    game.garrison.build(game,'tower',0)
    game.garrison.build(game,'ward',3)
    if(state==='p45-west'){
     game.garrison.build(game,'tower',1)
     game.garrison.build(game,'tower',0)
     game.command.attune(game,'ice',0)
     game.command.attune(game,'flame',1)
     game.next(troopLimit())
     game.update(6)
     show()
     this.p42View({yaw:80,pitch:-17})
    }else{
     workshop.handle('construct',game,()=>{})
     if(state==='p45-upgrade')workshop.plan.select(game,0)
     show()
    }
   }finally{captureFrozen=frozen}
   return {state}
  }
  if(state==='p30-mountain'||state==='p30-coast'||state==='p29-mountain'||state==='p29-coast'){
   const frozen=captureFrozen
   captureFrozen=true
   try{
    const coast=state.endsWith('-coast')
    const age=state.startsWith('p30-')?(coast?18:19):(coast?13:16)
    await this.p24Scene({zone:coast?'coast':'mountain',wave:1,seconds:9,age})
   }finally{captureFrozen=frozen}
   return {state}
  }
  const incursionState=state.match(/^p17-(ranks|gate|swarm|guards|banner|jump|wall|scars|boss|defeat|raid)$/)
  if(incursionState){
   const name=incursionState[1]
   zoom=firing=tap=settings=false
   await enter('mountain',true)
   show();stepFrame(0)
   game.next(troopLimit())
   const age:Record<string,number>={ranks:3.1,gate:8.13,swarm:10.3,guards:10.9,banner:11,jump:13.45,wall:15.2,scars:18,boss:12,defeat:180,raid:5.72}
   game.update(age[name])
   time=age[name]
   pitch=name==='ranks'?-1:name==='wall'?-14:name==='scars'?-12:-5
   yaw=['gate','raid'].includes(name)?-13:name==='jump'?-23:name==='wall'?-25:0
   if(name==='scars'||name==='boss'){
    for(const e of [...game.enemies]){
     if(e.id!=='vanguard'||e.guardFor||e.route||e.z< -55)continue
     if(name==='scars'&&e.track%3!==0)continue
     game.hit(e,name==='scars'?1:0,false)
     if(game.kills>=(name==='boss'?60:36))break
    }
    game.update(name==='boss'?10:.78)
   }
   const goal=name==='guards'?game.enemies.find(e=>e.guardFor):name==='banner'?game.invasion?.command:undefined
   if(goal){
    const aim=new T.Vector3(goal.x,goal.y+aimHeight(goal),goal.z).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
   }
   show();stepFrame(0)
   return {state}
  }
  const spell=state.match(/^(fire|storm|frost)-(\w+)$/)
  if(spell&&isCampaign(spell[2])){
   zoom=firing=tap=settings=false
   await enter(spell[2],true)
   show();stepFrame(0)
   game.next(troopLimit())
   const age=game.mountain?10.6:game.heaven?8.8:13
   game.update(age);time=age
   const lane=game.campaign==='coast'?'sea':game.heaven?'sky':'land'
   const group=game.enemies.filter(e=>!e.hidden&&!e.launch&&e.def.lane===lane)
   const distance=(e:Enemy)=>Math.abs(e.z+46)+Math.abs(e.x)*.46
   const target=group.reduce((a,b)=>distance(a)<distance(b)?a:b)
   const d=new T.Vector3(target.x,target.y+aimHeight(target),target.z).sub(camera.position).normalize()
   yaw=Math.atan2(-d.x,-d.z)*180/Math.PI;pitch=Math.asin(d.y)*180/Math.PI
   show();stepFrame(0)
   return {state}
  }
  const rainState=state.match(/^rain-(\w+)$/)
  if(rainState&&isCampaign(rainState[1])){
   zoom=firing=tap=settings=false
   await enter(rainState[1],true)
   show();stepFrame(0)
   game.next(troopLimit())
   const age=game.mountain?10.3:game.heaven?8.5:12
   game.update(age);time=age
   yaw=0;pitch=game.heaven?11:game.mountain?-3:-4
   show();stepFrame(0)
   return {state}
  }
  const archery=state.match(/^(pierce|repeater)-(\w+)$/)
  if(archery&&isCampaign(archery[2])){
   zoom=firing=tap=settings=false
   await enter(archery[2],true)
   show();stepFrame(0)
   game.switchWeapon(archery[1]==='pierce'?2:0)
   game.next(troopLimit())
   const age=game.mountain?10.3:game.heaven?8:game.campaign==='coast'?12:10
   game.update(age);time=age
   show();stepFrame(0)
   // Pick a sightline through the actual moving formation for the capture.
   // No changes to enemy placement, health or hit volumes.
   const group=game.enemies.filter(e=>!e.hidden&&!e.launch&&e.z< -23&&e.z> -125&&
    (game.campaign==='coast'?e.id.endsWith('ship'):game.heaven?e.id==='cloud_fox':e.def.lane==='land'))
   group.sort((a,b)=>Math.abs(a.x)+Math.abs(a.z+57)-Math.abs(b.x)-Math.abs(b.z+57))
   const aim=new T.Vector3()
   let best=0
   for(const e of group.slice(0,32)){
    const height=e.def.lane==='sea'?4:game.heaven?2:aimHeight(e)
    aim.set(e.x,e.y+height,e.z).sub(camera.position).normalize()
    ray.set(camera.position,aim)
    trace(weapons[game.weapon].range,arrow)
    if(arrow.hits.length<=best)continue
    best=arrow.hits.length
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    if(best===arrowLimit)break
   }
   stepFrame(0)
   return {state}
  }
  const artillery=state.match(/^cannon-(\w+)(-ground)?$/)
  if(artillery&&isCampaign(artillery[1])){
   zoom=firing=tap=settings=false
   await enter(artillery[1],true)
   show();stepFrame(0)
   game.switchWeapon(1)
   game.next(troopLimit())
   const age=game.heaven?8.8:game.mountain?12.9:game.grove?13:game.abyss?14:12
   game.update(age);time=age
   const group=game.enemies.filter(e=>!e.hidden&&!e.launch&&e.z>=-72&&
    (game.campaign==='coast'?e.id.endsWith('ship'):game.heaven?e.id==='cloud_fox':e.def.lane==='land'))
   const score=(a:Enemy)=>{
    const pos=centre(a)
    return group.reduce((n,b)=>n+fraction(pos,b),0)-Math.abs(a.x)*.03+a.z*.012
   }
   const focus=group.reduce((best,e)=>score(e)>score(best)?e:best)
   const point=artillery[2]?new T.Vector3(0,1,-18):new T.Vector3(focus.x,focus.y+(game.campaign==='coast'?3:aimHeight(focus)),focus.z)
   const aim=point.sub(camera.position).normalize()
   yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
   pitch=Math.asin(aim.y)*180/Math.PI
   show();stepFrame(0)
   return {state}
  }
  const assault=state.match(/^(rush|last|finish|reserve)-(\w+)$/)
  if(assault&&isCampaign(assault[2])){
   zoom=firing=tap=settings=false
   await enter(assault[2],true)
   show();stepFrame(0)
   game.next()
   const snipe=assault[1]==='reserve'
   game.update(snipe?3.4:game.mountain?14:game.heaven?6.8:9)
   yaw=game.campaign==='coast'?3:0
   pitch=game.heaven?11:game.mountain?-10:-6
   if(snipe){
    const target=game.enemies.find(e=>e.reserve?.file===(game.heaven?4:game.grove?6:game.abyss?8:0))
    if(!target)return
    const height=game.campaign==='coast'?6:game.heaven?2.15:1.6
    const aim=new T.Vector3(target.x,target.y+height,target.z).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    game.switchWeapon(2)
    show();stepFrame(0)
    return {state}
   }
   show();stepFrame(0)
   if(assault[1]!=='rush'){
    const target=game.enemies.find(e=>!e.hidden&&!e.launch&&(!game.mountain||e.id==='vanguard'&&!e.guardFor&&!e.route&&e.track===1))!
    if(game.mountain){
     for(const e of [...game.enemies]){
      if(game.kills>=game.quota-1)break
      if(e!==target&&e.id==='vanguard')game.hit(e,0,false)
     }
    }else{
     game.kills=game.quota-1
     target.hp=1
    }
    const aim=new T.Vector3(target.x,target.y+aimHeight(target),target.z).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    if(assault[1]==='finish')game.hit(target,0,false)
    stepFrame(0)
   }
   return {state}
  }
  if(['abyss','guard','ward','marshal','shield','emperor','emperor-rage'].includes(state)){
   zoom=firing=tap=settings=false
   await enter('abyss')
   game.wave=state==='guard'?1:state==='abyss'?4:state==='marshal'?5:10
   game.switchWeapon(2)
   show();stepFrame(0)
   game.next()
   game.update(state==='ward'?6.3:state==='shield'?7.5:state==='abyss'?7.2:9.3)
   const first=game.enemies[0]
   const destroyWards=()=>{
    for(const e of [...game.enemies])if(e.id==='abyss_ward')while(e.hp)game.hit(e,1,false)
   }
   if(state==='marshal'||state.startsWith('emperor'))destroyWards()
   if(state==='emperor-rage'){
    while(first.hp>1200)game.hit(first,1,false)
    game.update(.1)
    destroyWards()
    game.update(.1)
   }
   pitch=first.def.isBoss?1:-4;yaw=0
   show();stepFrame(0)
   if(state!=='abyss'&&state!=='shield'){
    const target=state==='ward'?game.enemies.find(e=>e.id==='abyss_ward')!:first
    const point=state==='guard'?new T.Vector3(target.x,target.y+1.81,target.z):
     new T.Box3().setFromObject(models.get(target.uid)!.getObjectByName('weak')!).getCenter(new T.Vector3())
    const aim=point.sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }
   return {state}
  }
  if(['temples','fox','circle','blade','phoenix','phoenix-rage','sword-rain'].includes(state)){
   zoom=firing=tap=settings=false
   await enter('heaven')
   game.wave=state==='fox'?1:state==='temples'?4:state==='blade'||state==='circle'?3:10
   game.switchWeapon(2)
   show();stepFrame(0)
   game.next()
   game.update(state==='fox'?4.65:state==='temples'?5.2:state==='blade'?8.5:state==='circle'?4.45:state==='sword-rain'?9.45:6.76)
   const first=game.enemies[0]
   if(state==='phoenix-rage'){
    while(first.hp>1000)game.hit(first,1,false)
    game.update(.12)
   }
   pitch=11;yaw=0
   show();stepFrame(0)
   if(['fox','circle','blade','phoenix'].includes(state)){
    const target=state==='blade'?game.enemies.find(e=>e.id==='sky_blade'&&!e.track)!:first
    const part=models.get(target.uid)!.getObjectByName(state==='blade'?'body':'weak')!
    const aim=new T.Box3().setFromObject(part).getCenter(new T.Vector3()).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }
   return {state}
  }
  if(['grove','ambush','shade','bloom','mist','lord','rage-lord'].includes(state)){
   zoom=firing=tap=settings=false
   await enter('grove')
   game.wave=state.includes('lord')?10:state==='bloom'?3:4
   game.switchWeapon(2)
   show();stepFrame(0)
   game.next()
   game.update(state==='ambush'?1.55:state==='shade'?2.61:state==='mist'?10.7:state.includes('lord')?11.3:state==='grove'?8.95:7.3)
   const caster=game.enemies[0]
   if(state==='rage-lord'){
    while(caster.hp>1000)game.hit(caster,1,false)
    game.update(.15)
   }
   pitch=game.wave===10?-3:-8;yaw=0
   show();stepFrame(0)
   if(state==='bloom'||state==='lord'||state==='shade'){
    const target=state==='shade'?game.enemies.find(e=>e.id==='shade')!:caster
    const part=models.get(target.uid)!.getObjectByName(state==='shade'?'body':'weak')!
    const aim=new T.Box3().setFromObject(part).getCenter(new T.Vector3()).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }
   return {state}
  }
  if(['muster','march','pass','ram','king','king-rage','bull','stone','crowd','line','infantry','wolf','charge'].includes(state)){
   zoom=firing=tap=settings=false
   await enter('mountain')
   game.wave=state==='infantry'?1:state==='crowd'?9:state==='ram'?5:state.startsWith('king')?10:4
   game.switchWeapon(['muster','march','pass','crowd','stone','line','infantry','wolf','charge'].includes(state)?0:2)
   show();stepFrame(0)
   game.next()
   game.update(state==='muster'?2:game.musterLeft+(state==='march'?6:state==='charge'?8.85:state==='line'||state==='infantry'?18:
    game.wave===4||game.wave===9?11.67:state==='ram'?21.4:14.95))
   const cart=game.enemies.find(e=>e.def.behavior==='siege_ram')!
   if(state==='king-rage'){
    while(cart.hp>1000)game.hit(cart,1,false)
    game.update(.1)
   }
   pitch=state==='muster'?-1.8:state==='march'?-4:state==='line'||state==='infantry'?-17:-12.4;yaw=0
   show();stepFrame(0)
   if(state==='infantry'||state==='wolf'||state==='charge'){
    const e=state==='infantry'?game.enemies[0]:game.enemies.find(e=>creature(e)==='wolf')!
    const point=state==='infantry'?new T.Vector3(e.x,e.y+aimHeight(e),e.z):models.get(e.uid)!.localToWorld(new T.Vector3(0,1.76,1.47))
    const aim=point.sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }else if(state==='bull'||state==='stone'){
    const e=game.enemies.find(e=>e.id===(state==='bull'?'bull_demon':'firestone'))!
    const aim=models.get(e.uid)!.localToWorld(state==='bull'?new T.Vector3(0,5.72,2.9):new T.Vector3()).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }else if(state==='ram'||state.startsWith('king')){
    const ram=models.get(cart.uid)!.getObjectByName('ram')!
    const aim=ram.localToWorld(new T.Vector3(0,-.3,4.46)).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }
   return {state}
  }
  if(['sky-flock','sky-dive','sky-armor','sky-above'].includes(state)){
   firing=tap=settings=false
   await enter('coast');game.wave=9;game.switchWeapon(2);show();stepFrame(0)
   game.next()
   const armor=state==='sky-armor'
   game.update(armor?9.54:state==='sky-dive'?7.48:5.65)
   zoom=armor||state==='sky-dive'
   pitch=state==='sky-above'?cfg.pitchMin:6;yaw=0
   show();stepFrame(0)
   if(zoom){
    const hawk=game.enemies.find(e=>e.id===(armor?'storm_hawk':'blood_hawk'))!
    const aim=models.get(hawk.uid)!.getObjectByName('weak')!.getWorldPosition(new T.Vector3()).sub(camera.position).normalize()
    yaw=Math.atan2(-aim.x,-aim.z)*180/Math.PI
    pitch=Math.asin(aim.y)*180/Math.PI
    stepFrame(0)
   }
   return {state}
  }
  if(['preparation','boss-brief','low-health','pause','paused-settings','victory','defeat'].includes(state)){
   zoom=firing=tap=settings=false
   await enter('coast');show();stepFrame(0)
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
    await prepare('coast')
    demoReward(5)
    const sample=snapshot(game,earned)
    action('menu')
    saved=sample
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
   await prepare('coast')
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
   await prepare('coast')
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
  await enter('coast');show();stepFrame(0)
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
 const frozen=game.state==='paused'||game.unified&&game.state==='intermission'
 const elapsed=frozen?0:dt,clear=game.state==='menu'||game.state==='preparation'
 time+=elapsed
 // Preserve peripheral vision in portrait without moving the aim ray.
 const narrowFov=2*Math.atan(.636/camera.aspect)*180/Math.PI
 const hp=game.hp,loading=game.reloadLeft>0,mustering=game.musterLeft>0,previousRound=game.battle?.round
 const gate=game.invasion?.gate
 const raider=game.breach.target
 const field=game.meteor,age=field?.age??0
 const ally=game.command.active,lastStrike=ally?.strikes,lastSkill=ally?.skillAt
 game.update(dt)
 if(active&&ally&&ally.skillAt!==lastSkill){
  const cue={dragon:'thunder',tiger:'boss',immortal:'draw',phoenix:'blast',turtle:'forge'} as const
  sound.play(cue[ally.id],panOf(ally.position,yaw),.82)
 }
 if(active&&ally&&game.command.departure?.reason==='fallen')sound.play('hit')
 if(active&&ally&&ally.strikes!==lastStrike&&ally.pulse<.14){
  const cue={dragon:'thunder',tiger:'critical',immortal:'draw',phoenix:'blast',turtle:'ice'} as const
  sound.play(cue[ally.id],panOf(ally,yaw),ally.id==='tiger'?.76:1.09)
 }
 if(active&&game.battle&&previousRound!==game.battle.round&&game.state==='combat'){
  if(game.battle.bossReady)sound.play(game.mountain?'ratchet':game.beach?'boss':'danger')
  else sound.play('march',0,.65)
 }
 if(active&&game.breach.target&&raider!==game.breach.target)sound.play('danger',game.breach.target.side*.82,.88)
 if(active&&field&&field===game.meteor){
  const at=field.at
  if(age<impactAt&&field.age>=impactAt){
   sound.play('blast',panOf(at,yaw),.7)
   if(!prefs.reduced&&!stillMotion.matches){
    roll.kick(.87)
    post.pulse(projected.set(at.x,at.y+1.3,at.z),1.58,.055)
    if(game.unified)film.ignite(projected,'blast')
   }
  }
  if(age<impactAt+shockDelay&&field.age>=impactAt+shockDelay)
   sound.play('hit',panOf(at,yaw),.67)
 }
 const opening=game.invasion?.gate
 if(active&&opening&&opening!==gate)sound.play('danger',Math.sign(opening.x)*.86,.81)
 if(mustering&&!game.musterLeft&&active)sound.play('march')
 if(active&&loading&&!game.reloadLeft&&game.state==='combat')sound.play('ready')
 const kick=roll.update(elapsed,active&&prefs.shake&&!prefs.reduced&&!stillMotion.matches)
 camera.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,kick,'YXZ')
 fall.update(elapsed,clear||prefs.reduced)
 const boss=game.enemies.find(e=>e.def.isBoss)??fall.snapshot??(game.unified?game.enemies.find(e=>e.miniBoss):undefined)
 const dragon=boss?.id==='hai_long_vuong'?boss:undefined
 const closeUp=dragon&&!prefs.reduced&&!fall.snapshot?1-T.MathUtils.smoothstep(dragon.age,1.5,3.1):0
 const lens=game.campaign==='coast'&&!game.beach?cfg.defaultFov-21*closeUp:passLens[game.campaign]
 camera.fov=zoom?(game.campaign==='coast'?cfg.zoomFov:32):Math.max(lens,Math.min(96,narrowFov))
 if(game.beach)camera.fov=zoom?29:Math.max(lens,Math.min(96,2*Math.atan(.76/camera.aspect)*180/Math.PI))
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const sinking=fall.progress
 const storm=game.campaign==='coast'&&(game.wave===10||!!dragon)&&!clear
 weather.storm=storm?1:0
 weather.rage=dragon?.phase===2?1-T.MathUtils.smoothstep(sinking,.14,.83):0
 weather.flare=dragon&&!prefs.reduced?Math.max(
  1-T.MathUtils.smoothstep(Math.abs(dragon.age-.91),.025,.32),
  1-T.MathUtils.smoothstep(Math.abs(dragon.attack-.56),.03,.41),
  1-T.MathUtils.smoothstep(Math.abs(sinking-.32),.02,.15)):0
 animateWorld(time,game.enemies,weather,game.campaign,game.poisoned,prefs.reduced||game.unified&&stillMotion.matches,game,prefs.quality===0)
 daylight.update(game,clear||game.state==='victory'||game.state==='defeat',prefs.reduced||stillMotion.matches,prefs.quality===0)
 const quiet=prefs.reduced||stillMotion.matches
 const low=prefs.quality===0
 const stage=game.unified&&!clear&&game.state!=='victory'&&game.state!=='defeat'
 const sky=daylight.state
 environment.surfaceLight.value.set(sky.night,sky.amber,sky.condition==='fog'?0:sky.intensity,0)
 landmarks.update(game.campaign,game.run.seconds,stage,low,quiet)
 breeze.update(game.campaign,game.run.seconds,stage&&!quiet,low,sky.night,sky.intensity)
 tsunami.update(dragon,sinking,prefs.reduced)
 drawBoss(boss,!!fall.snapshot,!!boss?.def.isBoss&&!fall.snapshot&&game.command.focusedOn(boss))
 ambientFX(game.enemies,prefs.reduced||stillMotion.matches,prefs.quality===0)
 volleys.update(game.beach&&!clear,game.enemies,prefs.reduced||stillMotion.matches)
 if(game.hp<hp){
  if(!prefs.reduced)hud.animate([{boxShadow:'inset 0 0 100px #c32'},{boxShadow:'none'}],400)
 }
 sync(false,elapsed)
 if(clear){coverage=0;burstInfo=arrowInfo=undefined;arrow.reset(0)}
 cannon.update(elapsed,!active&&!frozen)
 aura.update(dragon,dragon&&models.get(dragon.uid),sinking,prefs.reduced)
 if(active&&game.state==='combat')combat(dt)
 omens.update(game,elapsed,quiet,omenSound)
 guns.forEach((g,i)=>{g.visible=active&&game.weapon===i})
 if(active)animateWeapon(game,prefs.reduced)
 if(game.state!==last){
  if(game.state==='intermission'&&!game.cardBreak)earned=Math.max(0,game.gold-startGold)
  if(game.state==='intermission'||game.state==='victory')save()
  if(game.state==='victory'||game.unified&&game.state==='defeat'){beginEnding(game.state==='defeat');return 0}
  show()
 }
 if(!active&&!frozen)for(const p of shots){p.left=0;p.ball.visible=false}
 if(game.beach&&!clear&&!prefs.reduced&&!stillMotion.matches)
  effects.wreckage.update(elapsed,game.enemies,time,weather.storm,prefs.quality===0)
 effects.update(elapsed,clear||prefs.reduced,game.meteor,game.mountain,prefs.quality===0,stillMotion.matches,game.storm)
 spirits.update(elapsed,clear||prefs.reduced||game.state==='intermission',game.enemies,models,game.campaign)
 salvo.update(elapsed,clear||prefs.reduced||game.state==='intermission')
 rainFx.update(prefs.reduced||stillMotion.matches?undefined:game.rain?.age)
 iceFx.update(elapsed,game.frost,game.enemies,camera,prefs.quality===0,clear||prefs.reduced||stillMotion.matches||game.state==='defeat')
 post.update(elapsed,clear||prefs.reduced)
 weaponFx.update(elapsed,!stage||quiet,low)
 if(stage)film.update(game.campaign,sky,game.run.seconds,elapsed,quiet,low,0,game.mountain&&game.wave===10)
 else film.clear()
 feedback(elapsed,clear)
 return elapsed
}
if(!contextLost)renderer.setAnimationLoop(now=>{
 const dt=captureFrozen?0:Math.min(.1,Math.max(0,(now-previous)/1000));previous=now
 if(passage.active){
  passage.render(renderer,dt,prefs.reduced||stillMotion.matches,prefs.quality)
 }else if(commanding||galleryId){
  shrine.render(dt,prefs.reduced||stillMotion.matches,prefs.quality===0)
 }else if(game.state==='menu'){
  if(!display.render(dt,prefs.reduced,captureFrozen))portal.render(renderer,dt,prefs.reduced||captureFrozen,prefs.quality)
 }else{
  const resting=game.state==='intermission'&&last==='intermission'
  if(resting)game.update(dt)
  const elapsed=resting||tour.active?dt:stepFrame(dt)
  if(tour.active){
   const reduced=prefs.reduced||stillMotion.matches
   tour.update(reduced,captureFrozen&&game.state!=='defeat')
   animateWorld(time+tour.seconds,game.enemies,weather,game.campaign,false,reduced,game,prefs.quality===0)
   if(game.unified)film.update(game.campaign,daylight.state,tour.seconds,0,reduced,prefs.quality===0,1)
   post.render(0)
  }else if(resting&&(workshop.page==='training'||workshop.page==='construction')&&academy){
   academy.render(renderer,game,dt,prefs.reduced||stillMotion.matches||captureFrozen,prefs.quality===0)
  }else if(!display.render(elapsed,prefs.reduced,captureFrozen)&&game.state!=='intermission')post.render(elapsed)
 }
 if(import.meta.env.DEV)Object.assign(window,{__THREE_GAME_DIAGNOSTICS__:{
  challenge:{...game.challenge.record(),intensity:game.challenge.intensity,failures:game.director.failures,
   boss:game.enemies.find(e=>e.strategy)?.strategy,arts:game.enemies.filter(e=>e.elite).map(e=>e.elite!.art)},
  omen:{seed:game.director.seed,event:game.director.active,history:game.director.history,
    souls:game.director.souls,tier:game.director.tier,adaptation:game.director.adaptation,
    units:game.enemies.filter(e=>e.omen).map(e=>({uid:e.uid,id:e.id,mini:e.miniBoss,name:e.def.name,scale:e.omenScale}))},
  passage:passage.status,
  renderer:{...renderer.info.render,...renderer.info.memory},
  simTime:time,fortress:game.hp,phase:game.state,
  run:{...game.run},stars:grade(game),personalBest,
  unified:game.unified,wave:game.wave,waveKills:game.waveKills,waveTarget:game.waveTarget,pendingCards:game.pendingCards,cardBreak:game.cardBreak,
  battle:game.battle&&{round:game.battle.round,rounds:game.battle.rounds,elapsed:game.battle.elapsed,rest:game.battle.rest,objective:game.battle.objective},
  gold:game.gold,gems:game.gems,ranks:game.ranks,tiers:game.tiers,training:game.training,muster:game.musterLeft,
  mini:game.enemies.some(e=>e.miniBoss),bossHp:game.enemies.find(e=>e.def.isBoss)?.hp,
  miniId:game.enemies.find(e=>e.miniBoss)?.id,bossId:game.enemies.find(e=>e.def.isBoss)?.id,bossSlain:game.bossSlain,
  assault:game.assault,kills:game.kills,quota:game.quota,troops:game.enemies.length,tour:tour.seconds,region:game.campaign,
  landing:game.beach?{
   shells:game.enemies.filter(e=>e.id==='naval_shell').map(e=>({uid:e.uid,x:e.x,y:e.y,z:e.z,left:e.attack,frozen:e.frozen})),
   escorts:game.enemies.filter(e=>e.id==='light_warship'&&!e.reserve).map(e=>({side:e.track,attack:e.attack,warning:e.critical})),
   volleyParts:volleys.count,
   ships:game.enemies.filter(e=>e.landing).map(e=>({uid:e.uid,x:e.x,z:e.z,hp:e.hp,ramp:e.landing!.ramp,phase:e.landing!.phase,remaining:e.landing!.remaining,aboard:e.landing!.passengers.slice(e.landing!.passengers.length-e.landing!.remaining)})),
   soldiers:game.enemies.filter(e=>e.beach).map(e=>({id:e.id,x:e.x,y:e.y,z:e.z,uid:e.uid,jumping:!!e.plunge&&e.plunge.landed===undefined})),
   driftwood:effects.wreckage.count,
   intercepted:game.intercepted,yaw,pitch,ready:!game.fireWait&&!game.reloadLeft,
   dragon:game.enemies.find(e=>e.def.isBoss)?.z
  }:undefined,
  capacity:game.invasion?.capacity,pressure:game.pressure,gate:game.invasion?.gate,scars:game.scars.length,
  reserves:game.enemies.filter(e=>e.reserve).length,
  relics:remains.count,
  enemyDetail:{lod:ranks?.counts,corpses:departures.bodies,shards:jolts.count,
   hits:game.enemies.filter(e=>e.struckAt!==undefined&&e.age-e.struckAt<.49).length},
  fortressStage:walls.stage,masonry:walls.masonry,wallChips:walls.chips,bursts:walls.bursts,
  climate:daylight.state,breach:game.breach.target,gateBroken:game.breach.gateBroken,
  cinema:{bursts:weaponFx.count,light:film.intensity,sun:post.film.sunScreen.value,grade:post.film.film.value},
  defence:{tower:game.garrison.tower,ward:game.garrison.ward,shield:game.garrison.shield,orders:game.garrison.orders(game),shots:game.garrison.volleys.length,sites:game.garrison.sites,
   shieldAge:game.garrison.shieldAge,fieldAge:game.command.fieldAge,contacts:game.command.swordTargets.length},
  command:{souls:game.command.souls(game),order:game.command.order,active:game.command.active,cooldown:game.command.cooldown,exit:game.command.departure?.reason,
   fieldAge:game.command.fieldAge,formation:game.command.formation,tower:game.command.towerType,impact:game.command.towerImpact,open:commanding},
  ritual:game.enemies.find(e=>e.awakening)?.awakening,crest:heraldry.count,reaction:game.elements,
  invocation:{stage:invocation.stage,pieces:invocation.pieces,triangles:invocation.triangles},
  airborne:game.enemies.filter(e=>e.toss).length,squads:game.enemies.flatMap(e=>e.warband?[e.warband.role]:[]),
  coverage,burstInfo,inFlight:shots.filter(s=>s.left>0).length,
  zoom,weapon:game.weapon,ammo:game.ammo,aligned:arrow.hits.length,arrowInfo,
  boltCharge:game.boltCharge,rapidLeft:game.rapidLeft,mana:game.mana,reload:game.reloadLeft,
  rain:game.rain,blades:rainFx.blades,rainTrails:rainFx.trails,swordCooldown:game.cooldowns[3],
  field:game.meteor,fireHits:game.meteor?.hits,fireCooldown:game.cooldowns[2],
  storm:game.storm,stormCooldown:game.cooldowns[1],stormSegments:effects.stormSegments,
  frost:game.frost,frostCooldown:game.cooldowns[0],iceShells:iceFx.shells,snowflakes:iceFx.flakes,iceFragments:iceFx.fragments,
  fireVisible:effects.meteor.active,fallingRock:effects.meteor.falling,embers:effects.meteor.particles,
  living:game.enemies.reduce((n,e)=>n+Number(!e.launch),0),jumping:game.enemies.filter(e=>e.leap!==undefined).length,
  spiritBatches:post.root.children.filter(c=>c.visible&&c.name==='spirit').length,
  depth:post.depth.uHasDepth.value,activeEffects:post.root.children.filter(c=>c.visible).length
 }})
})
if(import.meta.hot)import.meta.hot.dispose(()=>{
 renderer.setAnimationLoop(null)
 tour.dispose()
 passage.dispose()
 incursion?.dispose()
 reserves.dispose()
 units.dispose()
 ranks?.dispose()
 jolts.dispose()
 remains.dispose()
 walls.dispose()
 daylight.dispose()
 landmarks.dispose()
 breeze.dispose()
 weaponFx.dispose()
 film.dispose()
 defence.dispose()
 guardians.dispose()
 shrine.dispose()
 heraldry.dispose()
 invocation.dispose()
 escorts.dispose()
 volleys.dispose()
 cannon.dispose()
 sound.dispose()
 salvo.dispose()
 rainFx.dispose()
 iceFx.dispose()
 display.dispose()
 academy?.dispose()
 portal.dispose()
 tsunami.dispose()
 aura.dispose()
 disposeSpiritSurfaces()
 spirits.dispose()
 effects.dispose()
 post.dispose()
 renderer.dispose()
})
}
