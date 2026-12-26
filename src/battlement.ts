import {Forge,brass,gold,iron,edge,ember} from './meshForge'

// A stepped outer face under the player's feet. The open centre preserves
// the original sight-line to the nearest file of ground attackers.
export function battlement(){
 const f=new Forge()
 for(const side of [-1,1]){
  for(let step=0;step<9;step++){
   const u=step/8,y=1+u*3.47,z=-9+u*4.36
   for(let i=0;i<5;i++){
    const x=side*(1.25+1.53*i+(step%2)*.19)
    f.box([x,y-.48,z],[1.51,.86,.58],(i+step)%2?0x504758:0x433b4a)
    if(!i)f.box([x-side*.71,y-.069,z],[.084,.12,.56],brass)
    if(step===8){
     f.box([x,y-.018,z],[1.51,.12,.73],edge)
     f.box([x,y+.05,z-.26],[1.52,.018,.052],gold)
    }
   }
  }
  for(let i=0;i<3;i++){
   const x=side*(.58+2.2*i)
   f.box([x,3.67,-4.25],[.59,1.63,.72],iron)
   f.box([x,4.41,-4.25],[.63,.11,.74],brass)
   f.box([x,4.53,-4.25],[.74,.16,.88],edge)
   f.rod([x,4.61,-4.25],[x,4.8,-4.25],.22,brass,.12)
   f.oval([x,4.81,-4.25],[.11,.11,.11],ember)
  }
 }
 return f.finish('parapet')
}
