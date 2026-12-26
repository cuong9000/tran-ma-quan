import {expect,test} from 'vitest'
import {Vector3} from 'three'
import {Game,type Enemy} from './game'
import {fuse,centre,fraction,blastRadius,type Blast} from './cannon'
import {fieldHeight,type Campaign} from './campaigns'
import {beachEye,sandHeight,shoreDepth} from './shore'

test('the new shoreline crosses every lane, including the former causeway',()=>{
 const keep=new Vector3(0,beachEye,0)
 for(const [x,z] of [[0,-10],[-14,-28],[17,-33.9],[-19,-48],[22,-45],[0,-80]]){
  const point=new Vector3(x,sandHeight(z),z)
  const dir=point.clone().sub(keep).normalize()
  const hit=fuse('coast',keep,dir,120,[],undefined,true)!
  expect(hit.lane).toBe(z<=-shoreDepth?'sea':'land')
  expect(hit.distance).toBeCloseTo(point.distanceTo(keep))
  expect(hit.y).toBeCloseTo(point.y)
  expect(fuse('coast',keep,dir,hit.distance-.1,[],undefined,true)).toBeUndefined()
 }
})

test('splash reaches men on the ramp and in the water but not troops farther up the beach',()=>{
 const g=new Game()
 g.startPass('coast')
 g.next()
 g.update(13.9)
 const at:Blast={lane:'sea',x:0,y:0,z:-35}
 const party=g.enemies.filter(e=>e.beach&&Math.abs(e.x)<5)
 const ashore=party.find(e=>e.z> -shoreDepth)!
 const wading=party.find(e=>e.z<=-shoreDepth)!
 expect(fraction(at,wading)).toBeGreaterThan(0)
 expect(fraction(at,ashore)).toBe(0)
 expect(fraction({...at,x:12},wading)).toBe(0)
})

function siege(region:Campaign){
 const g=new Game()
 g.start(region,true)
 g.switchWeapon(1)
 g.next()
 return g
}
const eye=new Vector3(0,7,0)
const aim=(x:number,y:number,z:number)=>new Vector3(x,y,z).sub(eye).normalize()
test('ground and water solutions stay within range and follow the rising mountain slope',()=>{
 const bridge=fuse('coast',eye,aim(-19,1,-48),120,[])
 expect(bridge?.lane).toBe('land')
 expect(bridge?.y).toBeCloseTo(1)
 const sea=fuse('coast',eye,aim(30,0,-48),120,[])
 expect(sea?.lane).toBe('sea')
 expect(sea?.y).toBeCloseTo(0)
 const hill=fuse('mountain',eye,aim(0,fieldHeight(106),-106),120,[])!
 expect(hill.distance).toBeLessThanOrEqual(120)
 expect(hill.z).toBeCloseTo(-106,1)
 expect(hill.y).toBeCloseTo(fieldHeight(-hill.z),2)
 expect(fuse('abyss',eye,aim(0,1,-122),120,[])).toBeUndefined()
 expect(fuse('grove',eye,aim(0,18,-42),120,[])).toBeUndefined()
})

test('aerial fuse stays on the sight ray, ignores empty sky and does not follow a moving fox',()=>{
 const g=siege('heaven')
 const e=g.enemies.find(e=>e.id==='cloud_fox')!
 g.enemies=[e]
 Object.assign(e,{x:3,y:17,z:-45,arrival:undefined})
 const dir=aim(0,17,-45)
 const plan=fuse('heaven',eye,dir,120,g.enemies)!
 expect(plan.lane).toBe('sky')
 expect(plan.x).toBeCloseTo(0)
 expect(plan.y).toBeCloseTo(17)
 expect(fraction(plan,e)).toBeGreaterThan(0)
 e.y+=blastRadius.sky+1
 expect(g.detonate(plan).hits).toBe(0)
 expect(fuse('heaven',eye,dir,120,[e])).toBeUndefined()
})

test.each(['coast','grove','mountain','abyss','heaven'] as const)('%s direct cannon impact damages each neighbour once and respects the edge',region=>{
 const g=siege(region)
 const id={coast:'light_warship',grove:'thorn_imp',mountain:'vanguard',abyss:'dread_guard',heaven:'cloud_fox'}[region]
 const units=g.enemies.filter(e=>e.id===id&&!e.guardFor)
 const p=centre(units[0])
 const radius=blastRadius[p.lane]
 const [main,close,edge,miss]=units
 g.enemies=[main,close,edge,miss]
 for(const [i,e] of g.enemies.entries())Object.assign(e,{x:[0,2,radius,radius+.01][i],y:p.y,z:-43,hp:300,maxHp:300})
 const report=g.detonate(centre(main),main)
 expect(report.hits).toBe(3)
 expect(report.direct).toBe(300-main.hp)
 expect(report.total).toBe(1200-g.enemies.reduce((n,e)=>n+e.hp,0))
 expect(main.hp).toBeLessThan(close.hp)
 expect(close.hp).toBeLessThanOrEqual(edge.hp)
 expect(edge.hp).toBeLessThan(300)
 expect(miss.hp).toBe(300)
 expect(g.ultimate).toBe(Math.ceil(report.direct/8))
})

test('splash cannot reveal hidden enemies, bypass a boss, hit another lane or clear airborne ammunition',()=>{
 const e=siege('grove').enemies[0]
 const at=centre(e)
 for(const change of [{hidden:true},{def:{...e.def,isBoss:true}},{def:{...e.def,lane:'sea'}},{id:'abyss_ward'},{id:'sword_circle'},{launch:{x:0,y:0,z:0}}]){
  expect(fraction(at,{...e,...change} as Enemy)).toBe(0)
 }
})
test('a point between enemies can finish the quota, with no late kills or double rewards',()=>{
 const g=siege('mountain')
 const pack=g.enemies.filter(e=>e.id==='vanguard').slice(0,7)
 for(const [i,e] of pack.entries())Object.assign(e,{x:i-3,z:-25,y:1})
 g.enemies=pack.slice()
 g.kills=g.quota-2
 const at:Blast={x:0,y:1,z:-24,lane:'land'}
 g.pause()
 expect(g.detonate(at).hits).toBe(0)
 g.resume()
 expect(g.detonate(at)).toMatchObject({direct:0,hits:2,kills:2})
 expect(g.state).toBe('victory')
 expect(pack.filter(e=>e.hp===0)).toHaveLength(2)
 const gold=g.gold
 expect(g.detonate(at).total).toBe(0)
 expect(g.gold).toBe(gold)
})
test('10-wave campaigns keep their original single-target cannon outside Sơn Môn',()=>{
 const g=new Game()
 g.start('coast')
 g.next()
 g.update(3)
 const e=g.enemies[0]
 const second={...e,uid:777}
 g.enemies.push(second)
 expect(g.detonate(centre(e)).total).toBe(0)
 g.hit(e,1,false)
 expect(second.hp).toBe(second.maxHp)
})
