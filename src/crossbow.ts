import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type P = [number, number, number]
type Knot = [number, number, number, number]

// Material batches share a deterministic fine-grain roughness pattern. Dimensions
// are millimetres from the eye, in camera-right, down and forward coordinates.
export function crossbow(): T.Group {
  const group = new T.Group()
  group.name = 'Nỏ Liên Châu'
  group.scale.setScalar(.001)
  const gold=0xd89334, pale=0xffdf94, bronze=0x793d14, dark=0x19121c
  const lacquer=0x9a391e, blue=0x193350, leather=0x21191a, teal=0x017878
  const jade=0x02fff1, white=0xcbfffe, skin=0xd08a61
  const grain = new Uint8Array(128*128*4)
  let seed=761
  for(let i=0; i<grain.length; i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    grain[i]=grain[i+1]=grain[i+2]=140+(seed>>>25)*.89
    grain[i+3]=255
  }
  const noise=new T.DataTexture(grain,128,128)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.generateMipmaps=true
  noise.minFilter=T.LinearMipMapLinearFilter
  noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  const materials = [
    new T.MeshStandardMaterial({metalness:.81,roughness:.33,roughnessMap:noise,map:noise}),
    new T.MeshStandardMaterial({metalness:.12,roughness:.41,roughnessMap:noise}),
    new T.MeshStandardMaterial({metalness:.52,roughness:.68,roughnessMap:noise,map:noise}),
    new T.MeshStandardMaterial({metalness:.02,roughness:.85,roughnessMap:noise,bumpMap:noise,bumpScale:.0006}),
    new T.MeshStandardMaterial({metalness:.16,roughness:.19,emissive:0x03554e}),
    new T.MeshBasicMaterial({toneMapped:false})
  ]
  const parts=materials.map(()=>[] as T.BufferGeometry[])
  function add(geo:T.BufferGeometry,c:number){
    const layer=c===gold||c===pale||c===bronze?0:
      c===lacquer?1:c===teal?4:c===jade||c===white?5:
      c===leather||c===skin||c===blue?3:2
    const g=geo.index?geo.toNonIndexed():geo
    const rgb=new T.Color(c)
    const p=g.attributes.position, colors=new Float32Array(p.count*3)
    const uv=new Float32Array(p.count*2)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const light=Math.min(1.08,Math.max(.43,1.36+y*.002))
      const wave=y*.82+3*Math.sin(x*.031)+1.3*Math.sin(x*.079+y*.19)
      const pattern=layer===1?.69+.13*Math.sin(wave)+.14*Math.sin(wave*2.1):1
      rgb.toArray(colors,3*i)
      if(layer!==5)for(let j=i*3;j<i*3+3;j++)colors[j]*=light*pattern
    uv.set([(x+y*.6)/116,(y-z*.72)/116],2*i)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    parts[layer].push(g)
  }
  let side=1
  const vec=([x,y,d]:P)=>new T.Vector3(side*x,-y,-d)
  function box(p:P,size:P,c:number,r=0){
    const g=r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size)
    add(g.translate(...vec(p).toArray()),c)
  }
  function gem(p:P,r:P,c:number,n=10){
    add(new T.SphereGeometry(1,n,6).scale(...r).translate(...vec(p).toArray()),c)
  }
  function rod(a:P,b:P,r:number,c:number,end=r,n=8){
    const dir=vec(b).sub(vec(a))
    const g=new T.CylinderGeometry(end,r,dir.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
    add(g.translate(...vec(a).lerp(vec(b),.5).toArray()),c)
  }
  // Tapered sweep for horns, curled eyebrows, inlays and articulated hand shapes.
  function sweep(knots:Knot[],c:number,steps=10,sides=6){
    const spline=new T.CatmullRomCurve3(knots.map(([x,y,z])=>vec([x,y,z])))
    const g=new T.TubeGeometry(spline,steps,1,sides)
    const p=g.attributes.position, v=new T.Vector3()
    for(let i=0;i<=steps;i++){
      const center=spline.getPointAt(i/steps)
      const k=spline.getUtoTmapping(i/steps,0)*(knots.length-1)
      const j=Math.min(knots.length-2,Math.floor(k))
      const radius=T.MathUtils.lerp(knots[j][3],knots[j+1][3],k-j)
      for(let m=i*(sides+1);m<(i+1)*(sides+1);m++){
        v.fromBufferAttribute(p,m).sub(center).multiplyScalar(radius).add(center)
        p.setXYZ(m,v.x,v.y,v.z)
      }
    }
    add(g,c)
  }
  function wire(ps:P[],c:number,r=2,n=12){
    sweep(ps.map(([x,y,z])=>[x,y,z,r]),c,n,5)
  }

  // Magazine and rails. The twin dark grooves frame a separate crystal bolt.
  box([0,200,583],[144,118,786],lacquer,11)
  box([0,178,608],[123,76,779],bronze,7)
  box([0,161,601],[113,55,774],dark,5)
  box([0,131,579],[46,13,728],0x051019,3)
  box([0,198,841],[315,84,100],dark,10)
  box([0,193,836],[294,87,100],bronze,6)
  box([0,193,826],[273,88,100],dark,8)
  for(const s of [-1,1]){
    side=s
    // Raised plate scrolls and locking teeth.
    box([41,147,607],[32,46,766],0x323041,4)
    box([24,140,612],[5,31,773],gold)
    box([58,151,605],[6,55,752],gold)
    box([40,126,605],[25,5,749],dark,2)
    box([18,131,604],[4,8,745],teal)
    for(let i=0;i<5;i++){
      const d=278+126*i
      wire([[30,122,d],[33,122,d+23],[48,122,d+54],[47,122,d+93],[36,122,d+90],[36,122,d+64],[42,122,d+74]],gold,1.55,14)
      if(i%2===0){
        box([41,121,d+11],[31,9,13],bronze,2)
        box([41,118,d+11],[29,4,11],gold)
        gem([41,114,d+11],[3,2.7,3],pale,6)
      }
    }
    // Fastening bands.
    for(const d of [464,710,904]){
      box([69,187,d],[14,90,21],gold,3)
      box([66,147,d],[14,9,17],pale)
      box([65,147,d],[7,11,8],bronze)
    }
    // The rack pinion sits ahead of the supporting hand, centred between
    // the two stock ferrules. Its spokes, bezel and teeth share the gilt batch.
    const hub=(x:number,r:number,a:number):P=>[x,200+r*Math.cos(a),600+r*Math.sin(a)]
    rod(hub(68,0,0),hub(89,0,0),60,bronze,58,24)
    rod(hub(88,0,0),hub(92,0,0),55,dark,54,24)
    rod(hub(92,0,0),hub(100,0,0),28,gold,24,18)
    gem([99,200,600],[10,22,22],teal,14)
    gem([108,195,596],[2,8,6],jade)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      rod(hub(87,55,a),hub(87,66,a),6,gold,5,6)
      rod(hub(96,52,a),hub(96,52,a+Math.PI/8),2.6,pale,2.6,5)
      if(i%2===0)rod(hub(94,27,a),hub(94,51,a),3.8,gold,5,6)
    }
    for(const d of [540,661]){
      const end=d<600?468:705
      rod([73,183,d],[73,183,end],3.3,jade)
      rod([73,219,d],[73,219,end],3,gold)
    }
    for(const x of [105,151]){
      box([x,200,839],[13,92,110],gold,4)
      box([x,200,839],[8,93,112],bronze)
    }
    rod([122,166,833],[122,151,833],41,bronze,45,18)
    rod([122,151,833],[122,141,833],45,gold,39,18)
    rod([122,141,833],[122,137,833],39,pale,34,18)
    gem([122,138,833],[31,18,31],teal,16)
    gem([122,130,824],[23,10,17],jade,12)
    gem([117,125,820],[10,6,8],white)
    // Recurved limbs with elliptical sections following a carved arc.
    const arc=[ [133,203,841,46,30],[195,209,838,43,31],[280,212,824,39,29],
      [381,210,791,32,24],[470,213,775,31,25],[545,222,758,40,27] ]
    const vertices:number[]=[], ix:number[]=[]
    const n=12
    arc.forEach(([x,y,d,h,w],i)=>{
      for(let j=0;j<n;j++){
        const a=2*Math.PI*j/n
        vertices.push(s*x,-y+h*Math.cos(a),-d+w*Math.sin(a))
        const a1=(i-1)*n+j,b=(i-1)*n+(j+1)%n
        if(i){
          if(s===1)ix.push(a1,b,a1+n,b,b+n,a1+n)
          else ix.push(a1,a1+n,b,b,a1+n,b+n)
        }
      }
    })
    const limb=new T.BufferGeometry()
    limb.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    limb.setIndex(ix);limb.computeVertexNormals();add(limb,lacquer)
    for(const k of [-1,1]){
      wire(arc.map(([x,y,d,h,w])=>[x,y+k*h*.83,d-w*.57]),gold,3.6,18)
      wire(arc.map(([x,y,d,h,w])=>[x,y+k*h*.7,d-w*.74]),bronze,2.1,18)
    }
    // Separate spring above the vermilion limbs.
    sweep([[142,169,839,9],[227,157,845,9],[345,168,828,7],[450,181,797,5],[527,185,763,2]],gold,18)
    wire([[157,171,833],[231,159,838],[345,170,823],[450,183,792],[527,187,759]],jade,2.5,18)
    wire(arc.map(([x,y,d,h,w])=>[x,y-h*.94,d+w*.36]),jade,2.3,18)
    rod([342,166,825],[367,169,816],10,gold,9,10)
    // Cloisonné waves.
    sweep([[159,232,802,5],[187,206,798,15],[216,204,796,9],[228,211,794,5],[224,218,793,.4]],blue,12)
    wire([[160,226,793],[184,198,787],[205,194,787],[224,211,787],[240,215,786],[255,203,785]],gold,3.4)
    sweep([[190,236,794,1],[229,213,790,8],[253,214,789,8],[276,201,787,6],[273,191,789,.3]],teal)
    wire([[176,239,788],[202,233,788],[238,215,783],[251,218,780],[276,206,781],[274,194,782],[264,200,784]],pale,2,17)
    wire([[281,226,783],[311,218,779],[340,197,766],[359,196,758],[361,206,758],[351,207,762]],bronze,2.7)
    wire([[316,229,775],[355,212,760],[397,213,745],[421,203,736],[413,199,740]],gold,2.3)
    for(const [x,d] of [[166,837],[488,769]]){
      box([x,211,d],[15,83,67],bronze,3)
      box([x,211,d],[8,85,69],gold)
    }
    // Inward-facing dragon carved around the limb tip.
    gem([544,206,752],[46,61,36],bronze,13)
    // The reverse of the dragon mask faces the viewer at the inspection
    // angle. Layer its scales around the jade pivot instead of a bare cap.
    rod([544,207,775],[544,207,790],34,gold,30,14)
    rod([544,207,790],[544,207,794],26,dark,25,14)
    gem([544,207,793],[19,19,9],teal,13)
    gem([548,202,800],[7,7,3],jade)
    for(let j=0;j<3;j++){
      const x=10*j
      sweep([[528+x,180,780,7],[557+x,194,783,7],[566+x,224,773,5],[543+x,261,757,.5]],gold,9)
    }
    sweep([[513,183,771,6],[537,169,788,7],[572,163,782,5],[606,132,770,.3]],pale,12)
    sweep([[515,206,778,4],[500,193,791,6],[479,174,810,3],[464,169,800,.2]],gold,10)
    gem([531,170,740],[45,33,31],gold,13)
    gem([544,204,726],[38,43,25],gold)
    gem([508,188,731],[24,14,12],dark)
    // Upper lip, open mouth, fangs and narrow lower jaw.
    sweep([[537,188,729,23],[515,181,724,16],[491,166,720,14],[481,160,721,10],[473,169,720,1]],gold,14,9)
    sweep([[543,214,727,17],[512,200,722,9],[497,198,719,7],[486,190,718,1]],gold,12)
    for(let j=0;j<3;j++)rod([488+8*j,171+5*j,711],[491+8*j,189+3*j,710],4,pale,0,5)
    sweep([[535,188,710,4],[510,177,707,6],[490,160,705,4],[478,163,707,4],[469,177,709,.1]],pale,12)
    sweep([[536,208,715,5],[513,200,709,4],[495,196,709,2.5],[486,188,714,.3]],gold)
    gem([485,165,708],[4,3,3],bronze)
    // Cheek plates and mane.
    for(let i=0;i<3;i++){
      const x=13*i,y=8*i
      sweep([[530+x,180-y,715,5],[547+x,190-y,711,12],[554+x,216-y,716,10],[551+x,244-y,722,8],[540+x,268-y,734,1]],i===0?gold:bronze,14)
      sweep([[531+x,180-y,703,2],[548+x,190-y,700,3.4],[556+x,216-y,704,4],[553+x,244-y,712,2],[540+x,268-y,728,.1]],gold,14)
    }
    // Horns and brow taper to points.
    sweep([[522,156,736,15],[560,157,745,19],[599,153,748,12],[626,128,756,6],[628,110,765,.3]],gold,16,8)
    sweep([[526,156,716,12],[552,147,716,12],[573,130,721,8],[573,109,729,.3]],gold,14,7)
    sweep([[553,151,718,7],[584,149,726,9],[604,133,733,4],[605,122,738,.1]],bronze,10)
    gem([514,161,710],[17,10,8],dark)
    gem([514,161,704],[9,6,6],jade,12)
    gem([513,160,699],[5,3,4],white,6)
    sweep([[493,160,707,2],[509,149,704,6],[527,146,703,7],[552,135,707,4],[560,120,712,.1]],gold,12)
    sweep([[493,159,702,.1],[510,148,699,2],[532,142,697,2],[551,133,702,.1]],pale)
    // Steel drawstring seat with a braided cyan thread.
    rod([521,218,747],[521,218,688],18,dark,15,10)
    rod([521,218,698],[521,218,687],16,gold,14,12)
    rod([511,213,681],[486,209,663],1.4,jade)

    // Fists wrap around the stock. Thumb tips curl toward the magazine.
    const wrist:P=[110,207,418]
    gem([104,190,461],[34,46,55],blue,14)
    gem([100,181,440],[31,36,48],leather)
    sweep([[115,192,430,18],[113,176,464,21],[100,174,490,17],[84,173,500,13]],blue,10,10)
    sweep([[106,167,487,14],[93,157,486,14],[81,151,473,12],[74,154,462,6]],skin,10,9)
    gem([79,154,470],[7,9,8],skin,8)
    for(let j=0;j<4;j++){
      const d=497-j*22
      sweep([[112,188,d,12],[100,205,d,11],[82,218,d,10],[67,220,d,9]],leather,7)
      if(j!==3)rod([81,220,d],[69,211,d],10,skin,9)
    }
    rod([109,196,440],[118,218,390],38,blue,43,14)
    // Lacquered segmented bracer, tapering into a fitted glove.
    const wristAt=(t:number):P=>[wrist[0]+t*.23,wrist[1]+t*.17,wrist[2]-t]
    rod(wristAt(0),wristAt(230),39,blue,60,16)
    for(const t of [8,23,70,84,139]){
      const radius=40+t*.11
      rod(wristAt(t),wristAt(t+8),radius,bronze,radius+.5,16)
      rod(wristAt(t+1),wristAt(t+4),radius+1,gold,radius+2,16)
    }
    wire([[94,178,396],[101,176,375],[115,175,352],[127,175,366],[144,184,380],[142,183,389]],gold,1.8)
    wire([[103,179,332],[115,177,324],[134,174,313],[140,174,303],[130,176,296],[124,177,305],[132,174,309]],gold,2.4,16)
    wire([[150,179,327],[160,180,308],[161,179,297],[171,187,290]],pale,1.7)
  }

  function batch(target:T.Group){
    parts.forEach((list,i)=>{
      if(!list.length)return
      materials[i].vertexColors=true
      const mesh=new T.Mesh(mergeGeometries(list),materials[i])
      mesh.name=['gilt','lacquer','steel','grips','jade','energy'][i]
      target.add(mesh)
      list.forEach(g=>g.dispose())
      list.length=0
    })
  }
  batch(group)
  const sled=new T.Group()
  sled.name='latch'
  group.add(sled)
  for(const s of [-1,1]){
    side=s
    box([22,152,303],[15,9,73],bronze,2)
    box([22,149,303],[11,5,76],gold)
  }
  batch(sled)
  const bolt=new T.Group()
  bolt.name='bolt'
  group.add(bolt)
  // Luminous faceted bolt. Individual fins sit above the inlaid center track.
  side=1
  rod([0,115,222],[0,128,980],9,teal,8,8)
  rod([0,108,222],[0,120,978],4,jade,4,6)
  rod([0,115,222],[0,115,212],8,jade,.1,4)
  for(const d of [333,476,740,936]){
    const y=111+d*.018
    rod([0,y,d],[0,y,d+15],13,gold,12,12)
    rod([0,y,d+13],[0,y,d+16],13,pale,12,12)
  }
  // A broad jade leaf with a luminous spine. All three facets stay on the
  // moving bolt, including its tip at the original muzzle coordinate.
  rod([0,125,972],[0,125,1003],12,gold,17,8)
  rod([0,125,1003],[0,125,1024],17,teal,35,4)
  rod([0,125,1024],[0,125,1109],35,teal,0,4)
  rod([0,91,1024],[0,125,1109],3.4,jade,1,6)
  rod([0,120,476],[0,122,918],20,teal,3,4)
  rod([0,104,484],[0,117,900],6,jade,.5,4)
  for(const s of [-1,1]){
    side=s
    wire([[11,115,1000],[34,124,1024],[20,124,1058],[0,125,1109]],gold,2.1,10)
    wire([[7,108,1015],[16,106,1025],[13,116,1059],[0,125,1109]],jade,3,10)
    wire([[19,120,478],[7,114,759],[2,118,913]],jade,2,8)
    wire([[0,99,490],[4,108,580],[1,108,625],[4,112,660],[1,115,764],[0,118,822]],white,1.2,9)
    wire([[15,119,470],[11,114,550],[6,109,560],[10,112,632],[2,115,741]],jade,1,10)
    wire([[21,122,471],[10,116,493],[0,109,525]],gold,3.6,5)
  }
  batch(bolt)
  return group
}
