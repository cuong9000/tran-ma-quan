import{n as M,r as P,t as te}from"./index--PgYmWek.js";import{D,G as i,M as a,Q as o,U as s,X as c,Yn as l,_t as u,at as d,b as f,d as p,dt as m,gt as h,i as g,it as _,mn as v,nt as y,o as b,ot as x,wn as S,xt as C}from"./three-core-Ce2ipIG_.js";import{d as w,f as T,r as E,t as H,u as O}from"./meshForge-CjZ3C2iF.js";import{i as k,t as ee}from"./campaigns-DzLMcLY6.js";import{f as A}from"./spindrift-Cxdwu7Qa.js";var j={onyx:[3478055,0xc76441,6690089,0xe73612,7214890,1181976],jade:[734535,0x9ced9e,1341788,9171018,1484660,137527],azure:[798307,0xb2ffff,816031,4779519,2515129,1248066],garnet:[6691127,0xff998a,7343154,0xff401e,0xcd0a35,2885427]};function e(e,[t,n,r],i,o,s){let c=[],l=[],u=[],d=[],f=j[s],m=[1,.93,.78,.59,.38,.24],h=[0,.25,.55,.78,.91,.962],g=new p;for(let e=0;e<m.length;e++)for(let a=0;a<20;a++){let s=(a+e%2*.5)*2*Math.PI/20,p=e===5,_=Math.cos(s)*m[e]*(p?.55:1),v=Math.sin(s)*m[e]*(p?1.3:1);if(c.push(t+i*_,n+i*v,r+o*h[e]),l.push(.5+.5*_,.5+.5*v),g.setHex(f[e]).multiplyScalar(.81+a%2*.28-v*.31),!p&&e>1){let e=Math.max(0,1-5*((_+.34)**2+(v-.49)**2));g.addScalar(1.6*e**3)}u.push(g.r,g.g,g.b);let y=e*20+a,b=e*20+(a+1)%20;e&&d.push(y-20,b-20,y,y,b-20,b),p&&d.push(y,b,m.length*20)}c.push(t,n,r+o),l.push(.5,.5),g.setHex(f[5]),u.push(g.r,g.g,g.b);let _=new b;_.setIndex(d),_.setAttribute(`position`,new a(c,3)),_.setAttribute(`uv`,new a(l,2)),_.computeVertexNormals(),e.add(_,0xffffff,1),_.setAttribute(`color`,new a(u,3))}var N={lotus:{limit:16,ink:600428,body:2342130,edge:0xbaffff},vermilion:{limit:24,ink:7079449,body:0xff4206,edge:0xffda61},thunder:{limit:8,ink:2884955,body:0xa543fa,edge:0xffdb73},tassel:{limit:48,ink:415080,body:1960381,edge:0xffdb73}};function t(e,t,n){let{limit:r,ink:o,body:s,edge:c}=N[t],l=new p,u=t===`thunder`||t===`tassel`,d=new S({uniforms:{...n,clock:{value:0},ink:{value:new p(o)},body:{value:new p(s)},edge:{value:new p(c)}},side:2,transparent:!0,forceSinglePass:!0,toneMapped:!1,depthWrite:!1,vertexShader:`
   varying vec2 st;
   varying vec3 energy;
   uniform float clock;
   void main(){
    st=uv;
    energy=instanceColor;
    vec3 v=position;
    ${u?`
    float phase=6.7*uv.y-8.3*clock+energy.z;
    v.x+=uv.y*(1.75*sin(phase)+.75*sin(.68*phase));
    v.z+=uv.y*2.7*cos(phase);
    `:``}
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);
   }`,fragmentShader:`
   varying vec2 st;
   varying vec3 energy;
   uniform float clock;
   uniform vec3 ink,body,edge;
   ${n?`
    uniform sampler2D uDepth;
    uniform float uNear,uFar,uHasDepth;
    uniform vec2 uScreen;
    float linearZ(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}
   `:``}
   void main(){
    float w=abs(st.x),u=st.y;
    float glint=1.-smoothstep(.01,.16,abs(fract(.91*u-1.36*clock+.13*energy.z)-.5));
    float vein=1.-smoothstep(.025,.17,w);
    float rim=smoothstep(.68,.9,w);
    float fold=step(0.,st.x);
    float detail=${t===`lotus`?`abs(.67-u-.21*w)`:t===`vermilion`?`abs(fract(9.*u-1.45*w)-.5)`:`abs(fract(4.*u+.38*w)-.5)`};
    float fret=(1.-smoothstep(.005,.07,detail))*(1.-rim);
    vec3 rgb=mix(ink,body,.22+.39*fold+.19*glint+.15*fret);
    float trim=clamp(.64*rim+.8*vein+.28*fret,0.,1.);
    rgb=mix(rgb,edge*(1.05+.8*glint+energy.y),trim);
    float a=energy.x*(.79+.21*trim)*smoothstep(0.,.075,u);
    ${n?`
    if(uHasDepth>.5){
     float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).x;
     float d=linearZ(z)-linearZ(gl_FragCoord.z);
     a*=smoothstep(.0,.13,d);
     rgb+=edge*.41*(1.-smoothstep(.0,.5,d));
    }
    `:``}
    gl_FragColor=vec4(rgb,a);
    #include <colorspace_fragment>
   }`}),f=new i(function(e){let t=new b,n=[],r=[],i=[],o=e===`lotus`,s=e===`vermilion`,c=o?5:12;for(let t=0;t<=c;t++){let a=t/c,l=Math.sin(Math.PI*a),u=o?[.12,.47,.85,1,.58,.015][t]:s?.045+.9*l+.26*(1-a):.92+.24*l-(e===`tassel`?.84*a*a:0);for(let o=-1;o<=1;o++){let d=o*u+(s?.91*l:0),f=e===`thunder`&&o===0&&t===c?a-.11:a;if(n.push(d,f,l*((o===0?.58:0)+a*.45)),r.push(o,a),t&&o<1){let e=t*3+o+1;i.push(e-3,e-2,e,e,e-2,e+1)}}}return t.setAttribute(`position`,new a(n,3)),t.setAttribute(`uv`,new a(r,2)),t.setIndex(i)}(t),d,r);f.name=`spell-`+t,f.count=0,f.renderOrder=t===`tassel`?7:6,f.visible=f.frustumCulled=!1,f.setColorAt(0,l),f.instanceMatrix.setUsage(D),f.instanceColor.setUsage(D),e.add(f);let m=new h;return{mesh:f,pose:m,add:function(e,t,n){e<=.005||f.count>=r||(m.updateMatrix(),f.setMatrixAt(f.count,m.matrix),f.setColorAt(f.count++,l.setRGB(e,t,n)),f.count===1&&(f.visible=!0,f.instanceMatrix.needsUpdate=f.instanceColor.needsUpdate=!0))},reset:function(e){f.count=0,f.visible=!1,d.uniforms.clock.value=e},dispose:function(){f.removeFromParent(),f.geometry.dispose(),d.dispose(),f.dispose()}}}var F={mountain:{body:`vanguard`,blade:`Liêm Trảo`,guard:`Giáp Trảo`,chief:`Xích Giác Vương`},coast:{body:`infantry`,blade:`Giao Đao`,guard:`Hải Giáp`,chief:`Giao Long Đô Úy`},grove:{body:`thorn_imp`,blade:`Thích Mộc`,guard:`Thiết Thụ`,chief:`Lộc Giác Tướng`},heaven:{body:`cloud_fox`,blade:`Ảnh Hồ`,guard:`Ngọc Hồ`,chief:`Cửu Vĩ Hộ Pháp`},abyss:{body:`dread_guard`,blade:`Ám Đao`,guard:`Huyền Giáp`,chief:`La Sát Thống Lĩnh`}},I=.22,L=e=>{let t=(e=>Math.max(0,Math.min(1,e)))(e);return t*t*(3-2*t)},R=e=>e.x<0||!e.x&&e.track<0?-1:1,z={mountain:2.15,coast:.44,grove:3.8,heaven:5.1,abyss:3.8};function B(e,t,n){let r=e.warband,i=r?.armor??e.def.armor;n===`chief`&&e.hp===e.maxHp&&(e.hp=e.maxHp*=2),e.def={...e.def,name:F[t][n],armor:i},e.warband={role:n,side:r?.side??R(e),age:0,dodge:0,rest:0,baseX:e.x,shift:r?.shift??0,armor:i,protected:!1,iced:!1}}function V(e){let t=e.age%9;return t<1.6?0:t<3?1:t<6?2:0}var n=class{promoted=0;lastWarning=``;members=[];get warning(){return this.lastWarning}beforeMove(e){if(e.unified)for(let e of this.members)e.warband&&(e.warband.iced=e.frozen>0,e.x=e.warband.baseX)}dodge(e,t){if(!e.unified||e.state!==`combat`||t.frozen||t.hidden||!t.hp)return;let n,r=36;for(let e of this.members){let i=e.warband;if(!(!i||i.role!==`blade`||!e.hp||e.frozen||i.rest>0||e.critical||e.z>-15)){if(e===t)i.dodge=1e-4,i.rest=3.8;else{let a=(t.x-e.x)**2+(t.y-e.y)**2+(t.z-e.z)**2;a<r&&(r=a,n=i)}}}n&&(n.dodge=1e-4,n.rest=3.8)}update(e,t){if(!e.unified||e.state!==`combat`||t<=0)return;let n=this.members,r=e.campaign,i=F[r].body;n.length=0;let a,o=0,s=0,c=0,l=0;for(let t of e.enemies){let e=t.warband;e&&t.hp&&(n.push(t),e.role===`chief`?a=t:e.side<0?(o++,e.role===`blade`&&c++):(s++,e.role===`blade`&&l++))}let u=e.wave<4?2:e.wave<7?3:4;if(o<u||s<u)for(let t of e.enemies){if(t.id!==i||t.warband||!t.hp||t.hidden||t.frozen||t.arrival||t.reserve||t.route||t.guardFor||t.miniBoss||t.def.isBoss||t.launch||t.plunge||t.z<-74||t.beach&&t.z<-30)continue;let e=R(t),a=e<0?o:s;if(a>=u)continue;e<0?o++:s++;let d=(e<0?c:l)*2<=a;if(d&&(e<0?c++:l++),B(t,r,d?`blade`:`guard`),n.push(t),o===u&&s===u)break}e.wave>=3&&!a&&this.promoted<e.wave&&(a=n.find(e=>!e.frozen&&e.warband?.role===`guard`)??n.find(e=>!e.frozen))&&(B(a,r,`chief`),this.promoted=e.wave);for(let e of n)!e.frozen&&!e.warband.iced&&(e.warband.age+=t);this.lastWarning=``;let d=a&&!a.frozen?V(a.warband):0;a&&(d===1&&(this.lastWarning=a.def.name+` dựng cờ · Dùng Băng`),d===2&&(this.lastWarning=`Giáp trận · Hạ `+a.def.name));let f=!1;for(let e of n){let n=e.warband;n.protected=!!a&&a!==e&&d===2&&(a.x-e.x)**2+(a.z-e.z)**2<=576&&!e.frozen;let i=n.role===`guard`&&(n.side<0?o:s)>1;if(e.def.armor=n.armor+(e.frozen?0:(i?.11:n.role===`chief`?.16:0)+(n.protected?.19:0)),e.frozen||n.iced){e.x=n.baseX+n.shift;continue}n.rest=Math.max(0,n.rest-t),n.dodge>0&&(n.dodge+=t,n.dodge>=1.16?n.dodge=0:n.dodge<.22&&!this.lastWarning&&(this.lastWarning=e.def.name+` sắp né`));let c=L(n.age/.9),l=-e.z,u=L((l-13)/11),p=c*u*L((76-l)/28),m=n.side<0?o:s,h=o&&s?1:.24,g=z[r]*h*(n.role===`blade`?1:n.role===`guard`?.56:.18),_=n.dodge>.22?Math.sin(Math.PI*(n.dodge-I)/.94):0,v=r===`coast`?.62:r===`mountain`?1.38:2.65,y=n.side*(g*p+_*v*u),b=n.shift+Math.max(-9*t,Math.min(9*t,y-n.shift));n.baseX=e.x,n.shift=b,e.x+=b,p>.68&&m>0&&n.age<2.6&&(f=!0)}f&&o&&s&&!this.lastWarning&&(this.lastWarning=`Tập kích hai cánh`)}},ne={"frost-storm":[`Băng Lôi`,1.55],"frost-fire":[`Băng Hỏa`,1.65],"frost-swords":[`Băng Kiếm`,1.4],"storm-fire":[`Lôi Hỏa`,1.5],"storm-swords":[`Lôi Kiếm`,1.45],"fire-swords":[`Hỏa Kiếm`,1.45]},re={frost:`Băng`,storm:`Lôi`,fire:`Hỏa`,swords:`Kiếm`};function r(e,t,n){if(!e.hp||e.hidden||e.launch)return;let r=e.mark;if(r&&r.until>n+1e-8&&r.element!==t){let[n,i]=ne[r.element+`-`+t]??ne[t+`-`+r.element];return e.mark=void 0,{name:n,multiplier:i,element:t}}e.mark={element:t,until:n+4}}var ie=class{hits=0;label=``;until=0;count=0;note(e,t){this.hits++,(this.label!==e.name||this.until<=t)&&(this.count=0),this.count++,this.label=e.name,this.until=t+1.65}text(e,t){if(this.until>e)return this.label+` ×`+this.count+` · Cộng hưởng`;let n=t?.mark;return!n||!t.hp||t.hidden||n.until<=e+1e-8?``:re[n.element]+` · Phối phép khác trong `+Math.ceil(n.until-e-1e-8)+` s`}};function ae(e,t){if(e.hp<=0||e.def.lane!==`land`||e.def.isBoss||e.reserve||e.arrival||e.hidden||e.plunge||e.leap||e.climb||e.toss||e.id===`catapult`||e.id===`siege_ram`||e.id===`venom_bloom`||e.beach&&e.z<-32)return;let n=(e.miniBoss||e.id===`bull_demon`?.46:1.62)*Math.min(1,Math.max(.25,t));e.toss={age:0,peak:n,duration:Math.sqrt(8*n/20),lift:0}}function oe(e,t){let n=e.toss;if(!n)return;if(n.age+=t,n.age>=n.duration){e.toss=void 0;return}let r=n.age/n.duration;n.lift=4*n.peak*r*(1-r),e.y+=n.lift}var U={value:new p},se={coast:0x9bdfff,mountain:0xff8647,grove:6225855,heaven:0xffce75,abyss:0xff6334};function ce(e){U.value.setHex(se[e])}var le=function(){let e=new Uint8Array(262144),t=31819;function n(){return(t=Math.imul(1664525,t)+0x3c6ef35f>>>0)/4294967296}for(let t=0;t<256;t++){let r=n();for(let i=0;i<256;i++){let a=i*Math.PI/16,o=t*Math.PI/16,s=Math.cos(a+o)*Math.cos(a-o),c=n(),l=4*(t*256+i);e[l]=255*(.58*c+.42*r),e[l+1]=255*c,e[l+2]=Math.round(124+65*s+58*Math.sin(s*12)),e[l+3]=255}}let r=new f(e,256,256);return r.wrapS=r.wrapT=v,r.generateMipmaps=!0,r.minFilter=o,r.magFilter=c,r.needsUpdate=!0,r}();function W(e){let t=new m({vertexColors:!0,roughness:.56,metalness:.18,side:e});return t.name=`Lamellar bronze and woven silk`,t.onBeforeCompile=e=>{e.uniforms.forgeGrain={value:le},e.uniforms.spiritLight=U,e.vertexShader=`varying vec3 vForge;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
    vForge=position;`),e.fragmentShader=`
   varying vec3 vForge;
   uniform sampler2D forgeGrain;
   uniform vec3 spiritLight;
  `+e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
   vec3 dye=diffuseColor.rgb;
   float bronze=smoothstep(.14,.42,dye.r)*smoothstep(.055,.18,dye.g)
      *(1.-smoothstep(.5,.82,dye.b/max(.001,dye.g)));
   float iron=smoothstep(.014,.05,dye.b)*(1.-smoothstep(.018,.16,abs(dye.r-dye.g)))
     *(1.-smoothstep(.13,.42,abs(dye.b-dye.g)));
   float metal=max(bronze,iron*.82);
   vec2 st=vForge.xy+vec2(.48,-.34)*vForge.z;
   vec3 marks=texture2D(forgeGrain,st*1.04).rgb-.5;
   vec3 flecks=texture2D(forgeGrain,st*.274).rgb-.5;
   float weave=mix(marks.b,flecks.r,metal);
   float grainValue=.32*weave+.23*marks.r+.15*flecks.g;
   diffuseColor.rgb*=1.+grainValue+bronze*.19;
  `).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.77-.49*metal+.18*marks.r+.12*flecks.g,.21,.91);`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
   metalnessFactor=.045+metal*.67;`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
   normal=normalize(normal+vec3(marks.rg*.065+flecks.rg*.042,0.));`).replace(`#include <opaque_fragment>`,`
   vec3 eyeDir=normalize(vViewPosition+vec3(1e-5));
   float rim=clamp(1.-dot(normal,eyeDir),.0,1.);
   float shine=rim*rim*(.36+.64*rim);
   float upLight=clamp(normal.y*.55+.5,.0,1.);
   outgoingLight*=.78+.26*upLight;
   outgoingLight+=spiritLight*shine*(.12+.21*metal+.11*upLight);
   outgoingLight+=bronze*vec3(.093,.033,.004)*(.35+upLight);
   #ifdef USE_COLOR_ALPHA
    outgoingLight=mix(dye*1.7,outgoingLight,vColor.a);
    diffuseColor.a=1.;
   #endif
   #include <opaque_fragment>`)},t}var G=W(0),ue=W(2),de=new S({name:`Golden meridian`,vertexColors:!0,vertexShader:`varying vec3 N,V,dye;
 void main(){
  vec4 vertex=vec4(position,1.);
  vec3 axis=normal;
  #ifdef USE_INSTANCING
   vertex=instanceMatrix*vertex;
   mat3 basis=mat3(instanceMatrix);
   axis=basis*(axis/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
  #endif
  vec4 mv=modelViewMatrix*vertex;
  N=normalMatrix*axis;
  V=-mv.xyz;
  dye=color;
  gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`varying vec3 N,V,dye;
 void main(){
  vec3 n=normalize(N+vec3(1e-5));
  float front=max(0.,dot(n,normalize(V+vec3(1e-5))));
  float spec=max(0.,dot(n,vec3(-.33,.55,.765)));
  float vein=abs(sin(atan(n.y,n.x+.00001)*4.+front*5.));
  float edge=(1.-smoothstep(.0,.09,abs(front-.74)))*.64;
  vec3 amber=mix(vec3(.94,.135,.008),vec3(1.6,.69,.044),front);
  vec3 fire=amber*(.64+.36*dye.g+.27*vein)
     +vec3(1.6,1.26,.49)*(edge+smoothstep(.85,1.,front))
     +vec3(2.)*smoothstep(.968,1.,spec);
  gl_FragColor=vec4(fire,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});function et(e,t){if(e.userData.dressed)return e;e.userData.dressed=!0;let n=t===`hai_long_vuong`;return e.traverse(e=>{if(!(e instanceof d)||(e.castShadow=!0,n||!e.geometry.hasAttribute(`color`)))return;let t=e.material;t instanceof m&&t.vertexColors&&!t.map?(e.material=t.side===2?ue:G,e.receiveShadow=!0):e.name===`weak`&&t instanceof x&&(e.material=de)}),e}var tt={coast:3243410,mountain:0xaa2c19,grove:7916160,heaven:6610419,abyss:0xed381a},K=24;function nt(e){let t=new m({roughness:.49,metalness:.38}),n=new i(new u(1),t,192);n.name=`fallen-armour`,n.frustumCulled=!1,n.visible=!1,n.instanceMatrix.setUsage(D),e.add(n);let r=new h,a=new p,o=[];function s(e,t,i,o,s,c,l,u,d){r.position.set(e,t,i),r.rotation.set(0,o,s,`YXZ`),r.scale.set(c,l,u),r.updateMatrix(),n.setColorAt(n.count,a.setHex(d)),n.setMatrixAt(n.count++,r.matrix)}return{get count(){return o.length},hit(e,t,n){if(e.z>-6||e.z<-78||e.def.lane===`sea`||t===`coast`&&e.z<=-34)return;let r=!!(e.miniBoss||e.def.isBoss||e.id===`bull_demon`||e.id===`catapult`||e.id===`siege_ram`);if(!r&&o.some(t=>(t.x-e.x)**2+(t.z-e.z)**2<3.5))return;let i=e.def.lane===`sky`,a=t===`coast`?A(e.z):t===`mountain`?k(-e.z):1,s=i?Math.sqrt(Math.max(0,(e.y-a)/(e.y+8))):0;o.length===K&&o.shift(),o.push({x:e.x+(e.uid%2?1:-1)*2.2*Math.sin(Math.PI*.84*s),y:a,z:e.z+(i?3.8*s:-.44),start:n+(i?1.45*s:r?.86:.51),angle:e.uid*2.4,heavy:r,dye:tt[t],ice:e.frozen>0})},update(e,t,r){r&&(o.length=0);let i=t?12:K;o.length>i&&o.splice(0,o.length-i),n.count=0;for(let n=o.length-1;n>=0;n--){let r=o[n],i=e-r.start;if(i>14){o.splice(n,1);continue}if(i<0)continue;let a=(r.heavy?1.65:1)*(1-y.smoothstep(i,11,14)),c=Math.min(1,i/.72),l=c*(2-c),{x:u,y:d,z:f,angle:p}=r,m=-.18-.97*l,h=a*.55,g=d+.21*a+1.6*c*(1-c);s(u,g,f,p,m,.1*a,1.04*a,.06*a,9872044),s(u-Math.sin(m)*Math.cos(p)*h,g+Math.cos(m)*h,f+Math.sin(m)*Math.sin(p)*h,p,m,.36*a,.085*a,.094*a,0xe89b3e);for(let e=0;e<(t?3:6);e++){let t=p+e*2.4,n=Math.min(1,i/(.39+e*.05)),o=Math.max(0,(n-.72)/.28),c=n<.72?6*n*(.72-n):.42*o*(1-o),l=a*(.41+.16*e)*n*(2-n);s(u+Math.cos(t)*l,d+a*(.084+c),f+Math.sin(t)*l,t,(1-n)*5,.24*a,.11*a,.38*a,r.ice?8645375:e%3==0?r.dye:e%3==1?0xa6713c:3748929)}}n.visible=n.count>0,n.visible&&(n.instanceMatrix.needsUpdate=!0,n.instanceColor.needsUpdate=!0)},dispose(){n.removeFromParent(),n.geometry.dispose(),t.dispose(),n.dispose(),o.length=0}}}function q(e){let t=new H;for(let n of[-1,1])if(t.rod([0,.04,-.24],[n*.53,.07,0],.15,E,.095,6),e===`blade`)M(t,1143923,.12,[[n*.37,0,-.12,.16],[n*.86,.21,-.26,.21],[n*1.37,.7,-.33,.17],[n*1.42,1.15,-.32,.09],[n*1.16,1.52,-.11,.004]]),M(t,9633779,.045,[[n*.65,.05,-.13,.08],[n*1.27,.6,-.18,.09],[n*1.39,1.1,-.22,.07],[n*1.16,1.52,-.11,.004]]),t.rod([n*.53,.04,-.12],[n*.71,.13,-.16],.21,w,.22,6),M(t,3325093,.08,[[n*.5,.11,-.16,.16],[n*.78,.61,-.54,.14],[n*.74,.98,-.71,.003]]);else if(e===`guard`){for(let e=0;e<3;e++){let r=n*(.77-e*.095),i=.25-e*.3;P(t,e===0?2187920:1520456,[[r,i-.26,.04,.46,.42],[r,i-.14,.03,.47,.49],[r,i+.18,0,.32,.34],[r,i+.32,-.02,.06,.1]],7),P(t,w,[[r,i-.29,.04,.46,.43],[r,i-.21,.04,.49,.48]],7)}M(t,O,.15,[[n*.73,.18,0,.23],[n*1.18,.58,-.13,.16],[n*1.42,.99,-.35,.005]])}else M(t,w,.17,[[n*.32,.13,-.2,.22],[n*.94,.53,-.15,.27],[n*1.25,1.12,-.27,.17],[n*1.11,1.62,-.32,.005]]),M(t,0xbf2820,.12,[[n*.28,.07,-.07,.25],[n*.96,.54,.04,.18],[n*1.16,1.22,-.16,.003]]),t.rod([n*.47,.08,-.35],[n*.69,2.54,-.68],.067,E,.042),t.rod([n*.69,2.49,-.68],[n*.73,2.94,-.73],.14,O,.003,5),M(t,0xd22a1e,.055,[[n*.66,2.44,-.68,.055],[n*1.03,2.52,-.72,.43],[n*1.18,1.78,-.91,.42],[n*1.65,1.31,-1.08,.27],[n*1.85,.64,-1.22,.006]]),M(t,9901613,.045,[[n*.83,2.02,-.7,.15],[n*.98,1.45,-.9,.23],[n*1.23,.7,-1.04,.003]]),t.box([n*1.11,2.02,-.69],[.31,.31,.06],O,.15,.785),t.box([n*1.11,2.02,-.65],[.16,.16,.06],T,.15,.785);let n=t.finish().children[0],r=new i(n.geometry,n.material,9);return r.name=`warband-`+e,r.count=0,r.visible=!1,r.frustumCulled=!1,r.instanceMatrix.setUsage(D),r}var rt={mountain:[.92,.82],coast:[1.23,.68],grove:[1.65,1.16],heaven:[1.66,1.18],abyss:[2.12,1.07]};function it(e,t){let n={blade:q(`blade`),guard:q(`guard`),chief:q(`chief`)},r=Object.values(n);e.add(...r);let i=new h,a=new p;return{update(e,o,s,c){for(let e of r)e.count=0;if(!o&&e.unified)for(let r of e.enemies){let o=r.warband;if(!o||r.hidden||r.reserve||r.hp<=0)continue;let l=n[o.role];if(l.count>=9)continue;let[u,d]=rt[e.campaign],f=t?.get(r.uid),p=o.role===`chief`&&!r.frozen?V(o):0,m=o.dodge>0&&o.dodge<.22,h=p===1?.24:p===2?.42:0,g=s||c||r.frozen?0:m?-.28*o.side:o.dodge?.18*o.side:.034*Math.sin(o.age*6+r.uid);if(f)i.position.set(0,u+h*d,0),i.rotation.set(0,0,g);else{let e=Math.min(1,(r.climb??0)*4);i.position.set(r.x,r.y+u+h*d,r.z-.48*e),i.rotation.set(-.59*e,r.heading??Math.atan2(-r.x,-r.z),g-.31*(r.evade??0),`YXZ`)}i.scale.setScalar(d*(m?1.16:1)),i.updateMatrix(),f&&i.matrix.premultiply(f.matrixWorld),l.setMatrixAt(l.count,i.matrix),r.frozen?a.setRGB(.35,1.5,2.4):m?a.setRGB(1.4,3.4,3.6):o.protected||p?a.setRGB(2.6,1.9,.87):a.setRGB(1,1,1),l.setColorAt(l.count++,a)}for(let e of r)e.visible=e.count>0,e.visible&&(e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0)},dispose(){e.remove(...r);for(let e of r)e.dispose(),e.geometry.dispose()}}}var at={mountain:{radius:4.9,height:3.1,start:.53,fan:1.11,hue:0xb33117,tip:0xffcc55},coast:{radius:9.7,height:7.3,start:.21,fan:1.62,hue:51412,tip:0xf4e8a2},grove:{radius:6.4,height:5.7,start:.44,fan:2.55,hue:8312612,tip:0xeb74fa},heaven:{radius:7.3,height:0,start:1.44,fan:1.51,hue:0xf65918,tip:0xffdb5a},abyss:{radius:7.8,height:7.2,start:.14,fan:1.86,hue:0xab1859,tip:0xff882b}};function ot(e){let t=new x({side:2,vertexColors:!0,toneMapped:!1}),n=new i(function(){let e=[],t=[],n=[];[[0,.06,0],[.14,.29,.04],[.31,.19,.055],[.6,.136,.105],[.84,.09,.192],[1,.003,.29]].forEach(([r,i,a],o)=>{for(let n of[-1,-.74,0,.74,1]){let o=Math.abs(n);e.push(i*n,r,a+i*(1-o)*.8),t.push(...o===1?[1.9,2.1,3.4]:o===0?[1.51,1.36,1.35]:[.37,.34,.35])}if(o)for(let e=0;e<4;e++){let t=(o-1)*5+e;n.push(t,t+1,t+5,t+5,t+1,t+6)}});let r=new b;return r.setAttribute(`position`,new a(e,3)),r.setAttribute(`color`,new a(t,3)),r.setIndex(n),r.computeVertexNormals(),r}(),t,48);n.frustumCulled=!1,n.name=`ascendant-crest`,n.instanceMatrix.setUsage(D),n.visible=!1,e.add(n);let r=new h,o=new p,s=new p,c=new p;return{get count(){return n.count},update(e,t,i,a){n.count=0,n.visible=!1;let l=e?.awakening;if(!e||!l||e.hp<=0||e.hidden)return;let{radius:u,height:d,start:f,fan:p,hue:m,tip:h}=at[t],g=a?5:8,_=i?2:l.age,v=l.phase===2,b=l.left>0?1-l.left/te(l.phase):0,x=l.broken?0:Math.min(1,l.flash*1.5),S=i?0:.055*Math.sin(2.3*_)+x*.22,C=e.frozen?0:b*.24;s.setHex(e.frozen?4238589:m),c.setHex(e.frozen?0xdfffff:h);for(let i of[-1,1])for(let a=0;a<(v?3:2);a++)for(let l=0;l<g;l++){let m=l/(g-1),h=v&&a<2?1:y.smoothstep(_-m*.25,0,.68);if(!h)continue;let b=f+p*m+S+a*.084,w=(.5+.25*a+(v?.12:0)+C)*h,T=u*(.44+.1*a+.08*Math.cos(l*Math.PI))*(1+x*.23),E=u*w*(1.08-.26*m)*(l%2?.88:1);r.position.set(e.x+i*T*Math.sin(b),e.y+d+T*Math.cos(b),e.z-u*(.29+.18*a)),r.rotation.set(-.4+.21*a+C,i*(t===`coast`?.66:.27),-i*(b-.38*(1-h)),`ZXY`),r.scale.set(E*(t===`grove`?.88:.52),E,E*.43),r.updateMatrix(),o.copy(s).lerp(c,a===0||l%3==0?.74:.11).multiplyScalar(.83+C*2.8+x*.8),n.setMatrixAt(n.count,r.matrix),n.setColorAt(n.count++,o)}n.visible=n.count>0,n.instanceMatrix.needsUpdate=!0,n.instanceColor&&(n.instanceColor.needsUpdate=!0)},dispose(){n.removeFromParent(),n.geometry.dispose(),t.dispose(),n.dispose()}}}function st(e,t){let n=e/Math.max(1,t);return n<=0?4:n<=.25?3:n<=.5?2:+(n<=.75)}var ct={cannon:0xffae43,fire:0xff5218,storm:0xbf67ff,swords:5570523,frost:7723775,boss:0xff3621},lt=[-1,1],ut=y.smoothstep,J=4671584,Y=6055292,X=0xb06b2d,Z=0xffcf6f,Q=1644328,dt=15,$=10,en=`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float grain(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
             mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }`;function tn(e,t,n){var r;let a=new i(new g,new S({uniforms:{damage:{value:0}},vertexShader:`
   attribute vec2 patina;
   varying vec2 st,wear;
   varying vec3 dye;
   void main(){
    st=uv;wear=patina;
    dye=instanceColor*(.8+.6*normal.y+.18*normal.z+.09*normal.x);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:en+`
   varying vec2 st,wear;
   varying vec3 dye;
   uniform float damage;
   void main(){
    vec2 q=st+wear.y;
    vec2 d=min(st,1.-st);
    float lip=smoothstep(.0,.04,min(d.x,d.y));
    float rough=(grain(q*6.)-.5)*.26+(grain(q*31.)-.5)*.27;
    vec3 rgb=dye*(.74+lip*.26+rough);
    rgb+=.084*vec3(1.,.88,.73)*(smoothstep(.937,.96,st.y)-smoothstep(.968,1.,st.y));
    if(wear.x>.5 && damage>.5){
     // Bifurcating fault across each damaged block with an incandescent seam.
     float x=st.x-.51+.31*(grain(vec2(wear.y,st.y*4.))-.5)+.06*(grain(q*22.)-.5);
     float y=st.y-.57+.24*(grain(q*4.)-.5);
     float vein=min(abs(x),max(-x,abs(y-x*.63)));
     float width=.012+.007*damage;
     float heat=smoothstep(1.,3.,damage);
     rgb*=.78+.22*smoothstep(.0,.13,vein);
     rgb=mix(rgb,vec3(.014,.006,.016),1.-smoothstep(width,width+.009,vein));
     rgb+=vec3(1.,.113,.01)*heat*(.66*exp(-vein*61.)+.25*exp(-vein*6.));
    }
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
   }`}),96),o=new i(new u(1),new x({toneMapped:!1}),228),c=new i(new C,(r=n?.depth,new S({uniforms:{...r,clock:{value:0}},transparent:!0,depthWrite:!1,toneMapped:!1,vertexShader:`
   attribute vec2 pulse;
   varying vec2 st,age;
   varying vec3 flame;
   void main(){
    st=uv;age=pulse;flame=instanceColor;
    vec4 p=modelViewMatrix*instanceMatrix[3];
    p.xy+=vec2(instanceMatrix[0].x,instanceMatrix[1].y)*position.xy;
    gl_Position=projectionMatrix*p;
   }`,fragmentShader:en+`
   varying vec2 st,age;
   varying vec3 flame;
   uniform float clock;
   ${r?`
    uniform sampler2D uDepth;
    uniform vec2 uScreen;
    uniform float uNear,uFar,uHasDepth;
    float eye(float z){return uNear*uFar/max(.0001,uFar-(uFar-uNear)*z);}
   `:``}
   void main(){
    // Base, torn tongues and lifted hot sparks follow the opposing rise
    // and cooling beats in the PixelFX fire/torch study.
    float t=clock*2.7+age.y;
    vec2 p=vec2(st.x*2.-1.,st.y);
    vec2 q=p*vec2(3.,5.)-vec2(0.,t);
    float curl=grain(q*.67)-.5;
    p.x+=p.y*curl*.95;
    float teeth=grain(q*vec2(2.8,1.3))*.23+grain(q*.89)*.33;
    float f=.53+teeth-length(vec2(p.x,p.y*1.17));
    float outer=smoothstep(-.065,.026,f);
    float lava=smoothstep(.04,.45,f);
    vec3 rgb=mix(flame*.25,flame*2.27,lava);
    rgb=mix(rgb,vec3(3.4,2.31,1.24),smoothstep(.48,.72,f));
    float a=outer*age.x*smoothstep(.01,.19,p.y)*(1.-smoothstep(.81,.99,p.y))*(1.-smoothstep(.74,1.,abs(st.x*2.-1.)));
    ${r?`
     if(uHasDepth>.5){
      float back=eye(texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r);
      a*=smoothstep(0.,max(.014,back*.007),back-eye(gl_FragCoord.z));
     }
    `:``}
    gl_FragColor=vec4(rgb,a);
    #include <colorspace_fragment>
   }`})),16),d=new s(new Float32Array(192),2),f=new s(new Float32Array(32),2);a.geometry.setAttribute(`patina`,d.setUsage(D)),c.geometry.setAttribute(`pulse`,f.setUsage(D));let m=[a,o,c];for(let e of m)e.frustumCulled=e.visible=!1,e.name=`fortress`,e.instanceMatrix.setUsage(D),e.setColorAt(0,new p),e.instanceColor.setUsage(D),e.count=0;t.add(a),e.add(o),(n?.root??e).add(c);let v=Array.from({length:$},()=>({age:1,power:0,x:0,y:0,z:0,id:0,kind:`cannon`})),b=new h,w=new p,T=new l,E=new _,H=0,O=0,k=0,A=-1,j=1,M=0,N=0,P,F=1,I=1;function L(e,t,n,r,i,o,s,c=0,l=!1){b.position.set(e,t,n),b.scale.set(r,i,o),b.rotation.set(0,0,c),b.updateMatrix(),a.setMatrixAt(a.count,b.matrix),a.setColorAt(a.count,w.setHex(s)),d.setXY(a.count++,+!!l,Math.abs(e*63.1+t*12.4))}function R(e,t,n,r,i,a){b.position.copy(e),b.scale.set(t,n,1),b.rotation.set(0,0,0),b.updateMatrix(),c.setMatrixAt(c.count,b.matrix),c.setColorAt(c.count,w.setHex(a)),f.setXY(c.count++,r,i)}function z(e,t,n,r,i,a,s,c,l=!1){b.position.set(e,t,n),b.scale.set(r,i,r*.74),b.rotation.set(.33*a,.5*a,a),b.updateMatrix(),l&&b.matrix.premultiply(E),o.setColorAt(o.count,w.setHex(s).multiplyScalar(c)),o.setMatrixAt(o.count++,b.matrix)}function B(e,n,r){let i=e>0,a=k>=1,o=k>=(i?2:3),s=F-.081*I,c=o?k===4?2:1:0,l=-.154+y.clamp(-t.rotation.x*.085,-.045,.058),u=l-.118*c*I,d=s*e,f=l-.708*I;L(d,f-.61,-.06*I,.24*I,1.22,.154*I,J),L(d,f,-.061*I,.262*I,.036*I,.185*I,Q),L(d,f-.028*I,-.064*I,.262*I,.013*I,.18*I,X);for(let t=c;t<6;t++){let n=t===c&&o,i=l-(t+.5)*.118*I,s=n?.054:0;L(d+e*I*(s*.5-t%2*.009),i,-.06*I,(.24-s)*I,.112*I,.154*I,t%2?J:Y,n?.054*e:0,a&&t<4),!r&&t>c&&L(d,i+.053*I,.018*I,.235*I,.009*I,.006*I,Q)}if(o){for(let t=0;t<5;t++)L(d+e*I*(t*.044-.072),u,-.031*I,I*.047,I*(.032+t%3*.031),I*.12,t%2?Q:J,.34*t);if(!n){let t=r?2:3;for(let n=0;n<t;n++){let t=(.31+.077*Math.sin(O*7+2.4*n+e)+n%2*.092)*I;T.set(d+e*I*(n*.062-.104),u+t*.32,.044*I).applyMatrix4(E),R(T,.19*I,t,.86,3*n+e,0xff5412)}for(let t=0;t<(r?4:10);t++){let n=(O*(.82+t%4*.12)+t*.383)%1;z(d+e*I*(.064*Math.cos(4.2*t)-n*n*.128-.074),u+n*I*.42,.079*I,.006*I*(1-n),.014*I*(1-n),e*n,0xffb232,3*(1-n),!0)}}}else{L(d,u+.016*I,-.053*I,.279*I,.049*I,.201*I,Q),L(d,u+.029*I,-.044*I,.282*I,.016*I,.197*I,X),L(d,u+.054*I,-.051*I,.262*I,.034*I,.181*I,Y),L(d,u+.036*I,.056*I,.282*I,.006*I,.008*I,Z);let t=u-.074*I,n=d-e*.059*I;L(n,t,.023*I,.091*I,.091*I,.019*I,X,.785),L(n,t,.035*I,.072*I,.072*I,.013*I,Q,.785),L(n,t,.045*I,.045*I,.045*I,.013*I,a?0xff9539:3792059,.785);for(let e of lt)L(n+e*.072*I,t,.026*I,.011*I,.17*I,.021*I,X)}let p=j;if(p<1&&(M===1||M===4||M===(i?2:3)))for(let t=0;t<(r?6:12);t++){let n=t*2.4+e,r=.024*I*(1-p)*(1+t%4*.38),i=I*(.12*Math.cos(n)+p*.28*Math.sin(n)),a=l+I*(p*(.5+.33*Math.sin(n))-.98*p*p);z(d+i,a,.13*I,r,r*1.7,n+p*6,t%3?Y:Z,.98,!0)}}function V(){for(let e of v)e.age=1;N=0,j=1,O=0}return{get stage(){return k},get bursts(){return N},get masonry(){return a.count},get chips(){return o.count},impact(e,t,n){let r=v[H];H=(H+1)%$,r.age=0,r.power=y.clamp(n,0,1),r.id=e.uid,r.kind=t,r.x=e.x,r.y=e.y+ee(e)*.61,r.z=e.z},update(e,n,r,i,o){for(let e of m)e.count=0,e.visible=!1;if(r||!e.unified||e.state===`victory`||e.state===`menu`||e.state===`preparation`){V(),k=0,A=-1,P=void 0;return}(e.state===`paused`||e.state===`intermission`)&&(n=0),(i||P&&P!==e.campaign)&&V(),k=st(e.hp,e.maxHp),!i&&A>=0&&P===e.campaign&&k>A&&(j=0,M=k),k<A&&(j=1),A=k,P=e.campaign,O+=n,j=Math.min(1,j+n/.7);let s=Math.tan(t.fov*Math.PI/360);F=t.aspect,I=Math.min(1,F*.76,.82/Math.max(.1,s)),a.position.set(0,0,-2.42),a.scale.setScalar(2.42*s),a.material.uniforms.damage.value=k,a.updateMatrix(),E.multiplyMatrices(t.matrixWorld,a.matrix),c.material.uniforms.clock.value=O;for(let e of lt)B(e,i,o);N=0;for(let e of v){if(e.age>=1||(e.age=Math.min(1,e.age+n/(.55+.34*e.power)),e.age>=1)||(N++,o&&N>5))continue;let t=e.age,r=.6+e.power,i=ct[e.kind],a=e.kind===`frost`||e.kind===`swords`;if(t<.54){let n=1-ut(t,.05,.54),o=r*(.53+2.74*ut(t,0,.27));T.set(e.x,e.y+t*1.7,e.z+.41),R(T,o,o*(a?1.61:1.19),n*.86,e.id%16,i)}for(let n=0;n<(o?9:18);n++){let o=e.id*.85+n*2.39996,s=r*(2.34+n%6*.49),c=Math.cos(o)*s,l=Math.sin(o)*s,u=t*(1-.24*t),d=t*(3.04+n%5*.69)-.5*dt*t*t,f=r*(1-t)*(.037+n%3*.021),p=n%4==0;z(e.x+u*c,e.y+d,e.z+u*l,f,f*(p?1.41:a?6.2:3.67),-Math.atan2(c,4-dt*t)+(p?t*7:0),p?Y:n%5?i:Z,p?.82:2.8-2.41*t)}}for(let e of m)e.count&&(e.visible=!0,e.instanceMatrix.needsUpdate=e.instanceColor.needsUpdate=!0);d.needsUpdate=f.needsUpdate=!0},dispose(){V();for(let e of m)e.removeFromParent(),e.geometry.dispose(),e.material.dispose(),e.dispose()}}}export{nt as a,G as c,ae as d,oe as f,e as h,it as i,ie as l,t as m,st as n,et as o,n as p,ot as r,ce as s,tn as t,r as u};