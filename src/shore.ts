import type {Enemy} from './game'

// Metres from the keep. The beach rises one metre over the last 20 m of wet sand.
export const shoreDepth=34
export const sandSlope=.05
export const sandHeight=(z:number)=>Math.max(0,Math.min(1,(shoreDepth+z)*sandSlope))
export const beachEye=19.5

// The held bow, bowstring and projectile use the same local grip and clock.
export const bowRest=[.406,1.075,.32] as const
export const bowAim=[.23,1.71,.535] as const
export const arrowFlight=.72
export function aimingFromShore(e:Enemy){
 return e.beach&&e.id==='archer'&&e.critical&&e.stop!==undefined&&e.z===-e.stop
}
export function bowLift(left:number){
 return rise((1.2-left)/.38)*rise((left-.25)/.31)
}
export function bowTension(left:number){
 return rise((left-arrowFlight)/.085)
}

// The vertex shader and floating wreckage sample the same three wave trains.
export const swells=[
 [.16,1.19,1.61,.124],
 [-.71,1.61,2.31,.084],
 [.88,.78,1.84,.063]
] as const
function rise(t:number){
 t=Math.min(1,Math.max(0,t))
 return t*t*(3-2*t)
}
export function waterLevel(x:number,z:number,time:number,storm:number){
 let height=0
 for(let i=0;i<swells.length;i++){
  const s=swells[i]
  height+=s[3]*Math.sin(s[0]*x+s[1]*z-s[2]*time)
 }
 return height*rise((-z-shoreDepth)/6)*(1-rise((-z-85)/60))*(1+.43*storm)
}

// World-space contact points shared by the plank mesh, deck queue and march.
export const gangway={bow:5,run:3,deck:2.45,wade:.35,file:.65,interval:.7}
export const rampTip=shoreDepth+3
export const rampStart=rampTip+gangway.run
