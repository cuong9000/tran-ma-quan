import * as T from 'three'

// A single mask for the celestial dial, inner lotus and counterturning
// trigrams. Paths are baked once. No platform fonts or texture downloads.
export function sealMask(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const ctx=canvas.getContext('2d')!
 ctx.translate(384,384)
 ctx.lineCap='round'
 ctx.lineJoin='round'
 const ring=(r:number,w:number)=>{
  ctx.lineWidth=w
  ctx.beginPath()
  ctx.arc(0,0,r,0,Math.PI*2)
  ctx.stroke()
 }
 const line=(x:number,y:number,tx:number,ty:number,w:number)=>{
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(tx,ty)
  ctx.lineWidth=w
  ctx.stroke()
 }
 const leaf=(r:number,tip:number,w:number)=>{
  ctx.beginPath()
  ctx.moveTo(0,r)
  ctx.bezierCurveTo(-w,r+18,-w,tip-34,0,tip)
  ctx.bezierCurveTo(w,tip-34,w,r+18,0,r)
  ctx.stroke()
 }
 ctx.strokeStyle='#fff'
 ring(336,3)
 ring(329,1.5)
 ring(309,5)
 ring(214,2)
 ring(207,4)
 for(let i=0;i<8;i++){
  // Eight complementary trigrams in the outer band.
  const bits=[7,6,5,4,0,1,2,3][i]
  for(let j=0;j<3;j++){
   const y=236+16*j
   if(bits&(1<<j))line(-39,y,39,y,8)
   else{line(-39,y,-9,y,8);line(9,y,39,y,8)}
  }
  ctx.lineWidth=3
  leaf(332,379,10)
  ctx.save()
  ctx.rotate(Math.PI/8)
  leaf(216,302,15)
  line(0,230,0,284,3)
  for(const side of [-1,1]){
   ctx.beginPath()
   ctx.moveTo(2*side,227)
   ctx.bezierCurveTo(36*side,242,4*side,287,43*side,282)
   ctx.bezierCurveTo(37*side,263,15*side,290,9*side,253)
   ctx.stroke()
  }
  ctx.restore()
  ctx.rotate(Math.PI/4)
 }
 for(let i=0;i<128;i++){
  line(313,0,i%4===0?329:320,0,i%4===0?3:2)
  ctx.rotate(Math.PI/64)
 }
 for(let i=0;i<16;i++){
  ctx.lineWidth=i%2?2:4
  leaf(130,i%2?176:207,19)
  ctx.rotate(Math.PI/8)
 }
 ring(132,2)
 const texture=new T.CanvasTexture(canvas)
 texture.anisotropy=4
 return texture
}

// Three-dimensional flying blades with a raised spine, hooked guards and silk
// tassels. Orbit behind and beside a casting boss, outside the vulnerable area.
export function flyingBlades(){
 const points:number[]=[],colours:number[]=[]
 function facet(x:number,y:number,X:number,Y:number,z:number,c:number){
  points.push(0,z,.09,x,y,0,X,Y,0)
  colours.push(1,1,.9,c,c*.65,c*.36,c,c*.83,c*.62)
 }
 for(const s of [-1,1]){
  facet(0,1.45,.118*s,.06,.35,s<0?.69:1.9)
  facet(.118*s,.06,0,-.087,.35,1.3)
  facet(0,.013,.36*s,.19,-.13,1.4)
  facet(.36*s,.19,.15*s,-.072,-.13,.85)
  facet(.05*s,-.074,.035*s,-.5,-.07,1.1)
  facet(.043*s,-.41,.112*s,-.91,-.4,.55)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 return geo
}
