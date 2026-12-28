import * as T from 'three'
import type {Enemy} from './game'
import type {Weather} from './bay'
import {shipYaw} from './campaigns'
import {sandHeight,shoreDepth,sandSlope,swells} from './shore'
import {hullDrive} from './spindrift'

// The open part of the panorama sits between the mountain gate and the
// island on the right. Keep it behind the convoy, even when looking down.
const skyFunctions=`
 uniform sampler2D panorama,night;
 uniform vec3 front;
 vec3 haze(){return mix(vec3(.54,.62,.70),vec3(.095,.132,.21),front.x)+front.y*vec3(.23,.28,.49);}
 vec3 clouds(vec3 d){
  vec2 uv=vec2(.676+atan(d.x,-d.z)*.222,.197+asin(clamp(d.y,-1.,1.))*.755);
  vec3 c=texture2D(panorama,uv).rgb;
  if(front.x>0.){
   vec3 storm=texture2D(night,uv).rgb*(1.+front.y*1.2);
   storm+=vec3(.25,.032,.008)*front.z*max(0.,1.-2.8*d.y);
   c=mix(c,storm,front.x);
  }
  c=mix(c,vec3(.03,.10,.23)*(1.-.81*front.x),smoothstep(.78,1.,d.y));
  return mix(haze(),c,.83*smoothstep(-.055,.17,d.y));
 }`

const surface=`
 ${skyFunctions}
 uniform sampler2D field,shade;
 uniform vec4 surfaceLight;
 uniform float time;
 uniform vec4 hulls[8];
 uniform float motion[8];
 uniform int count;
 varying vec3 P;
 varying vec2 slope;

 float n(vec2 st){return texture2D(field,st/256.).r;}
 vec3 sand(vec2 p,float runup,float sun){
  float bars=n(p*vec2(.16,.33));
  float dunes=n(p*vec2(.083,.21)+vec2(1.34,bars*.86));
  float holes=n(p*1.38+bars*3.);
  float grain=n(p*31.);
  float salt=n(p*vec2(9.,21.)+holes);
  float drift=dot(p,vec2(3.1,11.5))+bars*7.+n(p*.51);
  float comb=sin(drift)*smoothstep(.27,.73,bars)*(1.-smoothstep(.3,1.8,fwidth(drift)));
  float dry=smoothstep(1.,8.,runup+holes*.65+1.1*bars);
  vec3 color=mix(vec3(.18,.126,.104),vec3(.499,.354,.266),dry);
  color*=.48+.35*bars+.15*holes+.17*grain+.23*salt+.086*comb;
  color+=.063*smoothstep(.58,.77,grain)*salt;
  color*=1.-.21*smoothstep(.61,.86,holes)*smoothstep(.4,.7,salt);
  float silt=smoothstep(.28,.79,dunes+.34*(bars-.5)+.22*(holes-.5));
  color=mix(color,vec3(.151,.114,.12)*(.54+.77*salt),silt*.44);
  // The previous tide leaves shallow scalloped bands of dark sediment
  // edged in tiny shells. Their positions stay fixed as the swash recedes.
  float strand=p.y+${shoreDepth.toFixed(1)}+bars*1.21+dunes*.61+holes*.25+.6*sin(p.x*.27);
  float ridge=min(abs(strand-4.25),abs(strand-7.38-.49*sin(p.x*.8)));
  float wrack=(1.-smoothstep(.025,.38,ridge))*(.22+.63*salt);
  color*=1.-wrack*.52;
  color+=vec3(.34,.26,.16)*smoothstep(.68,.85,salt)*(1.-smoothstep(.12,.47,ridge));
  color*=1.-.23*smoothstep(14.,32.,abs(p.x)-bars*3.);
  color=mix(color,vec3(.43,.539,.69)+sun*.32,.51*(1.-smoothstep(.0,3.,runup+salt)));
  // Ruts from the siege carts cross the strand. The shallow gutter catches
  // the sky before the dry sand, with irregular gaps where surf erased it.
  float track=abs(abs(p.x+.18*p.y+.6*sin(p.y*.21))-5.2);
  float rut=abs(track-.71+.022*holes);
  float path=smoothstep(.24,.6,bars+.13*salt)*smoothstep(1.,5.,runup);
  color*=1.-.32*(1.-smoothstep(.063,.19,rut))*path;
  color+=vec3(.094,.068,.04)*path*(1.-smoothstep(.01,.082,abs(.185-rut)));
  float damp=smoothstep(.55,.87,dunes+.28*holes+.2*surfaceLight.z);
  color=mix(color,color*vec3(.42,.65,.91)+sun*.17,damp*.63);
  return color*mix(vec3(1.),vec3(.39,.50,.71),front.x)+vec3(.15,.17,.23)*front.y;
 }
 vec3 sea(vec2 p,vec3 eye,float surf,float sun,float spray){
  float a=n(p*vec2(.83,2.3)+vec2(.32,-1.27)*time);
  float b=n(p*vec2(2.7,6.4)+a*1.3+vec2(-.82,-2.38)*time);
  float fine=n(p*vec2(8.,14.)+b*2.-time*1.21);
  vec2 ripples=vec2(.31*(a-.5)+.26*(fine-.5),.54*(b-.5)+.36*(fine-.5));
  vec3 normal=normalize(vec3(ripples.x-slope.x,1.,ripples.y-slope.y));
  vec3 ray=reflect(eye,normal);
  float crest=P.y+.26*(b-.5)+.22*(a-.5);
  float shallows=smoothstep(-12.,.3,surf)+.27*crest;
  float fresnel=pow(clamp(1.+dot(eye,normal),0.,1.),3.);
  vec3 deep=mix(vec3(.014,.055,.108),vec3(.089,.293,.342),shallows);
  vec3 reflection=clouds(vec3(ray.x,abs(ray.y)*.83,ray.z));
  vec3 c=deep*(.71+.56*b+.94*crest)*(1.-front.x*.66);
  c=mix(c,reflection*vec3(.69,.81,.96),.135+.40*fresnel);
  c+=vec3(.105,.146,.20)*smoothstep(.30,.63,crest)*(1.-.55*front.x);
  float glint=pow(max(0.,dot(ray,normalize(vec3(.47,.285,-1.)))),182.);
  c+=vec3(1.28,1.014,.79)*(.055*sun*(.5+a)+glint*.93)*(.4+fine)*(1.-front.x*.88);
  float column=exp(-abs(eye.x+.47*eye.z+.11*(b-.5))*12.);
  float spark=smoothstep(.58,.83,.53*fine+.37*b+.26*a);
  c+=vec3(1.18,.85,.43)*column*(.048+spark)*(.57+1.25*surfaceLight.y)*(1.-.76*front.x);

  // Distorted silhouettes extend towards the observer. Wakes are in the
  // hull frame, so turning ships do not leave a fixed V on the water.
  float foam=0.;
  for(int i=0;i<8;i++){
   if(i>=count)break;
   vec4 ship=hulls[i];
   vec2 d=p-ship.xy;
   float along=dot(d,ship.zw);
   float across=abs(dot(d,vec2(ship.w,-ship.z)));
   float shadeX=abs(d.x-d.y*ship.x/min(-1.,ship.y)+(a-.5)*1.7+(b-.5)*3.);
   float mirror=(1.-smoothstep(1.2,4.,shadeX))*smoothstep(-2.,2.,d.y)*(1.-smoothstep(5.,19.,d.y));
   c=mix(c,vec3(.068,.028,.028),.58*mirror);
   c*=.39+.61*smoothstep(.6,1.35,length(vec2(across*.31,along*.17)));
   if(motion[i]!=0.){
    along*=motion[i];
    float width=clamp((5.9-along)*.57,0.,3.15)+max(0.,-along)*.22;
    float trail=smoothstep(-16.,-.5,along)*(1.-smoothstep(5.,6.3,along));
    float wake=across-width+.94*(b-.5);
    float bow=1.-smoothstep(.12,1.36,abs(wake));
    float froth=(1.-smoothstep(.2,1.54,abs(wake+1.83)))*smoothstep(.5,8.,-along);
    foam=max(foam,trail*(.84*bow+.63*froth));
   }
  }
  float white=smoothstep(.42,1.27,foam+spray*.63+fine*.48-.37);
  return mix(c,vec3(.71,.88,.95)*(1.-.42*front.x),white);
 }
 void main(){
  vec2 p=P.xz;
  vec3 eye=normalize(P-cameraPosition);
  float sun=pow(max(0.,dot(normalize(-eye.xz+vec2(.00001)),normalize(vec2(-.47,1.)))),15.);
  float swell=sin(time*1.43+.203*p.x)+.41*sin(.47*p.x-1.92*time);
  float f=n(p*vec2(.43,.92)-vec2(.13,.47)*time);
  float spray=n(p*vec2(3.8,6.7)+f*1.71-vec2(.51,2.73)*time);
  float swash=p.y+${shoreDepth.toFixed(1)}-.69*swell-(f-.5)*.95;
  vec3 color;
  if(swash>0.) color=sand(p,swash,sun);
  else color=sea(p,eye,swash,sun,spray);
  if(abs(swash)<8.){
   // Breaking crest, lace edge and a second, fragmented breaker offshore.
   float edge=1.-smoothstep(.07,.48,abs(swash+.13+spray*.21));
   float rolling=1.-smoothstep(.2,1.66,abs(swash+.79));
   // The crest travels shoreward and breaks in patches as the bottom
   // rises. Its lee side darkens first, followed by a thin lip and froth.
   float phase=(p.y+${shoreDepth.toFixed(1)})*.19-.34*time+.052*sin(.39*p.x)+.075*(f-.5);
   float band=fract(phase+.5)-.5;
   float shoal=smoothstep(-8.,-4.3,swash)*(1.-smoothstep(-1.8,-.4,swash));
   float lip=(1.-smoothstep(.02,.092,abs(band)))*shoal;
   float breaker=(1.-smoothstep(.04,.27,abs(band+.071)))*shoal;
   float backwash=smoothstep(0.,.065,band)*(1.-smoothstep(.069,.19,band))*shoal;
   color*=1.-backwash*.26;
   float lace=smoothstep(.84,1.48,spray+.74*f+.29*n(p*18.));
   float foam=max(.77*edge,lace*(rolling+.79*breaker));
   foam=max(foam,lip*(.34+.62*spray));
   foam=max(foam,.45*rolling*spray);
   color=mix(color,vec3(.845,.928,.982)*(1.-.39*front.x),min(1.,foam));
  }
  float occlusion=texture2D(shade,(p+vec2(51.2,76.8))/102.4).r;
  color*=mix(vec3(.42,.49,.59),vec3(1.),occlusion);
  color*=mix(vec3(.99,1.,1.04),vec3(.28,.44,.75),surfaceLight.x);
  color*=mix(vec3(1.),vec3(1.29,.89,.74),surfaceLight.y);
  float dist=length(P-cameraPosition);
  color=mix(color,haze(),smoothstep(50.,290.,dist));
  gl_FragColor=vec4(color,0.);
  #include <colorspace_fragment>
 }`

// Four exact breakpoints keep the ramp under the feet in the surf. Send
// most of the triangles to the first few wavelengths of the open water.
function beachGrid(columns=104,rows=78){
 const grid=new T.PlaneGeometry(2,2,columns,rows)
 const pos=grid.attributes.position
 for(let i=0;i<pos.count;i++){
  const row=rows-Math.floor(i/(columns+1)),x=pos.getX(i),t=Math.max(0,row-3)/(rows-3)
  const z=row===0?100:row===1?1/sandSlope-shoreDepth:row===2?-shoreDepth:-shoreDepth-1-65*t-259*t**4
  pos.setXYZ(i,63*x+270*x**7,sandHeight(z),z)
 }
 return grid
}

// Weathered timber, iron bindings, bleached flotsam and the cliffs use one
// draw per shape. A small overhead mask bakes their contact with the sand,
// including the broken shadows between stakes on low-quality settings.
function strand(root:T.Group,noise:T.Texture){
 let seed=3883
 const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const ground=sandHeight
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const ink=sheet.getContext('2d')!
 ink.fillStyle='white'
 ink.fillRect(0,0,1024,1024)
 ink.setTransform(10,0,0,10,512,768)
 ink.lineCap='round'
 ink.fillStyle=ink.strokeStyle='#171425'
 function shade(x:number,z:number,w:number,d:number,a:number,opacity:number){
  ink.globalAlpha=opacity
  ink.beginPath();ink.ellipse(x,z,w,d,a,0,Math.PI*2);ink.fill()
 }
 const obj=new T.Object3D()
 const plank=new T.BoxGeometry(),post=new T.CylinderGeometry(.5,.5,1,7)
 const tooth=new T.ConeGeometry(.5,1,7)
 const rock=new T.IcosahedronGeometry(.5)
 function cliffMesh(sides:number,rings:number){
  const geo=new T.CylinderGeometry(.28,.63,1,sides,rings).toNonIndexed()
  const vertices=geo.attributes.position
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
   const r=1+.22*Math.cos(21*x+2*y+11*z)+.13*Math.sin(25*z-6*x-y)
   vertices.setXYZ(i,x*r+.09*y,y+.052*Math.sin(14*x+9*z+y*5)+.03*Math.cos(x*32-z*7),z*r)
  }
  geo.computeVertexNormals()
  return geo
 }
 const cliff=cliffMesh(12,4)
 const batches=new Map<T.BufferGeometry,{m:T.Matrix4,c:T.Color}[]>()
 function add(g:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,tilt=0,roll=0){
  obj.position.set(x,y,z)
  obj.rotation.set(tilt,yaw,roll,'YXZ')
  obj.scale.set(w,h,d)
  obj.updateMatrix()
  if(!batches.has(g))batches.set(g,[])
  batches.get(g)!.push({m:obj.matrix.clone(),c:new T.Color(c).multiplyScalar(.76+.31*random())})
 }
 const log=0x65402e,oak=0x985c37,raw=0xd39a58,tar=0x382737,rope=0xc68c50,brass=0xc08238
 const timbers=[log,0x744337,0x965f43,0x84533b,0xa47150]
 const timber=()=>timbers[Math.floor(random()*timbers.length)]
 // Low cheval-de-frise segments leave the charging troops a central gap.
 function barricade(x:number,z:number,side:number){
  const y=ground(z)
  for(const h of [.38,.82])add(post,log,x,y+h,z,.23,4.7,.23,0,0,Math.PI/2)
  shade(x-.22,z,2.75,.62,0,.50)
  for(let j=-3;j<=3;j++){
   const px=x+j*.65,lean=-.68+.09*random()
   const tip=1.83+.31*random()
   const h=y+.71
   add(post,timber(),px,h,z,.25,tip,.25,0,lean)
   add(tooth,raw,px,h+Math.cos(lean)*(tip*.5+.22),z+Math.sin(lean)*(tip*.5+.22),.245,.46,.245,0,lean)
   for(const along of [-.21,.16,.57]){
    add(post,along<.5?rope:tar,px,h+Math.cos(lean)*along,z+Math.sin(lean)*along,.29,.1,.29,0,lean)
   }
   if(j%2===0)add(post,log,px+.05,y+.5,z+.11,.19,1.63,.19,0,.79,.07*side)
   ink.globalAlpha=.63;ink.lineWidth=.18
   ink.beginPath();ink.moveTo(px+.45,z+.79);ink.lineTo(px-2.11,z-1.42);ink.stroke()
  }
 }
 // A small signal pennant at the end of the western stake line.
 const pole=-18.67
 add(post,log,pole,2.46,-23.6,.115,4.02,.115)
 for(const y of [1.51,2.92,4.18])add(post,brass,pole,y,-23.6,.156,.15,.156)
 add(tooth,raw,pole,4.59,-23.6,.207,.44,.207)
 ink.globalAlpha=.64;ink.lineWidth=.12
 ink.beginPath();ink.moveTo(pole,-23.6);ink.lineTo(pole-4.4,-25.2);ink.stroke()
 for(const side of [-1,1]){
  const x=side*28
  // Tidal piers are low so the transport sails read above them.
  const start=side<0?-26:-27.5
  const length=side<0?30:33
  for(const sign of [-1,1]){
   add(plank,tar,x+sign*1.04,.69,start-length/2,.32,.54,length)
   for(let i=0;i<=length;i+=3){
    const px=x+sign*1.17,z=start-i
    add(post,tar,px,.43,z,.31,2.58,.31)
    for(const h of [1.19,1.31,1.59])add(post,h>1.5?brass:rope,px,h,z,.346,.082,.346)
    if(i!==length)add(plank,timber(),px,1.26,z-1.5,.10,.09,3)
   }
  }
  ink.globalAlpha=.67;ink.fillRect(x-2.4,start-length,3.7,length)
  for(let j=0;j<length*2;j++)add(plank,timber(),x,.973,start-.25-.5*j,2.75+.22*random(),.14,.464,.016*random())
  const drop=.97-ground(start+3)
  for(let j=0;j<6;j++){
   const depth=.25+.5*j
   add(plank,timber(),x,.97-drop*depth/3,start+depth,2.71,.13,.49,0,Math.atan(drop/3))
  }
  shade(x-.25,start+1.36,1.67,1.91,0,.84)
  for(const end of [start-3,start-length]){
   add(post,log,x,1.94,end,.24,3.41,.24)
   add(rock,brass,x,3.72,end,.37,.49,.37)
   add(plank,0x992a20,x-side*.59,3.04,end,1.19,.84,.047,.075*side)
   for(const h of [2.68,3.4])add(plank,brass,x-side*.59,h,end+.04,1.19,.052,.016,.075*side)
   add(plank,brass,x-side*.57,3.05,end+.083,.29,.29,.056,0,0,.7854)
  }
  barricade(side*20.65,-23.7+side*.14,side)
  barricade(side*25.75,-23.4+side*.28,side)
  barricade(side*16.13,-14.9+side*.43,side)
  // A few cracked spars and capsized ribs near the tide line.
  for(let j=0;j<13;j++){
   const z=-15-random()*17.5,px=side*(Math.abs(z)*.68+random()*10),len=.86+1.61*random()
   const yaw=random()*2.5
   add(plank,timber(),px,ground(z)+.115,z,len,.17,.28,yaw,.23,random()*.1)
   shade(px-.19,z-.07,len*.58,.28,-yaw,.86)
  }
  for(let j=0;j<5;j++){
   const z=-18-j*.62
   for(const sign of [-1,1])add(post,timber(),side*20+sign*(1-j*.09),ground(z)+.48,z,.14,1.32,.14,0,0,-sign*.57)
   add(plank,log,side*20,ground(z)+.12,z,1.69-j*.19,.21,.49)
  }
  for(let j=0;j<225;j++){
   const z=-5-random()*29,h=.022+.19*random()**3
   const px=side*(random()**.56*31)
   add(rock,j%3?0xb28a62:0x665157,px,ground(z)+h*.14,z,h*2.4,h,h*1.7,random()*3,.18)
   if(h>.1)shade(px-h*.49,z,h*1.55,h,0,.58)
  }
  for(let j=0;j<100;j++){
   const z=12-random()*66
   const px=side*(15+Math.max(0,-z)*.84+random()*19)
   const h=1+random()**3*6
   add(rock,j%2?0x685654:0x504758,px,ground(z)-h*.07,z,h*1.61,h*1.44,h*2.2,random()*4,.38*random())
   shade(px,z,h*1.25,h*.93,0,.61)
  }
  // Headlands with outcrops, striated flanks and dark ridges.
  for(let j=0;j<17;j++){
   const z=-45-j*5.7
   const px=side*(53+j*2.2+random()*12)
   const height=5+10*random()+j*.3
   for(let k=0;k<6;k++){
    const rad=k*.57
    const xx=px+Math.cos(rad)*k*3.8,zz=z+Math.sin(rad)*k*3.2
    const h=height*(1-k*.16)
    add(k<3?cliff:rock,k%2?0x3f4957:0x54626c,xx,h*.18,zz,h*.82+4,h*1.52,h*.87+5,rad,0,.29*side)
    add(rock,0x344542,xx+side*h*.16,h*.73,zz,h*.61,h*.31,h*.79,rad,0,.27*side)
    if(k===2||k===4){
     const size=1.21+1.9*random()
     add(post,tar,xx,h*.86,zz,.18,size*1.33,.18)
     for(let l=0;l<3;l++){
      const d=size*(.94-l*.18)
      add(tooth,0x223933,xx,h*.79+size*(.26+.23*l),zz,d,d,d)
     }
    }
   }
  }
 }
 const mat=new T.MeshLambertMaterial()
 mat.onBeforeCompile=shader=>{
  shader.uniforms.field={value:noise}
  shader.vertexShader='varying vec3 point;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    point=(instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 point; uniform sampler2D field;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(point.x+.63*point.z,point.y+.28*point.z);
    float grain=texture2D(field,p*vec2(.057,.191)).r;
    float vein=texture2D(field,p*vec2(.013,.061)).r;
    diffuseColor.rgb*=.61+.36*grain+.42*vein;
    diffuseColor.rgb*=.64+.36*smoothstep(.05,.75,point.y);`)
 }
 const props:{mesh:T.InstancedMesh,full:T.BufferGeometry,coarse:T.BufferGeometry}[]=[]
 for(const [geo,items] of batches){
  const instances=new T.InstancedMesh(geo,mat,items.length)
  const coarse=geo===rock?new T.OctahedronGeometry(.5):geo===post?new T.CylinderGeometry(.5,.5,1,4):
   geo===cliff?cliffMesh(6,2):undefined
  if(coarse)props.push({mesh:instances,full:geo,coarse})
  items.forEach(({m,c},i)=>{instances.setMatrixAt(i,m);instances.setColorAt(i,c)})
  root.add(instances)
 }
 const mask=new T.CanvasTexture(sheet)
 mask.flipY=false
 return {mask,detail(low:boolean){
  for(const p of props)p.mesh.geometry=low?p.coarse:p.full
 }}
}

export function beachWorld(root:T.Group,noise:T.Texture,panorama:T.Texture,night:T.Texture,surfaceLight={value:new T.Vector4()}){
 for(const texture of [panorama,night]){
  texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=T.MirroredRepeatWrapping
 }
 const shore=strand(root,noise)
 const uniforms={
  surfaceLight,
  field:{value:noise},shade:{value:shore.mask},time:{value:0},
  front:{value:new T.Vector3()},panorama:{value:panorama},night:{value:night},
  hulls:{value:Array.from({length:8},()=>new T.Vector4())},motion:{value:new Float32Array(8)},count:{value:0}
 }
 const sky=new T.Mesh(new T.SphereGeometry(435,48,24),new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
   }`,
  fragmentShader:`
   ${skyFunctions}
   varying vec3 direction;
   void main(){
    gl_FragColor=vec4(clouds(normalize(direction)),0.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-100
 const pennant=new T.Mesh(new T.PlaneGeometry(1,1,14,4),new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   uniform float time;
   varying vec2 st;
   void main(){
    st=uv;
    float wave=sin(uv.x*8.+uv.y*.72-time*4.8);
    vec3 p=vec3(-uv.x*1.91,uv.y*1.12-.22*uv.x,.21*wave*uv.x);
    p.y+=.12*uv.x*wave;
    p.x+=.29*(1.-abs(uv.y*2.-1.))*uv.x*uv.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform float time;
   varying vec2 st;
   void main(){
    vec2 q=abs(st-vec2(.42,.5));
    float gold=1.-smoothstep(.035,.093,abs(q.x*1.52+q.y-.25));
    gold=max(gold,step(.425,q.y));
    vec3 c=mix(vec3(.55,.02,.014),vec3(1.,.52,.145),gold);
    c*=.78+.22*cos(st.x*8.+st.y*.72-time*4.8);
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
   }`
 }))
 pennant.position.set(-18.67,3.06,-23.6)
 pennant.frustumCulled=false
 const terrain=new T.Mesh(beachGrid(),new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   uniform float time;
   uniform vec3 front;
   varying vec3 P;
   varying vec2 slope;
   void swell(vec2 k,float speed,float height){
    float phase=dot(k,position.xz)-speed*time;
    P.y+=height*sin(phase);
    slope+=k*height*cos(phase);
   }
   void main(){
    P=position;
    slope=vec2(0.);
    float amplitude=smoothstep(0.,6.,-P.z-${shoreDepth.toFixed(1)})*(1.-smoothstep(85.,145.,-P.z))*(1.+.43*front.x);
    ${swells.map(([x,z,speed,h])=>`swell(vec2(${x},${z}),${speed},amplitude*${h});`).join('\n')}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
   }`,
  fragmentShader:surface
 }))
 root.add(sky,terrain,pennant)
 const fine=terrain.geometry
 let coarse:T.PlaneGeometry|undefined
 return (seconds:number,enemies:Enemy[],weather:Weather,low=false)=>{
  terrain.geometry=low?(coarse??=beachGrid(68,52)):fine
  shore.detail(low)
  uniforms.time.value=seconds
  uniforms.front.value.set(weather.storm,weather.flare,weather.rage)
  let n=0
  for(const e of enemies){
   if(e.hidden||e.reserve||(e.id!=='transport_ship'&&e.id!=='light_warship'))continue
   const angle=shipYaw(e)
   uniforms.motion.value[n]=hullDrive(e)
   uniforms.hulls.value[n++].set(e.x,e.z,Math.sin(angle),Math.cos(angle))
   if(n===uniforms.hulls.value.length)break
  }
  uniforms.count.value=n
 }
}
