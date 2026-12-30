import * as T from 'three'
import type {Formation} from './command'
import {modelSlot,disposeModel,towerHeight} from './spiritTower'
import {wardPavilion} from './wardPavilion'
import {shieldCrown,swordCrown} from './wardCrowns'
import {lotusCrown} from './wardLotus'

export function spiritWard(art:Formation,level:number){
 const root=new T.Group(),foot=wardPavilion(art,level)
 const crown=art==='ward'?shieldCrown(level):art==='blades'?swordCrown(level):lotusCrown(level)
 const factor=towerHeight(level)/5
 root.name='formation-'+art+'-'+level
 foot.scale.y=factor
 crown.root.position.y=2*factor
 crown.root.scale.setScalar(factor)
 root.add(foot,crown.root)
 return {root,swords:('swords' in crown?crown.swords:[]) as T.Object3D[],
  update(time:number,quiet:boolean,low:boolean,age=Infinity){
   crown.update(time,quiet,low,age)
  },
  dispose(){disposeModel(root)}
 }
}

export function wardSlot(parent:T.Group,onCreate?:(root:T.Group)=>void){
 return modelSlot(spiritWard,parent,onCreate)
}
