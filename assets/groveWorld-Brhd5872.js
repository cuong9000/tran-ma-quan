import{An as e,Ln as t,N as n,Sn as r,St as i,Tn as a,Xn as o,_n as s,a as _,f,l,o as d,ot as u,pt as p,st as m,ut as h,wt as g}from"./three-core-DOWLEKNo.js";import{c}from"./three-addons-9FnxmrUq.js";import{n as v}from"./balance-D3LWUyxU.js";function y(y,b,x,S,C=!1){x.colorSpace=r,x.wrapS=p;let w=new u(new e(460,48,28),new a({uniforms:{sky:{value:x},front:S},side:1,depthWrite:!1,vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D sky;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(.517+atan(d.x,-d.z)/2.06,.505+asin(clamp(d.y,-1.,1.))*1.24);
    vec3 c=texture2D(sky,uv).rgb;
    if(front.x>0.){
     // Shift the moonlit canopy to indigo, but leave the poison tell green.
     float moon=length((uv-vec2(.679,.727))*vec2(1.6,1.));
     vec3 night=vec3(c.b*.45+c.r,c.g*.26,c.b*.91+c.g*.27);
     c=mix(c,night,.42*front.x+.51*front.y);
     float ray=smoothstep(.055,.42,c.b)*(1.-smoothstep(.10,.44,moon));
     c=mix(c,vec3(c.b*1.16,c.g*.43,c.b*.41),front.z*ray);
     c+=vec3(.28,.027,.059)*front.z*(1.-smoothstep(.07,.21,moon));
    }
    gl_FragColor=vec4(mix(c,vec3(.004,.025,.04),smoothstep(.9,1.,uv.y)),0.);
    #include <colorspace_fragment>
   }`}));w.position.y=7,w.renderOrder=-100,y.add(w);let T={value:0},E={value:0},D=new u(new i(240,240).rotateX(-Math.PI/2),new a({uniforms:{grain:{value:b},t:T,poison:E,front:S},vertexShader:`varying vec2 p;
    void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D grain; uniform float t,poison; uniform vec4 front; varying vec2 p;
    float n(vec2 uv){return texture2D(grain,uv).r;}
    void main(){
     float d=length(p);
     float root=n(p*.0028),fine=n(p*.09),dust=n(p*.25),moss=n(p*.014+root*.005);
     float edge=smoothstep(2.,12.,abs(p.x+sin(p.y*.23)*1.55)+root*6.+p.y*.146);
     vec3 c=mix(vec3(.058,.116,.136),vec3(.004,.082,.051),edge);
     c*=.12+.56*fine+.28*dust+.7*moss;
     c+=vec3(.008,.086,.046)*smoothstep(.58,.82,moss)*edge;
     float stream=(1.-smoothstep(.05,.13,abs(root+.04*fine-.43)))*(1.-edge);
     c=mix(c,vec3(.013,.204,.21)*(.45+n(p*vec2(.012,.048)+vec2(0.,.0009*t))),stream*.58);
     float fog=n(p*.004+vec2(.001*t,0.))*.66+.34*n(p*.0016+vec2(0.,t*.0006));
     c+=mix(vec3(.03,.24,.196),vec3(.24,.43,.027),poison)*smoothstep(.41,.81,fog)*.53;
     c=mix(c,vec3(.02,.49,.46),smoothstep(34.,102.,d));
     c=mix(c,vec3(c.b*.57,c.g*.31,c.b*.88),(.39*front.x+.48*front.y)*(1.-poison));
     c+=vec3(.16,.015,.05)*front.z*stream*(1.-poison)*fog;
     // Moon reflected through broken pools and patches of water lilies.
     float ribbon=abs(p.x+.36*p.y+1.4*(root-.5));
     float wrinkle=n(p*vec2(.006,.054)+vec2(0.,t*.002));
     float fleck=smoothstep(.49,.86,wrinkle+.18*(dust-.5));
     float pool=exp(-ribbon*.29)*(.39+.61*stream)*(1.-smoothstep(23.,61.,d));
     c*=.69+.29*root+.11*fine;
     c+=mix(vec3(.24,.71,.61),vec3(.4,.62,.13),poison)*pool*(.11+.89*fleck);
     float mossEdge=abs(root+.22*fine+.046*dust-.7);
     c+=vec3(.029,.18,.112)*(1.-smoothstep(.002,.026,mossEdge))*moss*edge;
     gl_FragColor=vec4(c,1.-smoothstep(64.,101.,d));
     #include <colorspace_fragment>
    }`,transparent:!0}));D.position.y=1,D.renderOrder=-10,y.add(D);let O=844,k=()=>(O=Math.imul(O,1664525)+0x3c6ef35f>>>0)/4294967296,A=new h({vertexColors:!0});A.onBeforeCompile=e=>{e.uniforms.grain={value:b},e.vertexShader=`varying vec3 tree;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
tree=position;`),e.fragmentShader=`varying vec3 tree;uniform sampler2D grain;
`+e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
   vec2 p=vec2(tree.x+.63*tree.z,tree.y);
   float moss=texture2D(grain,p*.007).r;
   p.x+=sin(tree.y*.67)*.5+moss*.52;
   float stripe=texture2D(grain,p*vec2(.035,.003)).r;
   float grainy=texture2D(grain,p*.091).r;
   diffuseColor.rgb*=.18+stripe*stripe*1.21+grainy*.61;
   diffuseColor.rgb+=vec3(.012,.096,.046)*smoothstep(.54,.88,moss*grainy+stripe*.26);
   `)};let j=new Map;function M(n){let r=j.get(n);return r||(O=844,r=function(n){let r=[[],[]];function i(e,t,n=!1){let i=new f(t),a=new Float32Array(e.attributes.position.count*3);for(let e=0;e<a.length;e+=3)i.toArray(a,e);e.setAttribute(`color`,new _(a,3)),r[Number(n)].push(e)}let a=(t,r,a,o,s,_,f,l=!1,d=0)=>i(new e(1,n?5:7,n?o>.7?3:2:4).scale(o,s,_).rotateZ(d).translate(t,r,a),f,l),s=(e,r,a)=>i(new t(new l(e.map(e=>new o(...e))),n?7:10,r,n?4:6),a);for(let e of[-1,1]){for(let t=0;t<9;t++){let n=-13-6.2*t-k()*2,r=e*(10-n*.42+k()*2),i=2.2+k()*2,o=t%2?2171450:1321010;s([[r,0,n],[r+e*2,6,n],[r,14,n-2],[r-e*7,25,n-4]],i,o);for(let t=0;t<5;t++){let a=r+k()*i*2-i,_=n+k()*i*2-i;s([[a-e*(3+k()*3),.58,_+k()*5],[a-e*2,2,_+1],[a+e*1.5,7,_],[a,14,_-2]],.28+k()*.6,t%2?2701120:o)}for(let o=0;o<4;o++){let _=r-e*(k()*4+i),f=7+k()*9;if(s([[_+e*4,22,n],[_,17,n],[_-.49,f+2,n+.5],[_+.3,f,n]],.06,3166520),o===0||t<3)for(let e=0;e<9;e++){let t=e%2?1:-1;a(_+.28-e*.081+t*.105,f+e*.21,n+e*.05,.081,.29,.06,e%3?6470525:3237973,!1,t*.51)}}for(let t=0;t<6;t++){let o=r-e*(i+k()*.49),s=2.1+t*.52+k()*.5,_=.34+k()*.67;a(o,s,n+i*.76,_,_*.11,_*.79,0xff78d2,!0),a(o,s+_*.097,n+i*.76,_*.962,_*.22,_*.79,9643617)}}for(let t=0;t<73;t++){let n=-8-k()*49,r=e*(4.9-n*.49+k()*4),i=k()**2*1.7;a(r,1,n,1.6,i+.25,1.3,t%2?1389632:1337427);for(let e=0;e<3;e++)a(r-.6+k()*1.2,1+i,n,.17,.38+k()*.63,.14,e===0?4697956:1143912,!1,k()*2-1);if(!(t%3))for(let t=0;t<3;t++){let t=r-e*(1.35+k()),i=.24+k()*.56,o=n+k();a(t,1+i*.43,o,.06,i*.7,.06,0xdbc9ed),a(t,1+i,o,i*.63,i*.13,i*.61,0xffaddd,!0),a(t,1+i*1.09,o,i*.59,i*.25,i*.59,0xd82096)}}}for(let e=0;e<400;e++){let t=-6-k()*44;a((k()-.5)*(16-t),1.009,t,.04+k()*.16,.034,.11,e%4==0?0xbc4282:3108955,!1,.1)}return r.map(e=>{let t=c(e);return e.forEach(e=>e.dispose()),t})}(n),j.set(n,r)),r}let N=M(C).map((e,t)=>{let n=new u(e,t?new m({vertexColors:!0}):A);return y.add(n),n}),P=new d,F=Array.from({length:520},()=>[(k()-.5)*54,1+k()**2*14,-6-k()*47]);P.setAttribute(`position`,new n(F.flat(),3)),y.add(new g(P,new a({uniforms:{t:T},transparent:!0,depthWrite:!1,blending:2,vertexShader:`uniform float t;varying float a;
   void main(){
    vec3 p=position;
    a=.6+.4*sin(p.x+t*1.45+p.z);
    p.xy+=vec2(sin(p.y+t*.53),sin(p.z+t*.78)*.42);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp(158.*a/gl_Position.w,1.,12.);
   }`,fragmentShader:`varying float a;void main(){
    gl_FragColor=vec4(.72,1.,.24,a*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));
   }`})));let I=new a({uniforms:{grain:{value:b},t:T,poison:E,front:S},transparent:!0,depthWrite:!1,vertexShader:`varying vec2 p;void main(){
    p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`uniform sampler2D grain;uniform float t,poison;uniform vec4 front;varying vec2 p;
   void main(){
    float f=texture2D(grain,p*vec2(.058,.018)+vec2(t*.0016,0.)).r;
    float v=texture2D(grain,p*.03+vec2(-t*.0008,t*.00035)).r;
    float a=smoothstep(.29,.85,.65*f+.35*v)*smoothstep(0.,.19,p.y)*(1.-smoothstep(.12,.84,p.y));
    vec3 veil=mix(vec3(.12,.86,.83),vec3(.51,.23,.93),.37*front.x+.63*front.y);
    veil=mix(veil,vec3(.93,.19,.46),front.z*f);
    gl_FragColor=vec4(mix(veil,vec3(.68,.93,.16),poison),a*(.26+poison*.31));
   }`});for(let e of[-14,-26,-43,-58]){let t=new u(new i(72,6),I);t.position.set(0,4,e),y.add(t)}let L=[],R=new s(0,2.8,64).rotateX(-Math.PI/2),z=new a({uniforms:{t:T},transparent:!0,depthWrite:!1,side:2,vertexShader:`varying vec2 p;void main(){
    p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`uniform float t;varying vec2 p;
   void main(){
    float r=length(p),s=atan(p.y,p.x)+t*.42;
    float ring=min(abs(r-2.25),abs(r-1.52));
    float petal=abs(r-1.92-.29*cos(12.*s));
    float a=1.-smoothstep(.015,.075,min(ring,petal));
    gl_FragColor=vec4(mix(vec3(.54,.03,.98),vec3(1.,.8,1.),a),max(a,.79*(1.-smoothstep(1.,2.8,r))));
   }`});return(e,t,n,r,i=!1)=>{let a=M(i);N[0].geometry=a[0],N[1].geometry=a[1],T.value=r?0:e,E.value=Number(n);let o=0;for(let e of t)if(e.id===`shade`&&e.hidden&&!e.arrival){if(o===L.length){let e=new u(R,z);y.add(e),L.push(e)}let t=L[o++];t.visible=!0,t.position.set(e.x,1.08,e.z),t.scale.setScalar(r?1:.77+.3*e.age/v.grove.ambushDelay)}for(;o<L.length;o++)L[o].visible=!1}}export{y as buildGrove};