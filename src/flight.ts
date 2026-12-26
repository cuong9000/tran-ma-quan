import type {Enemy} from './game'
import {flight} from './balance.json'

export const airTracks = [-1, 1, 0] as const
const smooth = (u:number) => u*u*(3-2*u)

// One clock drives both the path and the attack. The simulation pauses age
// during frost, so a frozen dive cannot land a hit or start another warning.
export function fly(e:Enemy) {
  const approach=flight.approachDistance/e.def.speed
  const diveAt=approach+flight.hover
  const strikeAt=diveAt+flight.dive
  const period=strikeAt+flight.climb
  const t=(e.age+1e-9)%period
  const previous=e.phase
  const high=e.id==='storm_hawk'?3:0
  const side=e.track||1
  let distance:number,altitude:number,curve:number

  if(t<approach){
    e.phase=0
    const u=t/approach
    distance=32+flight.approachDistance*(1-smooth(u))
    altitude=18+high+2*(1-u)+1.4*Math.sin(Math.PI*u)
    curve=.13*Math.sin(Math.PI*u)
  }else if(t<diveAt){
    e.phase=1
    const u=(t-approach)/flight.hover
    distance=32
    altitude=18+high+.35*Math.sin(2*Math.PI*u)
    curve=0
  }else if(t<strikeAt){
    e.phase=2
    const u=(t-diveAt)/flight.dive
    distance=32-18*u*u
    altitude=18+high-(9+high)*u*u
    curve=-.05*Math.sin(Math.PI*u)
  }else{
    e.phase=3
    const u=(t-strikeAt)/flight.climb
    distance=14+(18+flight.approachDistance)*smooth(u)
    altitude=9+(11+high)*smooth(u)+3*Math.sin(Math.PI*u)
    curve=.24*Math.sin(Math.PI*u)
  }
  e.x=distance*(e.track*.36+side*curve)
  e.y=altitude
  e.z=-distance
  e.attack=(strikeAt-t+period)%period
  e.weak=e.critical=e.phase===1||e.phase===2
  return previous===2&&e.phase===3
}
