import {expect,test} from 'vitest'
import {InstancedMesh,PerspectiveCamera,Ray,Scene,Vector3} from 'three'
import {Game,type Scar} from './game'
import {legion} from './legion'
import {crawlerParts} from './models'

function setup(){
 const game=new Game()
 game.start('mountain')
 game.next()
 const base=game.enemies.find(e=>e.id==='vanguard')!
 const scene=new Scene(),pack=legion(scene)
 const camera=new PerspectiveCamera(49,16/9,.05,550)
 camera.position.set(0,7,0)
 camera.lookAt(0,2,-37)
 camera.updateMatrixWorld()
 const batches=scene.children.filter((o):o is InstancedMesh=>o instanceof InstancedMesh)
 const triangles=()=>batches.reduce((n,b)=>n+b.geometry.index!.count*b.count/3,0)
 return {base,pack,camera,batches,triangles}
}

test('500 distant Ma Trảo keep their eyes and hit volumes with a lower triangle budget',()=>{
 const {base,pack,camera,batches,triangles}=setup()
 const army=Array.from({length:500},(_,i)=>({...base,uid:i+1,x:(i%25-12)*3.4,y:1,z:-80-4*Math.floor(i/25)}))
 pack.update(army,0,false,false,camera,720)
 const [rear,face,arm,leg]=crawlerParts(true)
 const oldCost=(rear.geometry.index!.count+face.geometry.index!.count+2*(arm.geometry.index!.count+leg.geometry.index!.count))*500/3
 expect(triangles()).toBeLessThan(oldCost*.25)
 expect(batches.filter(b=>b.count>0).map(b=>b.count)).toEqual([500,500])
 // Cannon projectiles only trace the next short section of their flight.
 const ray=new Ray(new Vector3(0,1.8,-77),new Vector3(0,0,-1))
 expect(pack.trace(ray,3)?.enemy).toBe(army[12])
 expect(pack.trace(ray,1)).toBeUndefined()
})

test('climbing hit volumes follow altitude and the fallen pose and craters leave no hit proxy',()=>{
 const {base,pack,camera,triangles,batches}=setup()
 base.x=0;base.y=4;base.z=-12;base.climb=.72
 const ray=new Ray(new Vector3(0,5.6,0),new Vector3(0,0,-1))
 pack.update([base],0,false,false,camera,720)
 expect(pack.trace(ray,15)?.enemy).toBe(base)
 base.hp=0
 const scars:Scar[]=[{x:0,y:1,z:-12,uid:base.uid,angle:0,kind:'body'}]
 pack.update([],1,false,false,camera,720,scars)
 pack.update([],2,false,false,camera,720,scars)
 expect(pack.trace(ray,15)).toBeUndefined()
 const corpseCost=triangles()
 expect(corpseCost).toBeGreaterThan(0)
 scars.push({x:4,y:1,z:-13,uid:2,angle:1,kind:'crater'})
 pack.update([],3,true,true,camera,720,scars)
 expect(triangles()).toBeGreaterThan(corpseCost)
 for(const b of batches)if(b.count)expect(b.instanceMatrix.array.every(Number.isFinite)).toBe(true)
 pack.update([],4,false,true,camera,720)
 expect(triangles()).toBe(0)
})
