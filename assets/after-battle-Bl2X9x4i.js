import{f as e}from"./spindrift-Cxdwu7Qa.js";import{Ct as t,E as n,Fn as r,G as i,M as a,O as o,R as s,Tt as c,X as l,Xn as u,Yn as h,_,at as p,b,d,dt as g,fn as f,gt as v,i as y,it as m,l as x,mn as S,nt as C,o as w,p as ee,wn as T,xt as E}from"./three-core-Ce2ipIG_.js";import{n as D}from"./campaigns-DzLMcLY6.js";import"./index--PgYmWek.js";function O(e,t,n){return new T({uniforms:{time:e,grain:{value:t}},transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,vertexShader:`
   varying vec2 st;
   varying float seed;
   uniform float time;
   void main(){
    st=uv;
    vec4 origin=instanceMatrix[3];
    seed=origin.x*3.74+origin.z*.318;
    vec4 centre=modelViewMatrix*origin;
    float width=instanceMatrix[0].x;
    float h=instanceMatrix[1].y;
    float drift=uv.y*uv.y*h;
    float wind=sin(seed+uv.y*4.-time*1.3)*.066;
    centre.x+=position.x*width+drift*(.28+wind);
    centre.y+=uv.y*h;
    gl_Position=projectionMatrix*centre;
   }`,fragmentShader:`
   uniform float time;
   uniform sampler2D grain;
   varying vec2 st;
   varying float seed;
   float fractal(vec2 x){
    return texture2D(grain,x).r*.5+texture2D(grain,x*2.17).r*.3
      +texture2D(grain,x*5.03).r*.15+texture2D(grain,x*10.).r*.05;
   }
   void main(){
    float y=st.y;
    float x=st.x-.5;
    float height=max(.0,1.-y);
    vec2 wind=vec2(.16*seed,-time*.019);
    vec2 uv=vec2(st.x*.022,st.y*.042);
    #ifdef FLAME
     float n=fractal(uv+wind*3.);
     float tongue=abs(x+.09*sin(seed+y*8.-time*4.)*y+.2*(n-.5));
     float heat=(.76-y)*.54+.79*(n-.49)-tongue;
     vec3 c=mix(vec3(1.,.054,.003),vec3(1.,.515,.014),smoothstep(.01,.23,heat));
     c+=vec3(.55,.5,.28)*smoothstep(.19,.35,heat);
     float a=smoothstep(-.015,.066,heat)*smoothstep(0.,.11,y)*smoothstep(0.,.16,height);
     a*=1.-smoothstep(.29,.485,abs(x));
    #else
     float n=fractal(uv+wind*.39);
     float d=abs(x+(n-.5)*.42);
     float edge=.14+.32*y;
     float v=(1.-smoothstep(.0,edge,d))*(.24+.76*smoothstep(.24,.74,n));
     float a=v*smoothstep(.0,.08,y)*(1.-smoothstep(.4,1.,y));
     vec3 c=mix(vec3(.023,.017,.039),vec3(.32,.233,.215),smoothstep(.43,.91,n)*y);
     c+=vec3(.39,.083,.01)*(1.-smoothstep(.03,.27,y));
    #endif
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`,defines:n?{FLAME:1}:{}})}function k(e,n,r,o,s=!1){let c=new b(Uint8Array.from({length:16384},()=>o()*256),128,128,f);c.wrapS=c.wrapT=S,c.minFilter=c.magFilter=l,c.needsUpdate=!0;let u=new m,h=new i(new E,O(r,c,!1),n.length),_=+!s,p=new i(new E,O(r,c,!0),(_*2+1)*n.length);h.frustumCulled=p.frustumCulled=!1,h.renderOrder=3,p.renderOrder=4;let d=[],g=[];n.forEach(({x:e,y:t,z:n,w:r},i)=>{h.setMatrixAt(i,u.makeScale(7.8*r,(8+o()*6)*r,1).setPosition(e,t,n));for(let a=-_;a<=_;a++){let c=r*(a===0?1:.4+.45*o());p.setMatrixAt((_*2+1)*i+a+_,u.makeScale((s?2.38:1.86)*c,c*(1.86+o()),1).setPosition(e+a*.52*r,t-.078,n+.25*r))}for(let i=0;i<(s?10:28);i++)d.push(e+(o()-.5)*2.6*r,t,n+(o()-.5)*2.6*r),g.push(o(),o(),r)});let v=new w;v.setAttribute(`position`,new a(d,3)),v.setAttribute(`heat`,new a(g,3));let y=new t(v,new T({uniforms:{time:r},transparent:!0,depthWrite:!1,blending:2,vertexShader:`
   uniform float time;
   attribute vec3 heat;
   varying float opacity;
   void main(){
    float p=fract(heat.x+time*(.26+.15*heat.y));
    vec3 a=position;
    a.y+=p*heat.z*(3.+4.3*heat.y);
    a.x+=p*p*heat.z*2.1+.37*sin(time*3.+position.z*8.);
    opacity=sin(3.14159*p);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
    gl_PointSize=clamp(opacity*heat.z*59./max(.1,gl_Position.w),1.,6.);
   }`,fragmentShader:`
   varying float opacity;
   void main(){
    float d=length((gl_PointCoord-.5)*vec2(1.27,.85));
    gl_FragColor=vec4(1.,.38,.044,opacity*(1.-smoothstep(.1,.49,d)));
   }`}));return y.renderOrder=5,e.add(y,h,p),c}function te(e){return new T({transparent:!0,depthWrite:!1,uniforms:{time:e},vertexShader:`varying vec2 p;
   varying vec3 data;
   void main(){
    p=uv*2.-1.;data=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`
   varying vec2 p;
   varying vec3 data;
   uniform float time;
   void main(){
    float r=length(p)+.052*cos(p.x*21.)*sin(p.y*27.);
    float k=data.r*(1.-smoothstep(.02,.53,r))*(.59+.22*sin(time*8.+data.g));
    gl_FragColor=vec4(mix(vec3(.014,.008,.02),vec3(1.,.152,.017),k),data.b*(1.-smoothstep(.22,1.,r)));
    #include <colorspace_fragment>
   }`})}var A={coast:[[-14,19,-2,1,1,-36,56],[-7,10,-12,3,1.8,-35,50],[6,5.9,-24,11,2,-42,43],[7,7.4,-35,0,2,-51,49],[1,16,-42,-10,3,-73,54]],mountain:[[10,20,-3,0,1,-30,54],[5,10,-10,-5,2,-27,49],[-2,6.3,-16.5,-7.9,2.2,-23.5,51],[-5,9,-30,0,2,-43,49],[-1,15,-39,6,4,-75,55]],grove:[[-9,14,-3,0,2,-29,56],[-7,8,-12,2,2,-29,49],[1,5.8,-22,7,3,-34,44],[6,7.5,-29,0,2,-44,48],[5,13,-39,-5,5,-69,54]],heaven:[[14,24,-2,1,1,-39,57],[6,14,-13,5,3,-41,49],[-5,9.4,-25,.4,6.6,-39,47],[-7,10,-36,3,3,-53,47],[-1,19,-44,6,6,-79,54]],abyss:[[-12,19,-2,0,1,-36,56],[-5,10,-12,-2,2,-37,47],[5,5.7,-23,-2,3,-40,43],[8,7,-33,2,2,-50,48],[0,13,-42,-4,4,-80,54]]};function j(e,t=!1){let n=t?[[-8,16,1,1,4,-14,57],[-4,10,1,1,4,-12,52],[1,6.5,0,0,4,-13,48],[4,5,-1,-1,3.5,-11,51],[7,8,1,-1,3,-13,59]]:A[e],r=e=>new x(n.map(t=>new h().fromArray(t,e)),!1,`catmullrom`,.45),i=r(0),a=r(3),o=new h;return(e,r,s)=>{let c=s?.32:C.clamp(e/(t?6:8),0,1),l=.54*c+.46*c*c*(3-2*c);i.getPoint(l,r.position),r.lookAt(a.getPoint(l,o));let u=l*(n.length-1),h=Math.min(n.length-2,Math.floor(u));r.fov=C.lerp(n[h][6],n[h+1][6],C.smoothstep(u-h,0,1))+C.clamp((1.2-r.aspect)*26,0,21),r.updateProjectionMatrix(),r.updateMatrixWorld()}}var M=2*Math.PI,N=5712424,P=3022887,F=0xfac06b,I=0xa45b32,L=3749449,R=6772067;function z(a,l,b){let f=function(a){let l=new s,b={value:0},f,x;function S(){l.removeFromParent();let e=new Set;l.traverse(n=>{(n instanceof p||n instanceof t)&&(n instanceof i&&n.dispose(),n.geometry.dispose(),e.add(n.material))});for(let t of e)t.dispose();f?.dispose(),f=void 0,x=void 0,l.clear()}return{begin(t,s,p=!1,C=!1,w=!1){S(),x=j(t,w),b.value=0,f=function(t,a,s,l,p,b,f){let x={mountain:19082,coast:238,grove:739,heaven:946,abyss:9786}[a],S=()=>(x=Math.imul(1664525,x)+0x3c6ef35f>>>0)/4294967296,C=[],w=a===`coast`,D=a===`heaven`,O={mountain:0xa41428,coast:0x9b1a19,heaven:1266279,grove:5711208,abyss:0xaa0d1d}[a],A=new g({roughness:.77,metalness:.17}),j=new v,z=new v;function B(e,n=A,r=0){let a=[],o=[],s=(e,t,n,r,i,s,c,l=0,u=0,h=0)=>{z.position.set(t,n,r),z.scale.set(i,s,c),z.rotation.set(h,l,u,`YXZ`),z.updateMatrix(),a.push(new m().multiplyMatrices(j.matrix,z.matrix)),o.push(new d(e))};return s.bake=()=>{if(!a.length){e.dispose();return}let s=new i(e,n,a.length);a.forEach((e,t)=>{s.setMatrixAt(t,e),s.setColorAt(t,o[t])}),s.renderOrder=r,t.add(s)},s}let V=B(new y),H=B(new n(.5)),U=B(new _(.5,.5,1,9)),W=B(new ee(.5,1,5)),G=B(new r(1,.11,b?5:7,b?16:25)),K=B(new E(1,1,b?9:16,b?5:8),function(e){return new T({uniforms:{time:e},side:2,vertexShader:`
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
   }`,fragmentShader:`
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
   }`})}(s)),q=B(new E(2,2).rotateX(-Math.PI*.5),te(s),1),J=(e,t,n,r=0,i=1)=>{j.position.set(e,t,n),j.rotation.set(0,r,0),j.scale.setScalar(i),j.updateMatrix()},Y=(e,t,n,r)=>{let i=new h(e,t,n).applyMatrix4(j.matrix);C.push(new u(i.x,i.y,i.z,r*j.scale.x)),w||q(new d(1,S()*6,.91),e,.064,n,r*2.37,1,r*1.95)},X=(e,t=0,n=0)=>q(new d(0,0,.81),t,.041,n,e,1,e*.76);function Z(e,t){let n=Math.cos(t),r=-Math.sin(t);U(N,r*e*.5,n*e*.5,0,.143,e+.18,.143,0,t);for(let i of[.25,.81,.94])U(I,r*e*i,n*e*i,0,.185,.2,.185,0,t),U(F,r*(e*i+.1),n*(e*i+.1),0,.201,.037,.201,0,t);W(F,r*(e+.43),n*(e+.43),0,.43,.9,.43,0,t),V(I,r*e*.9,n*e*.9,0,e*.44,.084,.084,0,t),K(O,r*e*.645,n*e*.645,.12,e*.39,e*.51,e,0,t)}function Q(e,t,n,r){G(P,e,t,n,1.27,1.27,1.58,0,0,r),G(I,e,t,n+.027,1.34,1.34,.42,0,0,r),U(I,e,t,n,.56,.49,.56,0,0,r+Math.PI*.5);for(let i=0;i<5;i++){let a=i*Math.PI/5,s=Math.cos(a),l=Math.sin(a),u=new h(s,l*Math.cos(r),l*Math.sin(r)),_=new o().setFromQuaternion(new c().setFromUnitVectors(new h(0,1,0),u),`YXZ`);V(N,e,t,n,.11,2.43,.106,_.y,_.z,_.x)}}function ne(){X(4.6),Q(-1.46,1.12,1.22,-.21),Q(1.94,.34,1.95,1.38),Q(-1.44,1.16,-1.1,.12);for(let e of[-1,1]){V(N,0,.89,e,5.46,.37,.41,0,-.32),V(I,-1.28,1.33,e,.31,.45,.54,0,-.32),V(P,-.54,1.91,e,3.66,.27,.26,0,.73),V(P,.54,1.73,e,3.27,.34,.31,0,-.84);for(let t=0;t<4;t++){let n=.81+t*.2;V(L,n,.29,e*1.17,.16,.11,2.33,.87+t*.09,.11)}}V(N,-.24,2.23,.23,.28,.42,6.76,-.44,-.02,-.194),V(I,-.12,3.01,0,.47,.48,2.87);for(let e=-3;e<=3;e++)V(e%2?N:P,e*.557,.93-.16*e,0,.51,.22,2.45,0,-.31);Y(.01,1.19,.65,1.56),Y(2.39,.12,-.02,.85)}function re(){for(let e=-4;e<=4;e++){let t=e*1.23,n=.68+.064*t*t;for(let r of[-1,1]){let i=r*(1.64-.033*t*t);if(V(P,t,n*.36,i,.25,n*1.46,.29,0,.16,r*.35),r!==1||e!==1)for(let e=0;e<3;e++)V(e===2?I:N,t,n-.43*e,i+r*(.34-.11*e),1.35,.411,.16,t*.066*r,t*.124)}V(P,t,n*.6,0,1.17,.28,3.43-.068*t*t,0,.12*t)}V(N,.3,1.99,.63,9.6,.18,.23,.036,-.43),Z(6.1+S()*3.6,(S()>.48?1:-1)*(.37+.44*S())),Y(1.13,.94,.2,1.86),Y(-2.61,1.07,.9,.86)}function ie(){W(R,0,-3.39,0,8,6.4,8,0,Math.PI),U(R,0,-.68,0,8.12,1.21,8.12),U(F,0,-.24,0,8.21,.11,8.21);for(let e=0;e<15;e++){let t=e*2.4,n=1.9+S()*1.7;H(e%2?2322536:R,n*Math.sin(t),-.46,n*Math.cos(t),1.85,1.98,1.65,t)}let e=S()<.5?1:-1,t=S()<.32,n=5.3+S()*1.2,r=t?.6:2.1+1.6*S();for(let t of[-1,1]){let i=t===e?n:r;U(P,t*2,i*.5,0,.71,i,.71);for(let e of[.54,i-.42])U(F,t*2,e,0,.86,.16,.86);U(9644066,t*2,i*.5,0,.733,i*.58,.733)}let i=e*Math.atan2(n-r,4),a=(n+r)*.5,o=Math.hypot(4,n-r)*.5+1.52,s=Math.cos(i),c=Math.sin(i),l=(e,t,n,r,o,l,u,h=0)=>V(e,t*s-n*c,a+t*c+n*s,r,o,l,u,0,i,h);l(N,0,.13,0,o*2,.5,.96),l(F,0,1.5,0,o*1.91,.16,.19);for(let t=-10;t<=10;t++){let n=o*t/10,r=.62*(t/10)**4;if(!(t*e<0&&S()<.27)){for(let e of[-1,1]){let i=S()<.21?1.2:2.2;l(P,n,.71+r,e*.89,.14,.22,2.36,e*.54),l(t%2?1332059:1930606,n,.86+r,e*.91,o*.104,.21,i,e*.54),i>2&&l(F,n,.33+r,e*1.87,o*.105,.13,.2)}Math.abs(t)===10&&W(F,n*s-1.86*c,a+n*c+1.86*s,0,.4,1.17,.4,0,i-t*.067)}}V(I,-2.12,1.27,1.16,3.26,.4,.73,0,-.73),t||Z(4.5,.626*e),Y(.84,.26,.9,1.4),Y(-1.71,.5,-.47,.52)}function $(){let e=(S()-.5)*1.42,t=Math.sin(e),n=Math.cos(e);V(0xabb0c6,-t*.79,n*.79,0,.18,1.87,.052,0,e),V(L,-t*.82,n*.82,.034,.044,1.66,.025,0,e),V(F,-t*1.67,n*1.67,0,.76,.099,.13,0,e),U(P,-t*2.01,n*2.01,0,.11,.64,.11,0,e),H(I,-t*2.37,n*2.37,0,.23,.32,.19),X(.87)}if(f)for(let e of[-1,1]){J(e*6,p?.82:1,-8,e*.17);for(let t=0;t<6;t++)for(let n=0;n<5;n++)t+n>7||V(t%2?L:R,e*(n*1.53+t%2*.39),t+.49,0,1.49,.97,2.2,0,e*.025*S());for(let t=0;t<17;t++)H(t%3?R:P,e*(S()*3-3.6),S()*.96,S()*2,1.5,.92,1.26,S(),S());Z(7.4,-e*.31),V(P,-e*1.94,2.36,.15,.69,6.77,.62,0,-e*.76),V(I,-e*1.94,2.36,.53,.17,6.77,.19,0,-e*.76),Y(-e*1.74,1,.79,2.13),Y(0,4.27,.2,1.44)}else if(p){for(let[e,t,n,r]of[[-20,39,.79,.88],[13,42,-.48,.94],[-5,49,.18,1.23],[25,62,.79,1.13],[-26,68,-.45,1.27],[6,74,.62,.86]])J(e,-.35,-t,n,r),re();for(let[t,n]of[[-7,18],[7,23],[-14,28],[2,32],[17,30]])J(t,e(-n),-n,.34+S(),.77),Z(4.1,S()-.56),$(),Y(1,.19,.3,.84);for(let t=0;t<83;t++){let n=-12-50*S();J((S()-.5)*Math.min(46,-n*1.22),e(n)+.09,n,S()*M),V(t%3?N:P,0,0,0,.7+S()*2.6,.19,.27,0,.085)}}else if(w){for(let[e,t,n,r]of[[7,21,-.65,.77],[-3,31,.89,.7],[14,38,-.36,1.1],[3,55,-.38,1.34],[25,64,.74,1.18],[-13,60,.53,.88],[1,80,.61,.94]])J(e,-.22,-t,n,r),re();for(let e=0;e<74;e++){let e=11+75*S();J((S()-.42)*e*.89,.09,-e,S()*M),V(N,0,0,0,2.6+S()*1.4,.41,.4,0,.27)}}else if(D){for(let[e,t,n,r,i]of[[-8.9,23,.97,.31,.87],[11.7,28,1.1,-.64,1.06],[1,41,1.23,.57,.97],[20,54,-2,-.39,.9],[-13,58,1.74,.08,1.23],[5,75,1,-.06,1.66]])J(e,n,-t,r,i),ie();for(let e=0;e<146;e++){let t=11+84*S(),n=(S()-.5)*t*.96,r=-8+S()*12,i=.35+S()**2*2.1;J(n,r,-t,S()*M),H(e%5==0?I:R,0,0,0,i,i*1.19,i,0,S()*3)}}else{for(let[e,t,n,r]of[[6.7,17,-.41,.91],[-8.5,25,.52,1.16],[10.8,32,-.61,1.03],[-2.1,40,.42,1.36],[20.2,50,.63,1.42],[-14.1,53,.69,1],[4.5,65,-.34,1.57],[-21.3,68,.13,1.31]])if(J(a===`abyss`&&t===40?-15:e,1,-t,n,r),a===`mountain`||S()>.55)ne();else{let e=a===`abyss`;for(let t=0;t<7;t++){let t=(S()-.5)*1.67,n=1+S()**2*6.4,r=(S()-.5)*6,i=(S()-.5)*5,a=e?2692396:2179904,o=r-n*.49*Math.sin(t),s=n*.45*Math.cos(t);e?(W(a,o,s,i,1.62,n,1.62,0,t),U(I,o,s,i,.91,.19,.91,0,t)):(U(a,o,s,i,.76,n,.76,0,t),W(6837857,o*2-r,n*.91*Math.cos(t),i,.73,1.37,.73,0,t))}X(4.8),Y(-1,.13,1.06,1.61)}for(let e=0;e<31;e++){let t=15+60*S(),n=(S()-.5)*t*.81;J(n,1,-t,S()*1.36-.68),X(3),(Math.abs(n-(t-20)*.45)>4||t>39)&&Z(3.29+S()*4.41,(S()-.5)*1.62);for(let e=0;e<12;e++){let t=.18+S()**3;H(e%2?R:L,(S()-.5)*5,t*.25,(S()-.5)*4,t*1.96,t,t*.94,S()*6)}for(let e=0;e<4;e++)V(e%2?P:N,S()-.5,.21,S()-.5,.12+S()*.27,.25,1.5+2*S(),6*S(),.32,S()*.25);e%2==0&&Y(.8,.28,0,.49+S()*.72)}for(let e=0;e<125;e++){let t=11+S()*52;if(J((S()-.5)*(.73*t+6),1,-t,S()*2-.96,.55+.69*S()),e%3==0)$();else{let t=.27+S()*1.22;V(P,0,.093,0,.076,.072,3.21,t),V(F,1.52*Math.sin(t),.094,1.52*Math.cos(t),.21,.081,.55,t),e%4==0&&(U(L,.31,.22,0,1.35,.22,1.35,0,t*.24),U(I,.31,.286,0,1.39,.051,1.39,0,t*.24),H(F,.32,.36,0,.41,.26,.41)),X(1.23)}}}if(p){J(13,-.35,-42,-.48,.94),U(P,0,3.25,0,.26,8.5,.26,0,-.26);for(let e=0;e<4;e++){let t=2.2+e*1.35,n=(t-3.25)*.267,r=5.7-.63*e;V(N,n,t,0,r+.54,.14,.15,0,.08),K(9643298,n-.18,t-.69,.03,r,1.5,2.5,0,.08)}}else if(a===`mountain`){J(-8.5,1,-26,.35),U(P,0,1.1,1.12,1.63,6.2,1.63,0,0,1.36),G(I,0,1.68,4.18,1.02,1.02,1.03),H(L,0,1.7,4.22,1.76,1.52,1.18);for(let e of[-1,1])W(F,e*.69,1.4,4.72,.43,1.3,.43,0,-e*.29,1.9),V(0xe55e21,e*.41,1.94,4.71,.46,.088,.14,0,e*.22);Z(6.9,.69)}else if(a===`grove`){J(7,1,-34,-.36);for(let e=0;e<13;e++){let t=e*M/13,n=e%2?1.62:2.45,r=Math.sin(t)*n,i=Math.cos(t)*n;H(e%2?2652268:1328706,r,.62,i,1.18,3.84,.65,t,.14,.83),W(6538917,r*1.27,1.42,i*1.27,.54,1.8,.5,t,.14,.83)}H(4443308,0,1.53,0,2,3.2,2,.16,.41),G(F,0,1.76,0,1.82,1.82,.44,.11,0,1.2)}else if(D){J(.34,7.25,-37.4,-.39);for(let e of[2.5,3.18])G(F,0,0,0,e,e,.86);for(let e=0;e<16;e++){if(e===9||e===10||e===11)continue;let t=e*M/16;W(e%2?4635571:F,-Math.sin(t)*3.81,Math.cos(t)*3.81,0,.58,e%2?1.3:1.84,.31,0,t)}H(6745580,0,0,0,1.6,2.44,.79,.27,.52)}else if(a===`abyss`){J(-2.1,1,-40,.24,1.24);for(let e of[-1,1]){W(2497072,e*1.4,2.41,0,2.5,6.3,2.2,0,-e*.29),W(0xfc581c,e*.86,1.66,.92,.34,2.91,.32,0,-e*.32);for(let t=0;t<10;t++)G(I,e*(1.6+t*.44),.19+2.83*(1-t/9)**2,1.1+.38*t,.48,.28,.52,.37,0,t%2*1.32)}G(I,0,2.38,.13,1.8,1.8,.93),H(0xf43519,0,2.28,.75,1.44,2,.86,.3,.56),W(F,0,2.52,1.24,.24,1.24,.23,0,Math.PI),Y(0,1.12,.81,1.15)}if(!f)for(let e of[-1,1])J(e*10.6,D?3:1,-27,.09*e),D&&U(L,0,-1,0,3.5,2,3.5),U(L,0,.2,0,1.6,.56,1.6),U(F,0,.44,0,1.36,.14,1.36),U(N,0,4,0,.17,8,.17),W(F,0,8.45,0,.41,1.15,.41),V(F,0,7.7,0,3,.12,.13),K(626306,0,5.74,.09,2.68,4,1),Y(.68,.46,.55,.54);for(let{x:t,z:n,lane:r,heavy:i}of l){let o=p?n<=-34:w&&r!==`land`;if(J(t,D?1+S()*2:o?.08:p?e(n):1,n,M*S(),i?1.42:.8),D)H(2383991,0,0,0,1.4,.87,1.2,0,S()),G(F,0,.08,0,.8,.8,.8,0,0,1.24);else if(o)for(let e=0;e<5;e++)V(e%2?N:P,e*.49,.04,e*.15,.42,.22,1.2+S()*2,S()*.37,.12);else{if(X(1.58),i&&a===`mountain`?Q(0,.49,0,1.28):$(),i||!b&&Math.abs(t)%3<1.3){let e=a===`grove`?3179364:a===`abyss`?5708851:a===`coast`?2249067:L;if(U(e,-.74,.22,.26,1.42,.15,1.42,.21,-.18,.12),U(I,-.74,.31,.26,1.17,.08,1.17,.21,-.18,.12),U(e,-.73,.36,.26,1.02,.08,1.02,.21,-.18,.12),W(F,-.71,.53,.26,.39,.34,.39,.21,-.18,.12),a===`grove`)for(let e=-2;e<=2;e++)W(7968596,.6,.35,-.41,.19,1.44,.39,.8,e*.43);else if(a===`abyss`)for(let e=0;e<4;e++)G(I,.42+e*.36,.21,-.66,.31,.2,.23,.32,0,e%2?1.5:.26);else i&&Z(2.36,1.26)}for(let e=0;e<5;e++)H(e===0?I:L,S()*2-1,.18,S()*2-1,.52,.4,.8,S()*6)}(i||S()<.14)&&Y(.36,.21,0,i?1.42:.67)}for(let e of[V,H,U,W,G,K,q])e.bake();return k(t,C,s,S,b)}(l,t,b,s,p,C,w),a.add(l)},update(e,t,n){b.value=n?0:e,x?.(e,t,n)},end:S,dispose:S}}(a),x=document.createElement(`button`);x.id=`aftermath`,x.type=`button`,x.hidden=!0,x.innerHTML=`<span></span><strong></strong><small></small><em></em><i></i>`;let S=x.querySelector(`em`);document.body.append(x);let C=0,w=0,O=0,A=8,z=l.position.clone(),B=l.quaternion.clone();function V(){let e=performance.now();w&&(C+=(e-w)/1e3),w=e}function H(){x.hidden||(x.hidden=!0,w=0,f.end(),l.position.copy(z),l.quaternion.copy(B),l.fov=O,l.updateProjectionMatrix(),l.updateMatrixWorld())}function U(){x.hidden||document.hidden||(V(),C>=3&&(H(),b()))}return x.onclick=e=>{e.stopPropagation(),U()},{get active(){return!x.hidden},get seconds(){return x.hidden?0:C},begin(e,t,n=!1,r=!1,i=!1,a=0,o=10,s=!1){z.copy(l.position),B.copy(l.quaternion),O=l.fov,f.begin(e,t,n,r,i),A=i?6:8,x.classList.toggle(`lost`,i),x.querySelector(`span`).textContent=i?`Thất thủ`:`Đại thắng`,x.querySelector(`small`).textContent=(i?`Vỡ phòng tuyến · Đợt `+o:s?`Đã hạ chủ tướng`:`Đã giữ vững cửa ải`)+(a?` · Hạ `+a+` địch`:``),C=w=0,x.querySelector(`strong`).textContent=D[e],x.hidden=!1,x.focus({preventScroll:!0})},update(e,t){if(t||document.hidden?w=0:V(),C>=A){H(),b();return}x.style.setProperty(`--progress`,String(e?0:C/A));let n=C<3,r=n?`Bỏ qua sau `+Math.ceil(3-C)+` giây`:`Chạm để bỏ qua  ›`;S.textContent!==r&&(S.textContent=r,x.setAttribute(`aria-disabled`,String(n))),f.update(C,l,e)},pause(){w=0},skip:U,reset:H,dispose(){H(),x.remove()}}}export{k as n,te as r,z as t};