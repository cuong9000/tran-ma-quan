import{Ct as e,M as t,Yn as n,_ as r,at as i,ft as a,kn as o,o as s,wn as p,xn as l,xt as u}from"./three-core-Ce2ipIG_.js";import{c,d,f,n as m,r as h,t as g}from"./meshForge-CjZ3C2iF.js";function _(_,v,y,b){let x={value:0};v.colorSpace=l,v.wrapS=a;let S=new i(new o(470,48,28),new p({uniforms:{sky:{value:v},grain:{value:y},front:b},side:1,depthWrite:!1,vertexShader:`varying vec3 dir;void main(){
    dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`uniform sampler2D sky,grain;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(.5+atan(d.x,-d.z)/2.03,.407+asin(clamp(d.y,-1.,1.))*1.31);
    vec3 c=texture2D(sky,uv).rgb;
    if(front.x>0.){
     vec2 p=(uv-vec2(.71,.718))*vec2(2.36,1.);
     float r=length(p),heat=.34*front.x+.42*front.y+.24*front.z;
     // Noise stretched along the rays of the eclipse corona. Preserve the
     // dark core and the keep's roofline at the far end of the causeway.
     float n=texture2D(grain,.09*p/max(.045,r)+vec2(.0018*front.w,-.041*r)).r;
     float flare=smoothstep(.086,.116,r)*(1.-smoothstep(.119,.234+.13*n,r));
     vec3 night=vec3(c.r*.68+c.b*.17,c.g*.47,c.b*.86+c.r*.39);
     c=mix(c,night,heat*smoothstep(.28,.51,uv.y));
     c+=mix(vec3(.52,.036,.32),vec3(1.16,.47,.023),front.z)*heat*flare*(.12+n*n);
     c+=vec3(.38,.026,.04)*front.z*(1.-smoothstep(.002,.131,length(uv-vec2(.5,.34))));
    }
    c=mix(c,vec3(.021,.005,.038),smoothstep(.85,1.,uv.y));
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
   }`}));S.position.y=7,S.renderOrder=-100;let C=function(){let e=new g,t=1591,n=()=>(t=Math.imul(t,1664525)+0x3c6ef35f>>>0)/4294967296;for(let t of[-1,1]){for(let r=0;r<94;r++){let i=8+n()*86,a=t*(6.6+.54*i+n()*9),o=n()*2.65+.52,s=1+n()**2*10;e.rod([a,-2,-i],[a-t*.76,s,-i-1],o,n()>.55?3414315:2499123,o*.85,6),e.rod([a-t*.76,s,-i-1],[a-t*.31,s+o,-i-1],o*.85,4404038,.62*o,6),r%3==0&&e.rod([a-t*o,1,-i],[a-t*(o*.82+.73),s,-i-1],.084,c,.009,5)}for(let r=0;r<9;r++){let i=14+r*8.8,a=t*(5.7+.52*i),o=-i,s=r%3==1?11.2:4.8;e.rod([a,.4,o],[a,s,o],1.38,2300722,.72,8);for(let t of[1.3,1.9,s-.84,s])e.rod([a,t,o],[a,t+.24,o],1.29,h,1.46,8),e.rod([a,t+.24,o],[a,t+.31,o],1.45,d,1.45,8);e.rod([a,s+.26,o],[a,s+1,o],.82,f,1.58,8),e.rod([a,s+1,o],[a,s+1.16,o],1.54,c,1.54,8);for(let t=-1;t<=1;t++)e.rod([a+t*.76,s+1,o],[a+t*1.07,s+3.21-n(),o-.31],.397,c,.008,5),e.rod([a+t*.76,s+1,o+.25],[a+t*.83,s+2.3,o+.14],.267,0xffca4c,.01,5);if(r%3==1){e.rod([a,1,o-1.77],[a,18,o-1.77],.13,d),e.rod([a,17.6,o-1.77],[a,19.6,o-1.77],.38,d,0,5),e.rod([a-t*3.31,16.83,o-1.77],[a,16.83,o-1.77],.077,d),e.box([a-t*1.66,13.37,o-1.77],[2.7,6.66,.1],8063001);for(let n=-2;n<=2;n++){let r=a-t*1.66+n*.54;e.rod([r,10.06,o-1.77],[r,9.32-.38*Math.cos(n),o-1.77],.32,7604506,0,4),e.box([r,10.39,o-1.68],[.55,.078,.04],d)}for(let n of[-1,1])e.box([a-t*1.66+n*1.24,13.37,o-1.69],[.074,6.66,.09],d);e.box([a-t*1.66,13.51,o-1.63],[1.6,1.6,.11],h,0,Math.PI/4),e.box([a-t*1.66,13.51,o-1.52],[1.28,1.28,.08],m,0,Math.PI/4),e.box([a-t*1.66,13.51,o-1.44],[.73,.73,.08],d,0,Math.PI/4);for(let n of[-1,1])e.box([a-t*1.66,13.51+n*1.68,o-1.62],[.38,.38,.08],d,0,Math.PI/4),e.box([a-t*1.66,13.51+n*2.21,o-1.62],[.056,1.13,.08],h)}}for(let r=0;r<230;r++){let i=n()*75+8,a=t*(i*.23+n()*22),o=.095+.34*n();e.rod([a,1,-i],[a-.05,1+n()*.3,-i],o,r%4?f:2103074,o*.67,5)}}return e.finish(`abyss-causeway`)}(),w=C.getObjectByName(`body`);w.material=w.material.clone(),w.material.onBeforeCompile=e=>{e.uniforms.grain={value:y},e.vertexShader=`varying vec3 basalt;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
basalt=position;`),e.fragmentShader=`varying vec3 basalt;uniform sampler2D grain;
`+e.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
   vec2 p=vec2(basalt.x+basalt.z*.76,basalt.y);
   float ridge=texture2D(grain,p*vec2(.022,.004)).r;
   float cracks=texture2D(grain,p*.009+.012*ridge).r;
   float dust=texture2D(grain,p*.13).r;
   diffuseColor.rgb*=.24+ridge*.37+cracks*.55+dust*.37;
   float heat=(1.-smoothstep(.01,.053,abs(cracks-.57)))*(1.-smoothstep(1.,6.,basalt.y));
   totalEmissiveRadiance+=vec3(.52,.064,.025)*heat;
   `)};let T=C.getObjectByName(`energy`);T.material=T.material.clone(),T.material.onBeforeCompile=e=>{e.uniforms.t=x,e.vertexShader=`uniform float t;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
    float height=position.y-(position.y<10.?5.84:12.24);
    float phase=t*5.+position.z*.65+position.x;
    float flicker=sin(phase)+.4*sin(phase*2.7);
    float tip=smoothstep(.28,1.42,height);
    transformed.x+=.28*tip*flicker;
    transformed.y+=.34*tip*sin(phase*2.);
   `)},_.add(S,C);let E=new i(new u(226,212).rotateX(-Math.PI/2),new p({uniforms:{grain:{value:y},t:x,front:b},transparent:!0,vertexShader:`varying vec2 p;void main(){
    p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`uniform sampler2D grain;uniform float t;uniform vec4 front;varying vec2 p;
   float n(vec2 q){return texture2D(grain,q).r;}
   void main(){
    float nearEdge=abs(p.x)+p.y*.42;
    float distance=length(p);
    float weather=n(p*.0024),stone=n(p*.042),ash=n(p*.131);
    vec2 q=p/vec2(3.4,2.6)+.016*stone;
    q.x+=.5*mod(floor(q.y),2.);
    vec2 joints=abs(fract(q)-.5);
    float bevel=smoothstep(.466,.494,max(joints.x,joints.y));
    float rock=n(floor(q)*.004);
    float outer=smoothstep(.3,5.,nearEdge+weather*2.);
    vec3 floorColor=mix(vec3(.156,.111,.126),vec3(.054,.021,.052),outer);
    floorColor*=.21+ash*.34+rock*.25+weather*.27+stone*.47;
    floorColor*=1.-bevel*.62;
    float ridge=abs(n(p*.0046+vec2(weather*.005))+.031*ash+.052*stone-.532);
    float stream=abs(nearEdge-2.93-1.63*weather-.34*stone);
    float edge=min(stream*.112,ridge);
    float glow=(1.-smoothstep(.007,.03,edge))*outer;
    float heat=1.-smoothstep(.016,.192,edge);
    float wave=.77+.27*sin(2.1*t+weather*4.+p.y*.33);
    floorColor+=vec3(1.64,.182,.009)*glow*wave+vec3(.35,.036,.003)*heat*outer;
    floorColor+=vec3(.17,.046,.011)*smoothstep(.61,.84,weather)*(.42+stone);
    // The lava advances from the broken outer stones into the central joints.
    float breach=smoothstep(-.2,4.,nearEdge+4.4*front.x+4.*front.y+10.*front.z);
    float seam=bevel*smoothstep(.13,.83,heat+weather*.54);
    floorColor+=vec3(1.06,.085,.026)*front.x*breach*(1.-outer)*wave*((1.-smoothstep(.002,.018,ridge))+.73*seam+heat*.12);
    floorColor+=vec3(.57,.16,.027)*front.z*glow;
    // Red grazing light rakes the raised joints on the route to the gate.
    float lip=smoothstep(.40,.461,joints.y)*(1.-bevel)*step(.5,fract(q.y));
    float obsidian=abs(rock-.53)*1.42+.34*weather;
    float path=(1.-outer)*(1.-smoothstep(26.,70.,distance));
    floorColor*=1.-.34*path;
    floorColor+=vec3(.26,.045,.009)*(lip+heat*.33)*path*(obsidian+.2);
    float mirrored=exp(-abs(p.x+.52*p.y+1.4*stone)*.23);
    floorColor+=vec3(.78,.116,.008)*mirrored*path*(.04+smoothstep(.62,.95,ash+.3*obsidian))*(1.-bevel);
    floorColor=mix(floorColor,vec3(.17,.057,.083),smoothstep(41.,94.,distance));
    gl_FragColor=vec4(floorColor,1.-smoothstep(84.,103.,distance));
    #include <colorspace_fragment>
   }`}));E.position.y=1,E.renderOrder=-10,_.add(E);let D=new s,O=Array.from({length:620},(e,t)=>[Math.sin(t*484.21)*36,1.01+t*1.345%16,-6-t*1.78%54]);D.setAttribute(`position`,new t(O.flat(),3)),_.add(new e(D,new p({uniforms:{t:x,front:b},transparent:!0,depthWrite:!1,blending:2,vertexShader:`uniform float t;uniform vec4 front;varying float a;void main(){
   vec3 p=position;
   p.y=1.+mod(p.y+t*(1.3+.45*cos(p.x)),16.);
   p.x+=cos(p.y+p.z+t*.79)*.36;
   a=(.77+.23*sin(t*4.6+p.z))*(1.-smoothstep(5.,17.,p.y));
   a*=1.+.53*front.y+.43*front.z;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(156.*a/gl_Position.w,1.,7.);
  }`,fragmentShader:`varying float a;void main(){
   vec2 d=gl_PointCoord-.5;
   gl_FragColor=vec4(1.,.41,.051,a*(1.-smoothstep(.16,.51,length(d*vec2(1.6,1.)))));
  }`})));let k=new p({uniforms:{t:x},transparent:!0,depthWrite:!1,blending:2,vertexShader:`varying float v;void main(){
    v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`uniform float t;varying float v;void main(){
    float a=pow(.5+.5*cos(v*31.+t*6.),6.);
    gl_FragColor=vec4(.59+.34*a,.077+.33*a,1.,.68+.32*a);
   }`}),A=new r(.073,.073,1,6).rotateX(Math.PI/2),j=[new i(A,k),new i(A,k)];_.add(...j);let M=new n,N=new n;return(e,t,n)=>{x.value=n?0:e;let r=t.find(e=>e.def.isBoss)??t.find(e=>e.miniBoss),i=0;for(let e of t){if(e.id!==`abyss_ward`||i>=j.length)continue;let t=j[i++];M.set(e.x,e.y,e.z),r?N.set(r.x,r.y+(r.id===`demon_emperor`?7.1:5.64),r.z+3.31):N.set(e.track*4,1.12,-35),t.visible=!0,t.position.lerpVectors(M,N,.5),t.lookAt(N),t.scale.z=M.distanceTo(N)}for(;i<j.length;i++)j[i].visible=!1}}export{_ as buildAbyss};