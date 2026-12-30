import * as T from 'three'

// The relief and weather share display-space colours. All motion is evaluated
// from the atlas clock, so pausing or switching quality never reseeds a layer.
const common = `
 uniform int region;
 uniform float clock, focus, flash;
 varying vec2 coord;
 varying float opacity, tint;
`

const vertex = common + `
 attribute vec4 seed;
 const float tau = 6.2831853;
 void main(){
   float phase = tau*seed.x;
   vec2 radial = vec2(cos(phase),sin(phase));
   vec3 p = vec3(0.);
   vec2 size;
   float angle = 0.;
   coord = position.xy;
   tint = seed.w;
   opacity = 1.;
   #ifdef HAZE
     // Successive puffs orbit the slope at different speeds and heights.
     float a = phase + clock*(region==2 ? .24 : .07)*(.7+seed.y*.6);
     p.xz = vec2(cos(a),sin(a))*(2.15+1.4*seed.y);
     p.y = .32+seed.z*.8+.23*sin(clock*.52+phase*3.);
     size = vec2(1.35+seed.w, .38+.36*seed.y);
     opacity = .39;
     if (region==1){
       p.y *= .6;
       opacity = .26+.52*flash;
     } else if (region==2){
       p.y += .24*sin(3.*a);
       angle = .18*cos(3.*a);
       opacity = .63;
     } else if (region==3){
       size.y *= 1.52;
       opacity = .84;
     } else if (region==4){
       float rise = fract(seed.z+clock*(.12+.04*seed.y));
       p.xz = vec2(sign(radial.x)*(1.55+seed.y)+rise*.84,-1.42+radial.y);
       p.y = .4+rise*4.5;
       size = vec2(.66+rise, .62+rise*.62);
       opacity = .76*sin(rise*tau*.5);
       tint = rise;
     }
     if (p.z>0.) opacity *= .54+.46*smoothstep(.9,2.6,abs(p.x));
     opacity *= .52+.48*focus;
   #else
     float gust = clock*(1.+seed.w)+phase;
     float drift = fract(seed.z+clock*(.13+.094*seed.w));
     p.xz = radial*(1.45+seed.y*3.05);
     p.y = 4.75-4.8*drift;
     size = vec2(.087+.057*seed.w);
     if (region==0 || region==3){
       p.x += (drift-.5)*2.+.3*sin(gust*1.6);
       p.y += .23*cos(gust*1.3);
       size.x *= .34+.66*abs(cos(gust*1.45));
       angle = phase+clock*1.6;
       if(region==3) size *= .78;
     } else if(region==1){
       drift = fract(seed.z+clock*(1.58+.61*seed.w));
       p.xz = radial*sqrt(seed.y)*4.8;
       p.x += (drift-.5)*1.55;
       p.y = 5.5-6.*drift;
       size = vec2(.014+.009*seed.w,.12+.16*seed.w);
       angle = .31;
       opacity = .62+.35*flash;
     } else if(region==2){
       p.xz += vec2(sin(gust*.71),cos(gust*.69))*.46;
       p.y = .54+seed.z*2.48+.37*sin(gust);
       opacity = .68+.32*sin(2.6*clock+phase);
     } else {
       p.x += .46*sin(gust)+drift*.51;
       p.y = drift*4.83;
       angle = .29*cos(gust);
       size.x *= .55;
     }
     if(region!=2) opacity *= smoothstep(0.,.16,min(drift,1.-drift));
     opacity *= .34+.66*focus;
   #endif
   vec4 view = modelViewMatrix*vec4(p,1.);
   float c=cos(angle),s=sin(angle);
   view.xy += mat2(c,s,-s,c)*(coord*size);
   gl_Position = projectionMatrix*view;
 }
`

const mist = common + `
 float hash(vec2 p){
   vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973));
   a += dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
              mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
 }
 void main(){
   vec2 uv = coord*vec2(2.9,1.6)+tint*31.-vec2(clock*.32,clock*.07);
   float field = .61*noise(uv)+.27*noise(uv*2.2+clock*.18)+.12*noise(uv*5.);
   float r2=dot(coord,coord);
   float alpha = smoothstep(.06,.97,field+.43-r2)*(1.-smoothstep(.72,1.,r2));
   vec3 col = mix(vec3(.64,.81,.91),vec3(1.,.98,.91),field);
   if(region==1) col = mix(vec3(.48,.69,.81),vec3(.88,.97,1.),flash);
   if(region==2) col = mix(vec3(.02,.25,.30),vec3(.47,1.,.51),field);
   if(region==3) col = mix(vec3(.73,.86,1.),vec3(1.,.99,.89),field+coord.y*.18);
   if(region==4) col = mix(vec3(.98,.29,.04),vec3(.18,.13,.22),smoothstep(.0,.36,tint));
   gl_FragColor = vec4(col,alpha*opacity);
 }
`

const particles = common + `
 void main(){
   float r=length(coord), alpha;
   vec3 col;
   if(region==0){
     // Five lobes, a stem and a bright folded midrib.
     float a=abs(atan(coord.x,coord.y+.0001));
     float edge=(.64+.27*cos(a*6.))*(1.-smoothstep(1.85,2.62,a));
     float stem=(1.-smoothstep(.025,.084,abs(coord.x)))*step(-.92,coord.y)*step(coord.y,.0);
     alpha=max(stem,1.-smoothstep(edge-.085,edge+.045,r));
     col=mix(vec3(.93,.15,.035),vec3(1.,.83,.15),tint*.85+.15*step(0.,coord.x));
     col+=.21*(1.-smoothstep(.0,.1,abs(coord.x)));
   } else if(region==1){
     alpha=(1.-abs(coord.x))*(1.-coord.y*coord.y);
     col=vec3(.74,.92,1.);
   } else {
     float glow=exp(-4.8*r*r);
     alpha=.52*glow+1.-smoothstep(.1,.33,r);
     if(region==2) col=mix(vec3(.34,1.,.57),vec3(1.,1.,.45),tint);
     else if(region==3){
       col=mix(vec3(.87,.98,1.),vec3(1.,.86,.73),tint);
       alpha+=.64*max(0.,1.-min(abs(coord.x),abs(coord.y))*10.)*(1.-r);
     } else {
       col=mix(vec3(1.,.23,.02),vec3(1.,.86,.28),glow);
       if(tint<.24) col=vec3(.16,.12,.13);
     }
   }
   gl_FragColor=vec4(col,clamp(alpha,0.,1.)*opacity);
 }
`

function lightning(flash:{value:number}){
 const material=new T.ShaderMaterial({
  uniforms:{flash}, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  vertexShader:`
    varying vec2 point;
    void main(){
      point=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform float flash;
    varying vec2 point;
    void main(){
      float y=point.y;
      float jag=.13*sin(y*11.)+.065*sin(y*19.)+.025*sin(y*63.)+.015*sin(y*142.);
      float x=point.x+jag-.23*y;
      float bolt=exp(-abs(x)*84.)+.32*exp(-abs(x)*13.);
      float fork=exp(-abs(x-(y+.14)*.73)*109.)*.61*smoothstep(.0,.51,-y);
      float halo=.24*exp(-point.x*point.x*4.);
      float mask=1.-smoothstep(.67,1.,max(abs(y),abs(point.x)));
      gl_FragColor=vec4(.65,.87,1.,flash*mask*(bolt+fork+halo));
    }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(3.5,6.8),material)
 mesh.position.set(3.6,2.32,-1.35)
 return mesh
}

export function atlasWeather(index:number){
 const root=new T.Group()
 const uniforms={region:{value:index},clock:{value:0},focus:{value:0},flash:{value:0}}
 function layer(count:number,haze:boolean){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  let seed=(index+1)*8743+count
  const data=Float32Array.from({length:count*4},()=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296
  })
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(data,4))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),7)
  const material=new T.ShaderMaterial({
   uniforms,defines:haze?{HAZE:1}:{},transparent:true,depthWrite:false,
   vertexShader:vertex,fragmentShader:haze?mist:particles
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.renderOrder=haze?1:2
  root.add(mesh)
  return (low:boolean)=>{geometry.instanceCount=low?Math.ceil(count*.46):count}
 }
 const clouds=layer([12,10,18,22,15][index],true)
 const motes=layer([56,320,82,104,126][index],false)
 const bolt=index===1?lightning(uniforms.flash):null
 if(bolt) root.add(bolt)
 function update(time:number,focus:number,low:boolean){
  uniforms.clock.value=time
  uniforms.focus.value=focus
  clouds(low)
  motes(low)
  if(bolt){
   // One local pulse per cycle, no full-screen or scene light changes.
   const pulse=1-T.MathUtils.smoothstep(Math.abs(time%8.3-2.4),0,.64)
   uniforms.flash.value=pulse*(.29+.71*focus)
   bolt.visible=pulse>0
  }
 }
 update(0,0,false)
 return {root,update}
}
