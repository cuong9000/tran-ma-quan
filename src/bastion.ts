import * as T from 'three'
import type {Game} from './game'
import type {DefensePlan} from './defensePlan'
import type {Formation,Tower} from './command'
import {postFoundation} from './bastionPost'
import {padCenters as locations,padRise,buildingScale} from './rampart'
import {wardSlot} from './spiritWard'
import {wardGallery} from './wardGallery'
import {towerHeight,towerSlot} from './spiritTower'
import {weatherStone} from './gateLand'
import {bastionWorld,disposeBastionScene} from './bastionWorld'

function post(index:number,granite:T.Texture){
 const root=new T.Group(),platform=postFoundation(),house=new T.Group()
 weatherStone(platform,granite,2.2)
 const model=towerSlot(house),shrine=wardSlot(house)
 const rim=new T.Mesh(new T.RingGeometry(2.91,2.966,8,1,Math.PI/8),new T.MeshBasicMaterial({color:0xffd476,toneMapped:false,side:T.DoubleSide}))
 rim.rotation.x=-Math.PI/2
 rim.position.y=.39
 root.position.x=locations[index]
 house.position.y=padRise
 root.add(platform,house,rim)
 let key='',age=2
 return {root,
  update(g:Game,plan:DefensePlan,time:number,dt:number,quiet:boolean,bought:boolean){
   const focus=plan.selected===index
   const site=focus?plan.current(g):g.garrison.sites[index]
   const token=[g.campaign,site?.level,site?.art,focus].join()
   const changed=key!==token
   key=token
   const moving=age<1
   if(bought&&focus&&!quiet)age=0
   age=quiet?2:Math.min(2,age+dt)
   const rise=1-(1-Math.min(1,age*1.5))**3
   house.visible=!!site
   house.scale.set(buildingScale,buildingScale*(.68+.32*rise),buildingScale)
   rim.visible=focus
   if(site?.kind==='tower'){
    const tower=model.show(site.art as Tower,site.level)
    // Keep the bolt rail in three-quarter view on either side of the gate.
    const view=focus&&index%2?-1:1
    const azimuth=(focus?-.24*view:.196)+.055*Math.sin(time*.56)
    tower.update(time,quiet,false,age,azimuth)
   }else model.clear()
   if(site?.kind==='ward'){
    const ward=shrine.show(site.art as Formation,site.level)
    ward.root.rotation.y=focus?index%2?-.21:.21:-.28
    ward.update(time,quiet,false,age)
   }else shrine.clear()
   return changed||moving!==(age<1)
  },
  dispose(){model.clear();shrine.clear()}
 }
}

export function bastion(environment:T.Texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.2,440)
 scene.environment=environment
 scene.environmentIntensity=.39
 const world=bastionWorld(scene)
 const gallery=wardGallery(environment)
 const granite=new T.TextureLoader().load(import.meta.env.BASE_URL+'granite.webp')
 granite.wrapS=granite.wrapT=T.MirroredRepeatWrapping
 granite.anisotropy=4
 const posts=locations.map((_,i)=>post(i,granite))
 scene.add(...posts.map(p=>p.root))
 const target=new T.Vector3(),eye=new T.Vector3(),center=new T.Vector3(),projected=new T.Vector3()
 let clock=0,revision=0,init=false,shiftX=0,shiftY=0
 let pins:HTMLElement[]=[],wings:HTMLElement[]=[]
 function anchor(el:HTMLElement,x:number,y:number,z:number,tower=false){
  projected.set(x,y,z).project(camera)
  const left=Math.round((projected.x+1)*.5*innerWidth)+'px'
  const height=(1-projected.y)*.5*innerHeight
  // Keep the diamond above the silhouette and below the narrow-screen HUD.
  const top=Math.round(tower?Math.max(innerHeight<500&&innerWidth>=innerHeight?68:49,height-31):height)+'px'
  if(el.style.left!==left)el.style.left=left
  if(el.style.top!==top)el.style.top=top
 }
 return {
  refresh(plan:DefensePlan,opening:boolean){
   gallery.refresh()
   pins=Array.from(document.querySelectorAll('[data-pin]'))
   wings=Array.from(document.querySelectorAll('[data-wing]'))
   if(opening){init=false;revision=plan.revision}
  },
  render(renderer:T.WebGLRenderer,g:Game,plan:DefensePlan,dt:number,quiet:boolean){
   const w=innerWidth,h=innerHeight,aspect=w/h,i=plan.selected
   if(!quiet)clock+=dt
   const time=quiet?0:clock
   if(plan.choosing){
    gallery.render(renderer,g.garrison.sites[i]!.level,time,quiet)
    return
   }
   world.update(time,quiet,g.campaign,g.training)
   let refresh=false
   for(const post of posts)if(post.update(g,plan,time,dt,quiet,revision!==plan.revision))refresh=true
   if(refresh)world.refresh()
   revision=plan.revision
   const portrait=aspect<.93
   const detail=i>=0
   const fit=detail?Math.max(portrait?38:h<500?20:18.5,(portrait?12:22)/aspect):Math.max(h<500?43:39,78/aspect)
   // Keep the view inside the near fog boundary, even on tall screens.
   const dist=Math.min(fit,44)
   const ease=quiet||!init||camera.aspect!==aspect?1:1-Math.exp(-dt*12)
   camera.zoom=T.MathUtils.lerp(camera.zoom,dist/fit,ease)
   const side=i===1||i===3?-1:1
   const x=detail?locations[i]:-1.3
   target.set(x,detail?3.47:1.25,0)
   center.lerp(target,ease)
   eye.set(detail?side*.39:-.4,detail?.42:.77,1).normalize().multiplyScalar(dist)
   camera.position.lerp(eye.add(target),ease)
   camera.aspect=aspect
   shiftX=T.MathUtils.lerp(shiftX,detail&&!portrait?.185:0,ease)
   shiftY=T.MathUtils.lerp(shiftY,detail&&portrait?.163:0,ease)
   camera.setViewOffset(w,h,Math.round(w*shiftX),Math.round(h*shiftY),w,h)
   camera.lookAt(center)
   camera.updateMatrixWorld()
   init=true
   pins.forEach((pin,j)=>{
    const building=g.garrison.sites[j]
    const y=building ? padRise+towerHeight(building.level)*buildingScale : .65
    anchor(pin,locations[j],y,0,!!building)
    pin.style.visibility=Math.abs(center.x-x)<.78?'visible':'hidden'
   })
   wings.forEach((element,j)=>{
    anchor(element,j?12:-12,h<500?-1.3:-2.1,4.3)
    element.style.visibility=Math.abs(center.x-x)<.78?'visible':'hidden'
   })
   renderer.info.reset()
   const shadows=renderer.shadowMap.enabled
   renderer.shadowMap.enabled=true
   try{renderer.render(scene,camera)}finally{renderer.shadowMap.enabled=shadows}
  },
  dispose(){
   gallery.dispose()
   for(const p of posts)p.dispose()
   granite.dispose()
   disposeBastionScene(scene,environment)
  }
 }
}
