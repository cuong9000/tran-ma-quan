import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {summonsList} from './command'
import {chooseTarget,createGuardian,empowered,retaliation,skillDuration,wound} from './guardianCombat'
import {stance,survivalArt} from './guardianArts'
import * as models from './guardianModels'

function wave(){
 const g=new Game()
 g.startPass('mountain')
 g.next()
 g.update(8)
 g.kills=200
 g.enemies=g.enemies.filter(e=>!e.hidden&&!e.launch&&!e.reserve).slice(0,5)
 expect(g.enemies).toHaveLength(5)
 for(const [i,e] of g.enemies.entries()){
  e.def=g.enemies[0].def
  e.hp=200;e.y=1;e.x=i?13+i:-13;e.z=i?-19:-15
 }
 return g
}

test.each(['phoenix','dragon'] as const)('%s prefers a cluster within actual splash range',id=>{
 const g=wave(),s=createGuardian(id)
 const e=chooseTarget(g,s,'defend')
 expect(e).toBe(g.enemies[1])
 for(const v of g.enemies.slice(2))v.hp=0
 // Move close enough to overcome the preference for the current target.
 g.enemies[0].z=-12
 s.age+=1
 expect(chooseTarget(g,s,'defend')).toBe(g.enemies[0])
})

test('Guardian roles break ties and a direct order overrides the hunting target',()=>{
 const g=wave(),[near,hunter,weak,boss]=g.enemies
 const tank=createGuardian('turtle')
 tank.threats.push({...tank.position,uid:hunter.uid,left:1,kind:'shot',damage:20,period:1})
 weak.hp=23
 boss.def={...boss.def,isBoss:true}
 expect(chooseTarget(g,createGuardian('tiger'),'defend')).toBe(boss)
 expect(chooseTarget(g,createGuardian('immortal'),'defend')).toBe(weak)
 expect(chooseTarget(g,tank,'defend')).toBe(hunter)
 const c=g.command
 c.issue(g,'attack')
 expect(c.summon(g,'tiger')).toBe(true)
 g.run.seconds+=.2;c.update(g,.2,()=>{})
 expect(c.active!.targetUid).toBe(boss.uid)
 c.issue(g,'focus',near)
 g.run.seconds+=.45;c.update(g,.45,()=>{})
 expect(c.active!.targetUid).toBe(near.uid)
 expect(c.active!.x).toBe(near.x)
})

test('Wind-up holds a living UID past rescan and drops it on recycling',()=>{
 const g=wave(),s=createGuardian('tiger')
 const e=chooseTarget(g,s,'attack')!
 s.aim={x:e.x,y:e.y,z:e.z}
 g.enemies[2].def={...e.def,isBoss:true}
 s.age=1
 expect(chooseTarget(g,s,'attack')).toBe(e)
 e.uid+=10000
 expect(chooseTarget(g,s,'attack')).toBe(g.enemies[2])
})

test('Sword retaliation stores the actual pre-recycling impacts',()=>{
 const g=wave(),s=createGuardian('immortal',2),e=g.enemies[0]
 // The archer's shot must land to trigger the counter. Blink is cooling down.
 s.hp=500;s.scan=1;s.blinkAt=1
 s.position={x:e.x,y:3,z:e.z}
 s.threats.push({...s.position,uid:e.uid,left:.01,kind:'shot',damage:100,period:1})
 const before=g.enemies.map(v=>v.x).sort()
 retaliation(g,s,.02,'attack',(_,v)=>{v.x=300;v.uid+=10000})
 expect(s.counter?.map(v=>v.x).sort()).toEqual(before)
})

test('A consumed shield stops the lightning even before its timeout',()=>{
 const s=createGuardian('dragon',3)
 s.hp=550
 wound(s,50)
 expect(empowered(s)).toBe(true)
 wound(s,900)
 expect(s.hp).toBe(510)
 expect(empowered(s)).toBe(false)
})

test.each(summonsList)('%s survival art fits the shared buffers and clears on the next frame',id=>{
 const root=new T.Group(),kit=models.guardianKit(root)
 const strip=root.getObjectByName('guardian · aura') as T.Mesh
 expect(stance(id,-1)).toBe(0)
 expect(stance(id,skillDuration[id])).toBe(0)
 for(const low of [true,false]){
  kit.begin(1,0xffcc00,stance(id,.44),1)
  models[id](kit,.44,1,low)
  survivalArt(kit,id,.44,low)
  kit.end()
  root.traverse(obj=>{
   if(obj instanceof T.InstancedMesh)expect(obj.count).toBeLessThanOrEqual(obj.instanceMatrix.count)
  })
  if(id!=='immortal')expect(strip.visible).toBe(true)
  expect(strip.geometry.drawRange.count).toBeLessThanOrEqual(strip.geometry.index!.count)
  expect(strip.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
  kit.begin();kit.end()
  expect(strip.visible).toBe(false)
 }
 kit.dispose()
 expect(strip.parent).toBeNull()
})
