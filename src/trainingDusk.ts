import * as T from 'three'
import {Surface} from './gateCitadel'

// Layer a distant ridge behind the ships and volumetric mist. The sky sits
// at depth, so nearby cliffs, foliage, sails and architecture occlude it.
export function trainingDusk(scene:T.Scene){
 const panorama=new T.TextureLoader().load(import.meta.env.BASE_URL+'dawn.webp')
 panorama.colorSpace=T.SRGBColorSpace
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  uniforms:{panorama:{value:panorama},tilt:{value:0},dye:{value:new T.Color()}},
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv;
    vec4 clip=projectionMatrix*vec4(0.,0.,-53.,1.);
    gl_Position=vec4(position.xy,clip.z/clip.w,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform sampler2D panorama;
   uniform float tilt;
   uniform vec3 dye;
   void main(){
    vec2 uv=vec2(.03+st.x*.9+tilt,1.-(1.-st.y)*4.17);
    vec3 sky=texture2D(panorama,uv).rgb;
    vec3 twilight=mix(sky*dye,sky,clamp(sky.r-.52,0.,1.));
    gl_FragColor=vec4(twilight,smoothstep(.764,.874,st.y));
    #include <colorspace_fragment>
   }`
 }))
 backdrop.frustumCulled=false
 backdrop.renderOrder=-5
 const metal=new Surface(),lantern=new Surface(),flares:number[]=[]
 for(const s of [-1,1]){
  for(const [x,y,z] of [[11.87,0,-9.72],[1.66,0,-10.36],[11.97,0,-.32],[11.93,0,8.82],
    [3.27,.54,11.84],[2.23,-3.31,15.42],[2.23,-3.31,18.6],[2.23,-3.31,21.72]]){
   const a=x*s
   for(const [h,r,t,w,c] of [[0,.24,.155,.24,0x9c612d],[.24,.111,.086,.49,0x552421],
    [.72,.16,.193,.112,0xffbc5c],[1.24,.266,.086,.195,0x24364c],[1.42,.077,.012,.224,0xffce6a]]){
    metal.rod([a,y+h,z],[a,y+h+w,z],r,c,t,8)
   }
   lantern.rod([a,y+.83,z],[a,y+1.26,z],.148,0xffd579,.17,8)
   for(const k of [-1,1])for(const d of [-1,1])
    metal.rod([a+k*.116,y+.83,z+d*.116],[a+k*.13,y+1.24,z+d*.13],.018,0x763517)
   flares.push(a,y+1.05,z+.185)
  }
  for(const x of [.62,1.84,2.52])flares.push(x*s,1.23,13.15)
  flares.push(1.28*s,-2.08,13.74)
 }
 const points=new T.BufferGeometry()
 points.setAttribute('position',new T.Float32BufferAttribute(flares,3))
 const lights=new T.Points(points,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{h:{value:600}},
  vertexShader:`
   uniform float h;
   void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(1.02*h*projectionMatrix[1][1]/gl_Position.w,1.,194.);
   }`,
  fragmentShader:`
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float intensity=pow(max(0.,1.-r),3.);
    gl_FragColor=vec4(1.,.42,.084,intensity*.91);
   }`
 }))
 lights.renderOrder=2
 scene.add(lights,backdrop,metal.mesh('Lantern frames',new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.52})),
  lantern.mesh('Warm lanterns',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})))
 return {
  update(x:number,height:number,zone:string){
   lights.material.uniforms.h.value=height
   backdrop.material.uniforms.tilt.value=x*.0016
   backdrop.material.uniforms.dye.value.setHex(zone==='abyss'?0xc34f8a:zone==='grove'?0x4a9a8d:zone==='heaven'?0xb2beff:zone==='mountain'?0xf4a588:0x879cde)
  },
  dispose(){panorama.dispose()}
 }
}
