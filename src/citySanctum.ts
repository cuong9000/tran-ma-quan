import {Surface} from './gateCitadel'
import {craft,roof,gem,gold,bronze,wood,slate,lantern,sides,ring,PI,type Point} from './cityHallsKit'

// Jade pavilion on the axis of the main road. Its phoenix guards the hall
// even before a guardian is affordable in combat.
export function citySanctum(){
 const k=craft(),{root,masonry:m,brass:b,lit:l}=k
 root.position.set(0,0,-6.99)
 root.name='Guardian Hall'
 const jade=0x13604d,ivory=0xeacca4
 for(let i=0;i<3;i++){
  m.block(0,.087+.171*i,0,4.32-.21*i,.169,3.52-.21*i,i===1?jade:slate)
  b.block(0,.163+.171*i,0,4.37-.21*i,.038,3.57-.21*i,gold)
  m.block(0,.085+i*.091,2.12-.264*i,1.73,.17+.18*i,.3,ivory)
 }
 roof(k,false,0,2.18,-.14,2.18,1.61,.76,true,true)
 m.block(0,1.26,-.52,3.39,1.64,1.14,wood)
 m.block(0,1.24,.04,1.44,1.62,.21,jade)
 for(const s of sides){
  for(const x of [.768,1.62]){
   m.rod([x*s,.51,.93],[x*s,2.17,.93],.117,wood,.101,8)
   for(const y of [.52,.68,1.87,2.043])b.rod([x*s,y,.93],[x*s,y+.113,.93],.143,gold,.135,8)
  }
  lantern(k,1.851*s,2.24,1.324)
  l.block(s*1.186,1.337,.095,.695,1.2,.102,0xffad4c)
  for(let i=0;i<3;i++)m.block(s*(.978+i*.207),1.337,.167,.044,1.2,.057,wood)
  for(let i=0;i<5;i++)m.block(s*1.186,.817+.25*i,.177,.681,.031,.051,wood)
  // Raised gilded feathers on both sides of the floating green seal.
  for(let j=0;j<5;j++){
   const v=j*.13
   const p=(x:number,y:number,z:number):Point=>[x*s,2.28+y-v,1.614+z]
   const a=p(.132,.078,0),end=p(1.369-v,.68-.31*v,-.065)
   const edge=p(.704,.31,.113)
   b.quad(a,p(.792,.19,0),end,edge,j%2?gold:bronze)
   b.quad(a,edge,end,p(.712,.43,.01),ivory)
  }
 }
 const seal=k.pivot('Spirit seal',0,2.16,1.753),jewel=new Surface()
 for(const r of [.389,.481])ring(b,0,2.16,1.746,r,.036,gold,PI*.5)
 gem(jewel,0,0,0,.266,.405,0x55ffcd)
 gem(jewel,0,0,.184,.103,.234,0xffffff)
 k.attach(jewel,'Jade',k.light,seal)
 const light=k.halo(0,2.17,1.842,2.4,0x42ffc5)
 k.bake()
 return {root,update(time:number){
  seal.rotation.y=time*.98
  light.material.opacity=.69+.21*Math.cos(time*2.7)
 }}
}
