import * as T from 'three'

// The central archipelago is authored on a 40 × 32 relief. Negative samples
// encode bathymetry, positive samples are extruded to form the mountain ranges.
export const sites=[
 [-12.6,-6.6],[-4,5.15],[.55,-9.1],[12.85,-3.55],[9.7,10]
]

export const approachYaw=[-.29,.32,-.28,.28,-.32]
const approaches=sites.map(([x,z],i)=>({x,z,slope:Math.tan(approachYaw[i])}))
export function onApproach(x:number,z:number){
 return approaches.some(a=>{
  const d=z-a.z
  return d>.6&&d<4.3&&Math.abs(x-a.x-d*a.slope)<1.95
 })
}

function noiseField(rand:()=>number){
 const v=Float32Array.from({length:256*256},()=>rand()*2-1)
 const at=(i:number,j:number)=>v[(i&255)+((j&255)<<8)]
 function noise(x:number,z:number){
  const i=Math.floor(x),j=Math.floor(z)
  let u=x-i,w=z-j
  u*=u*(3-2*u);w*=w*(3-2*w)
  return (1-w)*((1-u)*at(i,j)+u*at(i+1,j))+w*((1-u)*at(i,j+1)+u*at(i+1,j+1))
 }
 return noise
}
export function relief(rand:()=>number){
 const n=noiseField(rand)
 const {min,max,hypot}=Math
 const smooth=T.MathUtils.smoothstep
 const masses=[
  [-16,-8.3,9,8],[-11,-13.5,9,6],[-20,1,5,8],
  [-6,4,5.5,4],[-10,1.6,5,2.7],[-12,7,5,2],[-5.5,10,3,2],
  [.3,-11,6.4,7],[6,-15,4.3,6],[.1,-4.8,2.3,4],
  [15,-6,4.8,5.5],[18,.5,4,5],[11.3,-2.2,2.7,2.2],
  [10,13,5.8,7],[7.3,8,3.7,3.5],[14.4,7,2.6,3.7],
  [-19,16,6.8,5],[20,17,3.7,4.8],[-1.6,17,4.6,2.1],[17,-17,5,4]
 ]
 function sample(x:number,z:number){
  let nearest=-100
  const a=x+n(x*.48,z*.52)*.74,b=z+n(z*.7,x*.5)*.55
  for(const [cx,cz,w,d] of masses){
   const dx=(a-cx)/w,dz=(b-cz)/d
   nearest=max(nearest,(1-dx*dx-dz*dz)*min(w,d)*.55)
  }
  const ridge=n(x*.56,z*.51),stones=n(x*1.57,z*1.72),grain=n(x*4,z*4)
  const high=1-Math.abs(ridge+.36*stones)
  const base=nearest+n(x*.32,z*.32)*1.04+stones*.27+grain*.08
  let y=base*.38+smooth(base,-.18,.98)*(.14+high*high*(.82+.8*n(x*.23,z*.23))+.13*grain)
  const r=min(...sites.map(([sx,sz])=>(sx-x)**2+((sz-z)*1.18)**2))
  y=T.MathUtils.lerp(.56,y,smooth(r,3.6,10.7))
  // Flatten narrow approaches through the ridges immediately in front of
  // each shrine. In a low oblique view the volcanic rim can hide the doors.
  for(const a of approaches){
   const forward=z-a.z
   if(forward<.5||forward>6)continue
   const gap=Math.abs(x-a.x-forward*a.slope)
   const road=smooth(forward,.5,1.7)*(1-smooth(forward,3.3,6))*(1-smooth(gap,1.4,2.9))
   y=T.MathUtils.lerp(y,min(y,.55+.065*forward),road)
  }
  // Cut the harbour into the southern shore, in the local frame of the
  // quay. Preserve the rock under the gatehouse stairs and the two towers.
  const dx=x-sites[1][0],dz=z-sites[1][1]
  const fore=.976*dz-.218*dx,side=Math.abs(.976*dx+.218*dz)
  if(fore>.59&&fore<3.5&&side<2.5){
   const bay=smooth(fore,.59+.41*(1-smooth(side,.4,.82)),1.39)
    *(1-smooth(side,1.5,2.5))*(1-smooth(fore,2.05,3.5))
   y=T.MathUtils.lerp(y,min(y,-.82),bay)
  }
  return y
 }
 // Extra, increasingly wide strips carry the ocean past the camera horizon.
 const count=248,rows=204,geometry=new T.PlaneGeometry(44*count/208,37*rows/164,count,rows).rotateX(-Math.PI/2)
 const pos=geometry.getAttribute('position')
 const attr=new Float32Array(pos.count*4)
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getZ(i)
  const x=u+Math.sign(u)*max(0,Math.abs(u)-22)**2*9
  const z=v+Math.sign(v)*max(0,Math.abs(v)-18.5)**2*9
  const h=sample(x,z)
  pos.setXYZ(i,x,max(0,h),z)
  attr[i*4]=h
  attr[i*4+1]=1-smooth(hypot(x-1,z+10)+n(x*.36,z*.45),4,9)
  attr[i*4+2]=1-smooth(hypot(x-12,z-11)+n(x,z)*.43,5,10)
  attr[i*4+3]=1-smooth(hypot(x-14,z+5)+n(x,z)*.43,3.4,8)
 }
 geometry.setAttribute('relief',new T.BufferAttribute(attr,4))
 geometry.computeVertexNormals()
 // Bake soft contact shadows for the grove, villages and anchored vessels.
 const c=document.createElement('canvas')
 c.width=1024;c.height=768
 const ctx=c.getContext('2d')!
 ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=96
 const brush=stamp.getContext('2d')!
 const fade=brush.createRadialGradient(48,48,0,48,48,48)
 fade.addColorStop(0,'#000e');fade.addColorStop(.43,'#0007');fade.addColorStop(1,'#0000')
 brush.fillStyle=fade;brush.fillRect(0,0,96,96)
 ctx.scale(c.width/44,c.height/37);ctx.translate(22,18.5)
 function shade(x:number,z:number,w:number,d:number,opacity:number){
  ctx.globalAlpha=opacity
  ctx.drawImage(stamp,x-w,z-d,2*w,2*d)
 }
 const map=new T.CanvasTexture(c)
 map.flipY=false
 const clock={value:0},haze={value:new T.Color()},fogRange={value:new T.Vector2()}
 const material=new T.ShaderMaterial({
  uniforms:{clock,haze,fogRange,shadows:{value:map}},
  vertexShader:`
   attribute vec4 relief;
   varying vec4 vData;
   varying vec3 p,n;
   void main(){
    p=position; n=normal; vData=relief;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }
  `,
  // Paint in display space to preserve the blue-green coastline under ACES.
  fragmentShader:`
   varying vec4 vData;
   varying vec3 p,n;
   uniform float clock;
   uniform sampler2D shadows;
   uniform vec3 haze;
   uniform vec2 fogRange;
   float hash(vec2 b){
    vec3 v=fract(vec3(b.xyx)*.1031);
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float noise(vec2 q){
    vec2 i=floor(q),f=fract(q);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0)),f.x),
               mix(hash(i+vec2(0,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec2 uv=p.xz;
    float h=vData.x;
    float w=noise(uv*2.65)*.5+noise(uv*8.)*.28+noise(uv*20.)*.22;
    float fine=noise(uv*36.);
    float shore=h+(w-.5)*.33;
    vec3 N=normalize(n);
    float slope=1.-N.y;
    vec3 col;
    if(shore<0.){
     float v=noise(uv*vec2(1.4,12.)+vec2(clock*.29,clock*.24)+w*.67);
     float waves=noise(uv*vec2(3.,26.)-vec2(clock*.12,clock*.40));
     float reef=exp(shore*.58);
     col=mix(vec3(.035,.128,.258),vec3(.025,.45,.61),reef);
     col=mix(col,vec3(.18,.76,.77),exp(shore*2.5)*.83);
     col+=vec3(.29,.63,.73)*(.10*(v+waves-1.)+(w-.5)*.17+.74*smoothstep(1.46,1.88,v+waves));
     float ripple=fract(-shore*3.4+clock*.33+w*.34);
     col+=vec3(.81,.94,.84)*exp(shore*2.8)*(.69*smoothstep(.7,1.,ripple)+.54*smoothstep(-.15,0.,shore));
     col=mix(col,vec3(.53,.12,.21)+col*.31,vData.z*.72*reef);
    }else{
     float grass=smoothstep(.12,.74,w+.13*noise(uv*.83)-slope*.74);
     vec3 meadow=mix(vec3(.11,.25,.22),vec3(.55,.69,.34),grass);
     meadow=mix(meadow,mix(vec3(.12,.10,.23),vec3(.50,.34,.70),grass),vData.y);
     meadow=mix(meadow,mix(vec3(.17,.115,.19),vec3(.71,.27,.10),grass),vData.z);
     meadow=mix(meadow,vec3(.27,.72,.63),vData.w*.6);
     vec3 rock=mix(vec3(.17,.25,.32),vec3(.67,.67,.62),w);
     rock=mix(rock,vec3(.29,.15,.30),vData.y*.69);
     rock=mix(rock,vec3(.23,.12,.15),vData.z*.89);
     col=mix(meadow,rock,smoothstep(.055,.35,slope+(h-1.5)*.10+w*.1));
     col=mix(col,vec3(.87,.94,.97),smoothstep(1.74,2.7,h+w*.45-slope-.78*vData.y-2.2*vData.z));
     col=mix(mix(vec3(.94,.86,.58),vec3(.64,.25,.14),vData.z),col,smoothstep(.05,.25,shore));
     col*=vec3(.39,.46,.57)+vec3(.75,.77,.56)*max(0.,dot(N,normalize(vec3(-.75,.92,.37))));
     col*=.9+.19*fine;
     col+=vec3(1.,.30,.05)*vData.z*smoothstep(.91,.99,w+.1);
    }
    vec2 edge=abs(uv/vec2(44.,37.));
    col*=mix(.18+.82*texture2D(shadows,uv/vec2(44.,37.)+.5).r,1.,smoothstep(.48,.5,max(edge.x,edge.y)));
    float mist=noise(uv*.43+clock*.021)+noise(uv*1.6+clock*.032)*.37;
    col=mix(col,vec3(.82,.94,1.),smoothstep(.86,1.29,mist)*.24);
    col=mix(col,vec3(.40,.68,.88),smoothstep(4.,19.,-p.z)*.18);
    col*=1.-.30*smoothstep(.58,1.35,length(uv/vec2(22.,17.)));
    float depth=1./gl_FragCoord.w;
    col=mix(col,haze,smoothstep(fogRange.x,fogRange.y,depth));
    gl_FragColor=vec4(col,1.);
   }
  `
 })
 return {ground:new T.Mesh(geometry,material),clock,sample,map,shade,haze,fogRange}
}
