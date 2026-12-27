import{G as e,V as t,Xn as n,Yn as r,_ as i,at as a,c as o,d,ft as c,gt as l,i as u,kn as s,lt as _,p,wn as y,xn as h,xt as g}from"./three-core-Ce2ipIG_.js";import{f}from"./campaigns-DzLMcLY6.js";import{f as v,m,p as b,t as x}from"./spindrift-Cxdwu7Qa.js";var S=`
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
 }`,C=`
 ${S}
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
  float strand=p.y+${34 .toFixed(1)}+bars*1.21+dunes*.61+holes*.25+.6*sin(p.x*.27);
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
  float swash=p.y+${34 .toFixed(1)}-.69*swell-(f-.5)*.95;
  vec3 color;
  if(swash>0.) color=sand(p,swash,sun);
  else color=sea(p,eye,swash,sun,spray);
  if(abs(swash)<8.){
   // Breaking crest, lace edge and a second, fragmented breaker offshore.
   float edge=1.-smoothstep(.07,.48,abs(swash+.13+spray*.21));
   float rolling=1.-smoothstep(.2,1.66,abs(swash+.79));
   // The crest travels shoreward and breaks in patches as the bottom
   // rises. Its lee side darkens first, followed by a thin lip and froth.
   float phase=(p.y+${34 .toFixed(1)})*.19-.34*time+.052*sin(.39*p.x)+.075*(f-.5);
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
 }`;function w(w,T,E,D,O={value:new n}){for(let e of[E,D])e.colorSpace=h,e.wrapS=c;let k={surfaceLight:O,field:{value:T},shade:{value:function(n,r){let a=3883,c=()=>(a=Math.imul(a,1664525)+0x3c6ef35f>>>0)/4294967296,s=v,y=document.createElement(`canvas`);y.width=y.height=1024;let h=y.getContext(`2d`);h.fillStyle=`white`,h.fillRect(0,0,1024,1024),h.setTransform(10,0,0,10,512,768),h.lineCap=`round`,h.fillStyle=h.strokeStyle=`#171425`;function g(e,t,n,r,i,a){h.globalAlpha=a,h.beginPath(),h.ellipse(e,t,n,r,i,0,Math.PI*2),h.fill()}let f=new l,m=new u,b=new i(.5,.5,1,7),x=new p(.5,1,7),S=new t(.5),C=new i(.28,.63,1,12,4).toNonIndexed(),w=C.attributes.position;for(let e=0;e<w.count;e++){let t=w.getX(e),n=w.getY(e),r=w.getZ(e),i=1+.22*Math.cos(21*t+2*n+11*r)+.13*Math.sin(25*r-6*t-n);w.setXYZ(e,t*i+.09*n,n+.052*Math.sin(14*t+9*r+n*5)+.03*Math.cos(t*32-r*7),r*i)}C.computeVertexNormals();let T=new Map;function E(e,t,n,r,i,a,o,l,u=0,s=0,_=0){f.position.set(n,r,i),f.rotation.set(s,u,_,`YXZ`),f.scale.set(a,o,l),f.updateMatrix(),T.has(e)||T.set(e,[]),T.get(e).push({m:f.matrix.clone(),c:new d(t).multiplyScalar(.76+.31*c())})}let D=6635566,O=3680055,k=0xc08238,A=[D,7619383,9854787,8672059,0xa47150],j=()=>A[Math.floor(c()*A.length)];function M(e,t,n){let r=s(t);for(let n of[.38,.82])E(b,D,e,r+n,t,.23,4.7,.23,0,0,Math.PI/2);g(e-.22,t,2.75,.62,0,.5);for(let i=-3;i<=3;i++){let a=e+i*.65,o=-.68+.09*c(),d=1.83+.31*c(),l=r+.71;E(b,j(),a,l,t,.25,d,.25,0,o),E(x,0xd39a58,a,l+Math.cos(o)*(d*.5+.22),t+Math.sin(o)*(d*.5+.22),.245,.46,.245,0,o);for(let e of[-.21,.16,.57])E(b,e<.5?0xc68c50:O,a,l+Math.cos(o)*e,t+Math.sin(o)*e,.29,.1,.29,0,o);i%2==0&&E(b,D,a+.05,r+.5,t+.11,.19,1.63,.19,0,.79,.07*n),h.globalAlpha=.63,h.lineWidth=.18,h.beginPath(),h.moveTo(a+.45,t+.79),h.lineTo(a-2.11,t-1.42),h.stroke()}}let N=-18.67;E(b,D,N,2.46,-23.6,.115,4.02,.115);for(let e of[1.51,2.92,4.18])E(b,k,N,e,-23.6,.156,.15,.156);E(x,0xd39a58,N,4.59,-23.6,.207,.44,.207),h.globalAlpha=.64,h.lineWidth=.12,h.beginPath(),h.moveTo(N,-23.6),h.lineTo(-23.07,-25.2),h.stroke();for(let e of[-1,1]){let t=e*28,n=e<0?-26:-27.5,r=e<0?30:33;for(let e of[-1,1]){E(m,O,t+e*1.04,.69,n-r/2,.32,.54,r);for(let i=0;i<=r;i+=3){let a=t+e*1.17,o=n-i;E(b,O,a,.43,o,.31,2.58,.31);for(let e of[1.19,1.31,1.59])E(b,e>1.5?k:0xc68c50,a,e,o,.346,.082,.346);i!==r&&E(m,j(),a,1.26,o-1.5,.1,.09,3)}}h.globalAlpha=.67,h.fillRect(t-2.4,n-r,3.7,r);for(let e=0;e<r*2;e++)E(m,j(),t,.973,n-.25-.5*e,2.75+.22*c(),.14,.464,.016*c());let i=.97-s(n+3);for(let e=0;e<6;e++){let r=.25+.5*e;E(m,j(),t,.97-i*r/3,n+r,2.71,.13,.49,0,Math.atan(i/3))}g(t-.25,n+1.36,1.67,1.91,0,.84);for(let i of[n-3,n-r]){E(b,D,t,1.94,i,.24,3.41,.24),E(S,k,t,3.72,i,.37,.49,.37),E(m,0x992a20,t-e*.59,3.04,i,1.19,.84,.047,.075*e);for(let n of[2.68,3.4])E(m,k,t-e*.59,n,i+.04,1.19,.052,.016,.075*e);E(m,k,t-e*.57,3.05,i+.083,.29,.29,.056,0,0,.7854)}M(e*20.65,-23.7+e*.14,e),M(e*25.75,-23.4+e*.28,e),M(e*16.13,-14.9+e*.43,e);for(let t=0;t<13;t++){let t=-15-c()*17.5,n=e*(Math.abs(t)*.68+c()*10),r=.86+1.61*c(),i=c()*2.5;E(m,j(),n,s(t)+.115,t,r,.17,.28,i,.23,c()*.1),g(n-.19,t-.07,r*.58,.28,-i,.86)}for(let t=0;t<5;t++){let n=-18-t*.62;for(let r of[-1,1])E(b,j(),e*20+r*(1-t*.09),s(n)+.48,n,.14,1.32,.14,0,0,-r*.57);E(m,D,e*20,s(n)+.12,n,1.69-t*.19,.21,.49)}for(let t=0;t<225;t++){let n=-5-c()*29,r=.022+.19*c()**3,i=e*(c()**.56*31);E(S,t%3?0xb28a62:6705495,i,s(n)+r*.14,n,r*2.4,r,r*1.7,c()*3,.18),r>.1&&g(i-r*.49,n,r*1.55,r,0,.58)}for(let t=0;t<100;t++){let n=12-c()*66,r=e*(15+Math.max(0,-n)*.84+c()*19),i=1+c()**3*6;E(S,t%2?6837844:5261144,r,s(n)-i*.07,n,i*1.61,i*1.44,i*2.2,c()*4,.38*c()),g(r,n,i*1.25,i*.93,0,.61)}for(let t=0;t<17;t++){let n=-45-t*5.7,r=e*(53+t*2.2+c()*12),i=5+10*c()+t*.3;for(let t=0;t<6;t++){let a=t*.57,o=r+Math.cos(a)*t*3.8,d=n+Math.sin(a)*t*3.2,l=i*(1-t*.16);if(E(t<3?C:S,t%2?4147543:5530220,o,l*.18,d,l*.82+4,l*1.52,l*.87+5,a,0,.29*e),E(S,3425602,o+e*l*.16,l*.73,d,l*.61,l*.31,l*.79,a,0,.27*e),t===2||t===4){let e=1.21+1.9*c();E(b,O,o,l*.86,d,.18,e*1.33,.18);for(let t=0;t<3;t++){let n=e*(.94-t*.18);E(x,2242867,o,l*.79+e*(.26+.23*t),d,n,n,n)}}}}}let P=new _;P.onBeforeCompile=e=>{e.uniforms.field={value:r},e.vertexShader=`varying vec3 point;
`+e.vertexShader.replace(`#include <begin_vertex>`,`
    #include <begin_vertex>
    point=(instanceMatrix*vec4(position,1.)).xyz;`),e.fragmentShader=`varying vec3 point; uniform sampler2D field;
`+e.fragmentShader.replace(`#include <color_fragment>`,`
    #include <color_fragment>
    vec2 p=vec2(point.x+.63*point.z,point.y+.28*point.z);
    float grain=texture2D(field,p*vec2(.057,.191)).r;
    float vein=texture2D(field,p*vec2(.013,.061)).r;
    diffuseColor.rgb*=.61+.36*grain+.42*vein;
    diffuseColor.rgb*=.64+.36*smoothstep(.05,.75,point.y);`)};for(let[t,r]of T){let i=new e(t,P,r.length);r.forEach(({m:e,c:t},n)=>{i.setMatrixAt(n,e),i.setColorAt(n,t)}),n.add(i)}let F=new o(y);return F.flipY=!1,F}(w,T)},time:{value:0},front:{value:new r},panorama:{value:E},night:{value:D},hulls:{value:Array.from({length:8},()=>new n)},motion:{value:new Float32Array(8)},count:{value:0}},A=new a(new s(435,48,24),new y({uniforms:k,side:1,depthWrite:!1,vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
   }`,fragmentShader:`
   ${S}
   varying vec3 direction;
   void main(){
    gl_FragColor=vec4(clouds(normalize(direction)),0.);
    #include <colorspace_fragment>
   }`}));A.renderOrder=-100;let j=new a(new g(1,1,14,4),new y({uniforms:k,side:2,vertexShader:`
   uniform float time;
   varying vec2 st;
   void main(){
    st=uv;
    float wave=sin(uv.x*8.+uv.y*.72-time*4.8);
    vec3 p=vec3(-uv.x*1.91,uv.y*1.12-.22*uv.x,.21*wave*uv.x);
    p.y+=.12*uv.x*wave;
    p.x+=.29*(1.-abs(uv.y*2.-1.))*uv.x*uv.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`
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
   }`}));j.position.set(-18.67,3.06,-23.6),j.frustumCulled=!1;let M=new a(function(){let e=new g(2,2,104,78),t=e.attributes.position;for(let e=0;e<t.count;e++){let n=78-Math.floor(e/105),r=t.getX(e),i=Math.max(0,n-3)/75,a=n===0?100:n===1?1/b-34:n===2?-34:-35-65*i-259*i**4;t.setXYZ(e,63*r+270*r**7,v(a),a)}return e}(),new y({uniforms:k,vertexShader:`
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
    float amplitude=smoothstep(0.,6.,-P.z-${34 .toFixed(1)})*(1.-smoothstep(85.,145.,-P.z))*(1.+.43*front.x);
    ${m.map(([e,t,n,r])=>`swell(vec2(${e},${t}),${n},amplitude*${r});`).join(`
`)}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
   }`,fragmentShader:C}));return w.add(A,M,j),(e,t,n)=>{k.time.value=e,k.front.value.set(n.storm,n.flare,n.rage);let r=0;for(let e of t){if(e.hidden||e.reserve||e.id!==`transport_ship`&&e.id!==`light_warship`)continue;let t=f(e);if(k.motion.value[r]=x(e),k.hulls.value[r++].set(e.x,e.z,Math.sin(t),Math.cos(t)),r===k.hulls.value.length)break}k.count.value=r}}export{w as beachWorld};