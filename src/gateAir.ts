import * as T from 'three'

const {sin,cos}=Math

// Paired articulated wings. The flock glides between short, offset bursts of flapping.
export function harbourBirds(){
 const count=11
 const geometry=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(count*12*3),3).setUsage(T.DynamicDrawUsage)
 const index:number[]=[]
 for(let i=0;i<count;i++){
  for(const side of [0,1]){
   const j=12*i+side*5
   index.push(j,j+1,j+2,j+2,j+3,j,j+1,j+4,j+2)
  }
  index.push(i*12,i*12+10,i*12+11)
 }
 geometry.setAttribute('position',positions);geometry.setIndex(index)
 const flock=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,color:0x2c1a21}))
 flock.frustumCulled=false
 flock.layers.set(1)
 return {flock,update(t:number){
  for(let i=0;i<count;i++){
   const offset=i*2.81,phase=t*.07+offset*.085
   const x=-3+sin(phase)*20-i*.78
   const y=22+.73*cos(t*.5+offset)+i*.37
   const z=-54-11*cos(phase)+sin(offset)*4
   const sway=sin(phase*3)*.23
   const wave=.19+.78*sin(7*t+offset)*T.MathUtils.smoothstep(sin(1.77*t+offset),-.9,.4)
   const scale=.62+.14*sin(offset)
   const p=(j:number,r:number,h:number,d:number)=>positions.setXYZ(i*12+j,x+scale*r,y+scale*(h+sway*r),z+scale*d)
   for(const side of [0,1]){
    const k=side*5,sign=side?1:-1
    p(k,-.015,-.036,.19)
    p(k+1,sign*.47,.19+.39*wave,.16)
    p(k+2,sign*.55,.06+.38*wave,-.12)
    p(k+3,0,-.13,-.34)
    p(k+4,sign*1.16,wave*.85,-.27)
   }
   p(10,-.15,-.12,-.61);p(11,.14,-.17,-.58)
  }
  positions.needsUpdate=true
 }}
}

export function seaMist(){
 const geometry=new T.PlaneGeometry(1,1)
 const uniforms={time:{value:0}}
 const mist=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec2 tex;
   void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   uniform float time;
   varying vec2 tex;
   float rand(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float haze(vec2 p){
    vec2 c=floor(p),u=smoothstep(0.,1.,fract(p));
    return mix(mix(rand(c),rand(c+vec2(1,0)),u.x),mix(rand(c+vec2(0,1)),rand(c+1.),u.x),u.y);
   }
   void main(){
    vec2 p=tex*vec2(16.,4.)-vec2(time*.152,0.);
    float f=haze(p)*.49+haze(p*3.1+time*.09)*.28+haze(p*8.)*.16;
    float edge=1.-smoothstep(.0,.51,length(tex-vec2(.5,.35)));
    gl_FragColor=vec4(vec3(.97,.76,.56),smoothstep(.21,.94,f)*edge*.57);
    #include <colorspace_fragment>
   }
  `
 })
 const group=new T.Group()
 for(const [x,y,z,w,h] of [[-5,3,-69,105,12],[13,1,-17,42,4.7],[-23,2,-16,35,7],[35,1,-5,30,6]]){
  const sheet=new T.Mesh(geometry,mist)
  sheet.position.set(x,y,z);sheet.scale.set(w,h,1)
  sheet.layers.set(1)
  group.add(sheet)
 }
 return {group,update(t:number){uniforms.time.value=t}}
}
