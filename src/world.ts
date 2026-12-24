import {bay,type Weather} from './bay'
import type {Enemy} from './game'
import * as THREE from 'three'

// Scenery stays out of combat queries. One batch per reusable shape.
export function world(scene: THREE.Scene) {
  let seed = 71
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296
  scene.fog = new THREE.FogExp2(0xa7cbeb, .0075)
  const sun = new THREE.DirectionalLight(0xffe4b8, 2.41)
  sun.position.set(7, 6, 3)
  const rim = new THREE.DirectionalLight(0xffecb9, 2.92)
  rim.position.set(-3, 3, -8)
  const ambient=new THREE.HemisphereLight(0xc5e1ff,0x69596b,.86)
  scene.add(sun,rim,ambient)
  const fog=scene.fog,day=new THREE.Color(0xa7cbeb),mist=new THREE.Color(0x64769c)
  const warm=new THREE.Color(0xffe4b8),cold=new THREE.Color(0xaccffa)
  const edge=new THREE.Color(0xffecb9),silver=new THREE.Color(0x84caff),flame=new THREE.Color(0xff7342)
  const time = {value:0}
  const noise = new THREE.DataTexture(Uint8Array.from({length:256**2},()=>rand()*256),256,256,THREE.RedFormat)
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.generateMipmaps = true
  noise.minFilter = THREE.LinearMipmapLinearFilter
  noise.magFilter = THREE.LinearFilter
  noise.needsUpdate = true
  const water=bay(scene,noise)
  const atlas=new THREE.TextureLoader().load(import.meta.env.BASE_URL+'bastion.webp')
  atlas.colorSpace=THREE.SRGBColorSpace
  atlas.anisotropy=4
  const cube=new THREE.BoxGeometry()
  const pillar=new THREE.CylinderGeometry(.5,.5,1,10)
  const stone=new THREE.DodecahedronGeometry(.5)
  const crag=new THREE.CylinderGeometry(.22,.56,1,13,8).toNonIndexed()
  const verts=crag.attributes.position
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i), y=verts.getY(i), z=verts.getZ(i)
    const s=1+.22*Math.sin(x*26+z*18+y*7)+.11*Math.cos(z*11-y*14)
    verts.setXYZ(i,x*s+.09*y,y+.09*Math.sin(x*7+z*13)+.045*Math.sin(z*25+x*18),z*s)
  }
  crag.computeVertexNormals()
  const batches=new Map<THREE.BufferGeometry, {matrix:THREE.Matrix4,color:THREE.Color}[]>()
  const obj=new THREE.Object3D()
  function add(geo:THREE.BufferGeometry, color:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0, roll=0, light=1){
    obj.position.set(x,y,z)
    obj.rotation.set(0,yaw,roll,'YXZ')
    obj.scale.set(w,h,d)
    obj.updateMatrix()
    if(!batches.has(geo)) batches.set(geo,[])
    batches.get(geo)!.push({matrix:obj.matrix.clone(),color:new THREE.Color(color).multiplyScalar(light)})
  }
  const gold=0xdca351, wood=0x692c25, tile=0x1f3850, granite=0x80889a
  const crown=new THREE.IcosahedronGeometry(.5)
  function pine(x:number,y:number,z:number,s:number){
    add(pillar,0x48382e,x,y+s*.44,z,s*.09,s*.91,s*.09,0,.13)
    const autumn=rand()<.07
    for(let i=0;i<7;i++){
      const k=(1-i*.094)*s,angle=i*2.4+x
      const px=x+Math.cos(angle)*k*.26,py=y+s*(.41+.106*i),pz=z+Math.sin(angle)*k*.28
      const leaf=autumn?0xd8762a:i<4?0x265848:0x45734c
      add(crown,leaf,px,py,pz,k*.89,k*.44,k*.9,angle,.12,.53+.38*rand())
      add(crown,autumn?0xffb941:0x82a650,px+k*.043,py+k*.11,pz,k*.69,k*.24,k*.66,angle+.5,.15,.48+rand()*.54)
    }
  }
  function island(x:number,z:number,w:number,h:number){
    add(crag,0x555665,x,h*.29,z,w,h*1.45,w,rand()*6)
    add(stone,0x52613c,x,h*.91,z,w*.67,h*.22,w*.67)
    for(let i=0;i<7;i++){
      const a=i*6.28/7
      const px=x+Math.cos(a)*w*.385,pz=z+Math.sin(a)*w*.385
      const height=h*(.2+rand()*.68)
      add(crag,0x606573,px,height*.39,pz,w*.4,height*1.12,w*.41,a,.15*rand())
      add(stone,0x49515e,x+Math.cos(a)*w*.54,0,z+Math.sin(a)*w*.54,w*.21,h*(.08+rand()*.25),w*.28,a)
      pine(px,height*.87,pz,1.3+rand()*2.3)
      if(i%2===0)pine(x+Math.cos(a)*w*.2,h*.94,z+Math.sin(a)*w*.2,1.6+rand()*3)
    }
  }
  // Side headlands frame the bay on wide yaw angles.
  island(-26,-11,10,5)
  island(-28,3,19,16)
  island(41,-26,14,9)
  island(32,1,16,19)

  // Tiled roof with flared corners, raised bronze ridges and swept eaves.
  function roofShape(trim:boolean){
    const points:number[]=[]
    for(let side=0;side<4;side++) {
      const a=side*Math.PI/2
      const v=(u:number,r:number)=>{
        const z=.18+.32*r, x=u*z
        return [Math.cos(a)*x+Math.sin(a)*z,.225*(1-r)**2+.105*r*u**6,Math.cos(a)*z-Math.sin(a)*x]
      }
      for(let i=-8;i<8;i++)for(let j=0;j<(trim?1:6);j++){
        const k=trim ? .948 : j/6,l=trim?1:(j+1)/6
        const A=v(i/8,k),B=v((i+1)/8,k),C=v((i+1)/8,l),D=v(i/8,l)
        points.push(...A,...B,...C,...A,...C,...D)
      }
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
    geo.computeVertexNormals()
    return geo
  }
  const roof=roofShape(false), trim=roofShape(true)
  const ridgePath=new THREE.CatmullRomCurve3(Array.from({length:7},(_,j)=>{
    const r=j/6
    return new THREE.Vector3(.18+.34*r,.225*(1-r)**2+.115*r+.015,.18+.34*r)
  }))
  const ridge=new THREE.TubeGeometry(ridgePath,6,.012,4)
  function tower(x:number,y:number,z:number,s:number,levels:number){
    add(cube,granite,x,y*.5,z,s*.72,y,s*.72)
    add(cube,0x364353,x,y-.18,z,s*.84,.38,s*.84)
    for(const a of [-1,1])for(const b of [-1,1]){
      add(cube,0xaca99d,x+a*s*.335,y*.48,z+b*s*.335,s*.108,y,s*.108)
      if(b===1)for(let j=-3;j<=3;j++)
        add(cube,granite,x+a*s*.402,y+.27,z+j*s*.116,s*.059,.52,s*.067)
    }
    for(let i=0;i<levels;i++){
      const w=s*(1-i*.11)
      add(cube,wood,x,y+w*.16,z,w*.53,w*.31,w*.53)
      add(cube,0x281f2a,x,y+w*.16,z,w*.55,w*.19,w*.55)
      for(const a of [-1,1])for(let k=-2;k<=2;k++){
        add(pillar,0xb44325,x+k*w*.14,y+w*.16,z+a*w*.28,w*.035,w*.32,w*.035)
        add(cube,0xffb443,x+k*w*.14+w*.053,y+w*.17,z+a*w*.278,w*.039,w*.09,w*.022)
      }
      add(cube,gold,x,y+w*.03,z,w*.64,w*.02,w*.64)
      add(cube,tile,x,y,z,w*.68,w*.05,w*.68)
      add(cube,wood,x,y+w*.3,z,w*.81,w*.04,w*.81)
      for(const face of [-1,1]){
        for(let k=-2;k<=2;k++){
          add(cube,0x9e351c,x+face*w*.28,y+w*.16,z+k*w*.14,w*.032,w*.32,w*.035)
          add(cube,0xf0a349,x+face*w*.279,y+w*.17,z+k*w*.14+w*.053,w*.019,w*.08,w*.038)
        }
        for(let k=-4;k<=4;k++){
          add(cube,wood,x+k*w*.072,y+w*.058,z+face*w*.307,w*.013,w*.079,w*.014)
          add(cube,0x50222b,x+k*w*.072,y+w*.266,z+face*w*.331,w*.04,w*.042,w*.124)
        }
        add(cube,0xc35026,x,y+w*.092,z+face*w*.307,w*.605,w*.012,w*.019)
        add(cube,gold,x,y+w*.292,z+face*w*.405,w*.81,w*.009,w*.012)
      }
      y+=w*.31
      add(roof,tile,x,y,z,w,w,w)
      add(trim,gold,x,y+w*.003,z,w,w,w)
      for(let k=0;k<4;k++) add(ridge,0xe0ad63,x,y,z,w,w,w,k*Math.PI*.5)
      for(const a of [-1,1])for(const b of [-1,1]){
        add(pillar,gold,x+a*w*.524,y+w*.148,z+b*w*.52,w*.012,w*.052,w*.012,0,-a*.4)
        add(stone,0xff5525,x+a*w*.38,y-w*.065,z+b*w*.38,w*.048,w*.072,w*.048)
        add(pillar,gold,x+a*w*.38,y-w*.071,z+b*w*.38,w*.009,w*.154,w*.009)
      }
      y+=w*.17
    }
    add(cube,tile,x,y,z,s*.29,s*.09,s*.29)
    add(pillar,gold,x,y+s*.14,z,s*.026,s*.29,s*.026)
    add(stone,gold,x,y+s*.2,z,s*.075,s*.075,s*.075)
  }
  tower(-26,5,-11,11,3)
  tower(-28,16,3,10,2)
  tower(41,9,-26,10,3)
  tower(32,19,1,10,2)

  // Causeway follows the same axis as the ground waypoints.
  const angle=Math.atan(.4)
  add(cube,granite,-15.6,-.62,-39,9.32,3.1,78,angle)
  for(let i=0;i<78;i++){
    const d=39+(i-38.5)*Math.cos(angle)
    for(let j=-3;j<=3;j++){
      const offset=j*1.33
      const wear=.72+rand()*.28-.14*(Math.abs(j)/3)**4
      add(cube,j===0?0xc9af94:0xbeae9e,-.4*d+Math.cos(angle)*offset,.954,-d-Math.sin(angle)*offset,1.312,.09,.982,angle,0,wear)
    }
    for(const side of [-1,1]){
      const x=-d*.4+side*5
      add(cube,granite,x,1.06,-d,.45,.3,1.02,angle)
      if(i%3===0) {
        add(cube,granite,x,1.31,-d,.52,.66,.55,angle)
        add(cube,0x46485b,x,1.6,-d,.58,.09,.62,angle)
        add(cube,0xc4b49d,x,1.67,-d,.6,.09,.64,angle)
        add(stone,0xa9a192,x,1.78,-d,.38,.34,.38,angle)
      }
      add(cube,0x7b5037,x-side*.42,1.004,-d,.096,.014,1,angle)
      if(rand()<.27)add(crown,0x74773d,x-side*.31,1.15,-d,.47,.39,.66,rand())
      if(i%2===0) add(stone,0x555765,x,0,-d,1.4,1.65,2.4,i)
    }
  }
  // Wooden landing pier.
  for(let i=0;i<31;i++)add(cube,0x945e40,6,.57,-5-i*.22,11,.27,.208,0,0,.8+.3*rand())
  for(let i=0;i<6;i++)for(const z of [-5,-11.6]){
    add(pillar,wood,1+i*2,0,z,.36,2.6,.36)
    add(pillar,gold,1+i*2,1.16,z,.38,.11,.38)
  }
  const cloth=new THREE.PlaneGeometry(1,1,9,18)
  function banner(x:number,y:number,z:number,s:number){
    add(pillar,wood,x,y+s*2,z,s*.1,s*4,s*.1)
    add(stone,gold,x,y+s*4,z,s*.23,s*.44,s*.23)
    add(cube,gold,x,y+s*3.75,z,s*1.21,s*.067,s*.067)
    for(const a of [-1,1]){
      add(stone,gold,x+a*s*.61,y+s*3.75,z,s*.14,s*.116,s*.116)
      add(pillar,0xab361f,x+a*s*.55,y+s*3.49,z,s*.046,s*.48,s*.046)
    }
    add(cloth,0xffffff,x,y+s*2.66,z+.12,s*.91,s*2.16,1)
  }
  for(const d of [12,23,39,56,68])banner(-.4*d-5,1,-d,1.1)
  banner(10.7,1,-11,1.19)
  // Low parapet leaves the near attack zones clear at full downward pitch.
  add(cube,granite,0,3.9,0,10,1,5)
  for(let i=-6;i<=6;i++){
    add(cube,granite,i*.76,4.87,-2.38,.75,1.17,.52)
    add(cube,0xa89b88,i*.76,5.51,-2.38,.76,.12,.63)
  }
  for(const a of [-1,1]){
    add(cube,wood,a*3,4.93,-2.2,1.17,1.3,1.17)
    add(cube,gold,a*3,5.57,-2.2,1.31,.065,1.31)
    add(cube,tile,a*3,5.63,-2.2,1.34,.085,1.34)
    for(const b of [-1,1]){
      add(cube,0x99492c,a*2.406,5,-2.2+b*.48,.06,1.13,.087)
      add(cube,gold,a*2.401,5,-2.2+b*.414,.056,1.13,.023)
    }
    add(cube,gold,a*2.407,5.19,-2.2,.28,.28,.036,Math.PI*.5,.785)
    add(cube,wood,a*2.389,5.19,-2.2,.19,.19,.036,Math.PI*.5,.785)
    add(pillar,0x49343a,a*3,5.73,-2.2,.47,.17,.47)
    add(pillar,gold,a*3,5.83,-2.2,.38,.06,.38)
    add(pillar,wood,a*3,5.98,-2.2,.22,.26,.22)
    add(pillar,gold,a*3,6.12,-2.2,.24,.052,.24)
    for(const b of [-1,1])for(const c of [-1,1])add(stone,gold,a*3+b*.51,5.67,-2.2+c*.51,.093,.084,.093)
    banner(a*3,5.62,-2.2,.9)
  }
  const silk=new THREE.ShaderMaterial({
    uniforms:{t:time,atlas:{value:atlas}},side:THREE.DoubleSide,
    vertexShader:`
      uniform float t;
      varying vec2 st;
      varying float light;
      void main(){
        st=uv;
        float k=1.-uv.y;
        float phase=t*2.8+uv.x*4.-k*6.+instanceMatrix[3].x;
        vec3 p=position;
        p.x+=k*(.115+.07*sin(phase*.6));
        p.z+=k*(.18+.16*sin(phase))+.029*sin(uv.x*17.+t-.9*k);
        p.y+=k*k*(.11*abs(uv.x-.5)+.019*sin(phase));
        light=.82+.13*cos(phase)+.09*sin(uv.x*17.+t-.9*k);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 st;
      varying float light;
      void main(){
        vec3 dye=texture2D(atlas,vec2(.004+.241*st.x,.015+st.y*.97)).rgb;
        gl_FragColor=vec4(dye*light*1.28,1.);
        #include <colorspace_fragment>
      }`
  })
  // Continuous world-space mineral striations and lichen. The one noise atlas is
  // shared by every static batch and the ocean, so there are no per-prop maps.
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:noise}
    shader.uniforms.atlas={value:atlas}
    shader.vertexShader='varying vec3 scenery;varying vec2 tileUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      tileUV=uv; scenery=(instanceMatrix*vec4(position,1.)).xyz;`)
    shader.fragmentShader='varying vec3 scenery; varying vec2 tileUV; uniform sampler2D atlas; uniform sampler2D grain;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec2 uvStone=scenery.xz+scenery.y*vec2(.43,-.61);
      float streak=texture2D(grain,(uvStone*vec2(2.37,.66))/256.).r;
      float vein=texture2D(grain,(uvStone*8.+streak*2.)/256.).r;
      float flecks=texture2D(grain,(uvStone*39.)/256.).r;
      float weather=.48*streak+.3*vein+.22*flecks;
      float altitude=scenery.y;
      float gray=step(abs(diffuseColor.r-diffuseColor.g),.14)*step(abs(diffuseColor.r-diffuseColor.b),.22);
      vec2 stoneUV=.013+.97*tileUV;
      vec3 slab=texture2D(atlas,vec2(.252+.244*stoneUV.x,.04+.85*stoneUV.y)).rgb;
      vec3 carving=texture2D(atlas,vec2(.504+.241*stoneUV.y,stoneUV.x)).rgb;
      vec3 relief=(altitude>4.25&&altitude<5.46&&scenery.z>-3.)?carving:slab;
      diffuseColor.rgb*=mix(vec3(1.),.34+2.3*relief,gray);
      diffuseColor.rgb*=.6+.78*weather;
      diffuseColor.rgb*=.57+.43*smoothstep(-.1,1.2,altitude);
      float mineral=step(.84,diffuseColor.g/max(.0001,diffuseColor.r))*step(4.,abs(scenery.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.76,1.12,.59),mineral*smoothstep(.56,.72,weather));
      if(abs(altitude-1.)<.014){
        float lateral=scenery.x-.4*scenery.z;
        float shade=smoothstep(2.3,4.66,abs(lateral));
        diffuseColor.rgb*=vec3(.71,.81,.91)*(1.-.36*shade);
        diffuseColor.rgb*=.8+.2*smoothstep(.2,1.,abs(abs(lateral)-1.66));
      }`)
  }
  for(const [geometry,items] of batches){
    const mesh=new THREE.InstancedMesh(geometry,geometry===cloth?silk:material,items.length)
    items.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color)
    })
    scene.add(mesh)
  }
  return (seconds:number,enemies:Enemy[],weather:Weather)=>{
    time.value=seconds;water(seconds,enemies,weather)
    const {storm,flare,rage}=weather
    fog.color.lerpColors(day,mist,storm)
    fog.density=.0075-.0028*storm
    sun.color.lerpColors(warm,cold,storm)
    sun.intensity=2.41-storm*.74+flare*.8
    rim.color.lerpColors(edge,silver,storm).lerp(flame,rage)
    rim.intensity=2.92+storm*.93+flare*1.2
    ambient.intensity=.86-.21*storm
    scene.environmentIntensity=.52-.08*storm
  }
}

