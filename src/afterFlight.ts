import * as T from 'three'
import type {Campaign} from './campaigns'

type Shot=[number,number,number,number,number,number,number]
// Five beats per route. Eye, subject and vertical field of view. The arc
// begins above the defence, descends beside a relic, then opens to the horizon.
const routes:Record<Campaign,Shot[]>={
 coast:[
  [-14,19,-2, 1,1,-36,56],[-7,10,-12, 3,1.8,-35,50],
  [6,5.9,-24, 11,2,-42,43],[7,7.4,-35, 0,2,-51,49],
  [1,16,-42, -10,3,-73,54]
 ],
 mountain:[
  [10,20,-3, 0,1,-30,54],[5,10,-10, -5,2,-27,49],
  [-2,6.3,-16.5, -7.9,2.2,-23.5,51],[-5,9,-30, 0,2,-43,49],
  [-1,15,-39, 6,4,-75,55]
 ],
 grove:[
  [-9,14,-3, 0,2,-29,56],[-7,8,-12, 2,2,-29,49],
  [1,5.8,-22, 7,3,-34,44],[6,7.5,-29, 0,2,-44,48],
  [5,13,-39, -5,5,-69,54]
 ],
 heaven:[
  [14,24,-2, 1,1,-39,57],[6,14,-13, 5,3,-41,49],
  [-5,9.4,-25, .4,6.6,-39,47],[-7,10,-36, 3,3,-53,47],
  [-1,19,-44, 6,6,-79,54]
 ],
 abyss:[
  [-12,19,-2, 0,1,-36,56],[-5,10,-12, -2,2,-37,47],
  [5,5.7,-23, -2,3,-40,43],[8,7,-33, 2,2,-50,48],
  [0,13,-42, -4,4,-80,54]
 ]
}

export const duration=8,unlock=3
export const defeatDuration=6
export function victoryFlight(region:Campaign,lost=false){
 const shots:Shot[]=lost?[
  [-8,16,1, 1,4,-14,57],[-4,10,1, 1,4,-12,52],
  [1,6.5,0, 0,4,-13,48],[4,5,-1, -1,3.5,-11,51],
  [7,8,1, -1,3,-13,59]
 ]:routes[region]
 const curve=(offset:number)=>new T.CatmullRomCurve3(shots.map(row=>new T.Vector3().fromArray(row,offset)),false,'catmullrom',.45)
 const eye=curve(0),target=curve(3),focus=new T.Vector3()
 return (seconds:number,camera:T.PerspectiveCamera,reduced:boolean)=>{
  const t=reduced?.32:T.MathUtils.clamp(seconds/(lost?defeatDuration:duration),0,1)
  const p=.54*t+.46*t*t*(3-2*t)
  eye.getPoint(p,camera.position)
  camera.lookAt(target.getPoint(p,focus))
  const f=p*(shots.length-1),i=Math.min(shots.length-2,Math.floor(f))
  const fov=T.MathUtils.lerp(shots[i][6],shots[i+1][6],T.MathUtils.smoothstep(f-i,0,1))
  camera.fov=fov+T.MathUtils.clamp((1.2-camera.aspect)*26,0,21)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
 }
}
