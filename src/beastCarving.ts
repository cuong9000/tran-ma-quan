import * as T from 'three'
import type {Point} from './meshForge'

type Carver = {add:(g:T.BufferGeometry,color:number)=>void}

// Sweep a tapered, closed profile along a bent spine. The long axis of the
// section stays in the picture plane so thin quills read from the battlements.
// All highlights are baked into the same vertex-colour batches as the animal.
export function carve(f:Carver,root:Point,bow:Point,tip:Point,width:number,
  base:number,end:number,depth=.38,taper=.68,steps=6,sides=6){
  const a=new T.Vector3(...root),b=new T.Vector3(...bow),c=new T.Vector3(...tip)
  const start=b.clone().sub(a),finish=c.clone().sub(b)
  const pos=[],uv=[],index=[],tint=[]
  const from=new T.Color(base),to=new T.Color(end)
  for(let i=0;i<=steps;i++){
    const t=i/steps,u=1-t
    const center=a.clone().multiplyScalar(u*u).addScaledVector(b,2*t*u).addScaledVector(c,t*t)
    const dir=start.clone().lerp(finish,t).normalize()
    const side=new T.Vector3(dir.y,-dir.x,0)
    if(side.lengthSq()<.00001)side.set(1,0,0)
    side.normalize()
    const front=side.clone().cross(dir).normalize()
    const radius=width*(i===steps?.005:taper*u**.77+(1-taper)*Math.sin(t*Math.PI)**.68)
    const dye=from.clone().lerp(to,t*t)
    for(let j=0;j<sides;j++){
      const angle=(j/sides+.25)*2*Math.PI
      const x=Math.cos(angle),h=Math.sin(angle)
      const p=center.clone().addScaledVector(side,x*radius).addScaledVector(front,h*depth*radius)
      pos.push(p.x,p.y,p.z)
      uv.push(j/sides,t)
      // Roots occlude each other. A narrow ridge catches the key light
      // along the quill, with worn edges on long tapered feathers and claws.
      const crest=Math.max(h,0)
      const value=(.56+.49*crest+.37*crest**6)*(.66+.34*Math.min(1,t*3))
      tint.push(dye.r*value,dye.g*value,dye.b*value)
      if(i){
        const v=(i-1)*sides+j,w=(i-1)*sides+(j+1)%sides
        index.push(v,v+sides,w,w,v+sides,w+sides)
      }
    }
  }
  for(let j=2;j<sides;j++)index.push(0,j-1,j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  g.computeVertexNormals()
  f.add(g,base)
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
}
