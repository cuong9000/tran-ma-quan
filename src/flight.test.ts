import {expect,test} from 'vitest'
import {Raycaster,Vector3} from 'three'
import {Game,type Enemy} from './game'
import {enemyModel} from './models'
import {pose,Departures} from './actors'
import {migrate,snapshot,restore} from './save'
import {camera,lanes} from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import {weapons} from '../tran-ma-quan-spec/specs/weapons.json'

const airborne=(e:Enemy)=>e.def.lane==='sky'
function start(wave=7){
 const g=new Game()
 g.start();g.wave=wave;g.next()
 return g
}

test('mixed waves spawn separate air tracks without occupying ship berths',()=>{
 expect(lanes.find(l=>l.type==='sky')?.enabled).toBe(true)
 for(const [wave,count] of [[7,2],[9,3]]){
  const g=start(wave)
  g.update(5)
  const birds=g.enemies.filter(airborne)
  expect(birds).toHaveLength(count)
  expect(new Set(birds.map(e=>e.track)).size).toBe(count)
  expect(new Set(g.enemies.map(e=>e.def.lane)).size).toBe(3)
  expect(g.remaining).toBe(wave===7?8:15)
 }
})

test('a dive warns once, stops for frost and pause, hits once and climbs for another pass',()=>{
 const g=start(),bird=g.enemies.find(airborne)!
 const events:string[]=[]
 g.onThreat=(kind,e)=>{if(e===bird)events.push(kind)}
 g.update(4.1)
 expect(events).toEqual(['warning'])
 expect(bird.weak).toBe(true)
 g.update(2.8)
 expect(bird.phase).toBe(2)
 const position=[bird.x,bird.y,bird.z,bird.attack]
 expect(g.skill(0)).toBe(true)
 g.update(2);g.pause();g.update(5);g.resume();g.update(2)
 expect([bird.x,bird.y,bird.z,bird.attack]).toEqual(position)
 expect(events).toEqual(['warning'])
 const hp=g.hp
 g.update(1)
 expect(g.hp).toBe(hp-26)
 expect(bird.weak).toBe(false)
 expect(events).toEqual(['warning','strike'])
 g.update(11)
 expect(events).toEqual(['warning','strike','warning','strike'])
})

test('the core is exposed to real rays throughout hover and dive within authored camera limits',()=>{
 const eye=new Vector3(0,7,0)
 for(const track of [-1,0,1]){
  const g=start(9)
  g.update(5)
  const e=g.enemies.find(e=>airborne(e)&&e.track===track)!
  const m=enemyModel(e.id)
  let weak=0
  for(let j=0;j<130;j++){
   const dir=new Vector3(e.x,e.y+1.6,e.z).sub(eye)
   const pitch=Math.asin(dir.y/dir.length())*180/Math.PI
   expect(pitch).toBeGreaterThan(camera.pitchMin)
   expect(pitch).toBeLessThan(camera.pitchMax)
   expect(Math.abs(Math.atan2(dir.x,-dir.z)*180/Math.PI)).toBeLessThan(camera.yawMax)
   expect(dir.length()).toBeLessThan(Math.min(...weapons.map(w=>w.range)))
   for(const reduced of [false,true]){
    pose(m,e,reduced)
    m.updateMatrixWorld()
    const core=m.getObjectByName('weak')!
    expect(core.visible).toBe(e.critical)
    if(!e.weak)continue
    const aim=core.getWorldPosition(new Vector3()).sub(eye).normalize()
    const hit=new Raycaster(eye,aim).intersectObject(m,true).find(h=>h.object.visible)
    expect(hit?.object.name).toBe('weak')
    weak++
   }
   g.update(.1)
  }
  expect(weak).toBeGreaterThan(0)
 }
})

test('a lethal weak shot cancels the dive, earns gold once and recycles the fallen model',()=>{
 const g=start(),bird=g.enemies.find(airborne)!,uid=bird.uid
 g.update(7.6)
 const m=enemyModel(bird.id)
 m.userData.enemy=bird
 pose(m,bird,false)
 let recycled=0
 const fall=new Departures(()=>recycled++)
 expect(g.hit(bird,2,bird.weak)).toBe(108)
 expect(g.gold).toBe(20)
 expect(g.hit(bird,2,true)).toBe(0)
 fall.retire(m,uid,0,true)
 fall.update(.7,false)
 expect(m.position.y).toBeLessThan(bird.y)
 fall.update(1.6,false)
 expect(recycled).toBe(1)
 g.update(1)
 expect(g.hp).toBe(1000)
})

test('aerial meteors do not burn ground units directly below the locked area',()=>{
 const g=start(),bird=g.enemies.find(airborne)!
 g.update(4.2)
 const soldier=g.enemies.find(e=>e.def.lane==='land')!
 g.skill(0)
 soldier.x=bird.x; soldier.z=bird.z
 const hp=soldier.hp,uid=bird.uid,hits:number[]=[]
 g.onSpellHit=(e,damage)=>{if(e.uid===uid)hits.push(damage)}
 expect(g.skill(2,airborne)).toBe(true)
 g.update(2.5)
 expect(hits).toEqual([105,3])
 expect(g.enemies.some(e=>e.uid===uid)).toBe(false)
 expect(soldier.hp).toBe(hp)
})

test('wave completion waits for airborne survivors, homing swords finish them',()=>{
 const g=start()
 g.update(6)
 for(const e of [...g.enemies])if(!airborne(e))while(e.hp)g.hit(e,1,false)
 expect(g.remaining).toBe(2)
 expect(g.state).toBe('combat')
 expect(g.skill(3)).toBe(true)
 g.update(.6)
 expect(g.remaining).toBe(0)
 expect(g.state).toBe('intermission')
})

test('retrying wave nine preserves P11 training and resets the flight clock and tracks',()=>{
 const g=start(9)
 g.training.walls=1
 g.hp=1150
 const record=migrate(snapshot(g,0))!
 const positions=()=>g.enemies.filter(airborne).map(e=>[e.id,e.track,e.phase,e.x,e.y,e.z])
 g.update(7)
 const before=positions()
 g.start();restore(g,record);g.next();g.update(7)
 expect(g.hp).toBe(1150)
 expect(positions()).toEqual(before)
})
