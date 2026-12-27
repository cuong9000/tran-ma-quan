import * as T from 'three'
import type {Campaign} from './campaigns'
import type {Wreck} from './game'
import {ruinSmoke,scorch} from './ruinSmoke'
import {sandHeight,shoreDepth} from './shore'
import {victoryFlight} from './afterFlight'

const tau=2*Math.PI
const oak=0x572a28,char=0x2e2027,gilt=0xfac06b,bronze=0xa45b32,iron=0x393649,stone=0x675563

// Multi-strip pennants with ragged hems and a gilded seal. The attachment
// edge remains pinned to the yardarm while the torn strips catch the wind.
function silk(time:T.IUniform<number>){
 return new T.ShaderMaterial({
  uniforms:{time},side:T.DoubleSide,
  vertexShader:`
   uniform float time; varying vec2 p; varying vec3 hue; varying float light;
   void main(){
    p=uv;hue=instanceColor;
    float l=1.-uv.y;
    float phase=uv.x*7.+l*4.-time*3.+instanceMatrix[3].x;
    vec3 a=position;
    a.z+=l*(.056*sin(phase)+.028*sin(phase*2.3))-.07*l;
    a.x+=l*(.075+.027*sin(phase));
    light=.73+.16*sin(phase)+.11*cos(phase*2.3);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(a,1.);
   }`,
  fragmentShader:`
   varying vec2 p; varying vec3 hue; varying float light;
   void main(){
    float t=.055+.14*fract(6.*p.x)+.041*sin(71.*p.x)+.017*sin(159.*p.x);
    if(p.y<t||abs(p.x-.17)<.006&&p.y<.47||abs(p.x-.71)<.007&&p.y<.3)discard;
    vec2 q=abs(p-vec2(.5,.62));
    float r=q.x+q.y*1.82;
    float ink=step(abs(.297-r),.018)+step(r,.157)+step(abs(q.x-.46),.012)+step(abs(p.y-.95),.009);
    float singe=smoothstep(t,t+.21,p.y);
    vec3 c=mix(hue,vec3(.93,.46,.126),min(1.,ink));
    gl_FragColor=vec4(c*light*(.25+.75*singe),1.);
    #include <colorspace_fragment>
   }`
 })
}

function dress(group:T.Group,zone:Campaign,time:T.IUniform<number>,wrecks:Wreck[],beach:boolean,low:boolean,lost:boolean){
 let seed={mountain:19082,coast:238,grove:739,heaven:946,abyss:9786}[zone]
 const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const fires:T.Vector4[]=[]
 const sea=zone==='coast',sky=zone==='heaven'
 const dye={mountain:0xa41428,coast:0x9b1a19,heaven:0x135267,grove:0x572568,abyss:0xaa0d1d}[zone]
 const surface=new T.MeshStandardMaterial({roughness:.77,metalness:.17})
 const base=new T.Object3D(),prop=new T.Object3D()
 function batch(shape:T.BufferGeometry,material:T.Material=surface,order=0){
  const matrices:T.Matrix4[]=[],colors:T.Color[]=[]
  const put=(color:number|T.Color,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,lean=0,pitch=0)=>{
   prop.position.set(x,y,z)
   prop.scale.set(w,h,d)
   prop.rotation.set(pitch,yaw,lean,'YXZ')
   prop.updateMatrix()
   matrices.push(new T.Matrix4().multiplyMatrices(base.matrix,prop.matrix))
   colors.push(new T.Color(color))
  }
  put.bake=()=>{
   if(!matrices.length){shape.dispose();return}
   const mesh=new T.InstancedMesh(shape,material,matrices.length)
   matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])})
   mesh.renderOrder=order
   group.add(mesh)
  }
  return put
 }
 const beam=batch(new T.BoxGeometry()),stoneChip=batch(new T.DodecahedronGeometry(.5))
 const axle=batch(new T.CylinderGeometry(.5,.5,1,9))
 const spike=batch(new T.ConeGeometry(.5,1,5))
 const hoop=batch(new T.TorusGeometry(1,.11,low?5:7,low?16:25))
 const flag=batch(new T.PlaneGeometry(1,1,low?9:16,low?5:8),silk(time))
 const shadow=batch(new T.PlaneGeometry(2,2).rotateX(-Math.PI*.5),scorch(time),1)
 const anchor=(x:number,y:number,z:number,yaw=0,size=1)=>{
  base.position.set(x,y,z)
  base.rotation.set(0,yaw,0)
  base.scale.setScalar(size)
  base.updateMatrix()
 }
 const burn=(x:number,y:number,z:number,r:number)=>{
  const p=new T.Vector3(x,y,z).applyMatrix4(base.matrix)
  fires.push(new T.Vector4(p.x,p.y,p.z,r*base.scale.x))
  if(!sea)shadow(new T.Color(1,rand()*6,.91),x,.064,z,r*2.37,1,r*1.95)
 }
 const shade=(r:number,x=0,z=0)=>shadow(new T.Color(0,0,.81),x,.041,z,r,1,r*.76)
 function standard(h:number,angle:number){
  const a=Math.cos(angle),b=-Math.sin(angle)
  axle(oak,b*h*.5,a*h*.5,0,.143,h+.18,.143,0,angle)
  for(const k of [.25,.81,.94]){
   axle(bronze,b*h*k,a*h*k,0,.185,.2,.185,0,angle)
   axle(gilt,b*(h*k+.1),a*(h*k+.1),0,.201,.037,.201,0,angle)
  }
  spike(gilt,b*(h+.43),a*(h+.43),0,.43,.9,.43,0,angle)
  beam(bronze,b*h*.9,a*h*.9,0,h*.44,.084,.084,0,angle)
  flag(dye,b*h*.645,a*h*.645,.12,h*.39,h*.51,h,0,angle)
 }
 function wheel(x:number,y:number,z:number,bank:number){
  hoop(char,x,y,z,1.27,1.27,1.58,0,0,bank)
  hoop(bronze,x,y,z+.027,1.34,1.34,.42,0,0,bank)
  axle(bronze,x,y,z,.56,.49,.56,0,0,bank+Math.PI*.5)
  for(let j=0;j<5;j++){
   const a=j*Math.PI/5
   const v=Math.cos(a),u=Math.sin(a)
   // Align each spoke in the rolled wheel plane.
   const from=new T.Vector3(v,u*Math.cos(bank),u*Math.sin(bank))
   const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),from),'YXZ')
   beam(oak,x,y,z,.11,2.43,.106,rot.y,rot.z,rot.x)
  }
 }
 function cart(){
  shade(4.6)
  wheel(-1.46,1.12,1.22,-.21)
  wheel(1.94,.34,1.95,1.38)
  wheel(-1.44,1.16,-1.1,.12)
  for(const s of [-1,1]){
   beam(oak,0,.89,s,5.46,.37,.41,0,-.32)
   beam(bronze,-1.28,1.33,s,.31,.45,.54,0,-.32)
   beam(char,-.54,1.91,s,3.66,.27,.26,0,.73)
   beam(char,.54,1.73,s,3.27,.34,.31,0,-.84)
   for(let j=0;j<4;j++){
    const b=.81+j*.2
    beam(iron,b,.29,s*1.17,.16,.11,2.33,.87+j*.09,.11)
   }
  }
  beam(oak,-.24,2.23,.23,.28,.42,6.76,-.44,-.02,-.194)
  beam(bronze,-.12,3.01,0,.47,.48,2.87)
  for(let j=-3;j<=3;j++)beam(j%2?oak:char,j*.557,.93-.16*j,0,.51,.22,2.45,0,-.31)
  burn(.01,1.19,.65,1.56)
  burn(2.39,.12,-.02,.85)
 }
 function wreck(){
  // The remaining ribs and waterlogged planks list out of the water.
  for(let i=-4;i<=4;i++){
   const x=i*1.23,h=.68+.064*x*x
   for(const s of [-1,1]){
    const z=s*(1.64-.033*x*x)
    beam(char,x,h*.36,z,.25,h*1.46,.29,0,.16,s*.35)
    if(s===1&&i===1)continue
    for(let j=0;j<3;j++)
     beam(j===2?bronze:oak,x,h-.43*j,z+s*(.34-.11*j),1.35,.411,.16,x*.066*s,x*.124)
   }
   beam(char,x,h*.6,0,1.17,.28,3.43-.068*x*x,0,.12*x)
  }
  beam(oak,.3,1.99,.63,9.6,.18,.23,.036,-.43)
  standard(6.1+rand()*3.6,(rand()>.48?1:-1)*(.37+.44*rand()))
  burn(1.13,.94,.2,1.86)
  burn(-2.61,1.07,.9,.86)
 }
 function shrine(){
  // Floating fragments of a celestial causeway, torn away down the middle.
  spike(stone,0,-3.39,0,8,6.4,8,0,Math.PI)
  axle(stone,0,-.68,0,8.12,1.21,8.12)
  axle(gilt,0,-.24,0,8.21,.11,8.21)
  for(let i=0;i<15;i++){
   const a=i*2.4,r=1.9+rand()*1.7
   stoneChip(i%2?0x237068:stone,r*Math.sin(a),-.46,r*Math.cos(a),1.85,1.98,1.65,a)
  }
  const side=rand()<.5?1:-1,collapsed=rand()<.32
  const high=5.3+rand()*1.2,low=collapsed?.6:2.1+1.6*rand()
  for(const s of [-1,1]){
   const h=s===side?high:low
   axle(char,s*2,h*.5,0,.71,h,.71)
   for(const y of [.54,h-.42])axle(gilt,s*2,y,0,.86,.16,.86)
   axle(0x932822,s*2,h*.5,0,.733,h*.58,.733)
  }
  // Broken, tiled eaves follow the surviving columns, with an exposed
  // ridge and rows of rafters below the upturned corners.
  const lean=side*Math.atan2(high-low,4)
  const top=(high+low)*.5,span=Math.hypot(4,high-low)*.5+1.52
  const c=Math.cos(lean),s=Math.sin(lean)
  const roof=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,pitch=0)=>
   beam(color,x*c-y*s,top+x*s+y*c,z,w,h,d,0,lean,pitch)
  roof(oak,0,.13,0,span*2,.5,.96)
  roof(gilt,0,1.5,0,span*1.91,.16,.19)
  for(let i=-10;i<=10;i++){
   const x=span*i/10,curve=.62*(i/10)**4
   if(i*side<0&&rand()<.27)continue
   for(const k of [-1,1]){
    const len=rand()<.21?1.2:2.2
    roof(char,x,.71+curve,k*.89,.14,.22,2.36,k*.54)
    roof(i%2?0x14535b:0x1d756e,x,.86+curve,k*.91,span*.104,.21,len,k*.54)
    if(len>2)roof(gilt,x,.33+curve,k*1.87,span*.105,.13,.2)
   }
   if(Math.abs(i)===10)spike(gilt,x*c-1.86*s,top+x*s+1.86*c,0,.4,1.17,.4,0,lean-i*.067)
  }
  beam(bronze,-2.12,1.27,1.16,3.26,.4,.73,0,-.73)
  if(!collapsed)standard(4.5,.626*side)
  burn(.84,.26,.9,1.4)
  burn(-1.71,.5,-.47,.52)
 }
 function sword(){
  const a=(rand()-.5)*1.42,s=Math.sin(a),c=Math.cos(a)
  beam(0xabb0c6,-s*.79,c*.79,0,.18,1.87,.052,0,a)
  beam(iron,-s*.82,c*.82,.034,.044,1.66,.025,0,a)
  beam(gilt,-s*1.67,c*1.67,0,.76,.099,.13,0,a)
  axle(char,-s*2.01,c*2.01,0,.11,.64,.11,0,a)
  stoneChip(bronze,-s*2.37,c*2.37,0,.23,.32,.19)
  shade(.87)
 }
 if(lost){
  // A split gate frames the surviving horde as the camera drops into the
  // breach. Use the same torn cloth, burnt timbers and fire as region wrecks.
  for(const s of [-1,1]){
   anchor(s*6,beach?.82:1,-8,s*.17)
   for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    if(i+j>7)continue
    beam(i%2?iron:stone,s*(j*1.53+.39*(i%2)),i+.49,0,1.49,.97,2.2,0,s*.025*rand())
   }
   for(let i=0;i<17;i++)stoneChip(i%3?stone:char,s*(rand()*3-3.6),rand()*.96,rand()*2,1.5,.92,1.26,rand(),rand())
   standard(7.4,-s*.31)
   beam(char,-s*1.94,2.36,.15,.69,6.77,.62,0,-s*.76)
   beam(bronze,-s*1.94,2.36,.53,.17,6.77,.19,0,-s*.76)
   burn(-s*1.74,1,.79,2.13)
   burn(0,4.27,.2,1.44)
  }
 }else if(beach){
  for(const [x,d,a,s] of [[-20,39,.79,.88],[13,42,-.48,.94],[-5,49,.18,1.23],[25,62,.79,1.13],[-26,68,-.45,1.27],[6,74,.62,.86]]){
   anchor(x,-.35,-d,a,s);wreck()
  }
  for(const [x,d] of [[-7,18],[7,23],[-14,28],[2,32],[17,30]]){
   anchor(x,sandHeight(-d),-d,.34+rand(),.77)
   standard(4.1,rand()-.56);sword();burn(1,.19,.3,.84)
  }
  for(let i=0;i<83;i++){
   const z=-12-50*rand()
   anchor((rand()-.5)*Math.min(46,-z*1.22),sandHeight(z)+.09,z,rand()*tau)
   beam(i%3?oak:char,0,0,0,.7+rand()*2.6,.19,.27,0,.085)
  }
 }else if(sea){
  for(const [x,d,a,s] of [[7,21,-.65,.77],[-3,31,.89,.7],[14,38,-.36,1.1],[3,55,-.38,1.34],[25,64,.74,1.18],[-13,60,.53,.88],[1,80,.61,.94]]){
   anchor(x,-.22,-d,a,s);wreck()
  }
  for(let i=0;i<74;i++){
   const d=11+75*rand()
   anchor((rand()-.42)*d*.89,.09,-d,rand()*tau)
   beam(oak,0,0,0,2.6+rand()*1.4,.41,.4,0,.27)
  }
 }else if(sky){
  for(const [x,d,y,a,s] of [[-8.9,23,.97,.31,.87],[11.7,28,1.1,-.64,1.06],[1,41,1.23,.57,.97],[20,54,-2,-.39,.9],[-13,58,1.74,.08,1.23],[5,75,1,-.06,1.66]]){
   anchor(x,y,-d,a,s);shrine()
  }
  for(let i=0;i<146;i++){
   const d=11+84*rand(),x=(rand()-.5)*d*.96
   const y=-8+rand()*12,r=.35+rand()**2*2.1
   anchor(x,y,-d,rand()*tau)
   stoneChip(i%5===0?bronze:stone,0,0,0,r,r*1.19,r,0,rand()*3)
  }
 }else{
  for(const [x,d,a,s] of [[6.7,17,-.41,.91],[-8.5,25,.52,1.16],[10.8,32,-.61,1.03],[-2.1,40,.42,1.36],[20.2,50,.63,1.42],[-14.1,53,.69,1],[4.5,65,-.34,1.57],[-21.3,68,.13,1.31]]){
   // Keep the centre line in front of the broken seal free of carts.
   anchor(zone==='abyss'&&d===40?-15:x,1,-d,a,s)
   if(zone==='mountain'||rand()>.55)cart()
   else{
    const dark=zone==='abyss'
    for(let i=0;i<7;i++){
     const lean=(rand()-.5)*1.67,h=1+rand()**2*6.4
     const x=(rand()-.5)*6,z=(rand()-.5)*5
     const color=dark?0x29152c:0x214340
     const x1=x-h*.49*Math.sin(lean),y=h*.45*Math.cos(lean)
     if(dark){
      spike(color,x1,y,z,1.62,h,1.62,0,lean)
      axle(bronze,x1,y,z,.91,.19,.91,0,lean)
     }else{
      axle(color,x1,y,z,.76,h,.76,0,lean)
      spike(0x685661,x1*2-x,h*.91*Math.cos(lean),z,.73,1.37,.73,0,lean)
     }
    }
    shade(4.8)
    burn(-1,.13,1.06,1.61)
   }
  }
  for(let i=0;i<31;i++){
   const d=15+60*rand(),x=(rand()-.5)*d*.81
   const y=1
   anchor(x,y,-d,rand()*1.36-.68)
   shade(3)
   if(Math.abs(x-(d-20)*.45)>4||d>39)standard(3.29+rand()*4.41,(rand()-.5)*1.62)
   for(let j=0;j<12;j++){
    const r=.18+rand()**3
    stoneChip(j%2?stone:iron,(rand()-.5)*5,r*.25,(rand()-.5)*4,r*1.96,r,r*.94,rand()*6)
   }
   for(let j=0;j<4;j++){
    beam(j%2?char:oak,rand()-.5,.21,rand()-.5,.12+rand()*.27,.25,1.5+2*rand(),6*rand(),.32,rand()*.25)
   }
   if(i%2===0)burn(.8,.28,0,.49+rand()*.72)
  }
  for(let i=0;i<125;i++){
   const d=11+rand()*52,x=(rand()-.5)*(.73*d+6)
   anchor(x,1,-d,rand()*2-.96,.55+.69*rand())
   if(i%3===0)sword()
   else {
    const lean=.27+rand()*1.22
    beam(char,0,.093,0,.076,.072,3.21,lean)
    beam(gilt,1.52*Math.sin(lean),.094,1.52*Math.cos(lean),.21,.081,.55,lean)
    if(i%4===0){
     axle(iron,.31,.22,0,1.35,.22,1.35,0,lean*.24)
     axle(bronze,.31,.286,0,1.39,.051,1.39,0,lean*.24)
     stoneChip(gilt,.32,.36,0,.41,.26,.41)
    }
    shade(1.23)
   }
  }
 }
 // Each route skirts a different landmark at the midpoint of the flight.
 // Use the debris batches so the silhouettes cost no additional draws.
 if(beach){
  // A torn crimson sail still hanging from the listing foremast.
  anchor(13,-.35,-42,-.48,.94)
  axle(char,0,3.25,0,.26,8.5,.26,0,-.26)
  for(let i=0;i<4;i++){
   const y=2.2+i*1.35,x=(y-3.25)*.267,w=5.7-.63*i
   beam(oak,x,y,0,w+.54,.14,.15,0,.08)
   flag(0x932522,x-.18,y-.69,.03,w,1.5,2.5,0,.08)
  }
 }else if(zone==='mountain'){
  anchor(-8.5,1,-26,.35)
  // Tusked iron ram with a cracked bronze faceplate.
  axle(char,0,1.1,1.12,1.63,6.2,1.63,0,0,1.36)
  hoop(bronze,0,1.68,4.18,1.02,1.02,1.03)
  stoneChip(iron,0,1.7,4.22,1.76,1.52,1.18)
  for(const side of [-1,1]){
   spike(gilt,side*.69,1.4,4.72,.43,1.3,.43,0,-side*.29,1.9)
   beam(0xe55e21,side*.41,1.94,4.71,.46,.088,.14,0,side*.22)
  }
  standard(6.9,.69)
 }else if(zone==='grove'){
  // A fallen seed pod surrounded by unfurling jade leaves.
  anchor(7,1,-34,-.36)
  for(let i=0;i<13;i++){
   const a=i*tau/13,r=i%2?1.62:2.45
   const x=Math.sin(a)*r,z=Math.cos(a)*r
   stoneChip(i%2?0x28786c:0x144642,x,.62,z,1.18,3.84,.65,a,.14,.83)
   spike(0x63c6a5,x*1.27,1.42,z*1.27,.54,1.8,.5,a,.14,.83)
  }
  stoneChip(0x43ccac,0,1.53,0,2,3.2,2,.16,.41)
  hoop(gilt,0,1.76,0,1.82,1.82,.44,.11,0,1.2)
 }else if(sky){
  anchor(.34,7.25,-37.4,-.39)
  // The fractured sun dial hangs above the collapsed causeway.
  for(const r of [2.5,3.18])hoop(gilt,0,0,0,r,r,.86)
  for(let i=0;i<16;i++){
   if(i===9||i===10||i===11)continue
   const a=i*tau/16
   spike(i%2?0x46bbb3:gilt,-Math.sin(a)*3.81,Math.cos(a)*3.81,0,.58,i%2?1.3:1.84,.31,0,a)
  }
  stoneChip(0x66edec,0,0,0,1.6,2.44,.79,.27,.52)
 }else if(zone==='abyss'){
  // Broken black seal with two lengths of chain trailing into the ash.
  anchor(-2.1,1,-40,.24,1.24)
  for(const s of [-1,1]){
   spike(0x261a30,s*1.4,2.41,0,2.5,6.3,2.2,0,-s*.29)
   spike(0xfc581c,s*.86,1.66,.92,.34,2.91,.32,0,-s*.32)
   for(let i=0;i<10;i++)
    hoop(bronze,s*(1.6+i*.44),.19+2.83*(1-i/9)**2,1.1+.38*i,.48,.28,.52,.37,0,i%2*1.32)
  }
  hoop(bronze,0,2.38,.13,1.8,1.8,.93)
  stoneChip(0xf43519,0,2.28,.75,1.44,2,.86,.3,.56)
  spike(gilt,0,2.52,1.24,.24,1.24,.23,0,Math.PI)
  burn(0,1.12,.81,1.15)
 }
 if(!lost){
  // Signal fires and jade standards mark the liberated stretch of ground.
  for(const s of [-1,1]){
   anchor(s*10.6,sky?3:1,-27,.09*s)
   if(sky)axle(iron,0,-1,0,3.5,2,3.5)
   axle(iron,0,.2,0,1.6,.56,1.6)
   axle(gilt,0,.44,0,1.36,.14,1.36)
   axle(oak,0,4,0,.17,8,.17)
   spike(gilt,0,8.45,0,.41,1.15,.41)
   beam(gilt,0,7.7,0,3,.12,.13)
   flag(0x098e82,0,5.74,.09,2.68,4,1)
   burn(.68,.46,.55,.54)
  }
 }
 // The debris trail follows the player's actual kills. Keep fire sources
 // sparse so even a volley into a full rank leaves the view unobstructed.
 for(const {x,z,lane,heavy} of wrecks){
  const water=beach?z<=-shoreDepth:sea&&lane!=='land'
  anchor(x,sky?1+rand()*2:water?.08:beach?sandHeight(z):1,z,tau*rand(),heavy?1.42:.8)
  if(sky){
   stoneChip(0x246077,0,0,0,1.4,.87,1.2,0,rand())
   hoop(gilt,0,.08,0,.8,.8,.8,0,0,1.24)
  }else if(water){
   for(let i=0;i<5;i++)beam(i%2?oak:char,i*.49,.04,i*.15,.42,.22,1.2+rand()*2,rand()*.37,.12)
  }else{
   shade(1.58)
   if(heavy&&zone==='mountain')wheel(0,.49,0,1.28)
   else sword()
   // Buckled shields and remnants of the enemy's regional insignia.
   if(heavy||!low&&Math.abs(x)%3<1.3){
    const metal=zone==='grove'?0x308364:zone==='abyss'?0x571c33:zone==='coast'?0x22516b:iron
    axle(metal,-.74,.22,.26,1.42,.15,1.42,.21,-.18,.12)
    axle(bronze,-.74,.31,.26,1.17,.08,1.17,.21,-.18,.12)
    axle(metal,-.73,.36,.26,1.02,.08,1.02,.21,-.18,.12)
    spike(gilt,-.71,.53,.26,.39,.34,.39,.21,-.18,.12)
    if(zone==='grove'){
     for(let j=-2;j<=2;j++)spike(0x799754,.6,.35,-.41,.19,1.44,.39,.8,j*.43)
    }else if(zone==='abyss'){
     for(let j=0;j<4;j++)hoop(bronze,.42+j*.36,.21,-.66,.31,.2,.23,.32,0,j%2?1.5:.26)
    }else if(heavy)standard(2.36,1.26)
   }
   for(let i=0;i<5;i++)stoneChip(i===0?bronze:iron,rand()*2-1,.18,rand()*2-1,.52,.4,.8,rand()*6)
  }
  if(heavy||rand()<.14)burn(.36,.21,0,heavy?1.42:.67)
 }
 for(const b of [beam,stoneChip,axle,spike,hoop,flag,shadow])b.bake()
 return ruinSmoke(group,fires,time,rand,low)
}

// No camera state or scene lighting is retained by the vignette. The caller
// restores the normal player projection and its HUD after end().
export function aftermath(scene:T.Scene){
 const root=new T.Group(),time={value:0}
 let texture:T.Texture|undefined,flight:ReturnType<typeof victoryFlight>|undefined
 function end(){
  root.removeFromParent()
  const materials=new Set<T.Material>()
  root.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.Points){
    if(o instanceof T.InstancedMesh)o.dispose()
    o.geometry.dispose()
    materials.add(o.material)
   }
  })
  for(const mat of materials)mat.dispose()
  texture?.dispose()
  texture=undefined
  flight=undefined
  root.clear()
 }
 return {
  begin(campaign:Campaign,wrecks:Wreck[],beach=false,low=false,lost=false){
   end()
   flight=victoryFlight(campaign,lost)
   time.value=0
   texture=dress(root,campaign,time,wrecks,beach,low,lost)
   scene.add(root)
  },
  update(t:number,camera:T.PerspectiveCamera,reduced:boolean){
   time.value=reduced?0:t
   flight?.(t,camera,reduced)
  },
  end,dispose:end
 }
}
