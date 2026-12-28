import * as T from 'three'

// One camera-facing batch per active guardian. The depth test keeps the
// opposite pauldron and paws from illuminating the body through its back.
export function guardianLight(root:T.Group,space:T.Matrix4){
 const capacity=32,geometry=new T.BufferGeometry()
 const attr=(n:number)=>new T.BufferAttribute(new Float32Array(4*capacity*n),n).setUsage(T.DynamicDrawUsage)
 const center=attr(3),radiance=attr(4)
 const corners=new T.Float32BufferAttribute(new Float32Array(capacity*8),2)
 const indices=[]
 for(let i=0;i<capacity;i++){
  const a=i*4
  corners.setXY(a,-1,-1).setXY(a+1,1,-1).setXY(a+2,1,1).setXY(a+3,-1,1)
  indices.push(a,a+1,a+2,a,a+2,a+3)
 }
 geometry.setAttribute('position',center).setAttribute('radiance',radiance)
 geometry.setAttribute('uv',corners).setIndex(indices)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   attribute vec4 radiance;
   varying vec2 p;
   varying vec3 light;
   void main(){
    p=uv;
    light=radiance.rgb;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    float size=radiance.w*length(modelViewMatrix[0].xyz);
    pos.xyz+=vec3(uv,.18)*size;
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 light;
   void main(){
    float r=dot(p,p);
    float soft=exp(-5.5*r);
    float core=exp(-65.*r);
    float peak=max(.001,max(light.r,max(light.g,light.b)));
    gl_FragColor=vec4(light/peak,min(1.,peak*(.45*soft+.81*core)));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geometry,material),rgb=new T.Color()
 mesh.matrixAutoUpdate=mesh.frustumCulled=mesh.visible=false
 mesh.name='guardian · glints'
 root.add(mesh)
 let count=0,intensity=0
 function shine(hex:number,x:number,y:number,z:number,size:number,strength:number){
  if(intensity<.025)return
  if(count>=capacity)throw Error('Guardian light budget exceeded')
  if(!count){mesh.matrix.copy(space);mesh.matrixWorldNeedsUpdate=true}
  rgb.setHex(hex).multiplyScalar(intensity*intensity*strength)
  for(let i=0;i<4;i++){
   center.setXYZ(count*4+i,x,y,z)
   radiance.setXYZW(count*4+i,rgb.r,rgb.g,rgb.b,size)
  }
  count++
 }
 return {shine,begin(value:number){count=0;intensity=value},finish(){
  mesh.visible=count>0
  geometry.setDrawRange(0,count*6)
  if(count)center.needsUpdate=radiance.needsUpdate=true
 },dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}
