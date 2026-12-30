import * as T from 'three'
import {sites,approachYaw} from './atlasLand'

type Frame=Pick<DOMRect,'width'|'height'|'left'|'top'>
type Pose={x:number,y:number,z:number,yaw:number,pitch:number,distance:number,stretch:number,close:number}
const initial=():Pose=>({x:0,y:0,z:0,yaw:0,pitch:0,distance:0,stretch:1,close:0})
const {sin,cos,max,min}=Math
const fov=33,frustum=2*Math.tan(fov*Math.PI/360)

// Keep the entire sea in the WebGL viewport. Shift the optical centre so the
// visible region between the controls and the details panel frames each shot.
export function atlasCamera(){
 const camera=new T.PerspectiveCamera(fov,1,.24,260)
 const from=initial(),pose=initial(),goal=initial(),target=new T.Vector3()
 const keys=Object.keys(pose) as (keyof Pose)[]
 let dest=-2,phase=1,lift=0
 const offset=new T.Vector2()
 const focusFrom=sites.map(()=>0),focus=focusFrom.slice()
 return {
  camera,pose,focus,
  reset(){dest=-2;focus.fill(0)},
  update(width:number,height:number,frame:Frame,index:number,close:boolean,dt:number,quiet:boolean,departure?:number):boolean{
   const leaving=departure!==undefined
   // A keyboard activation can arrive before the first rendered map frame.
   if(leaving&&dest===-2)this.update(width,height,frame,index,close,0,true)
   const next=leaving?-3:close?index:-1
   const fit=(w:number,h:number)=>max(w/frame.width,h/frame.height)*height/frustum
   const ratio=frame.width/frame.height
   if(leaving){
    const [x,z]=sites[index]
    // Aim at the actual portal of each miniature, not the roof.
    Object.assign(goal,{x,y:[1.34,1.32,1.67,2.47,1.45][index],z,
     yaw:[.17,-.22,.13,-.22,.12][index],pitch:.095,stretch:1,
     distance:4.6*max(1,min(1.64,.88*height/width)),close:1})
   }else if(close){
    const [x,z]=sites[index]
    Object.assign(goal,{x,y:index===3?2.55:2.16,z,yaw:approachYaw[index],
     pitch:.43,stretch:1,distance:fit(9.5,index===3?8.5:7.8),close:1})
   }else{
    const stretch=min(1.6,max(.83,1.55/ratio))
    Object.assign(goal,{x:0,y:.6,z:1.2*stretch,yaw:0,pitch:.86+.14*(stretch-1),
     stretch,distance:fit(36,21*stretch+4.2),close:0})
   }
   if(dest!==next){
    Object.assign(from,pose)
    if(leaving){
     offset.set(camera.view?.offsetX??0,camera.view?.offsetY??0)
    }
    for(let i=0;i<focus.length;i++)focusFrom[i]=focus[i]
    // Pull up over intervening ridges, even if another choice interrupts us.
    phase=dest===-2?1:0
    lift=leaving?0:pose.close*goal.close*min(13,Math.hypot(goal.x-from.x,goal.z-from.z)*.69)
    dest=next
   }
   phase=leaving?T.MathUtils.clamp(departure,0,1):quiet?1:min(1,phase+dt/(lift>1?1.24:1.02))
   const t=T.MathUtils.smoothstep(phase,0,1)
   for(const k of keys)pose[k]=T.MathUtils.lerp(from[k],goal[k],t)
   if(leaving&&from.distance>0){
    // Logarithmic dolly. Re-centre faster than the descent so the destination
    // stays in frame even on a last-second change from the opposite coast.
    const steer=1-(1-t)**2
    pose.x=T.MathUtils.lerp(from.x,goal.x,steer)
    pose.z=T.MathUtils.lerp(from.z,goal.z,steer)
    pose.stretch=T.MathUtils.lerp(from.stretch,1,steer)
    pose.distance=from.distance*(goal.distance/from.distance)**t
   }
   for(let i=0;i<focus.length;i++)focus[i]=T.MathUtils.lerp(focusFrom[i],Number(i===(leaving?index:dest)),t)
   const arc=4*t*(1-t)*lift
   if(arc>0){
    // Store the actual pitch and range, including the flyover. A subsequent
    // tap now departs exactly where the previous frame left the camera.
    const rise=sin(pose.pitch)*pose.distance+arc,run=cos(pose.pitch)*pose.distance
    pose.pitch=Math.atan2(rise,run)
    pose.distance=Math.hypot(run,rise)
   }
   const {x,y,z,yaw,pitch,distance:d}=pose
   camera.position.set(x+sin(yaw)*cos(pitch)*d,y+sin(pitch)*d,z+cos(yaw)*cos(pitch)*d)
   camera.lookAt(target.set(x,y,z))
   camera.fov=fov+(leaving?12*t:0)
   const offX=leaving?offset.x*(1-t)**3:(width-frame.width)*.5-frame.left
   const offY=leaving?offset.y*(1-t)**3:(height-frame.height)*.5-frame.top
   camera.setViewOffset(width,height,offX,offY,width,height)
   camera.updateMatrixWorld()
   return phase===1
  }
 }
}
