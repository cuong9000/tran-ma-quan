import {expect,test} from 'vitest'
import {Game,frostDuration} from './game'
import {campaigns} from './pass'
import type {Campaign} from './campaigns'
import {imprint,launch,stepArc,type Element} from './convergence'
import {ritualName,ultimates} from './ascension'
import {fronts} from './assault'

function finalBattle(zone:Campaign){
 const g=new Game()
 const events:string[]=[]
 g.onRitual=(_,event)=>events.push(event)
 g.startPass(zone)
 g.wave=10
 g.kills=campaigns[zone].totals[9]
 g.next(300)
 g.update(9)
 const boss=g.enemies.find(e=>e.id===fronts[zone].boss)!
 expect(boss?.phase).toBe(0)
 expect(boss.awakening).toBeUndefined()
 boss.hp=Math.floor(boss.maxHp*.66)
 g.update(.1)
 return {g,boss,events}
}

test.each(Object.keys(campaigns) as Campaign[])('%s enters two forms, stops the first ritual and releases the next only once',zone=>{
 const {g,boss,events}=finalBattle(zone)
 expect(ritualName(boss)).toBe(ultimates[zone])
 expect(boss.awakening).toMatchObject({phase:1,hits:3})
 for(let n=0;n<3;n++)g.hit(boss,0,false)
 expect(boss.awakening?.broken).toBe(true)
 g.update(3.75)
 expect(events).toEqual(['begin','break'])
 boss.hp=Math.floor(boss.maxHp*.33)
 g.update(.1)
 expect(boss.awakening).toMatchObject({phase:2,hits:4,broken:false})
 const hp=boss.hp,wall=g.hp
 g.update(3.1)
 expect(events).toEqual(['begin','break','begin','release'])
 if(zone==='grove')expect(boss.hp).toBeGreaterThan(hp)
 if(zone==='grove'||zone==='abyss')expect(g.hp).toBeLessThan(wall)
 else {
  const [id,n]=({mountain:['firestone',3],coast:['naval_shell',2],heaven:['sky_blade',7]} as const)[zone]
  expect(g.enemies.filter(e=>e.id===id&&e.launch).length).toBeGreaterThanOrEqual(n)
 }
 g.update(1)
 expect(events.filter(e=>e==='release')).toHaveLength(1)
})

test('ice pauses the ritual and lightning only interrupts once it reaches the same target',()=>{
 const {g,boss,events}=finalBattle('coast')
 const left=boss.awakening!.left
 expect(g.skill(0)).toBe(true)
 g.update(.5)
 expect(boss.awakening!.left).toBe(left)
 expect(g.skill(1,e=>e===boss)).toBe(true)
 g.update(.25)
 expect(g.elements.hits).toBe(0)
 const before=boss.hp
 g.update(.08)
 expect(boss.hp).toBeLessThan(before)
 expect(g.elements.text(g.run.seconds)).toContain('Băng Lôi ×1')
 expect(boss.mark).toBeUndefined()
 expect(events).toEqual(['begin','break'])
 g.update(frostDuration+4)
 expect(events).toEqual(['begin','break'])
 g.startPass('heaven')
 expect(g.elements.hits).toBe(0)
 expect(g.elements.text(0)).toBe('')
})

test('weak-point hits count twice and the reaction window expires after four seconds',()=>{
 const {g,boss}=finalBattle('grove')
 boss.weak=true
 g.hit(boss,0,true)
 expect(boss.awakening!.hits).toBe(1)
 expect(imprint(boss,'fire',1)).toBeUndefined()
 expect(g.elements.text(2,boss)).toBe('Hỏa · Phối phép khác trong 3 s')
 expect(g.elements.text(5,boss)).toBe('')
 expect(imprint(boss,'frost',5)).toBeUndefined()
 expect(imprint(boss,'frost',6)).toBeUndefined()
 expect(imprint(boss,'fire',9.999)?.name).toBe('Băng Hỏa')
 expect(boss.mark).toBeUndefined()
 expect(g.elements.text(10,boss)).toBe('')
})

test('a frozen boss keeps the full remaining time even on the exact thaw frame',()=>{
 const {g,boss,events}=finalBattle('mountain')
 const left=boss.awakening!.left
 expect(g.skill(0)).toBe(true)
 g.update(frostDuration)
 expect(boss.frozen).toBe(0)
 expect(boss.awakening!.left).toBeCloseTo(left)
 g.update(left-.01)
 expect(events).toEqual(['begin'])
 g.update(.02)
 expect(events).toEqual(['begin','release'])
})

test('casting ice second consumes a live mark on its bearer only',()=>{
 const {g,boss,events}=finalBattle('coast')
 const other=g.enemies.find(e=>e!==boss&&!e.hidden&&!e.launch)!
 expect(g.skill(1,e=>e===boss)).toBe(true)
 g.update(.31)
 const hp=boss.hp,untouched=other.hp
 expect(g.skill(0)).toBe(true)
 expect(boss.hp).toBe(hp-62)
 expect(other.hp).toBe(untouched)
 expect(other.mark?.element).toBe('frost')
 expect(boss.mark).toBeUndefined()
 expect(g.elements.hits).toBe(1)
 expect(events).toEqual(['begin','break'])
})

test('all six reactions work in both orders, with one consumed mark per target',()=>{
 const {boss}=finalBattle('heaven')
 const elements:Element[]=['storm','fire','swords','frost']
 const names=new Set<string>()
 for(const [i,first] of elements.entries())for(const next of elements.slice(i+1)){
  expect(imprint(boss,first,1)).toBeUndefined()
  const reaction=imprint(boss,next,2)!
  names.add(reaction.name)
  expect(reaction.multiplier).toBeGreaterThan(1)
  expect(imprint(boss,next,3)).toBeUndefined()
  expect(imprint(boss,first,4)).toMatchObject({name:reaction.name,multiplier:reaction.multiplier})
 }
 expect(names.size).toBe(6)
})

test('meteor burn does not reapply the fire mark or trigger repeat reactions',()=>{
 const {g,boss}=finalBattle('grove')
 let count=0
 g.onReaction=e=>{if(e===boss)count++}
 expect(g.skill(0)).toBe(true)
 expect(g.skill(2,e=>e===boss)).toBe(true)
 g.update(.56)
 expect(count).toBe(1)
 g.update(3.8)
 expect(count).toBe(1)
 expect(boss.mark).toBeUndefined()
})

test('knock-up follows a gravity arc and leaves no altitude drift on landing',()=>{
 const {g,boss}=finalBattle('grove')
 launch(boss,1)
 expect(boss.toss).toBeUndefined()
 const e=g.enemies.find(e=>e.warband)!
 launch(e,1)
 const y=e.y,{duration,peak}=e.toss!
 stepArc(e,duration/2)
 expect(e.y).toBeCloseTo(y+peak)
 e.y-=e.toss!.lift
 stepArc(e,duration/2)
 expect(e.toss).toBeUndefined()
 expect(e.y).toBeCloseTo(y)
})
