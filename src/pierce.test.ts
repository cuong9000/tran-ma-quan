import {expect,test} from 'vitest'
import {Ray,Raycaster,Scene,Vector3} from 'three'
import {Game,type Enemy} from './game'
import {arrowLimit,PiercingLine} from './pierce'
import {crawlerTrace} from './legion'
import {reserveModels} from './reserveModels'
import {surface} from './cannon'

function setup(){
 const game=new Game()
 game.start('mountain',true)
 game.switchWeapon(2)
 game.next()
 const army=game.enemies.filter(e=>e.id==='vanguard'&&!e.guardFor).slice(0,8)
 const line=new PiercingLine()
 line.reset(150)
 for(const [i,e] of army.entries())Object.assign(e,{x:0,y:1,z:-12-4*i,hp:250,maxHp:250})
 const add=(e:Enemy,d=-e.z,weak=false)=>line.add(e,new Vector3(0,2,-d),d,weak)
 return {game,line,army,add}
}
test('merge different batches, deduplicate body parts and retain only the five closest entry points',()=>{
 const {army,line,add}=setup()
 for(const e of [...army].reverse())add(e)
 add(army[0],16,true)
 add(army[3],10,true)
 expect(line.hits.map(h=>h.enemy)).toEqual([army[3],army[0],army[1],army[2],army[4]])
 expect(line.hits[0].weak).toBe(true)
 expect(line.hits[1].weak).toBe(false)
 expect(line.limit).toBe(28)
 line.reset(20)
 army[1].hidden=true
 army[2].hp=0
 for(const e of army)add(e)
 add(army[4],-1)
 expect(line.hits.map(h=>h.enemy)).toEqual([army[0]])
})

test('a ray through crawling ranks excludes off-axis troops and copies the shared hit point',()=>{
 const {army,line}=setup()
 army[2].x=2.5
 const ray=new Ray(new Vector3(0,2,0),new Vector3(0,0,-1))
 crawlerTrace([...army].reverse(),ray,150,line)
 expect(line.hits.map(h=>h.enemy)).toEqual([army[0],army[1],army[3],army[4],army[5]])
 expect(line.hits[0].point.z).toBeCloseTo(-10.77)
 expect(line.hits[4].point.z).toBeCloseTo(-30.77)
 const ground=surface('mountain',new Vector3(0,7,0),new Vector3(0,-6,-17).normalize(),150)!
 line.reset(ground.distance)
 crawlerTrace(army,ray,150,line)
 expect(line.hits).toHaveLength(2)
})
test('reserve meshes with several faces contribute a single contact per living enemy',()=>{
 const g=new Game()
 g.start('grove',true)
 g.next()
 const rear=g.enemies.filter(e=>e.reserve).slice(0,4)
 const layer=reserveModels(new Scene()),line=new PiercingLine()
 for(const [i,e] of rear.entries())Object.assign(e,{x:0,y:1,z:-70-i*6})
 layer.update([...rear].reverse(),false,0)
 const ray=new Raycaster(new Vector3(0,2.66,0),new Vector3(0,0,-1),0,150)
 line.reset(150)
 layer.trace(ray,150,line)
 expect(line.hits.map(h=>h.enemy.uid)).toEqual(rear.map(e=>e.uid))
 rear[0].hp=0
 layer.update(rear.slice(1),false,.1)
 line.reset(150)
 layer.trace(ray,150,line)
 expect(line.hits.map(h=>h.enemy.uid)).toEqual(rear.slice(1).map(e=>e.uid))
 layer.dispose()
})
test.each(['boss','projectile','seals','guards','abyss_ward','sword_circle'])('%s stops penetration even when inserted after a farther enemy',kind=>{
 const {army,line,add}=setup()
 const e=army[1]
 if(kind==='boss')e.def={...e.def,isBoss:true}
 else if(kind==='projectile')e.launch={x:0,y:0,z:-20}
 else if(kind==='seals'||kind==='guards')e[kind]=1
 else e.id=kind
 add(army[3]);add(e);add(army[0]);add(army[2])
 expect(line.hits.map(h=>h.enemy)).toEqual([army[0],e])
})
test('one arrow consumes one round and scales by 10 percentage points per hit before armour',()=>{
 const {game,line,army,add}=setup()
 for(const e of army){e.def={...e.def,armor:.4};add(e)}
 expect(game.fire()).toBe(true)
 const result=game.pierce(line)
 expect(game.ammo).toBe(0)
 expect(game.fire()).toBe(false)
 expect(result.contacts).toHaveLength(arrowLimit)
 expect(army.map(e=>250-e.hp)).toEqual([60,54,48,42,36,0,0,0])
 expect(result.total).toBe(240)
 expect(game.ultimate).toBe(Math.ceil(60/8))
})
test('only the first exposed weak spot can deal critical damage and charge the ultimate',()=>{
 const {game,army,line,add}=setup()
 for(const e of army){e.weak=true;e.def={...e.def,armor:0};add(e,-e.z,true)}
 const result=game.pierce(line)
 const first=250-army[0].hp
 expect(first).toBeGreaterThan(75)
 expect(250-army[1].hp).toBe(68)
 expect(game.ultimate).toBe(Math.ceil(first/8)+5)
 expect(result.total).toBe(army.reduce((n,e)=>n+250-e.hp,0))
})
test('reaching the quota stops the shot immediately without extra kills or rewards',()=>{
 const {game,army,line,add}=setup()
 game.kills=game.quota-2
 for(const e of army){e.hp=1;add(e)}
 const result=game.pierce(line)
 expect(result.kills).toBe(2)
 expect(result.total).toBe(2)
 expect(game.state).toBe('victory')
 expect(army[2].hp).toBe(1)
 expect(game.pierce(line).total).toBe(0)
})
test('a regular unzoomed shot hits only one enemy and other weapons and classic mode cannot pierce',()=>{
 const {game,army,line,add}=setup()
 for(const e of army)add(e)
 game.hit(army[0],2,false)
 expect(army[1].hp).toBe(250)
 game.switchWeapon(1)
 expect(game.pierce(line).total).toBe(0)
 game.switchWeapon(2)
 game.assault=false
 expect(game.pierce(line).total).toBe(0)
})
