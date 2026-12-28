import{An as e,N as t,Sn as n,St as r,Tn as i,o as a,ot as o,pt as s,wt as c}from"./three-core-DOWLEKNo.js";import{d,h,t as l,u}from"./meshForge-BULWPbeT.js";function p(e,t,n){for(let i of[0,Math.PI/2,Math.PI,Math.PI*1.5]){let a=new r(2,1,12,4),o=a.attributes.position;for(let e=0;e<o.count;e++){let r=o.getX(e),i=.5-o.getY(e),a=.18+.82*i;o.setXYZ(e,r*n*a,t+n*(.73*(1-i)**2+.196*r**4*i),a*n)}a.rotateY(i),a.computeVertexNormals(),e.add(a,809832);let s=(e,r,a)=>[(e*Math.cos(i)+a*Math.sin(i))*n,t+r*n,(a*Math.cos(i)-e*Math.sin(i))*n];e.curve([s(-1,.2,1),s(-.53,.016,1),s(0,0,1),s(.53,.016,1),s(1,.2,1)],.083,d),e.curve([s(.18,.73,.18),s(.63,.25,.63),s(.91,.16,.91),s(1.13,.32,1.13)],.12,d);for(let t=-6;t<=6;t++){let n=t/7;e.curve([s(n*.18,.735,.18),s(n*.59,.186+.1*n**4,.59),s(n,.2*n**4,1)],.051,1327181,6)}let c=s(.88,.04,.88);e.oval([c[0],c[1]-.49,c[2]],[.25,.44,.25],0xffad42,1)}}function m(m,f,g,_){f.colorSpace=n,f.wrapS=s;let v={value:0},y=new o(new e(470,48,28),new i({uniforms:{sky:{value:f},grain:{value:g},front:_},side:1,depthWrite:!1,vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D sky,grain;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    float h=asin(clamp(d.y,-1.,1.));
    vec2 uv=vec2(.5+atan(d.x,-d.z)/1.79,.31+h*.99);
    vec3 c=texture2D(sky,uv).rgb;
    // Deep blue behind the white flying ranks and long sunlit cirrus.
    float layer=smoothstep(.08,.3,h)*(1.-smoothstep(.52,.88,h));
    vec2 wind=vec2(uv.x*.038+front.w*.00014,h*.26+.02*sin(uv.x*10.));
    float curl=texture2D(grain,wind).r+.34*texture2D(grain,wind*2.7).r;
    c*=mix(vec3(1.),vec3(.48,.63,.88),layer);
    c+=vec3(.22,.16,.13)*smoothstep(.88,1.28,curl)*layer;
    if(front.x>0.){
     // Lower the value behind white flying units. The wisps follow the
     // star paths in the panorama and stay behind every flight lane.
     float night=.37*front.x+.43*front.y+.2*front.z;
     c=mix(c,vec3(.035,.011,.137)+c*vec3(.48,.18,.31),night);
     float t=front.w*.095;
     float u=uv.x+.068*h;
     float thread=texture2D(grain,vec2(.47*u-.003*t,.025*h)).r;
     float crest=h-.326-.09*sin(8.3*u+t)-.036*sin(25.*u-t);
     float ribbon=smoothstep(-.031,.009,crest)*(1.-smoothstep(.012,.218,crest));
     float curl=1.-smoothstep(.002,.017,abs(crest-.006));
     vec3 color=mix(vec3(.08,.85,.74),vec3(.99,.285,.17),front.z);
     c+=color*(ribbon*(.1+.43*thread)+.22*curl)*night;
     c+=vec3(.31,.041,.14)*front.z*(1.-smoothstep(-.06,.19,h));
    }
    c=mix(c,vec3(.018,.039,.176),smoothstep(.89,1.03,uv.y));
    c=mix(c,vec3(.67,.59,.89),1.-smoothstep(-.06,.073,uv.y));
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
   }`}));y.position.y=7,y.renderOrder=-100,m.add(y);let b=new i({transparent:!0,side:2,depthWrite:!1,uniforms:{t:v,grain:{value:g}},vertexShader:`varying vec2 p;void main(){
    p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`varying vec2 p;uniform float t;uniform sampler2D grain;
   void main(){
    float w=texture2D(grain,vec2(.09*p.x,.05*p.y+t*.03)).r;
    float a=smoothstep(.06,.87,p.y)*(1.-smoothstep(.21,.5,abs(p.x-.5)));
    gl_FragColor=vec4(.77,.95,1.,a*(.32+.67*w));
   }`}),x=function(){let e=new l;e.rod([0,-16,0],[0,0,0],.12,5852265,7,9);for(let t=0;t<17;t++){let n=2*Math.PI*t/17,r=5+.9*Math.sin(t*12.4),i=Math.cos(n)*r,a=Math.sin(n)*r;e.rod([i*.66,-4-t%5*1.79,a*.66],[i,0,a],.2,t%2?5852265:9467785,2.2,5),e.rod([i*1.05,-2-t%4*1.41,a*1.05],[i*1.27,0,a*1.27],.045,t%2?1202013:2573387,.89,5),e.oval([i,0,a],[2.33,.66,2.52],2520173)}e.rod([0,-.22,0],[0,.66,0],6.42,0xbcb1b5,6.77,8),e.rod([0,.66,0],[0,.83,0],6.78,u,6.73,8);for(let t of[-1,1])for(let n of[-1,1]){e.rod([t*3.36,.77,n*3.36],[t*3.36,5.53,n*3.36],.34,h,.27);for(let r of[1.32,4.82])e.rod([t*3.36,r,n*3.36],[t*3.36,r+.3,n*3.36],.41,d);e.box([t*2.1,2.92,n*2.09],[.37,4,1.45],0xba3430)}e.box([0,5.39,0],[8.9,.53,8.9],h),e.box([0,5.09,0],[8.52,.14,8.52],d),e.box([0,5.58,0],[9.72,.13,9.72],608855);for(let t of[-1,1]){let n=6.18*t,r=t*.65;e.curve([[n,0,r],[n-1.2*t,2.1,r],[n+.72*t,3.06,r],[n+.98*t,4.88,r-.5]],.23,h);for(let i=0;i<5;i++){let a=2.31+i*.58,o=t*(i%2?1.71:-.89);e.rod([n,a-.82,r],[n+o,a,r],.15,h,.08),e.oval([n+o,a,r],[2.26-i*.22,.42,1.61],i%2?1266760:1127493),e.oval([n+o+.36,a+.24,r+.46],[1.46-i*.1,.31,1.1],3502164)}}p(e,5.67,5.75),e.box([0,9.12,0],[3.93,2.32,3.93],h);for(let t=-2;t<3;t++)e.box([t*.63,9.32,1.99],[.41,1.02,.16],0xffad42);p(e,10.23,3.93),e.rod([0,12.61,0],[0,15.82,0],.37,d,.02),e.oval([0,13.66,0],[.54,.6,.54],u);for(let t=0;t<12;t++){let n=2*Math.PI*t/12,r=5.98*Math.cos(n),i=5.98*Math.sin(n);e.rod([r,.68,i],[r,1.94,i],.18,h),e.oval([r,1.94,i],[.24,.25,.24],d),e.rod([r,1.56,i],[5.98*Math.cos(n+Math.PI/6),1.56,5.98*Math.sin(n+Math.PI/6)],.082,h)}return e.finish(`sky-pavilion`)}(),S=[[-38,1,-49,1.03],[44,4,-56,1.1],[-24,-5,-81,.67],[27,-6,-91,.87]].map(([e,t,n,i],a)=>{let s=x.clone();s.scale.setScalar(i),s.position.set(e,t,n),s.rotation.y=a%2?-.42:.32;let c=new o(new r(2.67,31),b);return c.position.set(1.3,-15.45,7.59),s.add(c),m.add(s),{isle:s,y:t}}),C=new o(new r(450,450).rotateX(-Math.PI/2),new i({uniforms:{grain:{value:g},t:v,front:_},transparent:!0,depthWrite:!1,vertexShader:`varying vec2 p;void main(){
   p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D grain; uniform float t;uniform vec4 front; varying vec2 p;
   void main(){
    vec2 q=p*.00029+vec2(t*.00027,0.);
    float v=texture2D(grain,q).r*.56+texture2D(grain,q*2.9).r*.32+texture2D(grain,q*11.).r*.12;
    vec3 c=mix(vec3(.56,.53,.85),vec3(1.,.93,.93),smoothstep(.19,.68,v));
    float edge=texture2D(grain,q*4.1+vec2(.003,.002)).r;
    c*=.68+.32*smoothstep(.22,.66,v+.26*edge);
    c+=vec3(.31,.16,.063)*smoothstep(.39,.7,v)*(1.-smoothstep(.44,.72,edge));
    c=mix(c,c*vec3(.72,.55,.97),.37*front.x+.63*front.y);
    c+=vec3(.25,.044,.01)*front.z*v;
    gl_FragColor=vec4(c,(1.-smoothstep(43.,153.,length(p)))*.87);
   }`}));C.position.y=-21,m.add(C);let w=new a,T=Array.from({length:195},(e,t)=>[Math.sin(t*33)*33,8+Math.sin(t*17)*18,-10-t*1.87%46]);return w.setAttribute(`position`,new t(T.flat(),3)),m.add(new c(w,new i({transparent:!0,depthWrite:!1,uniforms:{t:v},vertexShader:`uniform float t;varying float a;void main(){
   vec3 p=position; a=.46+.39*sin(p.x*2.+t*1.4);
   p.x+=cos(t*.33+p.z)*4.;p.y+=sin(t*.65+p.x)*1.33;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(194.*a/gl_Position.w,1.,7.);
  }`,fragmentShader:`varying float a;void main(){
   vec2 d=abs(gl_PointCoord-.5);
   gl_FragColor=vec4(1.,.87,.47,a*(1.-smoothstep(.18,.51,d.x+d.y)));
  }`}))),(e,t)=>{let n=v.value=t?0:e;S.forEach(({isle:e,y:t},r)=>e.position.y=t+.76*Math.sin(n*.54+r*3))}}export{m as buildHeaven};