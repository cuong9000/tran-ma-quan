import type {Campaign} from './campaigns'
import {ramparts,wingScale,padRise} from './rampart'
import {beachEye} from './shore'

type Stone=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,lean?:number,crack?:boolean,yaw?:number)=>void
const gold=0xe6bb68,bronze=0x915324,ink=0x302f3b

// Eyes and the projectile aiming plane never move. The firing step is set
// below the existing camera and both stairs descend to the same wall walk.
export function terraceLayout(zone:Campaign){
 const site=ramparts[zone]
 const top=(zone==='coast'?beachEye:7)-1.58
 const deck=site.y-padRise*wingScale(zone)
 const half=1.97,steps=Math.ceil((top-deck)/.255)
 const rise=(top-deck)/steps,run=zone==='coast'?.508:.55
 return {top,deck,half,steps,rise,run,toe:half+steps*run}
}

export function gateTerrace(zone:Campaign,stone:Stone,low:boolean){
 const {x,stone:ash,cap}=ramparts[zone]
 const {top,deck,half,steps,rise,run,toe}=terraceLayout(zone)
 const u=wingScale(zone)
 // The player stands right by the lip, so aiming down at the nearest
 // ground attackers never requires looking through the platform.
 const front=-.37,back=7.35
 const center=(front+back)/2
 stone(0,top-10.21,center,2*half,20,back-front,ash)
 stone(0,top-.125,center,2*half+.045,.25,back-front,cap)
 stone(0,top+.009,front+.06,2*half,.018,.112,bronze)
 stone(0,top+.021,front+.056,2*half,.008,.028,gold)
 const lip=-1.46,depth=back-lip,z=(back+lip)*.5
 for(const s of [-1,1]){
  const end=x-2.57*u,span=end-half
  // A full-width solid course overlaps the turned wing under its paving.
  stone(s*(half+span/2),deck-10.25,z,span+.04,20,depth,ash)
  stone(s*(half+span/2),deck-.159,z,span+.04,.265,depth,cap)
  stone(s*(half-.17),top+.012,center,.18,.024,back-front,ink)
  stone(s*(half-.17),top+.028,center,.042,.012,back-front,gold)
  // Recessed tread, bevel and thin metal nosing. Use tall risers to
  // seal the staircase even at the maximum downward pitch.
  for(let j=0;j<steps;j++){
   const h=(steps-j)*rise,d=half+(j+.5)*run
   stone(s*d,deck+h*.5-.059,z,run+.004,h+.032,depth,ash)
   stone(s*d,deck+h-.063,z,run+.018,.097,depth,cap)
   if(j===0||j===steps-1||!low&&j%4===0)
    stone(s*(d+run*.38),deck+h-.009,z,.044,.014,depth, j===0||j===steps-1?gold:bronze)
   for(const a of [-1,1]){
    const edge=z+a*(depth*.5-.123)
    stone(s*d,deck+h+.046,edge,run+.005,.286,.267,ash)
    stone(s*d,deck+h+.206,edge,run+.005,.056,.299,cap)
   }
  }
  // Inlaid strings mark the upper landing, the lower one and the turn.
  for(const a of [-1,1]){
   const edge=z+a*(depth*.5-.142)
   for(const d of [half+.19,toe+.084]){
    const y=d<toe?top:deck,post=d<toe?.48:.732
    stone(s*d,y+post/2,edge,.424,post+.034,.407,ash)
    stone(s*d,y+post,edge,.477,.079,.487,bronze)
    stone(s*d,y+post+.082,edge,.52,.095,.518,cap)
    stone(s*d,y+post+.154,edge,.281,.056,.284,gold)
   }
   const cut=a===-1?x-10.22*u:x-4.05*u
   const n=Math.floor((cut-toe)/1.12)
   if(n<=0)continue
   stone(s*(cut+toe)/2,deck+.109,edge,cut-toe,.282,.334,ash)
   for(let i=0;i<n;i++){
    const p=s*(toe+(i+.5)*(cut-toe)/n)
    stone(p,deck+.447,edge,.59,.407,.369,ash)
    stone(p,deck+.67,edge,.67,.092,.427,cap)
   }
  }
 }
}
