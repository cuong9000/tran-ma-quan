import * as T from 'three'
import {Finish,PI,tau,cos,sin,polar,local,gold,pale,copper,type Pt,type Section} from './towerCrownKit'

// A common lattice for the curled leaves and the petals. Narrower strips on
// either side of the midrib and on the hem hold the painted veins and piping.
const folds=[-1,-.948,-.71,-.658,-.59,-.34,-.05,0,.05,.34,.59,.658,.71,.948,1]
function bloom(level:number){
 const pos:number[]=[],tint:number[]=[],idx:number[]=[]
 const rose=new T.Color(0xbb426f),blush=new T.Color(0xffdede),light=new T.Color(0xffeca4)
 const leaf=new T.Color(0x125743),fresh=new T.Color(0x6bc48b),edge=new T.Color(0xffeca5)
 const color=new T.Color()
 function blade(angle:number,start:number,reach:number,height:number,width:number,layer:number){
  const green=layer===0,closed=!green&&level===1
  const rows=green?8:11,n=folds.length,base=pos.length/3
  for(let j=0;j<=rows;j++){
   const t=j/rows
   const swell=j===rows||!j?0:sin(PI*t)
   const w=.004+width*swell**.56*(1.23-.39*t)
   const r=.115+(reach-.115)*t+(closed?.613:green?-.074:.085)*swell
   const y=start+(height-start)*t+(green?.32:closed?-.13:.046)*swell+.069*sin(tau*t)
   for(let k=0;k<n;k++){
    const u=folds[k],v=Math.abs(u)
    const cup=swell*(v*v*.23+.018*cos(u*PI*3))
    const x=w*u
    const z=r-(closed?cup*1.3:cup)+(green?.045:0)*swell
    const h=y+cup*(green?-.633:closed?.1:level===2?.19:-.49)
    pos.push(...local([x,h,z],angle))
    if(green){
     color.copy(leaf).lerp(fresh,.28+.48*t+.09*cos(angle)).multiplyScalar(.82+.34*cos(u*PI*2))
    }else{
     // Cream light radiating from the seed bed and cool shadows at each fold.
     const warmth=Math.max(0,1-1.84*t)
     color.copy(rose).lerp(blush,.12+.56*swell+.09*cos(angle))
          .lerp(light,warmth).multiplyScalar(.96+.12*cos(PI*2.85*u)-.35*v*v+.065*cos(layer*2+angle))
     if(v===.658)color.lerp(light,.29*swell)
    }
    if(v===0)color.lerp(edge,green?.84:.54)
    if(v===1||j===rows)color.copy(edge).multiplyScalar(green?.84:1.24)
    tint.push(color.r,color.g,color.b)
    if(!j||!k)continue
    const a=base+j*n+k
    idx.push(a-n-1,a-n,a,a-n-1,a,a-1)
   }
  }
 }
 // Wrap one row of supporting leaves around the gold lotus stem.
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8
  blade(a,.75,level===1?1.04:1.349,.42+.06*cos(a*4),level===1?.42:.545,0)
 }
 if(level===1){
  for(let j=0;j<8;j++){
   const a=tau*j/8
   blade(a,.693,.4,2.74-.26*cos(a),.437,1)
  }
 }else{
  // The front lip is lower than the rear fan, exposing the jewel when
  // looking from the card camera while preserving the radial plan.
  for(let j=0;j<8;j++){
   const a=tau*j/8
   blade(a,.851,1.18+.137*cos(a),2.42-.58*cos(a),level===2?.581:.7,1)
  }
  if(level===3){
   for(let j=0;j<10;j++){
    const a=tau*(j+.5)/10
    blade(a,.76,1.698,1.963-.453*cos(a),.665,2)
   }
   for(let j=0;j<8;j++){
    const a=tau*j/8
    blade(a,.702,1.874,1.42-.154*cos(a),.653,3)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const surface=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
 surface.name=level===1?'Opening lotus bud':level===2?'Single pink corolla':'Layered rose petals and veined jade leaves'
 return surface
}

function seedBed(root:T.Group,level:number){
 const accent=new Finish(),lit=new Finish()
 accent.drum(0,.588,.062,copper,.566)
 accent.drum(.062,.566,.059,gold,.487)
 accent.drum(.119,.489,.42,copper,.227)
 for(let k=0;k<8;k++){
  const a=tau*k/8,axis:Pt=[cos(a),0,-sin(a)]
  const stalk:Section[]=[
   [...polar(.474,.068,a),.145,.096],[...polar(.313,.35,a),.089,.071],
   [...polar(.282,.453,a),.077],[...polar(.392,.62,a),.118],
   [...polar(.514,.71,a),.123],[...polar(.656,.829,a),.001]
  ]
  accent.sweep(stalk,axis,gold,pale,copper)
  if(level>1){
   const h=1.883-.18*cos(a)
   const spike:Section[]=[
    [...polar(.209,1.067,a),.081],[...polar(.378,1.491,a),.172,.065],
    [...polar(.528,h-.216,a),.168,.065],[...polar(.58,h-.116,a),.094],
    [...polar(.596,h,a),.001]
   ]
   accent.sweep(spike,axis,gold,pale,copper)
   lit.line([polar(.433,1.523,a),polar(.599,h-.117,a),polar(.596,h,a)],.018,0xffdc6e,4)
   lit.jewel(...polar(.539,h-.078,a+PI/8),.061,.091,0xfff49b)
  }
 }
 accent.drum(.456,.244,.445,gold,.476,12)
 accent.drum(.901,.471,.69,0xb06332,.385,12)
 if(level>1){
  lit.drum(1.554,.369,.109,0xffc749,.287,16)
  lit.mesh(root,'Incandescent golden stamens',true)
 }
 accent.mesh(root,'Fluted lotus stem and gilded sepals',false,.31)
}

// Tapered, translucent silk ribbons. Alpha is baked into the strip so even
// the two overlapping edges disappear gradually as they approach the eaves.
function stream(halo:boolean){
 const pos:number[]=[],color:number[]=[],index:number[]=[]
 const c=new T.Color()
 const n=46
 for(let k=0;k<2;k++){
  for(let j=0;j<=n;j++){
   const t=j/n,s=sin(PI*t),a=k*PI+t*PI*(halo?1.18:2.04)
   const r=halo?1.51+.27*s:.24+1.471*Math.min(1,t*2.36)+.083*sin(tau*t)
   const y=halo?.811+.207*sin(a+.32):2.132-t*2.051
   const w=(halo?.078:.146)*s
   for(let h=-2;h<=2;h++){
    const alpha=h===0?.94:Math.abs(h)===1?.235:0
    const offset=h===1||h===-1?h*.205:h/2
    const at=pos.length/3
    pos.push(...polar(r+offset*w*.43,y+offset*w,a))
    c.setHex(h===0?(halo?0xffeda4:0xb0ffdb):(halo?0xffa23d:0x14db98))
    color.push(c.r,c.g,c.b,s*alpha)
    if(h!==-2&&j)index.push(at-6,at-1,at,at-6,at,at-5)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(index)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,4))
 const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 m.forceSinglePass=true
 const obj=new T.Mesh(g,m)
 obj.name=halo?'Golden shield halo':'Emerald healing streams'
 return obj
}

export function lotusCrown(level:number){
 const root=new T.Group()
 root.name='Liên Hoa'
 seedBed(root,level)
 const petals=bloom(level)
 root.add(petals)
 const orb=new T.Mesh(new T.SphereGeometry(.312,32,24),new T.MeshStandardMaterial({
  color:0x089d61,roughness:.219,metalness:.63,emissive:0x007847,emissiveIntensity:.5
 }))
 // A translucent-looking rim and a projected catchlight on the pearl.
 const p=orb.geometry.attributes.position
 const colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/.312,y=p.getY(i)/.312,z=p.getZ(i)/.312
  const highlight=2.6*Math.max(0,-.41*x+.65*y+.64*z)**55
  const light=.21+2.1*Math.pow(1-Math.abs(z),2)+1.58*Math.max(0,-y)+highlight
  colors.push(.49*light+highlight*3,light,.77*light+highlight)
 }
 orb.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 orb.material.vertexColors=true
 orb.name='Emerald seed pearl'
 orb.position.y=2.008
 if(level===1)orb.scale.setScalar(.61)
 root.add(orb)
 const halo=stream(true),flow=stream(false)
 root.add(halo,flow)
 const motes=new Finish()
 for(let j=0;j<21;j++){
  const a=2.4*j
  const c=j%3===0?0xffc1cc:0xe3ffae
  const r=j%3===0?.047:.019
  motes.jewel(...polar(1.23+.549*sin(2.83*j),1.49+1.19*cos(3.94*j),a),r,r*1.73,c,4)
 }
 const pollen=motes.mesh(root,'Windborne petals and seeds',true)
 function update(time:number,quiet:boolean,low:boolean,age:number){
  const t=quiet?0:time
  const flare=!quiet&&age>=0&&age<1.4?sin(PI*age/1.4):0
  const glow=.5+.5*sin(1.68*t)
  orb.position.y=2.008+.052*sin(1.73*t)+.066*flare
  orb.material.emissiveIntensity=.18+.16*glow+flare*1.51
  petals.material.color.setRGB(1,.928+.073*glow+.25*flare,.99+.11*flare)
  petals.scale.set(1+.048*flare,1+.022*flare,1+.048*flare)
  halo.visible=flow.visible=level===3||flare>0
  const strength=level===3?.73+.18*glow:0
  halo.material.opacity=strength+flare*.58
  halo.rotation.y=t*.358
  flow.material.opacity=strength+flare*.59
  flow.rotation.y=-t*.552
  flow.scale.y=1+flare*.69
  flow.position.y=-2.132*flare*.69
  pollen.visible=!low&&(level===3||flare>0)
  pollen.rotation.y=t*.19
  pollen.position.y=.143*sin(t*1.14)
 }
 update(0,true,false,Infinity)
 return {root,update}
}
