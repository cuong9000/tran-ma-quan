import{G as e,N as t,O as n,Tn as r,W as i,ot as a}from"./three-core-DOWLEKNo.js";import{f}from"./campaigns-DzLMcLY6.js";var s=.05,c=e=>Math.max(0,Math.min(1,(34+e)*s)),l=19.5,u=[.406,1.075,.32],d=[.23,1.71,.535],o=.72;function p(e){return e.beach&&e.id===`archer`&&e.critical&&e.stop!==void 0&&e.z===-e.stop}function m(e){return _((1.2-e)/.38)*_((e-.25)/.31)}function h(e){return _((e-o)/.085)}var g=[[.16,1.19,1.61,.124],[-.71,1.61,2.31,.084],[.88,.78,1.84,.063]];function _(e){return(e=Math.min(1,Math.max(0,e)))*e*(3-2*e)}function v(e,t,n,r){let i=0;for(let r=0;r<g.length;r++){let a=g[r];i+=a[3]*Math.sin(a[0]*e+a[1]*t-a[2]*n)}return i*_((-t-34)/6)*(1-_((-t-85)/60))*(1+.43*r)}var y={bow:5,run:3,deck:2.45,wade:.35,file:.65,interval:.7},b=37+y.run;function x(e){if(e.frozen||!e.age||e.reserve)return 0;if(e.landing)return e.landing.phase===`withdraw`?-1:+(e.landing.phase===`approach`);let t=e.heading===void 0?e.id===`light_warship`?23:16:49;return+(e.z<-t)}function S(s){let c=new e;c.setIndex([0,1,2,0,2,3]),c.setAttribute(`position`,new t([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));let l=new i(new Float32Array(3360),3).setUsage(n),u=new i(new Float32Array(4480),4).setUsage(n);c.setAttribute(`origin`,l);let d=[l,u];c.setAttribute(`shape`,u);let o=new r({transparent:!0,depthWrite:!1,vertexShader:`
   attribute vec3 origin;
   attribute vec4 shape;
   varying vec2 tex;
   varying vec4 style;
   void main(){
    style=shape;tex=position.xy*2.;
    vec4 center=modelViewMatrix*vec4(origin,1.);
    center.xy+=position.xy*shape.xy;
    gl_Position=projectionMatrix*center;
   }`,fragmentShader:`
   varying vec2 tex;
   varying vec4 style;
   float hash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.107,.133,.117));
    a+=dot(a,a.yzx+31.32);
    return fract((a.x+a.y)*a.z);
   }
   float cloud(vec2 p){
    vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),
     mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
   }
   void main(){
    float n=cloud(tex*3.)*.63+cloud(tex*12.)*.37;
    float mask=1.-smoothstep(.02,1.,dot(tex,tex));
    float foam=smoothstep(.22,.72,n)*mask;
    vec3 tint=style.w<0.?mix(vec3(1.,.09,.005),vec3(1.,.86,.18),n):mix(vec3(1.,.78,.57),vec3(.85,.96,1.),style.w);
    gl_FragColor=vec4(tint,.98*style.z*foam);
   }`}),p=new a(c,o);p.name=`spindrift`,p.visible=!1,p.frustumCulled=!1,p.renderOrder=2,s.add(p);function m(e,t,n,r,i,a,f=1){let s=c.instanceCount;s>=1120||(l.setXYZ(s,e,t,n),u.setXYZW(s,r,i,a,f),c.instanceCount++)}return(e,t,n=!1)=>{if(c.instanceCount=0,p.visible=!1,!t){for(let t of e)if(!(t.hidden||t.frozen||!t.age)){if(t.id===`sky_blade`)for(let e=0;e<15;e++){let n=e/15;m(t.x+t.track*.3*n,t.y+1.3+n*2.8,t.z-n*3.6,.56,.91,.76*(1-n),1)}else if(t.id!==`naval_shell`){if(t.launch)for(let e=0;e<36;e++){let n=e/36,r=t.z-n*6,i=2.8*(1-n)+.52;m(t.x-n*1.6+.42*Math.sin(e*5+t.age*18),t.y+n*(t.age*4-5),r,i,i,.94*(1-n),-1)}else if(t.id===`vanguard`||t.id===`bull_demon`||t.id===`catapult`){if(t.z>=-(t.stop??12))continue;let e=t.id===`vanguard`?1:2.4,n=(t.age*.91+t.uid*.618)%1,r=e*(1.5+n*3);m(t.x+Math.sin(t.uid)*n,t.y+n*e,t.z-1-n,r,r*.59,.51*(1-n),0)}else if(t.beach&&t.z>=-37.6&&t.z<-(t.stop??12)&&!t.blocked){if(t.plunge&&t.plunge.landed===void 0)continue;let e=t.z<-32,r=t.id===`cavalry`,i=t.age*(e?2.42:1.75)*(r?1.39:1)+t.uid*.36,a=t.heading??0,f=Math.sin(a),s=Math.cos(a),c=e?n?6:13:n?2:3;for(let n=0;n<c;n++){let a=(i+n*.38)%1,c=(n%2?-1:1)*((r?.35:.17)+a*(.51+.21*Math.cos(n*7))),l=a*(r?2.36:1.35),u=(e?.11+a*.46:.42+a*1.28)*(r?1.35:1),d=e?.06+(r?3.35:1.95)*a*(1-a)*(.65+.33*Math.sin(n*2)):t.y+.045+a*.34;m(t.x+c*s-l*f,d,t.z-l*s-c*f,u,u*(e?1.44:.69),(e?.94:.39)*(1-a),+!!e)}}else if(t.id===`cavalry`&&t.z<-12&&!t.beach){let e=t.age*1.54+Math.max(0,t.age-8.25)*.66;for(let n=0;n<24;n++){let r=(e*.47+n*.171)%1,i=(n%2==0?-1:1)*(.26+r*(.6+.46*Math.cos(n*31))),a=r*3.9,f=.42+r*2.45;m(t.x+i-.4*a,t.y+.12+r*(.73+.45*Math.sin(52*n)),t.z-a+.6,f,f*.8,.69*(1-r),0)}}else if(t.id===`light_warship`||t.id===`transport_ship`){let e=f(t),r=Math.sin(e),i=Math.cos(e),a=x(t);if(t.reserve||!a&&!t.landing)continue;let s=a?1:.38,c=a?t.heading===void 0?140:74:16;for(let e=0;e<(n?c/2:c);e++){let n=(t.age*(.91+.15*Math.cos(e*29))+e*.618)%1,f=e%2?1:-1,c=Math.sin(e*45.1),l=(a||1)*(5.7-6*n+c*.85),u=f*(.33+3.6*n+.6*Math.sin(e*48)*n),d=s*(4*n*(1-n)*(.64+.52*Math.sin(e*11))),o=(e<95?1.03:.16)*(.6+.35*c);m(t.x+r*l+i*u,d,t.z+i*l-r*u,o,o*1.42,Math.sin(Math.PI*n)*(a?1:.28))}}}}if(c.instanceCount){p.visible=!0;for(let e of d)e.clearUpdateRanges(),e.addUpdateRange(0,c.instanceCount*e.itemSize),e.needsUpdate=!0}}}}export{l as a,u as c,b as d,c as f,v as h,o as i,h as l,g as m,S as n,d as o,s as p,p as r,m as s,x as t,y as u};