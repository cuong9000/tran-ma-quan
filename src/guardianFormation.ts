import type {Campaign} from './campaigns'
import type {SummonId} from './command'
import {beachEye} from './shore'

// Calibrate against the forward, unzoomed view. No mouse, zoom or screen
// dimensions are used to place an ally or determine its combat range.
export const passLens={coast:62,mountain:49,grove:51,heaven:55,abyss:52} as const
export const passPitch={coast:-31.5,mountain:0,grove:-8,heaven:10,abyss:-5} as const
const rad=Math.PI/180
const coastDepth=27
const shoreLens=Math.tan(passLens.coast*rad/2)
const shorePitch=passPitch.coast*rad
const side=(id:SummonId)=>id==='immortal'||id==='phoenix'?1:-1
const flying=(id:SummonId)=>id==='dragon'||id==='phoenix'

// Express the coastal patrol in the local gate's units. Preserve the
// playable depth of each lane. A low view over a dense column of troops
// needs the tiger and turtle above the front rank, clear of the weapon.
function station(zone:Campaign,id:SummonId){
 const depth=zone==='coast'?coastDepth:19
 const fly=flying(id),ground=id==='tiger'||id==='turtle'
 const elevation=ground?2.3:fly?8.7:5.6
 const dy=elevation-beachEye
 const coastHalf=(coastDepth*Math.cos(shorePitch)+dy*Math.sin(shorePitch))*shoreLens
 const vertical=(dy*Math.cos(shorePitch)-coastDepth*Math.sin(shorePitch))/coastHalf
 const pitch=passPitch[zone]*rad,lens=Math.tan(passLens[zone]*rad/2)
 const y=zone==='coast'?elevation:7+depth*Math.tan(pitch+Math.atan(vertical*lens))
 const half=(depth*Math.cos(pitch)+(y-7)*Math.sin(pitch))*lens
 const ratio=zone==='coast'?1:half/coastHalf
 // Leave room for the reticle as the flying pair bank towards the centre.
 const x=side(id)*Math.max(5.4,7.6*ratio)
 return {x,y,depth,orbit:ratio,scale:ratio*coastDepth/depth}
}

function line(zone:Campaign){
 return {dragon:station(zone,'dragon'),tiger:station(zone,'tiger'),phoenix:station(zone,'phoenix'),
  turtle:station(zone,'turtle'),immortal:station(zone,'immortal')}
}

export const guardianStations={coast:line('coast'),mountain:line('mountain'),grove:line('grove'),
 heaven:line('heaven'),abyss:line('abyss')}

export function guardianSpawn(zone:Campaign,id:SummonId,age:number){
 const {x,y,depth,orbit}=guardianStations[zone][id]
 const radius=flying(id)?orbit:0
 return {x:x+3.6*radius*Math.sin(age*1.36),y,z:-depth+2.6*radius*Math.cos(age*1.36)}
}
