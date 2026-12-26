import coast from '../tran-ma-quan-spec/specs/waves-hai-long-quan.json'
import mountain from '../tran-ma-quan-spec/specs/waves-son-mon.json'
import grove from '../tran-ma-quan-spec/specs/waves-u-minh-coc.json'
import heaven from '../tran-ma-quan-spec/specs/waves-thien-tien-dai.json'
import abyss from '../tran-ma-quan-spec/specs/waves-ma-vuc.json'

export const stages={coast,mountain,grove,heaven,abyss}
export type Campaign=keyof typeof stages
export const campaignNames={coast:'Hải Long Quan',mountain:'Sơn Môn',grove:'U Minh Cốc',heaven:'Thiên Tiên Đài',abyss:'Ma Vực'}
export const mapCampaigns:Partial<Record<number,Campaign>>={0:'mountain',1:'coast',2:'grove',3:'heaven',4:'abyss'}
export const saveKeys:Record<Campaign,number>={coast:1,mountain:2,grove:3,heaven:4,abyss:5}
// The hull, wake and impact effects need the same offset from the track.
export function shipYaw(e:{x:number,z:number,track:number,heading?:number}){
  return e.heading??(Math.atan2(-e.x,-e.z)+(e.track<0?-.28:.36))
}
export function isCampaign(value:unknown):value is Campaign{
  return typeof value==='string'&&Object.hasOwn(stages,value)
}

// File numbers run outwards from the centre. The ranks spread across the
// field at a distance, then converge to the width of the gate.
export const files=[0,-3,3,-6,6,-1,1,-4,4,-2,2,-5,5]
export function fieldX(file:number,depth:number){
  return file*(.98+.056*depth)
}

export function infantryX(file:number,depth:number,offset:number){
  const flank=Math.sign(file)*Math.max(0,Math.abs(file)-3)
  return fieldX(file,depth)+flank*(.045*depth+.23)+offset*Math.max(0,depth-18)*.07
}
// The far side rises behind the front lines, keeping the rear ranks visible.
export function fieldHeight(depth:number){
  return 1+Math.max(0,Math.min(72,depth-78))**2*.0019
}
export const maxTroops=540

// A campaign can change a unit's appearance without changing wave data,
// combat stats, or the identity of existing saves.
export function creature(e:{field?:boolean,id:string,track:number}){
  if(!e.field)return e.id
  if(e.id==='cavalry')return e.track===0?'hellbeast':'wolf'
  if(e.id==='vanguard'||e.id==='infantry'||e.id==='archer')return 'crawler'
  return e.id
}

// Keep the reticle, the spell lock and moving lightning contacts aligned.
export function aimHeight(e:{field?:boolean,id:string,track:number,launch?:object,beach?:boolean}){
  if(e.beach&&e.id!=='cavalry')return 1.14
  return e.id==='abyss_ward'?0:e.id==='demon_emperor'?7.1:e.id==='blood_marshal'?5.64:e.id==='dread_rider'?2.54:
    e.id==='grove_lord'?5.5:e.id==='venom_bloom'?3.1:e.launch?0:creature(e)==='crawler'?.89:e.id==='bull_demon'?5.72:e.id==='catapult'?3:e.field&&e.id==='cavalry'?2.54:1.6
}
export const mountainNames:Record<string,string>={
  vanguard:'Ma Trảo',infantry:'Ma Trảo Giáp',archer:'Độc Trảo',cavalry:'Kỵ Thú'
}
