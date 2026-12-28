import{$ as ce,An as et,D as tt,E as nt,G as i,In as a,K as o,N as s,O as c,St as l,Tn as u,V as d,W as f,X as p,Xn as m,Z as h,Zn as g,_t as _,a as v,at as y,f as b,ft as x,hn as S,i as C,m as w,o as T,ot as E,rt as D,st,ut as O,v as te,vt as ne,wt as k,x as re,z}from"./three-core-DOWLEKNo.js";import{n as j}from"./balance-D3LWUyxU.js";import{n as ie}from"./battle-detail-CpkD7SzN.js";import{t as M}from"./campaigns-DzLMcLY6.js";import{n as ae,r as oe}from"./after-battle-Dv9ydSy7.js";import{r as se}from"./command-rxsmWyeG.js";var N=`
 uniform float clockTime,charge,rage,travel,surge,reach,eruption,swell,dying,opacity;
 uniform sampler2D foam;
 float sq(float n){return n*n;}
 float gust(float p){
  return .56*sin(p+clockTime*1.9)+.3*sin(p*3.21-clockTime*2.6)+.14*cos(p*7.4+clockTime*3.4);
 }
`,e=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float gap(){
  if(uHasDepth<.5)return 50.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).r;
  return max(0.,uNear*uFar*(1./max(.0001,uFar-z*(uFar-uNear))-1./max(.0001,uFar-gl_FragCoord.z*(uFar-uNear))));
 }
`,P=`
 vec3 roller(float side,float u,float v){
  float lip=smoothstep(.62,1.,v);
  float x=2.*u-1.;
  float edge=1.-smoothstep(.75,1.,abs(x));
  float chop=gust(u*11.6+side*4.8+.73*v);
  float rip=gust(u*32.2+side*9.1+v*1.3);
  float profile=sin(2.02*v);
  if(side==0.){
   // The wave approaches in a shallow arc. Its middle stays below the sightline.
   float arc=reach-(reach-7.)*travel;
   float width=min(14.,arc*.89);
   float z=reach-arc+3.8*(1.-travel)-sq(x)*3.2+4.*(1.-v)*(1.-travel)+lip;
   float height=(3.95+2.42*smoothstep(.11,.82,abs(x))+.62*chop+.31*rip)*surge;
   return vec3(x*width+.42*chop*lip,-.36+edge*profile*height,z+chop*.86);
  }
  float crest=exp(-sq((u-.56-.066*chop)*3.32));
  float extent=side<0.?min(31.,reach*.53):36.;
  float speed=clockTime*(side<0.?1.84:1.13);
  float height=(4.6+1.1*side+1.32*sin(speed+side)+charge*6.2+rage*1.6+eruption*4.8);
  height*=edge*(.12+.89*crest)*(.98+.16*chop+.1*rip);
  // The last quarter of the water sheet folds in over the hollow barrel.
  float lateral=4.+u*extent+height*(.31*sin(v*3.29)-.31*lip)+.56*chop;
  float z=-4.6+8.*u+6.*sq(1.-v)+lip*3.7+1.48*chop+.52*rip;
  return vec3(side*lateral,-.36+height*profile,z);
 }
 vec3 boil(float u,float v){
  float a=u*6.2831853;
  vec2 axis=vec2(sin(a),cos(a));
  float r=1.2+v*17.4;
  float t=clockTime*2.4;
  float jets=.48*sin(9.*a+t)+.31*cos(15.*a-t*1.2)+.21*sin(27.*a+t);
  float ridges=sin(r*1.6-t*1.9+jets*1.65)+.46*cos(6.*a-r+t);
  float waterline=exp(-sq((r-7.2)*.18));
  float crown=exp(-sq((r-swell)*.51));
  float open=1.-.5*smoothstep(.52,1.,axis.y)*(1.-dying);
  float rise=eruption*crown*(5.7+jets*3.8)*open;
  float height=.24+waterline*(1.62+.85*jets+.71*ridges+.46*charge)+rise;
  return vec3(axis.x*(r+.63*jets+rise*.24),height,axis.y*(r+.48*jets+rise*.24));
 }
`,F=`
 varying vec2 shape;
 varying vec3 p;
 varying float side;
`,I=N+e+F+`
 void main(){
  float u=shape.x,v=shape.y;
  vec2 coord=vec2(u*3.1,v*.78);
  float t=clockTime;
  vec2 flow=texture2D(foam,coord*.44+vec2(side*.05*t,-.13*t)).rg-.5;
  vec2 stream=coord+flow*.22+vec2(.065*t*side,-.32*t);
  vec4 body=texture2D(foam,stream);
  vec4 eddy=texture2D(foam,stream*vec2(2.36,1.56)+flow*.18+vec2(.02*t,.39*t));
  float froth=body.r*.65+eddy.g*.35-.49;
  float distanceToScene=gap();
  float barrel=.5+.5*sin(21.*v+body.r*2.6+flow.x*3.7);
  float wrap=smoothstep(.4,.83,v+.34*froth)*(1.-smoothstep(.86,1.,v));
  vec3 deep=vec3(.002,.035,.084);
  vec3 sea=mix(deep,vec3(.006,.23,.29),.44+.3*barrel+froth);
  vec3 light=vec3(.016,.58,.67)+charge*vec3(.018,.21,.26)+rage*vec3(.095,.014,.14);
  vec3 color=mix(sea,light,wrap*(.7+.44*barrel));
  float net=clamp(.88*eddy.a+.6*body.a,0.,1.);
  float lip=smoothstep(.68,.89,v+froth*.46+eddy.b*.07);
  float line=smoothstep(.48,1.,net+.82*froth);
  float breaking=1.-smoothstep(.0,.48,distanceToScene);
  float foamAmount=clamp(lip*(.6+.35*eddy.b)+line*(.32+.61*wrap)+.64*breaking,0.,1.);
  color=mix(color,vec3(.55,.84,.97)+vec3(.61,.49,.42)*body.b,foamAmount);
  color+=vec3(.07,.22,.29)*line*wrap;
  float fade=smoothstep(.0,.7,p.y)*smoothstep(.0,.17,distanceToScene);
  float edge=1.-smoothstep(.91,.995,v-abs(froth)*.36-.05*eddy.b);
  gl_FragColor=vec4(max(color,vec3(0.)),opacity*fade*edge*(.88+.11*lip));
  #include <colorspace_fragment>
 }`,le=N+e+F+`
 void main(){
  float t=clockTime;
  vec2 flow=vec2(shape.x*6.-t*.32+shape.y*1.4,shape.y*1.41-t*.29);
  vec2 bend=texture2D(foam,flow*vec2(.5,.8)).gr-.5;
  vec4 a=texture2D(foam,flow+bend*.28);
  vec4 b=texture2D(foam,flow*vec2(2.,1.66)+bend*.28+vec2(t*.4,-t*.21));
  float z=gap();
  float height=smoothstep(.4,4.6,p.y);
  float crest=.4+height*.32+a.r*.6+b.g*.4+.63*a.a+.53*b.a;
  float rim=1.-smoothstep(.0,.48,z);
  float lace=smoothstep(1.23,1.67,crest+.29*rim);
  vec3 sea=mix(vec3(.003,.052,.113),vec3(.005,.32,.41),a.g*.6+height*.47);
  sea+=vec3(.014,.22,.24)*charge*height;
  vec3 col=mix(sea,vec3(.54,.82,1.)+vec3(.76,.59,.48)*a.b,lace);
  float fade=smoothstep(.0,.14,z)*smoothstep(.0,.21,shape.y)*(1.-smoothstep(.64,1.,shape.y));
  gl_FragColor=vec4(col,opacity*fade*(.71+.29*lace));
  #include <colorspace_fragment>
 }`,ue=N+P+`
 attribute vec4 launch;
 attribute float channel;
 varying vec2 st;
 varying vec3 mist;
 void main(){
  float u=launch.x;
  float seed=launch.y;
  float age=fract(launch.z+clockTime*(.76+seed*.82));
  float angle=launch.w*6.2831853;
  bool puff=seed>.81;
  bool base=channel>1.5;
  // Each emitter is welded to the crest, then spray separates on a ballistic arc.
  float spread=.4+launch.w;
  vec3 anchor;
  vec3 direction;
  if(base){
   float r=mix(.37+.12*cos(angle),clamp((swell-1.2)/17.4,.02,.94),eruption);
   anchor=boil(u,r);
   direction=vec3(sin(u*6.2831853),0.,cos(u*6.2831853));
  }else{
   anchor=roller(channel,u,.79+.07*sin(angle));
   direction=vec3(-.88*channel+.44*sin(angle),0.,.59+.42*cos(angle));
  }
  float severity=base?eruption:channel==0.?surge:charge;
  float lift=(.65+2.67*severity)*spread;
  if(abs(anchor.x)<4.5&&dying<.01)lift*=.45;
  float weight=smoothstep(.15,1.8,anchor.y);
  vec3 drift=direction*age*(.85+3.55*severity)*spread;
  drift.y=lift*age*(3.9-age*4.56);
  vec4 view=modelViewMatrix*vec4(anchor+drift,1.);
  float scale=puff?.76+.86*age:.037+.084*launch.w;
  scale*=.68+.44*severity;
  vec2 axis=vec2(direction.x,lift*(3.9-9.12*age));
  axis/=max(.001,length(axis));
  vec2 extent=position.xy*scale;
  extent.y*=puff?.82:1.4+1.35*launch.z;
  view.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*extent;
  st=position.xy;
  float fade=smoothstep(0.,.09,age)*(1.-smoothstep(.53,1.,age));
  mist=vec3(weight*fade,seed,launch.z);
  gl_Position=projectionMatrix*view;
 }`,de=N+e+`
 varying vec2 st;
 varying vec3 mist;
 void main(){
  float d=dot(st,st);
  if(d>1.||mist.x<.001)discard;
  float a=mist.x*smoothstep(.0,.4,gap());
  vec3 col;
  if(mist.y>.81){
   vec4 grain=texture2D(foam,st*.29+vec2(mist.z,-clockTime*.16));
   a*=.46*smoothstep(.24,.74,grain.r+.25*grain.b)*(1.-smoothstep(.05,1.,d));
   col=vec3(.64,.84,.96);
  }else{
   a*=1.-smoothstep(.16,1.,d);
   col=vec3(.84,1.12,1.23)*(.74+.72*mist.z);
  }
  gl_FragColor=vec4(col,opacity*a);
  #include <colorspace_fragment>
 }`,L=D.smoothstep;function t(e,t){let n=new z;n.name=`Tidal surge`,n.visible=!1,e.add(n);let r={...t,foam:{value:function(){let e=new Uint8Array(147456),t=13473,n=Float32Array.from({length:36864},()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296),r=e=>e*e*(3-2*e);for(let t=0;t<192;t++)for(let i=0;i<192;i++){let a=(t*192+i)*4;for(let o=0;o<2;o++){let s=0;for(let e=24;e>=1;e/=2){let a=Math.ceil(e),c=(i+87*o)%192,l=(t+49*o)%192,u=c-c%a,d=l-l%a,f=(u+a)%192,p=(d+a)%192,m=r((c-u)/a),h=r((l-d)/a);s+=Math.sqrt(e)*((1-h)*((1-m)*n[d*192+u]+m*n[d*192+f])+h*((1-m)*n[p*192+u]+m*n[p*192+f]))}e[a+o]=Math.min(255,s*19)}e[a+2]=n[t*192+i]*255;let o=5,s=5,c=i/12,l=t/12;for(let e=Math.floor(c)-1;e<=Math.floor(c)+1;e++)for(let t=Math.floor(l)-1;t<=Math.floor(l)+1;t++){let r=((t+16)%16*16+(e+16)%16)*2,i=(c-e-n[r])**2+(l-t-n[r+1])**2;i<o?(s=o,o=i):i<s&&(s=i)}e[a+3]=255*Math.exp(-13*(Math.sqrt(s)-Math.sqrt(o)))}let i=new re(e,192,192);return i.wrapS=i.wrapT=S,i.generateMipmaps=!0,i.minFilter=ce,i.magFilter=h,i.needsUpdate=!0,i}()},clockTime:{value:0},reach:{value:0},charge:{value:0},rage:{value:0},travel:{value:0},surge:{value:0},eruption:{value:0},swell:{value:0},dying:{value:0},opacity:{value:0}},a=new l(1,1,104,32),o=new l(1,1,128,32),c=function(){let e=new i;e.setIndex([0,1,2,0,2,3]),e.setAttribute(`position`,new s([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));let t=1280,n=new f(new Float32Array(t*4),4),r=new f(new Float32Array(t),1),a=63965,o=()=>(a=Math.imul(a,1664525)+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<t;e++)n.setXYZW(e,o(),o(),o(),o()),r.setX(e,e%4-1);return e.setAttribute(`launch`,n),e.setAttribute(`channel`,r),e.instanceCount=t,e}();function d(e,t,i,a,o,s=0){let c=new E(t,new u({uniforms:{...r,direction:{value:s}},vertexShader:i,fragmentShader:a,transparent:!0,side:2,forceSinglePass:!0,depthWrite:!1}));return c.name=e,c.renderOrder=o,c.frustumCulled=!1,n.add(c),c}let p=N+P+F+`
  uniform float direction;
  void main(){
   shape=uv;side=direction;
   p=side>1.5?boil(uv.x,uv.y):roller(side,uv.x,uv.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,m=d(`Port breaker`,a,p,I,1,-1),g=d(`Starboard breaker`,a,p,I,1,1),_=d(`Breaching crown`,o,p,le,2,2),v=d(`Tsunami`,a,p,I,3),y=d(`Salt spray`,c,ue,de,4);return{update:function(e,t,i){if(!e||i||t>=1){n.visible=!1;return}n.visible=!0;let a=e.age,o=j.boss,s=e.attack,c=e.lastSurge===void 0?1/0:a-e.lastSurge,l=e.critical?1-L(s,.94,o.warning):0,u=1-L(s,.21,1.16),d=1-L(c,0,.65);r.charge.value=(l||d)*(1-L(t,0,.18)),r.rage.value=+(e.phase===2),r.reach.value=Math.hypot(e.x,e.z),r.travel.value=d>0?1:u;let f=e.critical?L(1.29-s,0,.34)*(1-.14*(1-L(s,.06,.15))):d;r.surge.value=f*(1-L(t,0,.19)),v.visible=r.surge.value>.001,r.clockTime.value=a+t*2.55,r.dying.value=t;let p=L(a,.12,.75)*(1-L(a,.85,1.82)),m=L(t,.2,.43)*(1-L(t,.45,.88));r.eruption.value=t>0?m:p,r.swell.value=t>0?3.4+13*L(t,.18,.84):2.8+12*L(a,.02,1.84),r.opacity.value=L(a,0,.42)*(1-L(t,.74,1)),n.position.set(e.x,0,e.z),n.rotation.y=Math.atan2(-e.x,-e.z)},dispose:function(){n.removeFromParent(),a.dispose(),o.dispose(),c.dispose(),m.material.dispose(),g.material.dispose(),_.material.dispose(),v.material.dispose(),y.material.dispose(),r.foam.value.dispose()}}}var n=`
 if(front.x>0.)c*=mix(vec3(1.),vec3(1.12,.83,.77),front.x);
 if(front.y>0.){
  vec3 night=c*vec3(.39,.29,.62)+vec3(.056,.014,.14)*c.r;
  c=mix(c,night,front.y);
  if(front.w>.001){
   float side=mod(floor(t/5.),2.)*2.-1.;
   float y=uv.y-.57;
   float x=uv.x-.468-side*(.19+y*.14);
   float fork=texture2D(grain,vec2(y*.23,side*.3)).r-.5;
   x+=fork*.026+.008*(texture2D(grain,vec2(y*1.3,.1)).r-.5);
   float bolt=min(abs(x),abs(x-side*max(0.,.14-y)*.21)*1.6);
   float light=(exp(-bolt*1000.)+.15*exp(-abs(x)*24.))*smoothstep(0.,.085,y);
   c+=front.w*light*vec3(.63,.47,1.);
  }
  if(front.z>0.){
   // Match the disc baked into son-mon-dusk.webp in UV space.
   vec2 p=(uv-vec2(.3316,.7335))*vec2(52.8,21.2);
   float r=length(p);
   float flare=texture2D(grain,p*.013+vec2(.0,t*.002)).r;
   float ring=exp(-abs(r-1.)*16.)+.43*exp(-abs(r-1.)*(3.-2.*flare));
   vec3 sky=mix(c,vec3(.009,.002,.012),1.-smoothstep(.93,1.03,r));
   sky+=vec3(1.,.12,.025)*ring*(.76+.42*flare);
   c=mix(c,sky,front.z);
  }
 }
`;function r(e,t,n,r,i,s,c){let d=function(e,t,n){let r=new o(new l,new u({transparent:!0,depthWrite:!1,uniforms:{grain:{value:e},time:t,front:{value:n}},vertexShader:`varying vec2 st;varying float seed;
   void main(){
    st=uv;
    seed=instanceMatrix[3].x*.07;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`varying vec2 st;varying float seed;
   uniform sampler2D grain;uniform float time;uniform vec4 front;
   void main(){
    vec2 p=st*vec2(.048,.015)+vec2(seed-time*.003,-time*.001);
    float n=texture2D(grain,p).r*.65+texture2D(grain,p*2.73).r*.35;
    float f=length((st-.5)*2.+vec2(0.,(n-.5)*.6));
    float a=(1.-smoothstep(.16,1.,f))*smoothstep(.16,.78,n);
    vec3 c=mix(vec3(.61,.38,.24),vec3(.45,.225,.15),front.x);
    c=mix(c,mix(vec3(.13,.028,.25),vec3(.76,.14,.47),smoothstep(.55,.91,n)),front.y);
    gl_FragColor=vec4(c,a*(.24+.12*front.y));
    #include <colorspace_fragment>
   }`}),12),i=new y;for(let e=0;e<r.count;e++){let t=27+e*7;r.setMatrixAt(e,i.makeScale(.47*t,.084*t,1).setPosition((e%2?1:-1)*t*(.33+e%3*.11),1+.021*t,-t))}return r.renderOrder=2,r}(t,n,r),f=function(e){let t=new z,n=[new g(-24,1,-32,.91),new g(28,1,-39,1.23),new g(-35,1,-54,1.34),new g(41,1,-66,1.53)],r=1805,i=()=>(r=Math.imul(r,1664525)+0x3c6ef35f>>>0)/4294967296,s=new o(new C,new O,n.length*10),c=new o(new a(1,.14,5,14),new O({color:3678503}),n.length),u=new o(new l(2,2).rotateX(-Math.PI/2),oe(e),n.length),d=new _,f=new b;return n.forEach(({x:e,y:t,z:n,w:r},a)=>{d.position.set(e,t+.66*r,n+.95*r),d.scale.setScalar(.86*r),d.rotation.set(-.36,Math.sin(a*2)*.65,0),d.updateMatrix(),c.setMatrixAt(a,d.matrix);for(let o=0;o<10;o++)o<4?(d.rotation.z=o*Math.PI/4,d.scale.set(1.7*r,.12*r,.14*r)):(d.position.set(e+(i()-.5)*r*3,t+i()*.76*r,n+(i()-.5)*r*2),d.rotation.set(i(),i()*1.3-.65,i()-.5),d.scale.set((1.6+i()*3)*r,.26*r,.29*r)),d.updateMatrix(),s.setMatrixAt(a*10+o,d.matrix),s.setColorAt(a*10+o,f.setHex(o%2?5386288:2497060));u.setMatrixAt(a,d.matrix.makeScale(6*r,1,5*r).setPosition(e,t+.02,n)),u.setColorAt(a,f.setRGB(.88,a*2,.89))}),t.add(c,s,u),ae(t,n,e,i),t}(n);e.add(d,f);let p=new b(9592675),m=new b(5719667),h=new b(0xbbadeb),v=new b(0xab57ff),x=new b(0xff3324),S=0,w=0,T=!1;return(e,t,a)=>{if(!a?.unified||a.campaign!==`mountain`){T=d.visible=f.visible=!1,r.set(0,0,0,0),n.value=e;return}let o=a.wave,l=a.state===`victory`,u=T?D.clamp(e-S,0,l?6:.1):0;T&&a.state!==`preparation`||(n.value=0),S=e,T=d.visible=!0,f.visible=o>=4,!t&&(a.state===`combat`||l)&&(n.value+=u),w=l?w+u:0;let g=l?t?1:D.smoothstep(w,.4,6):0,_=o<4?0:Math.min(1,.56+(o-4)*.22),y=(o<7?0:Math.min(1,.68+(o-7)*.16))*(1-.63*g),b=o===10?1-g:0,C=n.value%5,E=t||l?0:y*D.smoothstep(C,.06,.23)*(1-D.smoothstep(C,.23,.77));r.set(_,y,b,E),i.color.lerp(p,.58*_).lerp(m,y),s.color.lerp(h,y),s.intensity+=.18*E-.29*y,c.color.lerp(v,y).lerp(x,b),c.intensity+=.58*_+.76*E}}var rt={grove:{fog:9000374,sun:0xe8baff,rim:0xff6fa0},heaven:{fog:8813254,sun:0xffb79d,rim:6942463},abyss:{fog:8270190,sun:0xffb3b5,rim:0xff3276}};function it(e){let t={value:new g(0,0,0,0)},n=t.value,r={storm:0,flare:0,rage:0},i=new b,a,o=0,s=0,c;return{front:t,update:function(i,l,d,f){if(c&&(c.visible=!1),!f?.unified||f.campaign===`mountain`||f.state===`menu`||f.state===`preparation`)return n.set(0,0,0,0),a=void 0,s=0,d;let m=a===f.campaign,h=m?Math.max(0,i-o):0;a=f.campaign,o=i;let g=f.state===`victory`;s=g?Math.min(6,s+h):0;let _=g?l?0:1-D.smoothstep(s,0,6):1;return n.x=f.wave>=4?_:0,n.y=f.wave>=7?_:0,n.z=f.wave===10?_:0,m||(n.w=0),!l&&(f.state===`combat`||g)&&(n.w+=h),a===`coast`?(n.x&&!l&&(c||(c=function(e){let t=new Float32Array(9e3),n=473,r=()=>(n=Math.imul(n,1664525)+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<t.length;e+=6){let n=(r()-.5)*104,i=r()*52,a=10+r()*48;t[e]=t[e+3]=n,t[e+1]=t[e+4]=i,t[e+2]=a,t[e+5]=-a}let i=new T;i.setAttribute(`position`,new v(t,3));let a=new p(i,new u({transparent:!0,depthWrite:!1,blending:2,uniforms:{front:e},vertexShader:`uniform vec4 front;
   varying float alpha;
   void main(){
    float speed=14.+5.*sin(position.x);
    float height=mod(position.y-speed*front.w,52.);
    float tip=step(0.,position.z);
    float slope=.24+.09*front.y;
    vec3 p=vec3(position.x+slope*(height-14.),height,-abs(position.z));
    alpha=(.08*front.x+.16*front.y+.11*front.z)*(.23+.77*tip)
          *smoothstep(1.,7.,height)*(1.-smoothstep(28.,49.,height));
    p.xy-=vec2(slope,1.)*(tip*(.34+.008*abs(position.z)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`varying float alpha;
   void main(){gl_FragColor=vec4(.53,.78,1.,alpha);}`}));return a.frustumCulled=!1,a}(t),e.add(c)),c.visible=!0),r.storm=.3*n.x+.43*n.y+.27*n.z,r.flare=g||l?0:d.flare,r.rage=g?0:d.rage,r):d},tint:function(e,t,r){if(!a||a===`coast`||!n.x)return;let o=rt[a],s=.33*n.x+.34*n.y+.33*n.z;e.color.lerp(i.setHex(o.fog),s*.83),t.color.lerp(i.setHex(o.sun),s*.82),r.color.lerp(i.setHex(o.rim),s),r.intensity+=s*.71,t.intensity-=s*.32}}}var R=.4,A=e=>e*18,B=e=>e*24,at=class{tower=0;ward=0;shield=0;lotus=!1;get maxShield(){return B(this.ward)*(this.lotus?1.5:1)}volleys=[];refresh=0;bowWait=1;towerWait=.7;side=1;orders(e){return!e.unified||e.cardBreak||e.state!==`intermission`||![3,6,9].includes(e.wave)?0:Math.max(0,e.wave/3-this.tower-this.ward)}build(e,t){return this.orders(e)?(this[t]++,this.shield=B(this.ward),!0):!1}depart(e=!1){this.lotus=e,this.shield=this.maxShield,this.refresh=0,this.volleys.length=0,this.bowWait=1,this.towerWait=.7}absorb(e){let t=Math.min(this.shield,e);return this.shield-=t,t&&!this.refresh&&(this.refresh=14),e-t}shoot(e,t){let n=e.command.focus(e),r=e.command.order===`attack`,i=!r&&!n?e.breach.target:void 0,a=(r?t?90:70:t?65:35)**2;if(!i&&!n)for(let t of e.enemies){if(t.hidden||t.reserve||t.launch||t.hp<=0||t.id===`sky_blade`)continue;let e=t.x**2+t.z**2;e<a&&(a=e,n=t)}let o=i??n;return o?(t||(this.side*=-1),this.volleys.push({age:0,x:o.x,y:o.y+(n?M(n):0),z:o.z,uid:n?.uid,threat:i,side:t?1:this.side,tower:t,damage:t?A(this.tower):9}),!0):!1}update(e,t,n){this.refresh>0&&(this.refresh-=t)<=1e-8&&(this.refresh=0,this.shield=this.maxShield),(this.bowWait-=t)<=0&&(this.bowWait=this.shoot(e,!1)?e.command.order===`attack`?2.1:2.8:.25),this.tower&&(this.towerWait-=t)<=0&&(this.towerWait=this.shoot(e,!0)?2:.25);for(let r=this.volleys.length-1;r>=0;r--){let i=this.volleys[r];i.age+=t;let a=i.uid===void 0?void 0:e.enemies.find(e=>e.uid===i.uid&&!e.hidden),o=i.threat===e.breach.target?i.threat:void 0;if(a||o){let e=o??a;i.x=e.x,i.y=e.y+(a?M(a):0),i.z=e.z}if(!(i.age<.39999999)&&(this.volleys.splice(r,1),i.tower&&(o||a)?e.command.impact(e,n,a,o,i.damage,i):o?e.breach.damage(i.damage):a&&n(e,a,i.damage),e.state!==`combat`))return}}},V=0xffbc54,H=0x9d582c,U=1663841,W=1516349,ot=3779743,G=0xffd6a2,K=5058634,q=2168362,J=0xa12b35,Y=Math.PI*2,X=[-1,1],Z={arrow:{stone:W,tile:U,core:0xffb836,edge:0xfff6ba},thunder:{stone:2301256,tile:5320832,core:0xaf6bff,edge:0xe7ebff},ice:{stone:665669,tile:2650779,core:5099007,edge:0xc0ffff},flame:{stone:4068642,tile:0xb3311c,core:0xff5619,edge:0xffe166}};function ee(e,t,n){let r=se(e,n),i=new z;e.add(i);let a=new x({roughness:.58,metalness:.39,flatShading:!0}),s=new st({toneMapped:!1}),l=[],u=new _,d=new _,f=new b;function p(e,t=!1){let n=new o(e,t?s:a,128);return n.frustumCulled=!1,n.instanceMatrix.setUsage(c),l.push(n),i.add(n),(e,t,r,i,a,o,s,c=0,l=0,p=0)=>{d.position.set(t,r,i),d.scale.set(a,o,s),d.rotation.set(l,p,c,`ZXY`),d.updateMatrix(),n.setMatrixAt(n.count,d.matrix.premultiply(u.matrixWorld)),n.setColorAt(n.count++,f.setHex(e))}}let h=p(new C),g=p(new te(.4,.5,1,8)),v=p(new w(.5,1,7)),y=p(new tt(.53)),S=p(new ne(.55),!0),T=p(new C,!0),E=new m,O=new m,k=new m,re=new m(0,1,0),j=[new m,new m,new m];function M(e,n,r,i,a){u.position.set(e*(n-.152*r),a,0).multiplyScalar(i*2.43),u.position.z=-2.43,u.scale.setScalar(.153*r*2.43*i),u.rotation.set(0,e*.39,0),u.updateMatrix(),u.matrixWorld.multiplyMatrices(t.matrixWorld,u.matrix)}function ae(e,t,n){for(let e of X)h(W,e*.16,.24,0,.21,.51,.23,-e*.18),g(H,e*.18,.19,0,.242,.08,.245),y(V,e*.31,1,0,.36,.25,.42,e*.3),y(U,e*.32,.96,0,.37,.24,.44,e*.3);g(U,0,.58,0,.78,.48,.63),g(V,0,.46,0,.757,.04,.63),g(W,0,.91,0,.64,.52,.52);for(let e=0;e<4;e++)g(e===0?V:ot,0,.71+e*.081,0,.66-.014*e,.035,.56);y(W,0,1.29,0,.5,.49,.48),g(H,0,1.39,0,.68,.081,.64),v(U,0,1.51,0,.65,.28,.62),v(V,0,1.67,0,.14,.28,.14);for(let n of X)v(ot,.04*n,1.57,.21,.13,.66,.14,.16*n,1.93+Math.sin(t*4+e)*.14);h(H,e*.27,.93,.21,.26,.84,.29,-e*.23);for(let t=0;t<3;t++)v(G,e*(.29+.075*t),1.42+t*.06,.2,.083,.45,.08,-e*.21);h(U,-e*.32,1,-.29,.19,.2,.69,0,0,e*.24),h(W,e*.12,1,-.2+.28*n,.25,.25,.55,0,0,-e*.49);for(let t of X)h(V,-e*.48,1+t*.26,-.65,.063,.62,.08,e*.26,t*.42),v(H,-e*.48,1+t*.61,-.46,.082,.33,.099,e*.23+(t<0?Math.PI:0),t*.5),T(0xffe8ab,-e*.48,1+t*.36,-.29+.14*n,.014,.79,.012,e*.17,-t*(.23+n*.54));j[e<0?0:1].set(-e*.48,1,-.69).applyMatrix4(u.matrixWorld)}function oe(e,t,n){let r=Z[n];h(r.stone,0,.56,0,.76,1.13,.76);for(let e=0;e<5;e++)h(e===4?V:H,0,e*.24+.07,0,.84,.055,.84);if(n!==`arrow`){for(let e of X)h(H,e*.31,.55,.41,.063,.91,.038),h(V,e*.31,.55,.442,.018,.91,.038);h(r.tile,0,.53,.432,.42,.42,.065,Math.PI/4),S(r.core,0,.53,.466,.28,.42,.12),S(r.edge,0,.53,.53,.12,.27,.08)}for(let e of X)for(let t of X)g(H,e*.42,1.49,t*.42,.096,1.16,.096),v(V,e*.57,2.01,t*.57,.11,.45,.11,-e*.6,t*.4);for(let e=0;e<=t;e++){let t=1.68-.22*e;if(g(V,0,1.95+e*.23,0,t,.06,t),v(r.tile,0,2.19+e*.23,0,t,.48,t),n!==`arrow`)for(let n of X){let i=n*t*.401,a=2+e*.23;h(H,i,a,0,t*.33,.089,.18,n*.44),v(r.tile,i*1.17,a+.129,0,.18,.37,.15,-n*.48),S(r.edge,i,a-.1,0,.069,.177,.069)}}let i=2.28+t*.23;if(v(V,0,i+.18,0,.21,.47,.21),S(r.core,0,1.49,0,.45,.73,.45,0,0,e),S(r.edge,0,1.49,.14,.28,.51,.28,0,0,e),n===`ice`)for(let e=-2;e<=2;e++){let t=1.21-.28*Math.abs(e),n=-e*.26;S(r.core,e*.215,i+.23+.15*t,.07,.24,t,.24,n),S(r.edge,e*.215-.027,i+.265+.15*t,.139,.103,t*.86,.11,n)}else if(n===`flame`){g(H,0,i+.09,0,.84,.23,.84,Math.PI),g(V,0,i+.22,0,.89,.045,.89);for(let t=-2;t<=2;t++){let n=Math.sin(e*4.1+t*3),a=.88+.16*n-.174*Math.abs(t);S(r.core,t*.14,i+.18+.36*a,0,.32,a,.3,t*.22+.1*n),S(r.edge,t*.12,i+.19+.19*a,.15,.17,a*.44,.13,t*.17)}}else if(n===`thunder`){for(let t of X)h(H,t*.34,i+.16,0,.119,.63,.14,-t*1.02),v(V,t*.52,i+.49,0,.155,.6,.14,t*.45),S(r.edge,t*.41,i+.72,0,.07,.21,.09,t*.71),T(r.core,t*.238,i+.58+.026*Math.sin(e*7),0,.31,.045,.046,t*.29);S(r.core,0,i+.56,0,.46,.59,.43,.24,0,e),S(r.edge,0,i+.56,.14,.25,.37,.24,-.27)}j[2].set(0,n===`arrow`?1.49:i+.55,0).applyMatrix4(u.matrixWorld)}function N(e,t,n){let{core:r,edge:i}=Z[e],a=n?5:8;if(e===`thunder`){let e=0;for(let n=0;n<a;n++){let a=Math.sin(n*4.12+t*7.47)*.19,o=a-e,s=Math.sqrt(.19+o*o),c=Math.atan2(o,.43);T(r,.5*(a+e),-.43*(n+.5),0,.092,s,.092,c),T(i,.5*(a+e),-.43*(n+.5),.045,.046,s,.052,c),(n===2||n===4)&&S(r,a*1.8,-.43*n-.49,.097,.059,.94,.061,a*3.6),e=a}}else if(e===`flame`){S(r,0,0,0,.55,.81,.5);for(let e=0;e<a;e++){let n=.33*(1-e/a),o=e*1.37+t*8;S(e%3?r:i,n*Math.cos(o),-.34*e,n*Math.sin(o),n,1.19,n,.23*Math.sin(o))}}else if(e===`ice`)for(let e=0;e<a;e++){let t=.2*Math.cos(e*2.4),n=.2*Math.sin(e*2.4);S(e%2?i:r,t,-.34*e,n,.14,1.36-.09*e,.13,t*.85)}}function ce(e,t){let n=e?6619115:5407364;for(let e=0;e<16;e++){let r=Y*e/16+t*.22;T(n,.81*Math.cos(r),.81*Math.sin(r)+.69,.52,.318,.018,.026,r+Math.PI/2),e%2==0&&(S(n,.94*Math.cos(r),.94*Math.sin(r)+.69,.52,.15,.26,.1,r+Math.PI/2),T(0xffd06d,.69*Math.cos(r),.69*Math.sin(r)+.69,.52,.19,.035,.03,r+Math.PI/2))}}return{update(e,n,a,o=!1){if(i.visible=!n&&e.unified&&(e.state===`combat`||e.state===`paused`),r.update(e,i.visible,a,o),!i.visible)return;for(let e of l)e.count=0;let s=Math.tan(t.fov*Math.PI/360),c=t.aspect,d=Math.min(1,c*.76,.82/Math.max(.1,s)),f=ie(e.hp,e.maxHp),p=a?0:e.run.seconds,m=e.garrison;for(let n of X){let r=f>=(n>0?2:3);M(n,c,d,s,-.154+D.clamp(-t.rotation.x*.085,-.045,.058)+(r?-.118:.067)*d);let i=1;for(let e of m.volleys)!e.tower&&e.side===n&&!a&&(i=e.age/R);n>0&&m.tower?(oe(p,m.tower,e.command.towerType),j[1].copy(j[2])):ae(n,p,i),m.ward&&ce(m.shield,p)}for(let t of m.volleys){let n=t.age/R;E.copy(j[t.tower?2:t.side<0?0:1]),O.set(t.x,t.y,t.z),u.position.lerpVectors(E,O,n),u.scale.setScalar(1),u.quaternion.setFromUnitVectors(re,k.subVectors(O,E).normalize()),u.updateMatrixWorld();let r=t.tower?.085:.043;t.tower&&!a&&N(e.command.towerType,n,o),S(t.tower?Z[e.command.towerType].core:4784085,0,-.51,0,r,1.57,r),T(0xfffed2,0,-.19,0,r*.56,.79,r*.56)}a||function(e,n){let r=e.command.towerImpact,i=e.command.towerType;if(!r||i===`arrow`)return;let{x:a,y:o,z:s,age:c}=r,l=Math.min(1,c/.85),d=1-l,f=1-d*d*d,p=Math.min(1,l*9+.17)*d,{core:m,edge:h}=Z[i],g=n?7:13;u.position.set(a,o,s),u.scale.setScalar(1),u.quaternion.copy(t.quaternion),u.updateMatrixWorld();for(let e=0;e<g;e++){let t=Y*e/g,n=Math.cos(t),r=Math.sin(t),a=.8+.39*Math.cos(11*t);if(i===`flame`){let t=f*a*3.73,i=p*1.92*a;S(e%3?m:h,n*t,i*(.7+l)+r*t*.49,r*t*.7,p*.83,i*2,p*.7,-n*.41)}else if(i===`ice`){let t=f*2.12,i=p*2.79*a;S(e%2?m:h,n*t,i*.5+r*.38,r*t,p*.55,i,p*.54,-n*.42,r*.46)}else{let e=f*3.4*a,i=t-Math.PI/2;T(m,n*e*.64,r*e*.64,.34,.158*p,e*.62,.112*p,i),T(h,n*e,r*e,.38,.131*p,e*.5,.112*p,i+.75)}}}(e,o),function(e,n){let r=e.breach.target;if(!r)return;let i=r.side||1,a=r.age/r.duration,o=r.frozen||n?0:Math.sin(r.age*6),s=r.frozen?6482687:0xff4817;if(u.position.set(r.x,r.y,r.z),u.scale.setScalar(r.radius),r.kind===`ram`?u.rotation.set(0,Math.atan2(-r.x,-r.z),0):u.lookAt(t.position),u.updateMatrixWorld(),r.kind===`ram`){h(5515321,0,-.05,-1.69,1.35,1.15,4.3);for(let e of X){h(W,e*.86,-1.74,-1.12,.4,.36,4.6),h(H,e*.86,-1.69,-1.12,.44,.08,4.64),h(V,e*.55,.88,-.02,1.49,.047,2.7,-e*.5),h(K,e*1.02,.04,-.61,.26,2.73,.25);for(let t=0;t<4;t++)y(t%2?H:V,e*.73,.67+t*.19,-.21,.146,.26,.128);y(q,e*1.1,-1.22,-.48,.5,1.24,1.24);for(let t=0;t<4;t++)h(V,e*1.11,-1.11,-.02,.06,.55,.06,t*.79);g(H,e*1.1,-1.22,-.36,1.1,.66,1.1,Math.PI/2),g(H,e*1.1,-1.22,-2.43,1.1,.66,1.1,Math.PI/2),h(H,e*1.03,.19,-2.45,.24,2.68,.24),h(K,e*1.02,-.26,-1.5,.16,.15,2.9);for(let t=0;t<4;t++)v(G,e*1.04,.88,-2.46+t*.77,.18,.62,.16,-e*.45);v(G,e*.8,.27,.55,.39,1.11,.4,-e*.55,.91),h(J,e*.54,.76,-.03,1.47,.21,2.5,-e*.5)}g(H,0,0,.31,1.85,.41,1.85,0,Math.PI/2)}else if(r.kind===`claw`){let e=r.side?-i*Math.PI/2:0;for(let t=0;t<6;t++){let n=r.side*t*1.21,a=r.side?.34*t:t*1.21,o=-.64-t*.52;y(t%2?q:K,n,a,o,2.86,2.75,2.46,e),g(t%2?H:J,n,a,o,3.07,.23,2.64,e),g(V,n,a+.11,o,3.12,.051,2.72,e),v(G,n,a+.88,o,1.04,1.92,.8,-i*.62),t>0&&S(s,n,a+.62,o+1.27,.18,.7,.18,e)}for(let t=-2;t<=2;t++){let n=e+Math.PI+t*.53,r=-Math.sin(n),i=Math.cos(n),s=a*.8+o*.06;y(K,r*1.44,i*1.44,.5,.84,1.67,1,n),g(H,r*1.91,i*1.91,.73,.76,.36,.88,n),v(G,r*(2.33-.26*s),i*(2.33-.26*s),1.34,.69,1.89,.73,n,.56+s)}}else{y(q,0,-.44,-.57,1.73,2.01,1.39),y(K,0,.54,-.14,1.47,1.27,1.14);for(let e of X){v(G,e*.61,1.15,0,.4,1.35,.42,-e*.6),y(K,e*.33,.84,.29,.7,.46,.58,e*.33),S(s,e*.37,.76,.61,.42,.12,.12,e*.33),v(G,e*.62,.47,.49,.15,.42,.23,Math.PI+e*.21);for(let t=0;t<3;t++){let n=.26-t*.57+e*o*.23;y(K,e*.96,n,-.32,.9,.51,.7,-e*.39),y(J,e*1.35,n-.1,.04,.43,.56,.56),g(H,e*1.34,n-.24,.08,.48,.12,.58,e*.34),v(G,e*1.28,n-.52,.23,.26,.94,.28,Math.PI-e*.32,.22)}}if(r.kind===`climber`){for(let e of X)h(q,e*.92,-3.72,-1.19,.12,8.66,.12);for(let e=0;e<10;e++)h(H,0,-.25-e*.85,-1.19,2.12,.105,.115)}else for(let e of X)v(K,e*.62,-1.29,-.6,.55,1.76,.6,Math.PI+e*.24)}y(H,0,0,.51,1.32,1.47,.78),y(q,0,0,.64,1.21,1.33,.75),S(s,0,0,.96,.88,1.13,.52,0,0,a*2.4),S(0xffefa4,0,0,1.19,.39,.64,.28);for(let e=0;e<12;e++){let t=e*Y/12;T(e/12<r.hp/r.maxHp?r.frozen?6810367:0xffc565:5121842,.66*Math.cos(t),.66*Math.sin(t),1.03,.274,.044,.028,t+Math.PI/2)}}(e,a);for(let e of l)e.visible=e.count>0,e.visible&&(e.instanceMatrix.needsUpdate=e.instanceColor.needsUpdate=!0)},dispose(){r.dispose(),i.removeFromParent();for(let e of l)e.geometry.dispose(),e.dispose();a.dispose(),s.dispose()}}}var ct={mountain:[`snow`,`fog`,`storm`],coast:[`rain`,`storm`,`fog`],grove:[`fog`,`rain`,`storm`],heaven:[`snow`,`fog`,`snow`],abyss:[`storm`,`rain`,`fog`]},Q=D.smoothstep;function $(e,t,n=!1){let r=t%112,i=r<28||r>=105?`day`:r<49?`sunset`:r<84?`night`:`dawn`,a=Q(r,37,55)-Q(r,80,100),o=Q(r,21,37)-Q(r,37,53)+Q(r,79,94)-Q(r,94,107),s=r<10||r>=86?-1:r<29?0:r<51?1:2,c=s<0?`clear`:ct[e][Math.max(0,s)],l=s<0?0:Q(r,[10,29,51][s],[16,35,58][s])-Q(r,[24,46,78][s],[29,51,86][s]),u=s<0?0:(r-[18,38,64][s]+60)%10;return{phase:i,condition:c,intensity:l,night:a,amber:o,flash:c===`storm`&&!n?l*(1-Q(Math.min(u,10-u),.05,.46)):0,t:r}}function lt(e,t){let n=e.children.filter(e=>e instanceof nt),r=e.children.find(e=>e instanceof d),i=e.fog,a=new b,o=new b(5465757),s=new b(0xff9b67),c={value:new g},l={value:new g},f={value:0},p=new E(new et(72,40,24),new u({side:1,transparent:!0,depthWrite:!1,uniforms:{env:c,climate:l,disc:f},vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir;
   uniform vec4 env,climate;
   uniform float disc;
   float hash(vec2 p){return fract(sin(dot(p,vec2(93.1,17.3)))*2753.41);}
   void main(){
    vec3 d=normalize(dir);
    float night=env.x,amber=env.y,haze=env.z,flash=env.w;
    float horizon=1.-smoothstep(-.12,.39,d.y);
    vec2 p=d.xy/max(.2,abs(d.z));
    vec2 star=p*73.;
    float stars=step(.981,hash(floor(star)))*(1.-smoothstep(.015,.14,length(fract(star)-.5)));
    vec3 col=mix(vec3(.009,.028,.094),vec3(.075,.107,.21),horizon);
    col=mix(col,mix(vec3(.54,.21,.26),vec3(1.,.48,.19),horizon),amber);
    col+=stars*night*smoothstep(.05,.36,d.y);
    // Align with the sun in son-mon-dusk, using the same coordinates as
    // siegeSky. Keep the hand-painted moon and eclipse on other skydomes.
    vec2 centre=disc>1.5?vec2(-.308,.124):vec2(.64-.41*climate.x,.1+night*.105);
    float r=length(p-centre);
    float disk=(1.-smoothstep(.048,.051,r))*max(night,amber)*step(.5,disc);
    float crescent=1.-night*(1.-smoothstep(.04,.042,length(p-centre-vec2(.016,.01))));
    col+=mix(vec3(1.,.66,.21),vec3(.8,.94,1.),night)*(disk*crescent+.28*exp(-r*13.));
    float a=clamp(.76*night+.42*amber,0.,.82);
    a+=disk*(1.-a)*max(night,amber);
    float veil=haze*horizon;
    col=mix(col,vec3(.44,.55,.7),veil);
    a+=veil*(1.-a)*.55;
    float y=p.y*22.;
    float stem=.46-.25*p.y+.06*mix(hash(vec2(floor(y),8.)),hash(vec2(floor(y)+1.,8.)),fract(y));
    float fork=abs(p.x-stem+max(0.,.37-p.y)*.49);
    float bolt=min(abs(p.x-stem),fork+.001);
    float light=flash*smoothstep(.0,.17,p.y);
    col+=vec3(.47,.68,1.)*light*(.55+exp(-bolt*52.)+2.*exp(-bolt*410.));
    gl_FragColor=vec4(col,min(1.,a+light*.58)*smoothstep(-.085,.11,d.y));
    #include <colorspace_fragment>
   }`}));p.renderOrder=-1;let m=879,h=Float32Array.from({length:7200},()=>(m=Math.imul(1664525,m)+0x3c6ef35f>>>0)/4294967296),_=new T;_.setAttribute(`position`,new v(h,3));let y=new k(_,new u({uniforms:{climate:l},transparent:!0,depthWrite:!1,vertexShader:`uniform vec4 climate;varying float alpha;
   void main(){
    float snow=climate.z,t=climate.y;
    float h=fract(position.y-t*mix(.61,.065,snow)*(.8+position.x*.5));
    vec3 p=vec3((position.x-.5)*80.,h*38.-4.,-position.z*38.-2.);
    p.x+=snow*1.1*sin(1.24*t+position.y*68.)+(h-.5)*mix(9.,3.,snow);
    vec4 v=modelViewMatrix*vec4(p,1.);
    alpha=climate.w*smoothstep(.1,.3,h)*(1.-smoothstep(.87,1.,h));
    gl_PointSize=clamp(mix(280.,63.,snow)/max(1.,-v.z),2.,mix(24.,6.,snow));
    gl_Position=projectionMatrix*v;
   }`,fragmentShader:`uniform vec4 climate;varying float alpha;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float flake=1.-smoothstep(.16,.5,length(q));
    float drop=(1.-smoothstep(.008,.075,abs(q.x+q.y*.23)))*(.5+q.y);
    gl_FragColor=vec4(.78,.89,1.,alpha*mix(drop*.58,flake*.82,climate.z));
   }`}));y.frustumCulled=!1,e.add(p,y),p.visible=y.visible=!1;let x=$(`mountain`,0);return{get state(){return x},update(u,d,m,h){if(p.visible=y.visible=!1,!u.unified||d){x=$(u.campaign,0);return}x=$(u.campaign,u.run.seconds,m);let{condition:g,night:v,flash:b,amber:S,intensity:C,t:w}=x,T=g===`fog`?C:0,E=g===`storm`?C:0;i.color.lerp(o,v*.72).lerp(s,S*.47).lerp(a.setHex(0x9cbbce),T*.6),i.density+=.006*T+.0017*E;for(let e of n)e.color.lerp(a.setHex(9747199),v*.83).lerp(s,S*.57),e.intensity*=1-.58*v-.1*S-.13*E+b*.54;r.intensity*=1-.26*v+b*.31,e.environmentIntensity*=1-.42*v,c.value.set(v,S,T,b),f.value=u.mountain?u.wave===10?0:2:+!!u.beach,l.value.set(m?.48:w/112,m?0:u.run.seconds,Number(g===`snow`),C),p.position.copy(t.position),p.visible=v+S+T+b>.001,y.visible=!m&&C>.001&&g!==`fog`&&!(u.beach&&u.wave>=4),_.setDrawRange(0,h?800:2400)},dispose(){for(let e of[p,y])e.removeFromParent(),e.geometry.dispose(),e.material.dispose()}}}export{B as a,n as c,A as i,t as l,ee as n,it as o,at as r,r as s,lt as t};