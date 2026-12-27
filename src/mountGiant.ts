import * as T from 'three'
import type {Enemy} from './game'
import {siege} from './balance.json'

const smooth=T.MathUtils.smoothstep
const sides=[-1,1]

// Retain the model-space coordinates in Forge. Shift each baked mesh only
// once so later rotations are around the cervical joint or the elbow.
export function giantJoint(parent:T.Group,part:T.Group,name:string,x:number,y:number,z:number){
 part.name=name
 part.position.set(x,y,z)
 for(const child of part.children)child.position.copy(part.position).negate()
 parent.add(part)
}

// Read only the simulation clocks. A paused or pooled model must reproduce
// exactly the same pose after a retry, including the impact recovery.
export function animateBull(m:T.Group,e:Enemy,reduced:boolean){
 const t=reduced?0:e.age
 const moving=!reduced&&!e.blocked&&e.z< -(e.stop??siege.bullStop)
 const beat=t*3.22
 const stride=moving?Math.sin(beat):0
 const warn=!reduced&&e.critical?siege.warning-e.attack:0
 const raise=smooth(warn,0,1.44)
 const swing=smooth(warn,siege.warning-.42,siege.warning)
 const elapsed=reduced?5:t-(e.lastSurge??-5)
 const strike=elapsed>=0?1-smooth(elapsed,.08,.74):0
 const recoil=elapsed>=0?Math.sin(Math.PI*smooth(elapsed,.06,.5)):0
 const guard=raise*(1-swing)
 const weight=swing+strike
 // Sink through the hips while bracing, then rise slightly under the
 // returning hammer. The chest gem remains fixed to the hit mesh.
 const heave=.108*stride*stride-.19*guard-.155*weight+.08*recoil
 m.position.y+=heave
 m.rotation.x=0
 const skull=m.getObjectByName('bull-poll')!
 skull.rotation.set(.043*Math.sin(t*2.11)-.168*guard+.129*weight-.047*recoil,
   .063*stride-.13*guard,.032*stride)
 for(const s of sides){
  const leg=m.getObjectByName('hoof'+s)!
  const angle=s*stride*.296
  // Rotate the planted foot about its contact patch. Compensate for the
  // tilted volume of the toes and the rear heel, whichever is lower.
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const toe=3.31*cos+.643*sin+Math.hypot(.389*cos,1.016*sin)
  const heel=3.23*cos+.29*sin+Math.hypot(.48*cos,1.13*sin)
  const lift=moving?.427*Math.max(0,-s*Math.cos(beat))**2:0
  leg.position.y=Math.max(toe,heel)+lift-heave
  leg.rotation.x=angle
  const arm=m.getObjectByName('arm'+s)!
  const elbow=arm.getObjectByName('elbow')!
  const leading=s>0
  arm.rotation.x=-.172*s*stride+(leading?-1.32*guard+.276*weight-.065*recoil:-.28*guard+.115*weight)
  arm.rotation.z=s*(.08+.147*guard)
  elbow.rotation.x=leading?-.691*guard+.067*weight-.18*recoil:-.113*stride-.356*guard+.18*weight
 }
}
