import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {commandPanel} from './commandPanel'
import {junk} from './junk'
import {lowerRamp} from './marines'
import {unitRanks} from './unitRanks'
import {rankLod} from './rankLod'

function encounter(){
 const g=new Game()
 g.startCampaign('mountain',41,'calamity')
 g.next();g.update(8);g.kills=200
 const guard=g.enemies.find(e=>e.hp>0&&!e.hidden&&!e.launch&&!e.reserve&&!e.arrival)!
 const boss={...guard,uid:guard.uid+500,def:{...guard.def,isBoss:true,name:'Thiết Giáp Vương'}}
 g.enemies=[guard,boss]
 return {g,c:g.command,guard,boss}
}

test('an intervening guard remains a valid crosshair choice while the boss gets a separate lock',()=>{
 const {g,c,boss,guard}=encounter()
 const target=c.candidate(g,e=>e===guard?-1:0)
 const lock=c.visibleBoss(g,()=>true)
 expect(target).toBe(guard)
 expect(lock).toBe(boss)
 expect(c.issue(g,'focus',target)).toBe(true)
 expect(c.focus(g)).toBe(guard)
 expect(c.issue(g,'focus',lock)).toBe(true)
 expect(c.summon(g,'immortal')).toBe(true)
 expect(c.focus(g)).toBe(boss)
 const html=commandPanel(g,target,lock)
 expect(html).toContain('data-a="order-boss" aria-pressed="true"')
 expect(html).toContain('data-a="order-focus" aria-pressed="false"')
 expect(html).toContain('data-a="withdraw"')
 const souls=c.souls(g),cooldown=c.cooldown
 expect(c.issue(g,'focus',guard)).toBe(true)
 expect(c.focusedOn(boss)).toBe(false)
 expect(c.cooldown).toBe(cooldown)
 expect(c.souls(g)).toBe(souls)
})

test('no shortcut for an off-screen, submerged, dead or reserved boss',()=>{
 const {g,c,boss,guard}=encounter()
 expect(c.visibleBoss(g,()=>false)).toBeUndefined()
 expect(commandPanel(g,guard)).not.toContain('order-boss')
 for(const state of [{hp:0},{hidden:true},{reserve:{file:1,band:0,stop:82,sector:'coast' as const}}]){
  g.enemies=[guard,{...boss,...state}]
  expect(c.visibleBoss(g,()=>true)).toBeUndefined()
 }
})

test('boss focus cannot follow a recycled enemy or survive a camp',()=>{
 const {g,c,boss}=encounter()
 expect(c.issue(g,'focus',boss)).toBe(true)
 boss.uid++
 expect(c.focus(g)).toBeUndefined()
 expect(c.order).toBe('defend')
 c.issue(g,'focus',boss)
 boss.hp=0
 expect(c.focus(g)).toBeUndefined()
 expect(c.order).toBe('defend')
 boss.hp=1
 c.issue(g,'focus',boss)
 c.depart()
 expect(c.focusedOn(boss)).toBe(false)
 expect(c.record()).toBeUndefined()
})

test('a low quality convoy combines nested ranks but keeps the deck rig and passengers in world space',()=>{
 const g=new Game(),scene=new T.Scene(),units=unitRanks(scene)
 g.startPass('coast');g.wave=3;g.next()
 const hull=g.enemies.find(e=>e.landing&&e.track===0)!
 const expected:T.Matrix4[]=[]
 const ships=[junk(true,true,true),junk(true,true,true)]
 for(const [i,m] of ships.entries()){
  m.position.set(11*i,2,-40);m.rotation.y=.31*i
  lowerRamp(m,{...hull.landing!,step:.5,ramp:1})
  m.updateMatrixWorld()
  const deck=m.getObjectByName('deck') as T.InstancedMesh
  for(let k=0;k<deck.count;k++){
   const matrix=new T.Matrix4()
   deck.getMatrixAt(k,matrix)
   expected.push(matrix.premultiply(deck.matrixWorld))
  }
  units.add(m,hull)
 }
 const deck=ships[0].getObjectByName('deck') as T.InstancedMesh
 const batch=scene.children.find(n=>n instanceof T.InstancedMesh&&n.geometry===deck.geometry) as T.InstancedMesh
 expect(batch.count).toBe(expected.length)
 expect(batch.count).toBeGreaterThan(2)
 expected.forEach((m,i)=>{
  const actual=new T.Matrix4()
  batch.getMatrixAt(i,actual)
  actual.elements.forEach((n,j)=>expect(n).toBeCloseTo(m.elements[j],4))
 })
 expect(deck.count).toBe(expected.length/2)
 units.clear()
 expect(batch.count).toBe(0)
 units.dispose()
 expect(scene.children).toHaveLength(0)
})

test('limbs only simplify at small projected sizes and never replace a weak point or a morph',()=>{
 const lod=rankLod(true,48,true)
 const geo=new T.SphereGeometry(1,20,16)
 const m=new T.Mesh(geo),tiny=lod.select(m,21)
 expect(tiny.index!.count).toBeLessThan(geo.index!.count)
 expect(lod.select(m,53)).toBe(tiny)
 expect(lod.select(m,60)).toBe(geo)
 m.name='weak'
 expect(lod.select(m,10)).toBe(geo)
 m.name='paw';m.morphTargetInfluences=[.5]
 expect(lod.select(m,10)).toBe(geo)
 expect(m.geometry).toBe(geo)
 lod.dispose();geo.dispose()
})
