import * as T from 'three'
import type {Game} from './game'
import type {DepthUniforms} from './post'

// Keep the HDR layer separate from the scene that writes uDepth. The
// non-HDR path has normal depth testing but never reads a depth texture.
export type DefencePost={root:T.Group,depth:DepthUniforms}
const tau=2*Math.PI
const contact=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float eye(float z){return uNear*uFar/max(.0001,uFar-(uFar-uNear)*z);}
 float soft(){
  if(uHasDepth<.5)return 1.;
  float scene=eye(texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r);
  return smoothstep(0.,max(.045,scene*.004),scene-eye(gl_FragCoord.z));
 }`
// A single seal keeps the firing lane readable even with four shrines.
// Split the seal left to right like the construction pads. Each art keeps
// its own pulse even when both wings contribute to one seal.
const quadrants=`
 uniform float type;
 uniform vec4 forms,beat,alternate;
 vec4 beatFor(float art){
  return (art<.5)==(type<.5)?beat:alternate;
 }
 uniform vec3 hues[3];
 float formAt(vec2 v){
  bool outside=abs(v.x)>abs(v.y);
  float id=v.x<0.?(outside?forms.x:forms.y):(outside?forms.w:forms.z);
  return id<0.?type:id;
 }
 vec3 hue(float id){return id<.5?hues[0]:id<1.5?hues[1]:hues[2];}`
const field=quadrants+`
 varying vec2 st;
 float line(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
 void main(){
  float art=formAt(st);
  vec3 tint=hue(art);
  float r=length(st);
  float a=atan(st.y,st.x+1.e-6);
  float aa=clamp(fwidth(r)*.52,.001,.014);
  float t=beat.x;
  // Three strokes per trigram, each changing between broken and solid
  // according to one bit of the octant index.
  float oct=4.+a*1.27323954;
  float sect=floor(oct);
  float along=abs(fract(oct)-.5);
  float stroke=(r-.776)/.034;
  float split=mod(floor(sect/exp2(clamp(floor(stroke),0.,2.))),2.);
  float mask=step(0.,stroke)*step(stroke,3.)*step(along,.135)*step(.024*split,along);
  float runes=mask*line(fract(stroke)-.5,.146,.08+aa*8.);
  float diamond=abs(r-.829)+abs(along-.375)*.29;
  runes+=line(diamond-.033,.004,aa)+line(diamond,.009,aa);
  float rim=line(r-.896,.002,aa)+.65*line(r-.923,.002,aa)
   +line(r-.751,.003,aa)+.7*line(r-.727,.002,aa);
  float ticks=step(.909,r)*step(r,.959)*line(fract(oct*8.)-.5,.035,.046);
  // Octagonal seal, crosscut sword star, or two crowns of lotus petals.
  float form=0.;
  if(art<.5){
   float facet=cos((along-.5)*.785398);
   form=line(r*facet-.644,.003,aa)+line(r*cos(along*.785398)-.55,.002,aa);
  }else if(art<1.5){
   form=line(r*cos(along*2.35619)-.265,.003,aa)*step(r,.72)
     +line(r*cos((.5-along)*2.35619)-.265,.003,aa)*step(r,.72);
  }else{
   form=line(r-(.205+.49*cos(3.141593*along)),.004,aa)
     +line(r-(.11+.416*sin(3.141593*along)),.003,aa);
  }
  vec4 pulse=beatFor(art);
  float charge=pulse.y,release=pulse.z;
  float arc=.44+.56*pow(max(0.,.5+.5*cos(4.*a-t)),4.);
  float wave=line(r-pulse.w,.013,aa+.03)*release;
  float body=.032*line(r-.82,.028,.12)+.04*line(r-.58,.001,.21);
  float light=(.52+.32*arc+charge*.27+release*.4);
  vec3 rgb=tint*(body+(rim*.74+form*(.38+.56*charge)+ticks*.41)*light+1.3*wave);
  rgb+=runes*mix(vec3(1.45,.75,.2),tint,.25)*(.65+.36*charge+.44*release);
  gl_FragColor=vec4(min(rgb,vec3(2.8)),soft());
  #include <colorspace_fragment>
 }`

// Build one curved strip per side. A tapered upright motif at each seal
// becomes a descending sword, unfurling petal, or raised battlement.
function seals(){
 const vertices:number[]=[],coords:number[]=[],indices:number[]=[]
 for(let j=0;j<8;j++){
  const a=tau*(j+.5)/8
  for(let k=0;k<=12;k++)for(const sign of [-1,1]){
   const i=vertices.length/3
   vertices.push(Math.cos(a),Math.sin(a),j)
   coords.push(sign,k/12)
   if(k<12&&sign<0)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 geo.setIndex(indices)
 return geo
}

const motifVertex=quadrants+`
 uniform vec4 site;
 varying vec2 st;
 varying float strength;
 varying float art;
 void main(){
  st=uv;
  vec2 v=position.xy;
  art=formAt(v);
  float p=uv.y,tip=clamp(sin(3.141592*p),0.,1.);
  float lift=0.,w=1.,r=.83;
  vec4 pulse=beatFor(art);
  float charge=pulse.y,release=pulse.z;
  float height=site.y;
  float drift=.12*sin(beat.x+position.z);
  // Give the central firing lane and the horizon priority.
  strength=.68+.32*abs(v.x);
  if(art<.5){
   w=1.08*(1.-abs(p-.5)*1.8);
   r+=.046*tip;
   lift=p*(2.42+1.55*charge+release*1.8)+.37+drift;
  }else if(art<1.5){
   float hilt=step(.705,p);
   w=mix(.33*min(1.,p*5.),.136,hilt)+.66*step(.667,p)*step(p,.75);
   r+=.085*p;
   lift=p*4.5+.51+charge*2.-release*.48+drift;
  }else{
   w=(1.83+release*.78)*tip;
   r+=.24*p*p-.1*tip;
   lift=p*(3.4+charge*2.1+release*1.6)+.12+drift;
  }
  vec2 pos=site.x*v*r+vec2(-v.y,v.x)*w*uv.x;
  float z=site.z+pos.y;
  float y=height+site.w*clamp((34.+z)*.05,0.,1.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos.x,y+lift,z,1.);
 }`
const motifFragment=quadrants+`
 varying vec2 st;
 varying float strength;
 varying float art;
 void main(){
  vec3 tint=hue(art);
  float x=abs(st.x),p=st.y;
  float trim=smoothstep(.72,.95,x);
  float core=1.-smoothstep(0.,.16,x);
  float etch=1.-smoothstep(.017,.057,abs(abs(p-.5)-.32*(1.-x)));
  vec3 col=tint*(.071+trim*.53+core*.32)+vec3(1.,.61,.15)*etch*.64;
  if(art>.5&&art<1.5){
   col=mix(tint*(.7+.48*core+.39*trim),vec3(1.76,.79,.14),smoothstep(.66,.68,p));
  }
  vec4 pulse=beatFor(art);
  float a=.56+.25*pulse.y+.67*pulse.z;
  gl_FragColor=vec4(col*strength*a,soft());
  #include <colorspace_fragment>
 }`

export function arrayFx(scene:T.Scene,post?:DefencePost){
 const root=new T.Group()
 root.name='defensive-array'
 root.visible=false
 const layer=post?.root??scene
 layer.add(root)
 const beat=new T.Vector4(),alternate=new T.Vector4(),site=new T.Vector4(),forms=new T.Vector4()
 const palette=[0x45ffdf,0x92b6ff,0xff7cbc].map(c=>new T.Color(c)),hues=palette.map(c=>c.clone())
 const type={value:0}
 const uniforms={beat:{value:beat},alternate:{value:alternate},site:{value:site},forms:{value:forms},hues:{value:hues},type,...post?.depth}
 function surface(geo:T.BufferGeometry,vertexShader:string,fragmentShader:string){
  const mat=new T.ShaderMaterial({
   uniforms,vertexShader,fragmentShader:(post?contact:'float soft(){return 1.;}')+fragmentShader,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  root.add(mesh)
  return mesh
 }
 const disc=surface(new T.PlaneGeometry(2,2,1,20),`
  uniform vec4 site;
  varying vec2 st;
  void main(){
   st=position.xy;
   vec2 pos=st*site.x;
   float z=site.z+pos.y;
   float y=site.y+site.w*clamp((34.+z)*.05,0.,1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(pos.x,y,z,1.);
  }`,field)
 const spires=surface(seals(),motifVertex,motifFragment)
 return {
  update(g:Game,visible:boolean,reduced:boolean,low:boolean){
   root.visible=visible&&!!g.garrison.ward
   if(!root.visible)return
   const formation=g.command.formation
   const clock=reduced?0:g.run.seconds*1.7
   const shield=formation==='ward'?beat:alternate,field=formation==='ward'?alternate:beat
   function pulse(v:T.Vector4,charge:number,age:number){
    v.set(clock,reduced?0:T.MathUtils.smoothstep(charge,12.25,13.92),
     reduced?0:1-T.MathUtils.smoothstep(age,.08,1.48),T.MathUtils.smoothstep(age,-.17,1.33))
   }
   pulse(shield,g.garrison.shieldCharge,g.garrison.shieldAge)
   pulse(field,g.command.fieldAge,g.command.fieldAge)
   site.set(g.beach?18:16,g.heaven?6.23:g.beach?.22:1.16,g.beach?-31:-27,Number(g.beach))
   type.value=formation==='ward'?0:formation==='blades'?1:2
   const strength=(g.garrison.shield?.95:.49)*(low?.89:1)
   for(let i=0;i<hues.length;i++)hues[i].copy(palette[i]).multiplyScalar(strength)
   let enchanted=false
   const pads=g.garrison.sites
   for(let i=0;i<4;i++){
    const pad=pads[i]?.kind==='ward'?pads[i]:pads[i^1]
    const id=pad?.kind!=='ward'?-1:pad.art==='ward'?0:pad.art==='blades'?1:2
    forms.setComponent(i,id)
    if(id>0)enchanted=true
   }
   spires.visible=!low||enchanted||shield.y+shield.z>.02
  },
  dispose(){
   root.removeFromParent()
   for(const mesh of [disc,spires]){mesh.geometry.dispose();mesh.material.dispose()}
  }
 }
}
