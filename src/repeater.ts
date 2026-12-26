export const boltGoal=5
export const rapidCount=10
const speedBonus=1.6

// One direct hit per bolt. A missed rapid bolt still spends a round, but
// it cannot recover mana or start building another volley.
export class Repeater {
 charge=0
 left=0
 private pending:'normal'|'rapid'|undefined
 private readyAt=0

 fire(now:number,rate:number,held:boolean){
  const rapid=this.left>0
  this.pending=rapid?'rapid':'normal'
  if(rapid)this.left--
  const interval=1/(rate*(rapid?speedBonus:1))
  // The renderer can cross a deadline partway through a frame (up to 100ms).
  // Retain that fraction only for a held trigger, never bank idle time.
  const late=now-this.readyAt
  const carry=held&&this.readyAt>0&&late>0&&late<=.1+1e-9&&late<interval?late:0
  const wait=interval-carry
  this.readyAt=now+wait
  return wait
 }

 resolve(damaged:boolean){
  const shot=this.pending
  this.pending=undefined
  if(!shot||!damaged)return 0
  if(shot==='rapid')return 1
  if(++this.charge===boltGoal){
   this.charge=0
   this.left=rapidCount
  }
  return 0
 }

 // Hitscan ends in the same tick. Only confirmed points and remaining
 // rapid bolts persist through a reload, pause or weapon change.
 cancelShot(){
  this.pending=undefined
 }
}
