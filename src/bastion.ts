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
  update(g:Game,plan:DefensePlan|undefined,time:number,dt:number,quiet:boolean,bought:boolean,low:boolean){
   const focus=plan?.selected===index
   const site=focus?plan.current(g):g.garrison.sites[index]
   const token=(site?.art??'')+(site?.level??0)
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
    tower.update(time,quiet,low,age,azimuth)
   }else model.clear()
   if(site?.kind==='ward'){
    const ward=shrine.show(site.art as Formation,site.level)
    ward.root.rotation.y=focus?index%2?-.21:.21:-.28
    ward.update(time,quiet,low,age)
   }else shrine.clear()
   return changed||moving!==(age<1)
  },
  dispose(){model.clear();shrine.clear()}
 }
}

// The four real structures stay on the same parapet while the camera travels.
// Only the selected slot in construction may use a speculative model.
export const postScale=.446
export const postZ=11.84
export function bastion(scene:T.Scene,granite:T.Texture,environment:T.Texture){
 const postX=locations.map(x=>x*.66)
 const posts=locations.map((_,i)=>post(i,granite))
 posts.forEach(({root},i)=>{
  root.position.set(postX[i],.01,postZ)
  root.scale.setScalar(postScale)
  scene.add(root)
 })
 let gallery:ReturnType<typeof wardGallery>|undefined
 let revision=0
 let pins:HTMLElement[]=[],wings:HTMLElement[]=[]
 const projected=new T.Vector3()
 function anchor(camera:T.PerspectiveCamera,el:HTMLElement,x:number,y:number,z:number,tower=false){
  projected.set(x,y,z).project(camera)
  const left=Math.round((projected.x+1)*.5*innerWidth)+'px'
  const height=(1-projected.y)*.5*innerHeight
  const top=Math.round(tower?Math.max(innerHeight<500&&innerWidth>=innerHeight?68:49,height-31):height)+'px'
  if(el.style.left!==left)el.style.left=left
  if(el.style.top!==top)el.style.top=top
 }
 return {
  postX,
  pick(ray:T.Raycaster,shown:(hit:T.Intersection)=>boolean){
   return posts.findIndex(p=>p.root.visible&&ray.intersectObject(p.root,true).some(shown))
  },
  refresh(plan?:DefensePlan){
   if(plan?.choosing){
    gallery??=wardGallery(environment)
    gallery.refresh()
   }else if(gallery){gallery.dispose();gallery=undefined}
   pins=Array.from(document.querySelectorAll('[data-pin]'))
   wings=Array.from(document.querySelectorAll('[data-wing]'))
  },
  cards(renderer:T.WebGLRenderer,g:Game,plan:DefensePlan,time:number,quiet:boolean){
   gallery?.render(renderer,g.garrison.sites[plan.selected]!.level,time,quiet)
  },
  update(g:Game,plan:DefensePlan|undefined,time:number,dt:number,quiet:boolean,low:boolean){
   let refresh=false
   for(const post of posts){
    post.root.visible=g.unified
    if(post.update(g,plan,time,dt,quiet,!!plan&&revision!==plan.revision,low))refresh=true
   }
   if(plan)revision=plan.revision
   return refresh
  },
  anchor(camera:T.PerspectiveCamera,g:Game,ready:boolean){
   pins.forEach((pin,j)=>{
    const building=g.garrison.sites[j]
    const y=building ? padRise+towerHeight(building.level)*buildingScale : .65
    anchor(camera,pin,postX[j],y*postScale,postZ,!!building)
    pin.style.visibility=ready?'visible':'hidden'
   })
   wings.forEach((element,j)=>{
    anchor(camera,element,j?7.92:-7.92,innerHeight<500?-.68:-1.22,13.79)
    element.style.visibility=ready?'visible':'hidden'
   })
  },
  dispose(){
   gallery?.dispose()
   for(const p of posts)p.dispose()
  }
 }
}
