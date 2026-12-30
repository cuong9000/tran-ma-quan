import type {bay,Weather} from './bay'
import type {beachWorld} from './beachWorld'
import type {BattleAssets} from './battleAssets'
import {fieldHeight,type Campaign} from './campaigns'
import type {buildHeaven} from './heavenWorld'
import type {buildAbyss} from './abyssWorld'
import type {buildGrove} from './groveWorld'
import type {Enemy,Game} from './game'
import {passWeather,siegeSky} from './passWeather'
import {regionWeather} from './regionWeather'
import * as THREE from 'three'

// Scenery stays out of combat queries. One batch per reusable shape.
export function world(scene: THREE.Scene,assets:BattleAssets) {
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
  // Time-of-day uniform shared by the coastal and mountain ground shaders.
  const surfaceLight={value:new THREE.Vector4()}
  const noise = new THREE.DataTexture(Uint8Array.from({length:256**2},()=>rand()*256),256,256,THREE.RedFormat)
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.generateMipmaps = true
  noise.minFilter = THREE.LinearMipmapLinearFilter
  noise.magFilter = THREE.LinearFilter
  noise.needsUpdate = true
  const coast=new THREE.Group(),pass=new THREE.Group()
  scene.add(coast,pass)
  const causeway=new THREE.Group(),beach=new THREE.Group()
  coast.add(causeway,beach)
  let water:ReturnType<typeof bay>|undefined
  let tide:ReturnType<typeof beachWorld>|undefined
  const climate=regionWeather(coast)
  const atlas=assets.texture('bastion')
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
  let autumnPass=false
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
    const autumn=rand()<(autumnPass?.72:.07)
    for(let i=0;i<7;i++){
      const k=(1-i*.094)*s,angle=i*2.4+x
      const px=x+Math.cos(angle)*k*.26,py=y+s*(.41+.106*i),pz=z+Math.sin(angle)*k*.28
      const leaf=autumn?(autumnPass?0xb82718:0xd8762a):i<4?0x265848:0x45734c
      add(crown,leaf,px,py,pz,k*.89,k*.44,k*.9,angle,.12,.53+.38*rand())
      add(crown,autumn?(autumnPass?0xff6923:0xffb941):0x82a650,px+k*.043,py+k*.11,pz,k*.69,k*.24,k*.66,angle+.5,.15,.48+rand()*.54)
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
  add(cube,granite,-22.3,-.62,-55.7,9.32,3.1,114,angle)
  for(let i=0;i<114;i++){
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
  const coastBatches=new Map(batches)
  batches.clear()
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
  let passDetail:((low:boolean)=>void)|undefined
  function commit(group:THREE.Object3D,source=batches){
    for(const [geometry,items] of source){
      const mesh=new THREE.InstancedMesh(geometry,geometry===cloth?silk:material,items.length)
      items.forEach(({matrix,color},i)=>{
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,color)
      })
      mesh.castShadow=mesh.receiveShadow=geometry!==cloth
      group.add(mesh)
    }
    source.clear()
  }
  commit(scene)
  commit(causeway,coastBatches)

  const passTime={value:0},front=new THREE.Vector4(0,0,0,0)
  const passUniforms={grain:{value:noise},t:passTime,front:{value:front}}
  let animatePass:ReturnType<typeof passWeather>|undefined
  function buildPass(){
    autumnPass=true
    const peaks=assets.texture('son-mon-dusk')
    peaks.colorSpace=THREE.SRGBColorSpace
    peaks.wrapS=THREE.MirroredRepeatWrapping
    const dome=new THREE.Mesh(new THREE.SphereGeometry(460,48,28),new THREE.ShaderMaterial({
      uniforms:{peaks:{value:peaks},...passUniforms},side:THREE.BackSide,depthWrite:false,
      vertexShader:`varying vec3 dir;
        void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D peaks,grain;uniform float t;uniform vec4 front;varying vec3 dir;
        void main(){
          vec3 d=normalize(dir);
          float h=asin(clamp(d.y,-1.,1.));
          vec2 uv=vec2(.468+atan(d.x,-d.z)/2.19,.6+h*1.13);
          vec3 c=texture2D(peaks,uv).rgb;
          c=mix(c,vec3(.019,.016,.038),smoothstep(.87,1.,uv.y));
          c=mix(c,vec3(.045,.033,.061),smoothstep(.0,.45,-uv.y));
          ${siegeSky}
          gl_FragColor=vec4(c,0.);
          #include <colorspace_fragment>
        }`
    }))
    dome.position.y=7
    dome.renderOrder=-100
    pass.add(dome)
    // Charcoal ash, exposed stone and glowing seams along the gorge.
    const earth=new THREE.MeshLambertMaterial({color:0x686575})
    earth.onBeforeCompile=s=>{
      s.uniforms.grain={value:noise}
      s.uniforms.surfaceLight=surfaceLight
      s.vertexShader='varying vec2 field;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfield=position.xz;')
      s.fragmentShader='varying vec2 field;uniform vec4 surfaceLight;uniform sampler2D grain;\n'+s.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        vec2 p=field;
        float dirt=texture2D(grain,p*.019).r;
        float sand=texture2D(grain,p*.19).r;
        float t=texture2D(grain,p*vec2(.33,.125)).r;
        float wind=texture2D(grain,p*.0024).r;
        float ridges=texture2D(grain,p*.007+vec2(wind*.018)).r;
        float ledge=smoothstep(.43,.465,ridges)*.23;
        diffuseColor.rgb*=.14+.38*dirt+.24*sand+.21*t+ledge+.12*wind;
        float bank=smoothstep(8.,26.,abs(p.x)+wind*8.+p.y*.17);
        diffuseColor.rgb*=mix(vec3(.94,.98,1.),vec3(.33,.39,.55),bank);
        float vein=abs(ridges+.032*sand+.062*dirt-.52);
        float lava=(1.-smoothstep(.01,.038,vein))*smoothstep(.45,.66,wind);
        totalEmissiveRadiance+=vec3(1.3,.131,.009)*lava*(.03+bank)*(1.-.89*smoothstep(24.,112.,-p.y));
        diffuseColor.rgb+=vec3(.063,.034,.027)*smoothstep(53.,127.,-p.y);
        // Fractured slabs. Offset each course to keep the gaps from lining
        // up into a grid, fade the seams before they become sub-pixel.
        float detail=1.-smoothstep(28.,64.,-p.y);
        vec2 cut=p/vec2(2.8,1.9)+(.06*dirt+.035*wind+.013*t);
        cut.x+=.49*mod(floor(cut.y),2.);
        vec2 uvSlab=fract(cut);
        vec2 edge=min(uvSlab,1.-uvSlab);
        float wear=texture2D(grain,floor(cut)*.006).r;
        float road=(1.-smoothstep(4.4,7.9,abs(p.x)+2.8*wind+.79*ridges+p.y*.06))*detail;
        float bevel=min(edge.x,edge.y)+.026*(sand-.5);
        float seam=1.-smoothstep(.004,.047,bevel);
        float chip=smoothstep(.032,.057,bevel)*(1.-smoothstep(.052,.083,bevel));
        vec3 slate=mix(vec3(.41,.46,.52),vec3(.87,.85,.86),wear);
        diffuseColor.rgb*=mix(vec3(1.),slate*(1.35-.94*seam),road);
        diffuseColor.rgb+=vec3(.11,.081,.067)*chip*road*(uvSlab.y*.71+.22);
        // Engraved brass borders are worn down along the wagon path.
        float band=abs(abs(p.x)-4.24);
        float bandD=min(band,abs(band-.21));
        float trim=(1.-smoothstep(.024,.074,bandD))*(1.-seam)*smoothstep(.22,.6,dirt);
        diffuseColor.rgb+=vec3(.29,.157,.049)*trim*detail;
        float frost=surfaceLight.z*smoothstep(.45,.76,wind+.35*dirt+.24*bank);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.56,.71)*(.53+.41*sand),frost*.63);
        float reflection=exp(-abs(p.x+p.y*(-.305)+1.7*(wind-.5))*.39);
        totalEmissiveRadiance+=vec3(.36,.1,.021)*reflection*detail*(1.-surfaceLight.x)*
            (.19+smoothstep(.49,.75,dirt+.17*wear))*(1.-seam*road);
        `)
    }
    const plain=new THREE.PlaneGeometry(340,340,1,170).rotateX(-Math.PI/2)
    const points=plain.attributes.position
    for(let i=0;i<points.count;i++)points.setY(i,fieldHeight(-points.getZ(i)))
    plain.computeVertexNormals()
    const field=new THREE.Mesh(plain,earth)
    field.receiveShadow=true
    pass.add(field)
    // Broken basalt fins frame the horde. The low centre stays open so
    // the back ranks and the glowing saddle of the mountains read clearly.
    function basaltFin(sides:number,rings:number){
      const geo=new THREE.CylinderGeometry(.094,.56,1,sides,rings).toNonIndexed()
      const pos=geo.attributes.position
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),u=y+.5
        const seam=.96+.23*Math.sin(19*u+2*x)-.1*Math.cos(z*10-y)
        pos.setXYZ(i,x*seam+.19*u*u,y+.09*Math.sin(x*9-z*13),z*seam-.13*u)
      }
      geo.computeVertexNormals()
      return geo
    }
    const spire=basaltFin(7,6)
    const basalt=[0x242438,0x34354a,0x453f52,0x282a3c,0x52475b]
    function cluster(x:number,z:number,h:number,w:number){
      const y=fieldHeight(-z)
      for(let i=0;i<6;i++){
        const a=i*2.4,r=i===0?0:w*(.22+.19*rand())
        const px=x+r*Math.cos(a),pz=z+r*Math.sin(a)
        const height=h*(i===0?1:.35+.62*rand())
        const width=w*(i===0?.94:.29+.42*rand())
        add(spire,basalt[Math.floor(rand()*basalt.length)],px,y+height*.31,pz,width,height*1.45,width*.8,rand()*6,(rand()-.5)*.35)
        add(stone,0x302e40,px,y,pz,width*1.3,width*.67,width,i)
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<12;j++){
        const z=10-j*13,x=side*(21+Math.max(0,-z)*.63+rand()*6)
        cluster(x,z,10+rand()*19,11+rand()*8)
      }
      for(let j=0;j<10;j++){
        const x=side*(11+13*j),z=-166-rand()*10
        cluster(x,z,4+Math.pow(j/9,.87)*(14+rand()*28),14+rand()*10)
      }
      for(let i=0;i<10;i++){
        const z=-12-i*9,x=side*(13+i*5.63)
        for(let n=0;n<8;n++){
          const r=rand(),s=.32+1.89*r*r
          add(stone,0x443b4b,x+side*(rand()*6+.5),fieldHeight(-z),z+rand()*6,s*1.45,s,s*.93,n)
        }
        if(i%3===0)cluster(x+side*4,z,4+i*.73,6.8)
      }
      for(let j=0;j<26;j++){
        const x=side*(5+3.83*j),z=-166+rand()*4,r=.6+rand()*2.2
        add(stone,0x2f2d42,x,fieldHeight(-z),z,r*4,r*1.55,r*3,j)
      }
      for(let j=0;j<7;j++){
        const z=-48-j*14,x=side*(14-z*.56+rand()*6)
        add(crag,0x2e2c43,x,fieldHeight(-z)+1,z,14,16+rand()*8,16,rand()*6)
      }
    }
    // Ground fog is a separate translucent layer behind the playable area.
    const mistBank=new THREE.Mesh(new THREE.PlaneGeometry(325,38),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:passUniforms,
      vertexShader:`varying vec2 coord;
        void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D grain;uniform float t;uniform vec4 front;varying vec2 coord;
        void main(){
          vec2 p=coord*vec2(.09,.035)+vec2(t*.0008,0.);
          float n=texture2D(grain,p).r*.65+texture2D(grain,p*2.8).r*.35;
          float band=1.-smoothstep(.06,.43,abs(coord.y-.32+n*.14));
          vec3 tint=mix(vec3(.14,.13,.21),vec3(.59,.26,.16),pow(1.-abs(coord.x-.5)*2.,4.));
          tint=mix(tint,vec3(.23,.039,.32)*(.54+n),front.y);
          tint=mix(tint,vec3(.49,.041,.074)*(.41+n),front.z);
          gl_FragColor=vec4(tint,band*(.38+.5*n));
          #include <colorspace_fragment>
        }`
    }))
    mistBank.position.set(0,19,-137)
    pass.add(mistBank)
    // Keep the large rocks along the pass. The sub-pixel gravel is a
    // separate tail of the same draw, restored when quality increases.
    const rockCount=batches.get(stone)!.length
    for(let j=0;j<550;j++){
      const x=70*rand()-35,z=-1-71*rand(),r=.035+rand()**4*.15
      add(stone,j%2?0x584655:0x373548,x,1,z,r*1.6,r*.58,r,j)
    }
    commit(pass)
    const rubble=pass.children.find(m=>m instanceof THREE.InstancedMesh&&m.geometry===stone) as THREE.InstancedMesh
    const basaltRidge=pass.children.find(m=>m instanceof THREE.InstancedMesh&&m.geometry===spire) as THREE.InstancedMesh
    const smallStone=new THREE.OctahedronGeometry(.5),lowFin=basaltFin(4,2)
    passDetail=low=>{
      rubble.count=low?rockCount:rubble.instanceMatrix.count
      rubble.geometry=low?smallStone:stone
      basaltRidge.geometry=low?lowFin:spire
    }
  }
  const passMist=new THREE.Color(0x80738b)
  const forest=new THREE.Group()
  const heavens=new THREE.Group()
  const abyss=new THREE.Group()
  scene.add(forest,heavens,abyss)
  let animateAbyss:ReturnType<typeof buildAbyss>|undefined
  let animateHeaven:ReturnType<typeof buildHeaven>|undefined
  let animateGrove:ReturnType<typeof buildGrove>|undefined
  const ready=new Set<Campaign>()
  async function build(campaign:Campaign,low:boolean){
    switch(campaign){
      case 'coast':{
        const [{bay},{beachWorld}]=await Promise.all([import('./bay'),import('./beachWorld')])
        water??=bay(causeway,noise,assets.texture('long-bay'),assets.texture('storm'))
        tide??=beachWorld(beach,noise,assets.texture('long-bay'),assets.texture('storm'),surfaceLight)
        break
      }
      case 'mountain':
        if(!pass.children.length)buildPass()
        break
      case 'grove':{
        const {buildGrove}=await import('./groveWorld')
        animateGrove??=buildGrove(forest,noise,assets.texture('u-minh-coc'),climate.front,low)
        break
      }
      case 'heaven':{
        const {buildHeaven}=await import('./heavenWorld')
        animateHeaven??=buildHeaven(heavens,assets.texture('thien-tien-dai'),noise,climate.front)
        break
      }
      case 'abyss':{
        const {buildAbyss}=await import('./abyssWorld')
        animateAbyss??=buildAbyss(abyss,assets.texture('ma-vuc'),noise,climate.front)
        break
      }
    }
  }
  async function prepare(campaign:Campaign,low=false){
    if(ready.has(campaign))return
    await Promise.all([assets.prepare(campaign),build(campaign,low)])
    ready.add(campaign)
  }
  function animate(seconds:number,enemies:Enemy[],weather:Weather,campaign:Campaign,toxic=false,reduced=false,game?:Game,low=false){
    time.value=seconds
    const coastalWeather=climate.update(seconds,reduced,weather,game)
    coast.visible=campaign==='coast'
    pass.visible=campaign==='mountain'
    forest.visible=campaign==='grove'
    heavens.visible=campaign==='heaven'
    abyss.visible=campaign==='abyss'
    if(!pass.visible)animatePass?.(seconds,reduced)
    if(abyss.visible){
      animateAbyss!(seconds,enemies,reduced)
      fog.color.setHex(0xbd6976)
      fog.density=.0058
      sun.color.setHex(0xe7dcff);sun.intensity=2.29
      rim.color.setHex(0xff6622);rim.intensity=4.84
      ambient.intensity=.99
      scene.environmentIntensity=.43
      climate.tint(fog,sun,rim)
      return
    }
    if(heavens.visible){
      animateHeaven!(seconds,reduced)
      fog.color.setHex(0xffdded)
      fog.density=.0047
      sun.color.setHex(0xffe1ca);sun.intensity=2.11
      rim.color.setHex(0xffcf68);rim.intensity=3.77
      ambient.intensity=1.18
      scene.environmentIntensity=.57
      climate.tint(fog,sun,rim)
      return
    }
    if(forest.visible){
      animateGrove!(seconds,enemies,toxic,reduced,low)
      fog.color.setHex(0x3dd1c0)
      fog.density=.008
      sun.color.setHex(0xc5ceff);sun.intensity=2.25
      rim.color.setHex(0x55ffd5);rim.intensity=3.3
      ambient.intensity=.84
      scene.environmentIntensity=.42
      climate.tint(fog,sun,rim)
      return
    }
    if(pass.visible){
      passDetail?.(low)
      fog.color.copy(passMist)
      fog.density=.0041
      sun.color.setHex(0xc2cbff);sun.intensity=1.93
      rim.color.setHex(0xff7337);rim.intensity=4.75
      ambient.intensity=.84
      scene.environmentIntensity=.4
      if(game?.unified)animatePass??=passWeather(pass,noise,passTime,front,fog,sun,rim)
      if(animatePass)animatePass(seconds,reduced,game)
      else passTime.value=seconds
      return
    }
    const {storm,flare,rage}=coastalWeather
    beach.visible=!!game?.unified
    causeway.visible=!beach.visible
    if(beach.visible){
      tide!(reduced?0:seconds,enemies,coastalWeather,low)
      fog.color.setHex(0xbacadd).lerp(mist,storm)
      fog.density=.0068-.002*storm
      sun.color.setHex(0xffdfb8).lerp(cold,storm)
      sun.intensity=3.05-storm*.91+flare
      rim.color.setHex(0xbbe0f7).lerp(flame,rage)
      rim.intensity=1.78+storm*.9
      ambient.intensity=1.14-storm*.26
      scene.environmentIntensity=.49-.05*storm
      return
    }
    water!(seconds,enemies,coastalWeather)
    fog.color.lerpColors(day,mist,storm)
    fog.density=.0075-.0028*storm
    sun.color.lerpColors(warm,cold,storm)
    sun.intensity=2.41-storm*.74+flare*.8
    rim.color.lerpColors(edge,silver,storm).lerp(flame,rage)
    rim.intensity=2.92+storm*.93+flare*1.2
    ambient.intensity=.86-.21*storm
    scene.environmentIntensity=.52-.08*storm
  }
  // These are the battle scene roots that can be shown before deployment.
  const scenery=new Set<THREE.Object3D>([sun,rim,ambient,coast,pass,forest,heavens,abyss])
  return {animate,prepare,ready,sun,rim,ambient,noise,surfaceLight,scenery}
}

