import * as T from 'three'
import type {Game} from './game'
import {Forge,brass,gilt,gold,iron} from './meshForge'
import {blade,loft} from './demonForge'
import {bandSize,sidestepTell,standard,type Warrior} from './warband'

// Shoulder harnesses attach to the original five species. Their collision
// bodies and weak points stay with the actors, never with these ornaments.
type Role=Warrior['role']
function harness(role:Role){
 const f=new Forge()
 for(const s of [-1,1]){
  f.rod([0,.04,-.24],[s*.53,.07,0],.15,brass,.095,6)
  if(role==='blade'){
   // Curved mantis forelimbs with a pale ground edge on each hook.
   blade(f,0x117473,.12,[[s*.37,0,-.12,.16],[s*.86,.21,-.26,.21],
    [s*1.37,.7,-.33,.17],[s*1.42,1.15,-.32,.09],[s*1.16,1.52,-.11,.004]])
   blade(f,0x92fff3,.045,[[s*.65,.05,-.13,.08],[s*1.27,.60,-.18,.09],
    [s*1.39,1.10,-.22,.07],[s*1.16,1.52,-.11,.004]])
   f.rod([s*.53,.04,-.12],[s*.71,.13,-.16],.21,gold,.22,6)
   blade(f,0x32bca5,.08,[[s*.5,.11,-.16,.16],[s*.78,.61,-.54,.14],[s*.74,.98,-.71,.003]])
  }else if(role==='guard'){
   for(let i=0;i<3;i++){
    const x=s*(.77-i*.095),y=.25-i*.30
    loft(f,i===0?0x216290:0x173348,[[x,y-.26,.04,.46,.42],[x,y-.14,.03,.47,.49],
     [x,y+.18,0,.32,.34],[x,y+.32,-.02,.06,.1]],7)
    loft(f,gold,[[x,y-.29,.04,.46,.43],[x,y-.21,.04,.49,.48]],7)
   }
   blade(f,gilt,.15,[[s*.73,.18,0,.23],[s*1.18,.58,-.13,.16],[s*1.42,.99,-.35,.005]])
  }else{
   blade(f,gold,.17,[[s*.32,.13,-.2,.22],[s*.94,.53,-.15,.27],
    [s*1.25,1.12,-.27,.17],[s*1.11,1.62,-.32,.005]])
   blade(f,0xbf2820,.12,[[s*.28,.07,-.07,.25],[s*.96,.54,.04,.18],[s*1.16,1.22,-.16,.003]])
   f.rod([s*.47,.08,-.35],[s*.69,2.54,-.68],.067,brass,.042)
   f.rod([s*.69,2.49,-.68],[s*.73,2.94,-.73],.14,gilt,.003,5)
   // A split, swept pennant and a crest face the approaching player.
   blade(f,0xd22a1e,.055,[[s*.66,2.44,-.68,.055],[s*1.03,2.52,-.72,.43],
    [s*1.18,1.78,-.91,.42],[s*1.65,1.31,-1.08,.27],[s*1.85,.64,-1.22,.006]])
   blade(f,0x97162d,.045,[[s*.83,2.02,-.7,.15],[s*.98,1.45,-.9,.23],[s*1.23,.7,-1.04,.003]])
   f.box([s*1.11,2.02,-.69],[.31,.31,.06],gilt,.15,.785)
   f.box([s*1.11,2.02,-.65],[.16,.16,.06],iron,.15,.785)
  }
 }
 const piece=f.finish().children[0] as T.Mesh
 const mesh=new T.InstancedMesh(piece.geometry,piece.material,bandSize)
 mesh.name='warband-'+role
 mesh.count=0
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return mesh
}

const fit={
 mountain:[.92,.82],coast:[1.23,.68],grove:[1.65,1.16],heaven:[1.66,1.18],abyss:[2.12,1.07]
} as const
export function warbandModels(scene:T.Scene,models?:ReadonlyMap<number,T.Group>){
 const parts={blade:harness('blade'),guard:harness('guard'),chief:harness('chief')}
 const batches=Object.values(parts)
 scene.add(...batches)
 const pose=new T.Object3D(),tint=new T.Color()
 return {
  update(game:Game,clear:boolean,reduced:boolean,low:boolean){
   for(const mesh of batches)mesh.count=0
   if(!clear&&game.unified)for(const e of game.enemies){
    const w=e.warband
    if(!w||e.hidden||e.reserve||e.hp<=0)continue
    const mesh=parts[w.role]
    if(mesh.count>=bandSize)continue
    const [y,k]=fit[game.campaign]
    const actor=models?.get(e.uid)
    const call=w.role==='chief'&&!e.frozen?standard(w):0
    const tell=w.dodge>0&&w.dodge<sidestepTell
    const lift=call===1?.24:call===2?.42:0
    const motion=!reduced&&!low&&!e.frozen
    const lean=!motion?0:tell?-.28*w.side:w.dodge?.18*w.side:.034*Math.sin(w.age*6+e.uid)
    // Batch-rendered actors still supply a world matrix. Crawlers are
    // emitted directly by the legion, so reconstruct only their root.
    if(actor){
     pose.position.set(0,y+lift*k,0)
     pose.rotation.set(0,0,lean)
    }else{
     const climb=Math.min(1,(e.climb??0)*4)
     pose.position.set(e.x,e.y+y+lift*k,e.z-.48*climb)
     pose.rotation.set(-.59*climb,e.heading??Math.atan2(-e.x,-e.z),lean-.31*(e.evade??0),'YXZ')
    }
    pose.scale.setScalar(k*(tell?1.16:1))
    pose.updateMatrix()
    if(actor)pose.matrix.premultiply(actor.matrixWorld)
    mesh.setMatrixAt(mesh.count,pose.matrix)
    if(e.frozen)tint.setRGB(.35,1.5,2.4)
    else if(tell)tint.setRGB(1.4,3.4,3.6)
    else if(w.protected||call)tint.setRGB(2.6,1.9,.87)
    else tint.setRGB(1,1,1)
    mesh.setColorAt(mesh.count++,tint)
   }
   for(const mesh of batches){
    mesh.visible=mesh.count>0
    if(mesh.visible){
     mesh.instanceMatrix.needsUpdate=true
     mesh.instanceColor!.needsUpdate=true
    }
   }
  },
  dispose(){
   scene.remove(...batches)
   for(const mesh of batches){
    mesh.dispose()
    mesh.geometry.dispose()
   }
  }
 }
}
