import{D,Fn as S,M,St as oe,U as i,W as a,Xn as o,Yn as s,a as c,at as l,d as u,it as d,kn as f,nt as p,o as m,ot as h,wn as g,xt as _}from"./three-core-Ce2ipIG_.js";import{t as v}from"./meshForge-CjZ3C2iF.js";var y={mountain:[-.309,.142],coast:[.47,.047],grove:[.383,.182],heaven:[-.398,-.014],abyss:[.53,.24]},b={mountain:[0xffa958,0xbaccff,8803650,0xff9749],coast:[0xffe4ab,0xc2ebff,0xa87252,0x98dcff],grove:[9568218,8642554,2184280,5701592],heaven:[0xffd69c,0xd8e6ff,0xae83ab,0xffcd79],abyss:[0xff7428,0xcebcff,0xac402d,0xff4d19]};function e(){return{sunScreen:{value:new o},umbra:{value:0},radiance:{value:new u},film:{value:new o}}}var t=`
 uniform vec4 sunScreen,film;
 uniform float umbra;
 uniform vec3 radiance;
 vec3 grade(vec3 rgb,vec2 st,float depth){
  if(film.x==0.)return rgb;
  vec2 rel=sunScreen.xy-st;
  vec2 v=rel*vec2(sunScreen.z,1.);
  float r2=dot(v,v);
  float farMask=smoothstep(6.,39.,film.w/max(.000001,1.-depth));
  float halo=0.;
  if(sunScreen.w>.001&&farMask>0.&&r2<.57){
   float clearPath=0.;
   for(int i=0;i<6;i++){
    float s=.075+.151*float(i);
    float z=texture2D(zMap,st+rel*s).r;
    clearPath+=smoothstep(18.,55.,film.w/max(.000001,1.-z));
   }
   // Broad fans, narrow breaks and a soft aureole, with no screen noise.
   vec2 u=v*inversesqrt(max(.00004,r2));
   float shafts=.51+.22*sin(u.x*32.+u.y*9.+film.z)+.17*sin(u.y*57.+u.x*17.-film.z);
   float fringe=.92+.08*sin(u.y*141.+u.x*31.);
   float lobe=exp(-r2*6.1)*(1.-smoothstep(.37,.56,r2));
   float flare=.37*exp(-r2*81.)+.089*exp(-abs(v.y)*380.-abs(v.x)*8.);
   float eclipse=mix(1.,smoothstep(.008,.017,r2),umbra);
   halo=eclipse*sunScreen.w*farMask*clearPath*(flare+.145*lobe*shafts*fringe)/6.;
  }
  // Leave near-black detail visible. The UI is drawn independently.
  float light=dot(rgb,vec3(.2126,.7152,.0722));
  float mid=smoothstep(.013,.51,light);
  vec3 split=mix(vec3(.91,.99,1.082),vec3(1.04,1.011,.96),mid);
  vec3 base=mix(vec3(light),rgb,1.046)*split;
  base=base*(.94+.115*mid)+vec3(.001,.002,.004);
  vec2 frame=(st-.5)*vec2(1.6,1.42);
  float edge=smoothstep(.135,1.12,dot(frame,frame));
  base*=1.-edge*(.18+film.y*.17);
  return max(vec3(0.),base+halo*radiance*(1.-min(vec3(1.),base)));
 }`;function n(e,t,n,r){let{ambient:i,rim:a,sun:o}=n,c=i.color.clone(),l=i.groundColor.clone(),d=a.position.clone(),f=new s,m=new u,{film:h,radiance:g,sunScreen:_}=r,v=new oe(0xffffff,0,1,1.7);v.name=`Battle reflection`;let D=1,S=0,M=1;function w(){D=1,S=v.intensity=0}function T(){w(),v.removeFromParent(),h.value.set(0,0,0,t.near),_.value.set(0,0,1,0),i.color.copy(c),i.groundColor.copy(l),a.position.copy(d)}return{update:function(n,s,c,l,u,d,T=0,E=!1){let[x,O]=y[n],[k,A,j,C]=b[n],{night:N,amber:P,intensity:F,condition:I}=s,L=I===`storm`||I===`rain`?F:0;i.color.setHex(A).lerp(m.setHex(9280996),.53*N),i.groundColor.setHex(j).lerp(m.setHex(3883108),N*.65),a.position.set(x*14,Math.max(1.5,5-2*P),-9),a.color.lerp(m.setHex(C),.31*(1-N)),a.intensity*=1.14+.13*N,o.intensity*=.949+.058*P,g.value.setHex(k).lerp(m.setHex(0xff9950),.62*P).lerp(m.setHex(9813503),N),r.umbra.value=n===`abyss`||E?1:0,f.set(x,O,-1).add(t.position).project(t);let R=Math.max(Math.abs(f.x),Math.abs(f.y)),z=f.z<1&&f.z>=-1?(1-p.smoothstep(R,.96,1.41))*(1-L*.71)*(1-.54*N)*(n===`coast`?.77:1):0;if(z>0?_.value.set(f.x*.5+.5,f.y*.5+.5,t.aspect,z):_.value.set(0,0,t.aspect,0),h.value.set(1,T,u?0:c*.19,t.near),d||u||T)w(),v.removeFromParent();else{v.parent||e.add(v),D+=l;let t=Math.min(1,D/M);v.intensity=S*(1-t)*(1-t)}},ignite:function(e,t){if(!v.parent)return;let n=t===`blast`||t===`spell`,r=n?74:t===1?1.1:t===2?.44:.21;r<S&&D<.09||(S=r,D=0,M=n?.46:t===1?.25:.18,v.position.copy(e),v.position.y+=n?1.3:.15,v.color.setHex(t===`spell`?9955839:t===0?5439454:t===2?0xffcf6f:0xff8130),v.distance=n?13:2.4)},clear:T,dispose:T,get intensity(){return v.intensity}}}var w=3289415,T=2564921,E=5789291,x=1259847,O=0xffe3a0,k=0xb5773e,A=0xf3bb69,j=4358782,C=5449782,N=0xffaa42,P=0xffed9d,F=9633778,I=0xff5927,L=new Set([N,P,F,I]),R=new Set([k,A,O]),{sin:z,cos:B,PI:V}=Math;function H(e){let t=e.index;for(let e=0;e<t.count;e+=3){let n=t.getX(e);t.setX(e,t.getX(e+2)),t.setX(e+2,n)}}var ee=class extends v{low;anchor=new d;mirror=!1;constructor(e){super(e),this.low=e}place(e,t,n,r,i=1,a=0){this.mirror=e>0,this.anchor.makeScale(-e*i,i,i).multiply(new d().makeRotationY(a)),this.anchor.setPosition(e*t,n,r)}add(e,t,n=L.has(t)?1:R.has(t)?3:0){if(e.applyMatrix4(this.anchor),this.mirror&&H(e),super.add(e,t,n),n===1)return;let{position:r,color:i}=e.attributes;for(let e=0;e<r.count;e++){let t=1+z(2.8*r.getX(e)+4*r.getY(e)+r.getZ(e))*(n===3?.07:.19);i.setXYZ(e,i.getX(e)*t,i.getY(e)*t,i.getZ(e)*t)}}course(e,t,n,r,i,a,o=r,s=8){this.rod([e,t,n],[e,t+i,n],r,a,o,s)}};function U(e,t,n,r,i,a){e.oval([t,n,r],[.71*i,1.07*i,.71*i],a);for(let a of[-1,1])e.course(t,n+a*.93*i-.1*i,r,.52*i,.21*i,k,.52*i),e.course(t,n+a*.6*i,r,.62*i,.052*i,A);e.course(t,n-1.95*i,r,.13*i,.9*i,0xb32829,.064*i)}function te(e){for(let[t,n,r,i,a]of[[-.5,1.4,2.86,2.46,w],[.9,.37,2.61,2.61,E],[1.27,.66,2.38,1.64,T],[1.93,.19,1.83,1.83,k],[2.12,7.88,1.55,1.11,w],[10,.3,1.21,1.48,E],[10.3,.42,1.6,1.38,k],[10.72,.84,1.4,.87,T]])e.course(0,t,0,r,n,a,i);for(let t of[2.44,2.83,6.03,9.52,9.78])e.course(0,t,0,1.84-t*.059,.12,k);let t=e=>{let t=(e-1)*8+.25;return[z(t)*1.68,1.35+e*8.49,B(t)*1.68]},n=Array.from({length:22},(e,n)=>t(n/21));n.push([1.65,10.64,1.27],[2.62,10.61,1.04]),e.curve(n,.52,2973025,e.low?25:39);for(let t=1;t<=21;t++){let[r,i,a]=n[t],o=t%2?.54:.75;e.rod([r,i,a],[r*(1+o*.51),i+o+.27,a*(1+o*.51)],.32,t%3?j:k,.018,5)}e.oval([2.54,10.76,1.15],[1.3,.91,.93],j),e.oval([3.54,10.6,1.27],[1.03,.5,.67],4950403),e.oval([3.34,9.81,1.26],[1.01,.27,.55],k),e.rod([4.13,10.62,1.37],[4.49,11.15,1.36],.22,A,.025);for(let t of[-1,1]){let n=1.17+t*.72;e.oval([3.03,10.99,n],[.24,.155,.177],P),e.rod([3.47,11.07,n],[2.13,11.73,n],.18,k,.04),e.curve([[2.59,11.22,n],[2.04,12.05,n],[1.23,12.49,n],[.62,13.22,n]],.162,k,7),e.rod([1.78,12.11,n],[1.69,12.97,n],.15,A,.01);for(let r=0;r<3;r++)e.rod([2.4,11.45-r*.32,n],[.64+r*.1,11.8-r*.71,n+t*.55],.38,j,.024,5);e.rod([3.85,10.4,n],[3.8,9.79,n],.125,O,.015,5),e.curve([[4.16,10.51,n],[4.69,10.26,n],[4.84,9.6,n],[5.47,9.47,n],[5.8,9.88,n]],.055,A,9)}e.rod([3.69,9.78,1.35],[3.69,8.61,1.35],.042,k),U(e,3.69,8.21,1.35,.48,N)}function ne(e){e.course(0,-1.2,0,3.1,2.48,w,2.58),e.course(0,1.28,0,2.68,.28,E,2.84);for(let t of[-1,1])for(let n of[-1,1]){e.rod([t*1.63,.76,n*1.63],[t*.97,6.16,n*.97],.24,C,.18),e.rod([t*1.52,1.7,n*1.52],[t*1.06,5.31,-n*1.06],.14,8209457),e.rod([t*.92,6.38,n*.92],[t*.92,9.35,n*.92],.138,C),e.rod([t*.92,8.44,n*.92],[t*1.9,9.62,n*1.9],.118,C);for(let r of[6.8,8.76])e.course(t*.92,r,n*.92,.164,.13,A);e.low||e.course(t*2.03,-.67,n*2.03,.18,3.1,C)}e.box([0,6.12,0],[4.15,.44,4.15],C),e.box([0,6.4,0],[4.27,.14,4.27],k);for(let t of[-1,1]){for(let n of[6.75,7.42])e.box([0,n,t*1.86],[3.99,.092,.12],C),e.box([t*1.86,n,0],[.12,.092,3.99],C);for(let n=-2;n<=2;n++)e.course(n*.94,6.39,t*1.86,.08,1.25,C),Math.abs(n)<2&&e.course(t*1.86,6.39,n*.94,.08,1.25,C)}e.course(0,6.48,0,1.07,.66,C,.67),U(e,0,7.94,0,1.12,P);for(let t=0;t<8;t++){let n=t*V*.25;e.course(.8*z(n),7,.8*B(n),.049,1.82,k)}(function(e,t,n){for(let r=0;r<4;r++){let i=V*r/2,a=(e,r)=>{let a=(.135+.865*r)*n,o=a*e;return[o*B(i)+a*z(i),t+n*(.46*(1-r)**2+.23*e**4*r*r),a*B(i)-o*z(i)]},o=new _(2,1,e.low?6:12,4),s=o.attributes.position;for(let e=0;e<s.count;e++)s.setXYZ(e,...a(s.getX(e),.5-s.getY(e)));if(o.computeVertexNormals(),e.add(o,x),e.curve([-1,-.76,-.45,0,.45,.76,1].map(e=>a(e,1)),.026*n,k,10),e.curve([0,.25,.55,.9,1,1.13].map(e=>a(1,e)),.035*n,A,7),!e.low)for(let t=-3;t<=3;t++)e.curve([0,.32,.71,1].map(e=>a(t/4,e)),.012*n,3564391,4)}e.box([0,t-.04*n,0],[1.94*n,.12*n,1.94*n],C),e.course(0,10.2814,0,.28*n,.45*n,k,.018*n),e.course(0,10.5526,0,.17*n,.085*n,A,.11*n)})(e,9.4,2.26),e.rod([-3.89,7.19,0],[-1.7,7.19,0],.067,k);for(let t of[-1,1]){let n=new _(1,1,3,9),r=n.attributes.position;for(let e=0;e<r.count;e++){let n=r.getX(e)+.5,i=.5-r.getY(e);r.setXYZ(e,-3+t*.69*n-i*i*.35,7.19-3.94*i+1.09*(1-n)*i**6,i*.26*z(9*i-n))}t<0&&H(n),n.computeVertexNormals(),e.add(n,0xb63022)}e.box([-3.01,6.21,.26],[.59,.59,.052],A,0,V/4),e.box([-3.01,6.21,.31],[.35,.35,.046],C,0,V/4)}function re(e){let t=3548220,n=2384975;e.course(0,-.53,0,1.1,1.58,w,.77),e.course(0,1.05,0,.96,.22,k,.94),e.course(0,1.2,0,.81,5.1,C,.53),e.course(0,5.96,0,.76,.2,k,.8),e.box([.71,6.2,0],[4.54,.26,.64],C),e.rod([.5,4.96,0],[2.15,6.15,0],.16,k),e.curve([[-1.91,7.48,0],[-1.1,6.96,0],[.58,6.81,0],[2.46,6.94,0],[3.54,7.35,0]],.39,x),e.curve([[-1.91,7.78,0],[-1.1,7.26,0],[.58,7.11,0],[2.46,7.24,0],[3.54,7.65,0]],.115,k);for(let t=0;t<7;t++){let r=t/6,i=.3+2.94*r,a=7.46+.18*B(2*V*r);e.rod([i,a-.59,0],[i+.34,a+.14,0],.21,n,.04,5)}for(let r of[-1,1])e.curve([[1.85*r,-.09,.35],[.45*r,.91,1.04],[.69*r,1.65,.79],[.85*r,2.44,.09],[-.39*r,3.83,-.77],[-.94*r,4.89,0],[-.78*r,5.95,.79],[.24*r,7.14,.51]],.204,t,21),e.curve([[.45*r,0,1],[.1*r,1.37,1],[.51*r,1.74,.67],[.65*r,2.68,.69]],.093,n,10);for(let[t,n,r,i]of[[2.66,4.77,.59,F],[1.55,4.08,.36,N],[-1.27,5.09,.44,N]])e.rod([t,n,0],[t,6.21,0],.043,k),U(e,t,n,0,r,i);e.curve([[.33,6.81,0],[1.01,7.53,0],[1.08,8.37,.15],[2.7,9.66,.26]],.14,t),e.rod([1.12,8.45,.2],[.43,9.23,.13],.159,t,.014);for(let t=0;t<14;t++){let r=t/14;e.rod([1.05+1.58*r,8.37+1.27*r,.15],[1.1+1.91*r+(t%2?.48:-.47),8.88+1.34*r,.2],.173,t%3?n:7584884,.03,4)}}function ie(e){for(let[t,n,r,i,a]of[[-7,6,.04,1.23,k],[-3,1.84,.66,2.7,x],[-1.16,.87,2.7,3.63,0xcf9c75],[-.29,.32,3.63,3.7,A],[.03,.25,3.16,3.18,0xffd6ca],[.28,.39,2.83,1.69,C],[.67,.2,1.86,1.94,A],[.87,1.26,1.43,1.2,x],[2.13,.21,1.46,1.45,A]])e.course(0,t,0,r,n,a,i,12);for(let t=0;t<10;t++){let n=t*V/5,r=z(n),i=B(n);e.curve([[2.18*r,-.62,2.18*i],[3.59*r,.47,3.59*i],[3.83*r,1.26,3.83*i],[3.61*r,2.11,3.61*i]],.116,A,7);let a=new f(1,6,6),o=a.attributes.position;for(let e=0;e<o.count;e++){let t=(1+o.getY(e))*.5,n=1.58+1.61*t+.48*z(V*t)+.22*o.getZ(e),a=o.getX(e)*(.99-.37*t);o.setXYZ(e,a*i+n*r,.32+2.92*t,n*i-a*r)}if(a.computeVertexNormals(),e.add(a,t%2?0xfba48f:0xffd1b2),t%2==0){let t=2.51+2.4*z(n)**2;e.course(2.61*r,-t,2.61*i,.037,t-.43,k),e.rod([2.61*r,-t,2.61*i],[2.61*r,-t-.94,2.61*i],.31,A,.012,5)}}for(let t=0;t<3;t++){let n=t*2*V/3;e.curve([[.95*z(n),2.12,.95*B(n)],[1.88*z(n),4.25,1.88*B(n)],[1.51*z(n),5.3,1.51*B(n)],[.17*z(n),6.85,.17*B(n)]],.14,A,10)}e.course(0,2.89,0,.017,1.56,F,1.04,6),e.course(0,4.45,0,1.04,1.67,F,.017,6),e.course(0,6.68,0,.3,1.57,A,.017),e.oval([0,6.89,0],[.38,.38,.38],P)}function ae(e){let t=e.low?1.28:1,n=e.low?23:30,r=e=>[-10.8*e,3.74+1.6*e-8.2*e*(1-e),-21.5*e];for(let i=0;i<=n;i++){let a=i/n,o=new S(.358*t,.104*t,4,e.low?6:8);o.scale(1.54,.92,1).rotateX(i%2==0?.94:-.47),o.rotateZ(Math.atan2(16.4*a-6.6,24.05)).rotateY(V/2+.465).translate(...r(a)),e.add(o,i%5==0?k:E)}for(let[t,n,i]of[r(0),r(1)]){e.course(t,-.61,i,1.16,n+.61,T,.52,6),e.course(t,n-.68,i,.83,.15,k,.85),e.course(t,n-.49,i,.85,.099,I,.85),e.course(t,n-.39,i,.89,.36,T,.61,6);for(let r of[-1,1]){let a=r<0?2.83:1.94;e.rod([t,n-.45,i],[t+r*.99,n+a,i],.46,E,.014,5),e.rod([t,n-.38,i+.31],[t+r*.85,n+a*.75,i+.17],.116,I,.014,5)}e.rod([t,n,i],[t,n+1.15,i],.34,I,.009,4)}}function r(e){let t=new h({vertexColors:!0}),n,r,i=!1;function a(){if(n){n.removeFromParent();for(let e of n.children)e.geometry.dispose();n=void 0}}return{update(o,s,c,l,u){if(!c){n&&(n.visible=!1);return}if(!n||o!==r||l!==i){a(),n=function(e,t){let n=new ee(t);for(let t of[-1,1]){let r=t<0;switch(e){case`mountain`:n.place(t,28.6,1,-39,r?1:.88,-.16),te(n);break;case`coast`:n.place(t,33.1,0,-41,r?1:.94,.18),ne(n);break;case`grove`:n.place(t,14.92,1,-23,r?.91:1,.23),re(n);break;case`heaven`:n.place(t,21.7,r?4.58:4.12,-39,r?.74:.68),ie(n);break;case`abyss`:n.place(t,11.83,1,-18.9),ae(n)}}return n.finish()}(o,l),n.name=`relics-`+o;let s=n.getObjectByName(`energy`);s.material=t,e.add(n),r=o,i=l}let d=u?0:s;n.visible=!0,n.position.y=o===`heaven`?.48*z(d*.67):0,t.color.setScalar(1.12+.12*z(d*2.25)+.04*z(d*3.66))},dispose(){a(),t.dispose()}}}var W=[.27,.78,.44],G=6,K=10,se=18,ce=7,q=876,{sin:J,cos:Y,PI:X}=Math,Z=p.smoothstep,Q=new s(0,1,0),le=new s(1,0,0),$=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float eye(float z){
  return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));
 }
 float softness(float distanceToFade){
  if(uHasDepth<.5)return 1.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).x;
  return smoothstep(0.,distanceToFade,eye(z)-eye(gl_FragCoord.z));
 }`;function ue(){return{origin:new s,dir:new s,right:new s,up:new s,age:1,index:0,rapid:!1,length:0}}function de(e,t){let n=function(e){let t=new m,n=new c(new Float32Array(q*6),3).setUsage(D),r=new c(new Float32Array(q*8),4).setUsage(D),i=new c(new Float32Array(q*2),1),a=new c(new Uint16Array(q*6),1).setUsage(D);for(let e=0;e<i.count;e++)i.setX(e,e%2?1:-1);t.setAttribute(`position`,n),t.setAttribute(`tint`,r),t.setAttribute(`edge`,i),t.setIndex(a);let o=new l(t,new g({uniforms:{...e},side:2,transparent:!0,blending:2,depthWrite:!1,toneMapped:!1,vertexShader:`
   attribute vec4 tint;
   attribute float edge;
   varying float across;
   varying vec4 flame;
   void main(){
    across=edge;
    flame=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:$+`
   varying vec4 flame;
   varying float across;
   void main(){
    float rim=1.-smoothstep(.34,1.,abs(across));
    float core=1.-smoothstep(.015,.27,abs(across-.11));
    vec3 hot=flame.rgb*(.63+core*1.5)+vec3(.56,.59,.51)*core;
    gl_FragColor=vec4(hot,flame.a*rim*softness(.044));
    #include <colorspace_fragment>
   }`}));o.material.forceSinglePass=!0,o.renderOrder=5;let s=0,u=0;return{mesh:o,sample:function(e,t,i,o,c,l){n.setXYZ(s,t.x-o*i.x,t.y-o*i.y,t.z-o*i.z),n.setXYZ(s+1,t.x+o*i.x,t.y+o*i.y,t.z+o*i.z),r.setXYZW(s,c.r,c.g,c.b,l),r.setXYZW(s+1,c.r,c.g,c.b,l),e||(a.array[u++]=s-2,a.array[u++]=s-1,a.array[u++]=s,a.array[u++]=s,a.array[u++]=s-1,a.array[u++]=s+1),s+=2},flush:function(){t.setDrawRange(0,u),o.visible=u!==0,u&&(n.needsUpdate=r.needsUpdate=a.needsUpdate=!0),u=s=0}}}(t),r=function(e){let t=new a,n=new i(new Float32Array(168),4).setUsage(D),r=new i(new Float32Array(126),3).setUsage(D);t.setAttribute(`position`,new M([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),t.setIndex([0,1,2,1,3,2]),t.setAttribute(`sprite`,n),t.setAttribute(`phase`,r);let o=new l(t,new g({uniforms:{...e},transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:`
   attribute vec4 sprite;
   attribute vec3 phase;
   varying vec2 local;
   varying vec3 motion;
   void main(){
    local=position.xy;
    motion=phase;
    vec4 p=modelViewMatrix*vec4(sprite.xyz,1.);
    p.xy+=local*sprite.w;
    gl_Position=projectionMatrix*p;
   }`,fragmentShader:$+`
   varying vec2 local;
   varying vec3 motion;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float noise(vec2 p){
    vec2 q=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),
               mix(hash(q+vec2(0.,1.)),hash(q+vec2(1.)),f.x),f.y);
   }
   void main(){
    float r=dot(local,local);
    if(r>1.)discard;
    float age=motion.x;
    float roll=motion.y+age*(2.7-r*1.7);
    vec2 p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*local;
    p+=vec2(motion.y,-.37*age);
    float n=.68*noise(p*3.7)+.32*noise(p*8.9+age);
    float cloud=smoothstep(.19,.66,n+.29-r*.73-age*.21);
    vec3 soot=mix(vec3(.026,.052,.115),vec3(.38,.55,.67),n+local.y*.18);
    float heat=(1.-smoothstep(.08,.42,age))*(1.-r);
    vec3 col=mix(soot,vec3(.16,1.05,1.6),heat);
    gl_FragColor=vec4(col,cloud*motion.z*(1.-r)*softness(.22));
    #include <colorspace_fragment>
   }`}));o.renderOrder=3;let s=0;return{mesh:o,add:function(e,t,i,a,o){n.setXYZW(s,e.x,e.y,e.z,t),r.setXYZ(s++,i,a*13.61,o)},flush:function(){t.instanceCount=s,o.visible=s!==0,s&&(n.needsUpdate=r.needsUpdate=!0),s=0}}}(t),o=[n.mesh,r.mesh];for(let t of o)t.frustumCulled=!1,t.visible=!1,t.name=`weaponLight`,e.add(t);let d=Array.from({length:G},ue),f=new s,p=new s,h=new u,_=0,v=0;function y(e,t,n,r){return f.copy(e.origin).addScaledVector(e.dir,Math.min(e.length,t)).addScaledVector(e.right,n).addScaledVector(e.up,r)}function b(e,t,r){let i=Z(t,0,.21),a=Z(t,.22,.86),o=1-Z(t,.24,.85);if(o){h.setHex(e.rapid?0xffde80:9174271);for(let t=0;t<=K;t++){let r=t/K;y(e,.02+a*1.6+(.55+2.84*i)*r,0,.01),n.sample(!t,f,e.right,.017*o*(1-r*r),h,o*(1-.68*r))}for(let s=0;s<(e.rapid&&!r?4:2);s++){let r=s%2?1:-1,c=s>1;h.setHex(c?0xffb934:2228194),p.copy(e.up).addScaledVector(e.right,r*(c?.55:-.28));let l=(.22+.78*i)*(1-.92*a)*(c?.127:.202);for(let a=0;a<=K;a++){let s=a/K,u=s<.3?.32+s*2.26:(1-s)/.7;y(e,.04+t*.93+s*(.42+i*1.56),r*l*u,.012+u*(c?.107:.061)),n.sample(!a,f,p,u*(c?.014:.027)*o,h,o*(1-s*.43))}}}}function S(e,t,r){let i=Z(t,0,.22),a=Z(t,.19,.96),o=1-Z(t,.32,.94);if(o)for(let t=0;t<(r?4:8);t++){let r=t%2?1:-1,s=t>>1,c=(.39-.065*s)*(.25+.75*i)*(1-.8*a);h.setHex(s%2?0xff9b21:0xffdf6d),p.copy(e.up).addScaledVector(e.right,-r*(.24+.12*s));for(let t=0;t<=K;t++){let l=t/K,u=J(X*l),d=r*c*(1-l*l),m=.018+(1-l)*(.18-s*.068)*i+(.01+s*.008)*u;y(e,.23-.044*s+l*(.42+.88*i)+a*2.15,d,m),n.sample(!t,f,p,.025*o*u*(1.32-l),h,o*(.63+.29*u))}}}function w(e,t,i){let a=Z(t,.01,.105),o=1-Z(t,.11,.41);if(o)for(let r=0;r<(i?4:8);r++){let i=r%2?1:-1,s=r>>1;p.copy(e.up).addScaledVector(e.right,-i*.33),h.setHex(s===1?9894655:s===2?2449151:701183);for(let r=0;r<=K;r++){let c=r/K,l=J(X*c),u=.08+a*(c*(.51-.093*s)+l*.09),d=.067+c*(.183-.085*s)+.032*J(X*(2*c+t*3+s));y(e,.046+t*.65+c*(.28+1.15*a+.14*s),i*u,d),n.sample(!r,f,p,.065*o*(.35+l)*(1-c*.89),h,o*(1-c*.55))}}if(!(t<.04))for(let n=0;n<(i?4:ce);n++){let i=n%4/3,a=n%2?1:-1,o=Z(t,.04,.19)*(1-Z(t,.24,.99));y(e,.19+.53*i+t*.85,a*(.084+t*(.85+.45*i)),.138+t*(.14+.4*i)+J(n*3.58)*.06),r.add(f,.105+.101*i+t*.3,t,n,o*.61)}}function T(e,t,r){let i=e.index===1,a=i?se:e.index===2?12:6;for(let o=0;o<(r?a/2:a);o++){let r=o*2.39996,a=Math.min(1,t*(1+o%5*.166));if(a>=1)continue;let s=(1-a)*(i?.009:.005),c=.018+(i?.98:.36)*(1-(1-a)**2),l=c*Y(r),u=.04+c*(.24+J(r)*.53)-(i?.77:.27)*a*a,d=.04+a*(.84+o%5*.32);h.setHex(i||e.index===2||e.rapid?o%2?0xff8616:0xffe280:4587490),p.copy(e.up).multiplyScalar(Y(r)).addScaledVector(e.right,-J(r)),y(e,d,l,u),n.sample(!0,f,p,s,h,1-a),y(e,d-.12*(1-a),l*.88,u-.073*J(r)*(1-a)+.086*a),n.sample(!1,f,p,0,h,0)}}function E(e,t,i){v=0,t&&(_=0);for(let n=0;n<G;n++){let r=d[n];if(t&&(r.age=1),r.age>=W[r.index])continue;r.age+=e;let a=r.age/W[r.index];a>=1||(v++,r.index===0?b(r,a,i):r.index===1?w(r,a,i):S(r,a,i),T(r,a,i))}n.flush(),r.flush()}return{fire:function(e,t,n,r=!1){if(!Number.isInteger(n)||n<0||n>=W.length)return;let i=e.distanceTo(t);if(!Number.isFinite(i)||i<.08)return;let a=d[_++%G];a.origin.copy(e),a.dir.subVectors(t,e).multiplyScalar(1/i),a.right.crossVectors(a.dir,Math.abs(a.dir.y)>.99?le:Q).normalize(),a.up.crossVectors(a.right,a.dir),a.length=i,a.age=0,a.index=n,a.rapid=r},update:E,dispose:function(){E(0,!0,!0);for(let e of o)e.removeFromParent(),e.geometry.dispose(),e.material.dispose()},get count(){return v}}}var et={mountain:{wing:[[0,-1.4],[.13,-.3],[.96,-.19],[.41,.13],[.92,.64],[.32,.46],[0,1.28]],colors:[0xffc354,0xd44c15,0xb8310c],count:78},coast:{wing:[[0,-.24],[.38,.25],[.74,.27],[1.26,-.12],[.68,.07],[.38,.02],[0,-.35]],colors:[3755363,5464698,2635081],count:14},grove:{wing:[[0,-.55],[.56,-.78],[.77,-.27],[.49,-.04],[1,.56],[.92,.95],[.34,.73],[0,.13]],colors:[0xa8ffff,9568216,0xffffa1],count:42},heaven:{wing:[[0,-1.14],[.45,-.4],[.61,.35],[.51,.88],[.16,1.06],[0,.76]],colors:[0xff7899,0xff9d9f,0xffdfbd],count:96},abyss:{wing:[[0,-1.55],[.38,-.15],[.17,.46],[0,1.49]],colors:[0xffdf7c,0xff6535,0xff9121],count:112}},tt=[`mountain`,`coast`,`grove`,`heaven`,`abyss`];function nt(e){let t={value:new o},n=new g({uniforms:{state:t},transparent:!0,side:2,forceSinglePass:!0,depthWrite:!1,vertexShader:`
   attribute vec4 seed;
   attribute vec3 dye;
   attribute float shade;
   uniform vec4 state;
   varying vec4 tint;
   mat2 spin(float a){ float c=cos(a),s=sin(a);return mat2(c,s,-s,c); }
   void main(){
    float t=state.x,kind=state.y,phase=seed.x*21.+t;
    float life=fract(seed.y+t*(.046+.039*seed.z));
    float radius=.055+.084*seed.w;
    vec3 v=position;
    float d=7.+seed.z*28.;
    vec3 center=vec3((seed.x-.5)*d*1.63+1.1*sin(phase*.59)+life*2.,18.-17.*life+.67*sin(phase*1.4),-d);
    float light=.86;
    if(kind==1.){
     // A pair of flocks behind the fleet. Sail depth occludes them.
     life=fract(t*.029+step(.56,seed.z)*.53+seed.w*.077);
     center=vec3((life-.5)*170.,13.+seed.y*6.+1.31*sin(t*.72+seed.y*5.),-90.-seed.x*44.);
     radius=.91+seed.z*.43;
     v.y+=abs(v.x)*.51*sin(t*4.2+seed.x*5.);
     v.xy=spin(.13*cos(phase))*v.xy;
     light=1.28;
    }else if(kind==2.){
     center.y=1.6+seed.y*5.+.52*sin(phase*1.5);
     center.x=(.32+.34*seed.z)*d*sign(seed.w-.5)+.9*cos(phase);
     life=fract(seed.y+t*.09);
     v.x*=.48+.46*sin(t*12.+seed.w*37.);
     v.z+=.62*abs(position.x)*cos(t*12.+seed.w*37.);
     v.xy=spin(phase*.51)*v.xy;
     light=1.67;
    }else{
     if(kind==3.){center.y+=7.;center.x+=4.*life;}
     if(kind==4.){
      center.y=1.+life*11.;
      center.x=sign(seed.x-.5)*(d*.42+.4+2.3*seed.w)+.51*sin(phase);
      radius*=.65;
      light=2.+sin(phase*5.);
     }
     v.yz=spin(phase*1.83)*v.yz;
     v.xy=spin(phase*2.3+seed.w*7.)*v.xy;
    }
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(center+v*radius,1.);
    float fade=smoothstep(.0,.14,life)*(1.-smoothstep(.78,1.,life));
    float gap=length(clip.xy/max(.01,clip.w));
    tint=vec4(dye*shade*light*state.z,state.w*fade*smoothstep(.12,.32,gap));
    gl_Position=clip;
   }`,fragmentShader:`varying vec4 tint;
   void main(){
    gl_FragColor=tint;
    #include <colorspace_fragment>
   }`}),r,s;function c(){r&&=(r.removeFromParent(),r.geometry.dispose(),void 0)}return{update(o,d,f,m,h,g=0){if(!f||g>=.95){r&&(r.visible=!1);return}let _=et[o];r&&s===o||(c(),r=new l(function(e){let t=[],n=[];for(let r of[-1,1]){let i=e.wing;for(let e=0;e<i.length-1;e++)t.push(0,0,.19,r*i[e][0],i[e][1],0,r*i[e+1][0],i[e+1][1],0),n.push(1.35,r<0?.48:.81,e%2?.68:1.08)}let r=new a;r.setAttribute(`position`,new M(t,3)),r.setAttribute(`shade`,new M(n,1));let o=[],s=[],c=39,l=()=>(c=Math.imul(1664525,c)+0x3c6ef35f>>>0)/4294967296,d=new u;for(let t=0;t<e.count;t++)o.push(l(),l(),l(),l()),s.push(...d.setHex(e.colors[t%3]).toArray());return r.setAttribute(`seed`,new i(new Float32Array(o),4)),r.setAttribute(`dye`,new i(new Float32Array(s),3)),r}(_),n),r.frustumCulled=!1,r.name=`wind-`+o,r.renderOrder=2,e.add(r),s=o),r.visible=!0,r.geometry.instanceCount=m?Math.ceil(_.count*.45):_.count,t.value.set(d,tt.indexOf(o),o===`abyss`||o===`grove`?1:1-.51*h,1-p.smoothstep(g,.34,.95))},dispose(){c(),n.dispose()}}}export{n as a,t as i,de as n,e as o,r,nt as t};