import {mapCampaigns,type Campaign} from './campaigns'
import {trialIds,type Trial} from './challenge'
import {readBest} from './honours'
import type {CampaignRecord} from './save'

export type AtlasProgress={
 save?:CampaignRecord
 completed:number
 best?:{stars:number,seconds:number|null,accuracy:string,mode:Trial,legacy:boolean}
}

type Reader=(id:Campaign,mode:Trial,paced:boolean)=>ReturnType<typeof readBest>

// A retained checkpoint can be older or newer than the player's best clear.
// Never compare times or medals across the two wave formats.
function bestClear(id:Campaign,read:Reader){
 for(const paced of [true,false]){
  for(let i=trialIds.length-1;i>=0;i--){
   const mode=trialIds[i]
   const medal=read(id,mode,paced)
   if(medal)return {...medal,mode,legacy:!paced}
  }
 }
}

export function atlasProgress(slots:Partial<Record<Campaign,CampaignRecord>>,read:Reader=readBest):AtlasProgress[]{
 return Object.values(mapCampaigns).map(id=>{
  if(!id)return {completed:0}
  const save=slots[id]
  // A camp stores the wave just cleared. Other saves record the next wave.
  const completed=save?save.wave-(save.version===2&&save.intermission?0:1):0
  return {save,completed,best:bestClear(id,read)}
 })
}
