import {expect,test} from 'vitest'
import {bindBattleInput} from './touchInput'

function setup(){
 const doc=new EventTarget(),orientation=new EventTarget()
 const win=Object.assign(new EventTarget(),{screen:{orientation}})
 const canvas={} as HTMLCanvasElement,fire={dataset:{a:'fire'}}
 const state={active:true,firing:false,tap:false,zoom:false,x:0,y:0}
 const reset=bindBattleInput(doc as Document,win as unknown as Window,canvas,{
  active:()=>state.active,
  fire(down,cancelled){
   state.firing=down
   if(down||cancelled)state.tap=down
  },
  zoom(down){state.zoom=down},
  aim(x,y){state.x+=x;state.y+=y}
 })
 function send(type:string,id:number,target:object=canvas,options:Partial<PointerEvent>={}){
  const event=new Event(type)
  Object.defineProperty(event,'target',{value:target})
  Object.assign(event,{pointerId:id,pointerType:'touch',button:0,clientX:10,clientY:20},options)
  doc.dispatchEvent(event)
 }
 return {send,canvas,fire,state,reset,win,orientation}
}

test('aim and fire retain their own fingers when a third finger touches or a synthetic mouseup arrives',()=>{
 const {send,canvas,fire,state}=setup()
 send('pointerdown',1)
 send('pointerdown',2,fire)
 send('pointerdown',3,canvas,{clientX:500})
 send('pointermove',3,canvas,{clientX:520})
 send('pointermove',1,canvas,{clientX:14,clientY:12})
 send('pointerup',1)
 send('mouseup',1)
 send('pointerdown',4,fire)
 send('pointerup',4,fire)
 expect(state).toMatchObject({firing:true,x:4,y:-8})
 send('pointerup',2,fire)
 send('lostpointercapture',2,fire)
 expect(state).toMatchObject({firing:false,tap:true})
})

test.each(['pointercancel','lostpointercapture'])('%s drops a queued shot but does not interrupt aiming',type=>{
 const {send,canvas,fire,state}=setup()
 send('pointerdown',1)
 send('pointerdown',2,fire)
 send(type,2,fire,{button:-1})
 send('pointermove',1,canvas,{clientY:8})
 expect(state).toMatchObject({firing:false,tap:false,y:-12})
 send('pointerdown',3,fire)
 send(type,1,canvas,{button:-1})
 send('pointermove',1,canvas,{clientY:96})
 expect(state).toMatchObject({firing:true,y:-12})
})

test.each(['blur','resize','change','pagehide','pause'])('%s clears all holds and stale fingers cannot resume the previous drag',type=>{
 const {send,canvas,fire,state,reset,win,orientation}=setup()
 state.zoom=true
 send('pointerdown',1)
 send('pointerdown',2,fire)
 if(type==='pause')reset()
 else (type==='change'?orientation:win).dispatchEvent(new Event(type))
 send('pointermove',1,canvas,{clientX:94})
 expect(state).toMatchObject({firing:false,tap:false,zoom:false,x:0})
 state.active=false
 send('pointerdown',1)
 send('pointerdown',2,fire)
 state.active=true
 send('pointerdown',3)
 send('pointerdown',4,fire)
 send('pointerup',2,fire)
 send('pointermove',3,canvas,{clientX:27})
 expect(state).toMatchObject({firing:true,tap:true,x:17})
})

test('mouse chords release each button independently in either press order',()=>{
 const {send,canvas,state}=setup()
 for(const button of [0,2]){
  const other=2-button
  send('pointerdown',1,canvas,{pointerType:'mouse',button})
  send('mousedown',1,canvas,{pointerType:'mouse',button:other,buttons:3})
  expect(state).toMatchObject({firing:true,zoom:true})
  send('mouseup',1,canvas,{pointerType:'mouse',button})
  expect(state).toMatchObject({firing:button===2,zoom:button===0})
  send('pointerup',1,canvas,{pointerType:'mouse',button:other})
  expect(state).toMatchObject({firing:false,zoom:false})
 }
})

test('simulated mouse id zero can draw, tap and release without dropping the shot',()=>{
 const {send,canvas,state}=setup()
 const press=(button:number,buttons:number)=>send(buttons?'pointerdown':'pointerup',0,canvas,{pointerType:'mouse',button,buttons})
 press(2,2)
 press(0,3)
 press(0,0)
 expect(state).toMatchObject({firing:false,tap:true,zoom:true})
 press(2,0)
 expect(state).toMatchObject({firing:false,tap:true,zoom:false})
 press(0,1)
 expect(state.firing).toBe(true)
 send('pointercancel',0,canvas,{pointerType:'mouse',button:-1})
 expect(state).toMatchObject({firing:false,tap:false,zoom:false})
})
