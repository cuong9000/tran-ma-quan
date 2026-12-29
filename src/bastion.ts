import * as T from 'three'
import type {Game} from './game'
import type {DefensePlan} from './defensePlan'
import type {Formation,Tower} from './command'
import {crystalShrine,relief} from './bastionPost'
import {towerHeight,towerSlot} from './spiritTower'
import {weatherStone} from './gateLand'
import {bastionWorld} from './bastionWorld'

const locations=[-16,-8,8,16]
const gold=0xeeb455,brass=0x8e4717,slate=0x616374

function foundation(granite:T.Texture){
 const kit=relief()
 kit.drum(3,.16,.08,0x282733,2.99)
 kit.drum(2.99,.1,.21,brass,2.94)
 kit.drum(2.94,.044,.282,gold)
 kit.drum(2.86,.085,.331,0x624120,2.78)
 kit.drum(2.76,.075,.364,gold)
 kit.drum(2.58,.075,.368,slate)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  for(let j=-2;j<=2;j++)kit.put(new T.BoxGeometry(.395,.05,.062).translate(j*.408,0,0),j%2?gold:brass,.299,a,2.697)
  kit.put(new T.OctahedronGeometry(1).scale(.125,.069,.141),0xffce73,.404,a+Math.PI/8,2.69)
  kit.put(new T.BoxGeometry(1.71,.012,.025),0xe7c687,.413,a,2.14)
  kit.put(new T.BoxGeometry(.018,.008,2.28),0x383438,.406,a+Math.PI/8,1.16)
 }
 const mesh=kit.finish()
 weatherStone(mesh,granite,2.2)
 return mesh
}
function post(index:number,granite:T.Texture){
 const root=new T.Group(),platform=foundation(granite),house=new T.Group()
 const model=towerSlot(house),shrine=crystalShrine()
 const rim=new T.Mesh(new T.RingGeometry(2.91,2.966,8,1,Math.PI/8),new T.MeshBasicMaterial({color:0xffd476,toneMapped:false,side:T.DoubleSide}))
 rim.rotation.x=-Math.PI/2
 rim.position.y=.39
 root.position.x=locations[index]
 house.position.y=.41
 shrine.root.scale.setScalar(1.66)
 shrine.root.position.y=.4
 root.add(platform,house,shrine.root,rim)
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
   house.visible=site?.kind==='tower'
   shrine.root.visible=site?.kind==='ward'
   rim.visible=focus
   if(site?.kind==='tower'){
    const tower=model.show(site.art as Tower,site.level)
    // Keep the bolt rail in three-quarter view on either side of the gate.
    const view=focus&&index%2?-1:1
    house.scale.set(1.08,1.08*(.68+.32*rise),1.08)
    const azimuth=(focus?-.24*view:.196)+.055*Math.sin(time*.56)
    tower.update(time,quiet,false,age,azimuth)
   }else model.clear()
   if(site?.kind==='ward'){
    shrine.root.scale.setScalar(1.66*(.57+rise*.43))
    shrine.update(site.art as Formation,site.level,time,quiet)
   }
   return changed||moving!==(age<1)
  },
  dispose(){model.clear();shrine.dispose()}
 }
}

export function bastion(environment:T.Texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.2,440)
 scene.environment=environment
 scene.environmentIntensity=.39
 const world=bastionWorld(scene)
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
   pins=Array.from(document.querySelectorAll('[data-pin]'))
   wings=Array.from(document.querySelectorAll('[data-wing]'))
   if(opening){init=false;revision=plan.revision}
  },
  render(renderer:T.WebGLRenderer,g:Game,plan:DefensePlan,dt:number,quiet:boolean){
   const w=innerWidth,h=innerHeight,aspect=w/h,i=plan.selected
   if(!quiet)clock+=dt
   const time=quiet?0:clock
   world.update(time,quiet,g.campaign)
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
    const tower=building?.kind==='tower'
    const y=tower ? .41+towerHeight(building.level)*1.08 : building?3.1:.65
    anchor(pin,locations[j],y,0,tower)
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
   for(const p of posts)p.dispose()
   granite.dispose()
   const resources=new Set<T.Material|T.BufferGeometry|T.Texture>()
   scene.traverse(m=>{
    if(m instanceof T.DirectionalLight)m.shadow.dispose()
    if(m instanceof T.InstancedMesh)m.dispose()
    if(m instanceof T.Mesh||m instanceof T.Sprite||m instanceof T.Points){
     if(!(m instanceof T.Sprite))resources.add(m.geometry)
     for(const mat of Array.isArray(m.material)?m.material:[m.material]){
      resources.add(mat)
      for(const v of Object.values(mat))if(v instanceof T.Texture&&v!==environment)resources.add(v)
     }
    }
   })
   resources.forEach(r=>r.dispose())
  }
 }
}
