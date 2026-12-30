import * as T from 'three'
import type {Campaign} from './campaigns'
import {passLens,passPitch} from './guardianFormation'
import {beachEye} from './shore'
import {camera as cfg} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'

type Point=[number,number,number]
type Approach={entry:Point,bank:Point,subject:Point,lens:number}

// Start above the friendly side, looking through a landmark on one flank.
// The port lights, dragon columns, shrines, lotus islands and chains line up
// with fieldRelics. The eye never crosses the enemy lanes in front of the wall.
const routes:Record<Campaign,Approach>={
 coast:   {entry:[-15,39,23],bank:[-8,28,13],subject:[23,1,-41],lens:54},
 mountain:{entry:[10,27,17],bank:[8,15,10],subject:[-21,6,-39],lens:51},
 grove:   {entry:[-7,18,14],bank:[-6,11,9],subject:[11,4,-23],lens:53},
 heaven:  {entry:[14,31,19],bank:[6,21,13],subject:[-23,7,-39],lens:58},
 abyss:   {entry:[-8,21,14],bank:[-3,12,8],subject:[8,3,-19],lens:54}
}

const causeway:Approach={entry:[-12,24,19],bank:[-6,15,9],subject:[10,1,-39],lens:53}

export function arrivalFlight(zone:Campaign,unified=true){
 const legacy=zone==='coast'&&!unified
 const {entry,bank,subject,lens}=legacy?causeway:routes[zone]
 const height=zone==='coast'&&unified?beachEye:7
 const pitch=legacy?-8:passPitch[zone]
 const endLens=legacy?cfg.defaultFov:passLens[zone]
 const eye=new T.CubicBezierCurve3(
  new T.Vector3(...entry),new T.Vector3(...bank),
  new T.Vector3(0,height+1.8,6),new T.Vector3(0,height,0))
 const look=new T.Vector3(...subject)
 const horizon=new T.Vector3(0,height-subject[2]*Math.tan(T.MathUtils.degToRad(pitch)),subject[2])
 const target=new T.Vector3()
 return (progress:number,camera:T.PerspectiveCamera)=>{
  // Carry speed through the clouds and brake continuously to a stationary
  // shot. Centre the lane only after the landmark has come into view.
  const t=T.MathUtils.clamp(progress,0,1)
  const glide=t*(1+t-t*t)
  const align=T.MathUtils.smoothstep(t,.1,1)
  eye.getPoint(glide,camera.position)
  camera.lookAt(target.lerpVectors(look,horizon,align))
  const narrow=2*Math.atan((zone==='coast'&&unified?.76:.636)/camera.aspect)
  camera.fov=Math.max(T.MathUtils.lerp(lens,endLens,align),Math.min(96,T.MathUtils.radToDeg(narrow)))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
}
