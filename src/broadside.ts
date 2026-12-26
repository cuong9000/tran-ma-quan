import type {Enemy} from './game'
import {beachEye} from './shore'

// Port and starboard alternate. The two escorts previously applied six
// damage each every 2.5s. Two 14-damage rounds per 6s keep similar pressure.
export const volleyPeriod=6
export const chargeSeconds=1.3
export const flightSeconds=2.3
export const muzzleHeight=2.56
export const muzzleReach=6.1
type Point={x:number,y:number,z:number}

// Evaluate the same world-space arc for collision, the visible pearl and
// every sample of its wake. Age stops while frozen, including the time fuse.
export function shellPoint(p:Point,age:number,out:Point){
 const t=Math.max(0,Math.min(1,age/flightSeconds))
 const side=Math.sign(p.x)
 // Bend in from the flank, then straighten for the last approach. A
 // straight line to the eye hides the whole flame trail behind the core.
 out.x=(1-t)*p.x+side*t*1.8-side*24*t*(1-t)
 out.y=(1-t)*p.y+t*(beachEye-5.5)+13*t*(1-t)
 out.z=(1-t)*p.z-t*6.8
}

export function sailShot(e:Enemy){
 shellPoint(e.launch!,e.age,e)
 e.attack=Math.max(0,flightSeconds-e.age)
 return e.attack<=1e-9
}

export function discharge(ship:Enemy,shell:Enemy){
 shell.track=ship.track
 shell.launch={x:ship.x,y:ship.y+muzzleHeight,z:ship.z+muzzleReach}
 shell.critical=true
 sailShot(shell)
 ship.critical=false
 ship.lastSurge=ship.age
 ship.attack=volleyPeriod
}
