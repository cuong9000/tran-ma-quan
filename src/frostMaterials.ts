import * as T from 'three'
import type {DepthUniforms} from './post'

// Open, irregular six-sided crystal. A lower front leaves the face,
// weak point and projectile warning readable through the clear ice.
export function icePrism(){
 const xyz:number[]=[],uv:number[]=[]
 function vertex(i:number,band:number,u:number){
  const angle=(i%6+.5)*Math.PI/3,c=Math.cos(angle)
  const r=band===0?.8:band===1?1:band===2?.81:0
  const h=band===0?0:band===1?.41:band===2?.80-.13*c+.064*Math.sin((i%6)*8):1.15
  xyz.push(Math.sin(angle)*r+(r?0:.12),h,c*r-(r?0:.28))
  uv.push(u,h)
 }
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  vertex(i,j,0);vertex(i+1,j,1);vertex(i,j+1,j===2?.5:0)
  if(j<2){
   vertex(i,j+1,0);vertex(i+1,j,1);vertex(i+1,j+1,1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals()
 return g
}

const soft=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float distanceZ(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}
 float contact(){
  if(uHasDepth<.5)return 1.;
  float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).r;
  return smoothstep(0.,.16,distanceZ(z)-distanceZ(gl_FragCoord.z));
 }
`
export function iceMaterial(depth:DepthUniforms){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,uniforms:{...depth},
  vertexShader:`
   varying vec2 coord;
   varying vec3 n,params;
   void main(){
    coord=uv;params=instanceColor;
    mat3 basis=mat3(modelViewMatrix*instanceMatrix);
    n=normalize(basis*normal+vec3(.00001));
    vec3 shape=position;
    shape.x+=max(.0,shape.y-.42)*(params.z-.5)*.54;
    shape.y+=max(.0,shape.y-.62)*(.6*params.z-.21);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(shape,1.);
   }`,
  fragmentShader:soft+`
   varying vec2 coord;
   varying vec3 n,params;
   void main(){
    float u=coord.x,h=coord.y;
    float facet=clamp(.47+.3*n.y-.37*n.x,0.,1.);
    float side=1.-smoothstep(.012,.074,min(u,1.-u));
    float rim=1.-abs(n.z);
    float cut=abs(h-.36*u-.12-params.z*.37+.082*sin(u*5.+params.z*8.));
    float frost=1.-smoothstep(.12,.52,h);
    float stripe=1.-smoothstep(.001,.012,cut);
    float c=contact();
    float beam=1.-smoothstep(.0,.11,abs(h-.17*u-params.y));
    float glint=.3*beam+.58*stripe+.92*side+.48*rim*rim+.18*(1.-c);
    vec3 col=mix(vec3(.002,.022,.24),vec3(.026,.52,.95),facet*facet);
    col=mix(col,vec3(.066,.72,1.12),frost*.68);
    col+=vec3(.46,.92,1.32)*glint;
    float alpha=.19+.33*frost+.2*rim+.53*glint+.17*smoothstep(.68,.99,h);
    gl_FragColor=vec4(col,min(.94,alpha)*params.x*(.75+.25*c));
    #include <colorspace_fragment>
   }`
 })
}

// The six hooked snowflake arms, inner hexagon, gold trigram ticks and
// outer needles share one surface suspended above the attacking army.
export function frostSeal(){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  uniforms:{phase:{value:0},power:{value:0},opacity:{value:0}},
  vertexShader:`
   varying vec2 p;
   void main(){
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float phase,power,opacity;
   varying vec2 p;
   float line(float d,float w){return 1.-smoothstep(w,w+max(.006,.63*fwidth(d)),abs(d));}
   void main(){
    float r=length(p),a=atan(p.y,p.x+.00001);
    float f=mod(a+.523599,1.047198)-.523599;
    vec2 q=vec2(cos(f),abs(sin(f)))*r;
    float stem=line(q.y,.008)*(1.-smoothstep(.78,.86,r));
    float tip=line(abs(q.x-.705)+q.y*1.91-.185,.009);
    float fork=min(abs(q.x-q.y-.23),abs(q.x-q.y-.36));
    float leaf=line(fork,.009)*(1.-smoothstep(.134,.18,q.y));
    leaf+=line(abs(q.x-.169)+q.y*.68-.114,.005);
    float hex=line(q.x-.547,.006)+line(q.x-.57,.003);
    float ring=line(r-.814,.006)+line(r-.84,.003);
    float ray=mod(a+phase+.06545,.1309)-.06545;
    float needle=line(ray,.006)*smoothstep(.82,.85,r)*(1.-smoothstep(.89,.99,r));
    float slot=abs(mod(a+phase+ .261799,.523599)-.261799);
    float rune=(line(r-.71,.011)+line(r-.755,.011)+line(r-.665,.009))*
      (1.-smoothstep(.089,.116,slot))*smoothstep(.009,.022,slot+.02*step(0.,sin(a*6.+phase*6.)));
    float spikes=line(abs(q.x-.872)+q.y*3.8-.117,.009);
    float ink=min(1.,stem+tip+leaf+hex+ring+needle+spikes);
    float light=exp(-26.*abs(r-.818))+.52*exp(-21.*q.y)+exp(-14.*r);
    float fill=(1.-smoothstep(.71,.86,r))*.43;
    vec3 color=mix(vec3(.006,.05,.23),vec3(.15,1.37,2.),ink);
    color+=light*vec3(.12,.42,.69)+ink*power*vec3(.54,.79,.86);
    color=mix(color,vec3(2.14,1.28,.31),rune);
    gl_FragColor=vec4(color,opacity*min(.98,fill+ink+.35*light+rune));
    #include <colorspace_fragment>
   }`
 })
 const seal=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 seal.name='frost-array'
 seal.visible=seal.frustumCulled=false
 seal.renderOrder=3
 return seal
}

export function snowMaterial(depth:DepthUniforms,atlas:T.Texture){
 return new T.ShaderMaterial({
  uniforms:{...depth,atlas:{value:atlas}},
  transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec3 params;
   varying vec2 p;
   void main(){
    params=instanceColor;
    p=position.xy;
    vec4 v=modelViewMatrix*instanceMatrix[3];
    v.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*p;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:soft+`
   uniform sampler2D atlas;
   varying vec3 params;
   varying vec2 p;
   void main(){
    float slot=params.y;
    vec4 snow;
    if(slot>=0.){
     vec2 uv=(.5+.48*p+vec2(mod(slot,4.),3.-floor(slot*.25)))*.25;
     snow=texture2D(atlas,uv);
     snow.rgb*=vec3(1.16,1.42,1.68);
    }else{
     float r=length(p);
     float a=mod(atan(p.y,p.x+.00001)+.523599,1.047198)-.523599;
     vec2 q=vec2(cos(a),abs(sin(a)))*r;
     float fork=max(q.y-.175,abs(q.x-.38-q.y));
     float arm=(1.-smoothstep(.043,.108,min(q.y,fork)))*(1.-smoothstep(.65,.98,r));
     float halo=exp(-r*r*5.);
     float shape=mix(halo,arm+.39*halo,params.z);
     snow=vec4(.57,1.03,1.38,shape);
    }
    gl_FragColor=vec4(snow.rgb,snow.a*params.x*contact());
    #include <colorspace_fragment>
   }`
 })
}
