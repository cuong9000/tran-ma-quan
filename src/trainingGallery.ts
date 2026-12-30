import * as T from 'three'
import type {Game} from './game'
import type {Workshop} from './workshop'
import {branches,type Branch} from './training'
import {cityWorks} from './cityWorks'
import {cityActors} from './cityActors'
import {passScenery} from './passScenery'
import {citySanctum} from './citySanctum'
import {bastion,postZ,postScale} from './bastion'
import type {DefensePlan} from './defensePlan'
import {trainingDusk} from './trainingDusk'
import {bastionWorld,disposeBastionScene} from './bastionWorld'
import {cityCourt,plots} from './cityCourt'
import {building,cityOutline,type Plot} from './cityBuild'

const keys:Plot[]=['repair','mana','power','haste']
const colours={walls:0xffb342,repair:0xff8134,mana:0x4debff,power:0xe490ff,haste:0xffc964}

export function trainingGallery(environment:T.Texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.16,440)
 scene.environment=environment
 const world=bastionWorld(scene,true),dusk=trainingDusk(scene)
 const court=cityCourt(scene,world.wall,world.granite)
 const works=cityWorks(),actors=cityActors(),scenery=passScenery(),hall=citySanctum()
 scene.add(works.root,actors.root,scenery.root,hall.root)
 const fort=bastion(scene,world.granite,environment)
 const {postX}=fort
 let plan:DefensePlan|undefined,hammer:T.Object3D|undefined
 let sanctum:HTMLElement|null=null,pads:HTMLElement[]=[]
 const stations=new Map<Plot,ReturnType<typeof building>>()
 let outline:ReturnType<typeof cityOutline>|undefined,changed=true
 let ghost:ReturnType<typeof building>|undefined,settled=true
 let outgoing:ReturnType<typeof building>|undefined
 function releaseOld(){
  outgoing?.root.removeFromParent()
  outgoing?.dispose()
  outgoing=undefined
 }
 function clearPlan(){
  outline?.dispose();outline=undefined
  ghost?.root.removeFromParent();ghost?.dispose();ghost=undefined
 }
 const light=new T.PointLight(0xffca7b,6,12)
 scene.add(light)
 const point=new T.Vector3(),pointer=new T.Vector2(),ray=new T.Raycaster()
 const pins=new Map<Branch,HTMLButtonElement>()
 // Raycaster also returns hidden children, including future gate storeys.
 function shown({object}:T.Intersection){
  if(!(object instanceof T.Mesh))return false
  for(let node:T.Object3D|null=object;node;node=node.parent)if(!node.visible)return false
  return true
 }
 function sync(game:Game){
  releaseOld()
  for(const key of keys){
   const previous=stations.get(key),rank=game.training[key]
   if(previous?.rank===rank)continue
   if(previous&&success&&key===selected&&rank===previous.rank+1)outgoing=previous
   else if(previous){scene.remove(previous.root);previous.dispose()}
   const next=building(key,rank,world.granite)
   stations.set(key,next);scene.add(next.root)
   if(key==='repair')hammer=next.root.getObjectByName('Tempering hammer')
  }
  clearPlan()
  settled=!success
  const rank=game.training[selected]
  if(detail&&rank<3&&!success){
   if(selected==='walls')outline=cityOutline(court.preview(rank+1))
   else{
    ghost=building(selected,rank+1,world.granite,true)
    outline=cityOutline([ghost.root])
    scene.add(ghost.root)
   }
   scene.add(outline.root)
  }
  changed=false
  world.refresh()
 }
 function project(x:number,y:number,z:number){
  point.set(x,y,z).project(camera)
  point.x=(point.x+1)*innerWidth/2
  point.y=(1-point.y)*innerHeight/2
  return point
 }
 function placePins(game:Game){
  const narrow=innerWidth/innerHeight<.93
  if(sanctum){
   const center=project(0,.49,narrow?-4.78:-4.31)
   sanctum.style.left=Math.round(center.x)+'px'
   sanctum.style.top=Math.round(center.y)+'px'
  }
  for(const [i,pad] of pads.entries()){
   const center=project(postX[i],.04,postZ)
   pad.style.left=Math.round(center.x)+'px'
   pad.style.top=Math.round(center.y)+'px'
  }
  for(const [key,pin] of pins){
   const [x,,z]=plots[key],gate=key==='walls',rear=z<0
   const base=project(x,gate?1.85:.12,gate?13.56:z+(rear?(narrow?2.94:2.64):3.12))
   const px=base.x,py=base.y
   const bound=project(x+(gate?3.07:rear?3.83:4.01),0,z)
   const width=Math.max(60,2*Math.abs(bound.x-px))
   const built=game.training[key]>0
   const high=project(x,gate?3.15:built?(rear?5.7:3.15):.4,z-(gate?1:rear?2.95:2.51))
   const height=Math.max(48,py-high.y+18)
   pin.style.width=Math.round(width)+'px'
   pin.style.height=Math.round(height)+'px'
   pin.style.left=Math.round(px)+'px'
   pin.style.top=Math.round(py-height+18)+'px'
  }
 }
 const offset=new T.Vector2(),target=new T.Vector3(),eye=new T.Vector3(),center=new T.Vector3()
 let clock=0,started=false,revision=-1,age=0,selected:Branch='walls',detail=false,success=false
 let area:HTMLElement,progress:HTMLElement|null
 let lastPinW=0,lastPinH=0,pinStable=false
 let restoreFocus:HTMLElement|undefined
 let dirty=true,frameTime=0,lastW=0,lastH=0,wasQuiet=false
 const particles=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({
  color:0xffed9d,toneMapped:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }),78)
 particles.frustumCulled=false
 particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(particles)
 const matrix=new T.Matrix4()
 function flourish(phase:number,gate:boolean){
  particles.visible=phase>=0
  if(phase<0)return
  const scale=gate?1.42:1.4
  particles.position.set(...plots[selected])
  if(gate)particles.position.set(0,-3.21,13.89)
  for(let i=0;i<particles.count;i++){
   const t=(phase+i*.763)%1,r=(1.81+Math.sin(i*275)*.58+t*.53)*scale
   const theta=i*2.4+t*1.3,w=(.018+.018*Math.cos(i*26))*scale*Math.sin(t*Math.PI)
   particles.setMatrixAt(i,matrix.makeScale(w,w*(2+Math.sin(i)),w).setPosition(r*Math.cos(theta),t*4.64*scale,r*Math.sin(theta)))
  }
  particles.instanceMatrix.needsUpdate=true
  particles.material.opacity=Math.min(1,phase*10,(1-phase)*3)
 }
 return {
  hit(x:number,y:number):string|undefined{
   if(!started||detail||plan)return
   pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
   ray.setFromCamera(pointer,camera)
   const post=fort.pick(ray,shown)
   if(post>=0)return 'citypost-'+post
   if(sanctum&&ray.intersectObject(hall.root,true).some(shown))return 'preview-dragon'
   const walls=ray.intersectObject(world.wall,true).find(h=>shown(h)&&h.point.z<13.98)
   let nearest=walls?.distance??Infinity,hit:Branch|undefined=walls?'walls':undefined
   for(const [key,model] of stations){
    const top=ray.intersectObject(model.root,true).find(shown)
    if(top&&top.distance<nearest){nearest=top.distance;hit=key}
   }
   if(!hit){
    const at=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1),point)
    if(at&&Math.abs(at.x)<13.57&&at.z>=-12.4&&at.z<11&&(Math.abs(at.x)>12.12||at.z< -10.64))hit='walls'
   }
   return hit?'branch-'+hit:undefined
  },
  refresh(work:Workshop,opening:boolean){
   dirty=true;pinStable=false;restoreFocus=undefined
   if(opening)started=false
   const previous=plan
   plan=work.page==='construction'?work.plan:undefined
   fort.refresh(plan)
   area=plan?document.querySelector('main section')!:document.getElementById('training-view')!
   progress=area.querySelector('.demonstration')
   pads=Array.from(area.querySelectorAll('[data-pad]'))
   sanctum=area.querySelector('.city-sanctum')
   pins.clear()
   if(!plan&&!work.detail)for(const key of branches){
    const b=area.querySelector<HTMLButtonElement>('[data-site="'+key+'"]')
    if(b)pins.set(key,b)
   }
   if(work.trainingCue!==revision||previous!==plan||opening){
    age=0;changed=true
    revision=work.trainingCue;selected=work.branch
    detail=!plan&&work.detail;success=detail&&work.bought
    if(!detail&&!success&&!started)clock=0
    world.refresh()
   }
  },
  render(renderer:T.WebGLRenderer,g:Game,dt:number,quiet:boolean,low=false){
   // A single world is retained between views. Throttle idle frames only,
   // never selection, resize, a camera flight or assembly.
   const w=innerWidth,h=innerHeight
   frameTime+=dt
   if(!dirty&&lastW===w&&lastH===h&&wasQuiet===quiet&&
    ((quiet&&frameTime<.25)||(low&&age>3.72&&frameTime<1/30-.001)))return
   dt=Math.min(.1,frameTime);frameTime=0
   lastW=w;lastH=h;wasQuiet=quiet;dirty=false
   if(changed)sync(g)
   const time=quiet?0:clock
   if(!quiet)clock+=dt
   if(plan?.choosing){
    fort.cards(renderer,g,plan,time,quiet)
    return
   }
   const {left,top,width,height}=area.getBoundingClientRect()
   const gate=selected==='walls',portrait=w/h<=1.1
   const [x,,z]=plots[selected]
   const rear=z<0
   const span=detail?gate?15.2:rear?9.92:11.3:portrait?31.6:32.6
   const lowTower=rear&&g.training[selected]<2
   const rise=detail?gate?10.35:rear?lowTower?8.85:10.63:7.72:portrait?24.9:22.42
   let fit=Math.max(span*h/Math.max(width,1),rise*h/Math.max(height,1))/(2*Math.tan(Math.PI*17/180))
   const ease=quiet||!started||camera.aspect!==w/h?1:1-Math.exp(-dt*(plan?11:8.6))
   target.set(detail?x:0,!detail?0:gate?.51:rear?lowTower?1.78:2.54:1.36,detail?gate?12.86:z:portrait?1.22:3.62)
   eye.set(!detail?-.025:gate?-.17:x<0?.23:-.23,!detail?(portrait?1.09:.69):gate?.294:rear?.53:.52,1)
   let shiftX=(w-width)*.5-left,shiftY=(h-height)*.5-top
   if(plan){
    const i=plan.selected,close=i>=0,tall=w/h<.93,side=i===1||i===3?-1:1
    fit=close?postScale*Math.max(tall?38:h<500?20:18.5,(tall?12:22)*h/w):
     Math.max(h<500?27.5:25.7,51.48*h/w)
    target.set(close?postX[i]:-.92,close?3.47*postScale:.75,postZ)
    eye.set(close?side*.39:-.4,close?.42:.77,1)
    shiftX=close&&!tall?w*.185:0
    shiftY=close&&tall?h*.163:0
   }
   const dist=Math.min(fit,43)
   center.lerp(target,ease)
   camera.position.lerp(eye.normalize().multiplyScalar(dist).add(target),ease)
   camera.zoom=T.MathUtils.lerp(camera.zoom,dist/fit,ease)
   offset.x=T.MathUtils.lerp(offset.x,shiftX,ease)
   offset.y=T.MathUtils.lerp(offset.y,shiftY,ease)
   camera.setViewOffset(w,h,Math.round(offset.x),Math.round(offset.y),w,h)
   camera.lookAt(center)
   camera.updateMatrixWorld()
   started=true
   const ready=center.distanceToSquared(target)<.16
   if(plan)fort.anchor(camera,g,ready)
   else if(detail)area.style.visibility=''
   if(fort.update(g,plan,time,dt,quiet,low||!plan))world.refresh()
   scenery.update(time,quiet,g.campaign)
   hall.root.visible=g.unified
   hall.update(time)
   world.update(time,quiet,g.campaign,g.training)
   dusk.update(center.x,renderer.domElement.height,g.campaign)
   const phase=success?age/2.6:(age-(detail&&!quiet?.46:0))/3.2
   const active=detail&&phase>=0&&phase<=1
   const demo=!success&&active?phase:-1,upgrade=success&&active?phase:-1
   if(progress){
    progress.hidden=quiet||demo<0
    if(!progress.hidden)progress.style.setProperty('--demo',demo*100+'%')
   }
   court.pose(time,g.training.walls,gate?demo:-1,gate?upgrade:-1,quiet,g.campaign)
   for(const [key,model] of stations){
    const buying=selected===key?upgrade:-1
    model.pose(time,selected===key?demo:-1,buying,quiet)
    const seam=model.reveal(quiet?-1:buying)
    if(outgoing&&selected===key){
     if(seam>=20)releaseOld()
     else outgoing.replaceBelow(seam)
    }
   }
   works.update(selected,g.training[selected],quiet?-1:upgrade)
   const assemblingForge=!quiet&&selected==='repair'&&upgrade>=0&&upgrade<.38
   if(hammer)hammer.visible=!assemblingForge
   actors.update(time,quiet,g.training.repair,assemblingForge,hammer?.rotation.z)
   ghost?.pose(time,demo,-1,quiet)
   outline?.pose(demo,quiet)
   if(!settled&&(quiet||upgrade<0||upgrade>=.61)){
    settled=true
    world.refresh()
   }
   if(!detail&&!plan){
    // Visibility suspends focus while the camera flies back from a site.
    const focused=document.activeElement
    if(!ready&&focused instanceof HTMLElement&&area.contains(focused))restoreFocus=focused
    area.style.visibility=ready?'visible':'hidden'
    if(ready&&restoreFocus){
     if(focused===document.body)restoreFocus.focus({preventScroll:true})
     restoreFocus=undefined
    }
    if(ready&&(lastPinW!==w||lastPinH!==h||!pinStable)){
     placePins(g)
     lastPinW=w;lastPinH=h
     pinStable=center.distanceToSquared(target)<.000001&&Math.abs(dist/fit-camera.zoom)<.0001
    }
   }
   light.position.set(x,gate?-1:2.86,gate?15:z+1.33)
   light.color.setHex(success&&active?0xffce72:colours[selected])
   light.intensity=(gate?8:3.6)+(quiet||!active?0:Math.sin(phase*Math.PI)*(success?29:6))
   flourish(quiet?-1:upgrade,gate)
   renderer.info.reset()
   const shadows=renderer.shadowMap.enabled
   renderer.shadowMap.enabled=true
   try{renderer.render(scene,camera)}finally{renderer.shadowMap.enabled=shadows}
   age+=dt
  },
  dispose(){
   clearPlan()
   releaseOld()
   for(const branch of stations.values()){
    scene.remove(branch.root)
    branch.dispose()
   }
   stations.clear();pins.clear()
   fort.dispose()
   dusk.dispose()
   disposeBastionScene(scene,environment)
  }
 }
}
