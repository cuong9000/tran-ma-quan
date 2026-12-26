import {afterEach,describe,expect,test,vi} from 'vitest'
import {Game} from './game'
import {accuracy,clockText,grade,keepBest,landed,newRun,readBest,restoreRun} from './honours'
import {migrate,restore,snapshot} from './save'
import {campaigns} from './pass'
import type {Campaign} from './campaigns'

afterEach(()=>vi.unstubAllGlobals())

function storage(){
 const entries=new Map<string,string>()
 vi.stubGlobal('localStorage',{
  getItem:(key:string)=>entries.get(key)??null,
  setItem:(key:string,value:string)=>entries.set(key,value)
 })
 return entries
}

function win(id:Campaign='mountain'){
 const g=new Game()
 g.startPass(id)
 g.state='victory'
 g.wave=10
 Object.assign(g.run,{shots:5,hits:3,weakHits:1,seconds:132.8})
 return g
}

describe('Chiến tích',()=>{
 test('a shot from a multi-target weapon still has only one result',()=>{
  const g=new Game()
  g.startPass()
  g.switchWeapon(1)
  g.next(300)
  expect(g.fire()).toBe(true)
  expect(g.fire()).toBe(false)
  const target=g.enemies[21]
  const hits=g.detonate({x:target.x,y:target.y,z:target.z,lane:'land'},target,true)
  expect(hits.hits).toBeGreaterThan(1)
  landed(g.run,!!hits.direct)
  expect(g.run).toMatchObject({shots:1,hits:1,weakHits:1})
  expect(accuracy(g.run)).toBe('100%')
  g.update(2)
  g.fire()
  g.skill(2)
  g.update(1)
  expect(accuracy(g.run)).toBe('50%')
  expect(g.run.weakHits).toBe(1)
 })
 test('time includes initial gathering, but stops during pause, card choice, camp and defeat',()=>{
  const g=new Game()
  g.startPass('grove')
  g.next()
  g.update(2)
  g.pause()
  g.update(90)
  expect(g.run.seconds).toBeCloseTo(2)
  g.resume()
  g.wave=2
  g.kills=g.waveTarget
  g.openCards()
  g.update(60)
  expect(g.run.seconds).toBeCloseTo(2)
  g.next()
  g.update(1)
  expect(g.run.seconds).toBeCloseTo(3)
  g.state='intermission'
  g.update(50)
  g.state='defeat'
  g.update(20)
  expect(g.run.seconds).toBeCloseTo(3)
  g.startPass('coast')
  expect(g.run).toEqual(newRun())
 })
 test('only victory is graded, including exact health and accuracy thresholds',()=>{
  const g=win()
  g.hp=g.maxHp/2
  expect(grade(g)).toBe(3)
  g.hp--
  expect(grade(g)).toBe(2)
  Object.assign(g.run,{hits:599,shots:1000})
  expect(accuracy(g.run)).toBe('59%')
  expect(grade(g)).toBe(1)
  g.run=newRun()
  expect(accuracy(g.run)).toBe('—')
  expect(grade(g)).toBe(1)
  g.state='defeat'
  expect(grade(g)).toBe(0)
  expect(keepBest(g)).toBe(false)
  g.start('mountain')
  g.state='victory'
  expect(grade(g)).toBe(0)
  expect(keepBest(g)).toBe(false)
 })
 test('display times survive floating-point combat ticks and long runs',()=>{
  expect(clockText(0)).toBe('00:00')
  expect(clockText(59.999999999)).toBe('01:00')
  expect(clockText(3659.9)).toBe('01:00:59')
 })
 test('snapshot is independent and old or corrupt statistics never invalidate an otherwise valid camp',()=>{
  const g=win('abyss')
  g.wave=6
  g.state='intermission'
  g.kills=campaigns.abyss.totals[6]
  const data=snapshot(g,20)
  g.run.shots++
  const next=new Game()
  next.start()
  restore(next,migrate(data)!)
  expect(next.run).toEqual({...newRun(),shots:5,hits:3,weakHits:1,seconds:132.8})
  next.run.hits++
  expect(data.run?.hits).toBe(3)
  for(const run of [undefined,null,{}, {...data.run,hits:8},{...data.run,weakHits:4},{...data.run,seconds:Infinity},{...data.run,fromWave:5}]){
   const old=migrate({...data,run})
   expect(old).toBeDefined()
   restore(next,old!)
   expect(next.run).toEqual(newRun(7))
   expect(next.kills).toBe(g.kills)
   expect(next.campaign).toBe('abyss')
  }
  expect(restoreRun(newRun(4),6)).toEqual(newRun(4))
 })
 test('rank, then fastest full clear, per region across restarts',()=>{
  const entries=storage()
  for(const id of Object.keys(campaigns) as Campaign[]){
   const g=win(id)
   expect(readBest(id)).toBeUndefined()
   expect(keepBest(g)).toBe(true)
   expect(keepBest(g)).toBe(false)
   g.run.seconds=75
   g.hp=10
   expect(keepBest(g)).toBe(false)
   expect(readBest(id)).toEqual({stars:3,seconds:132,accuracy:'60%'})
   g.hp=g.maxHp
   expect(keepBest(g)).toBe(true)
   expect(readBest(id)?.seconds).toBe(75)
   g.run.fromWave=10
   g.run.seconds=9
   expect(keepBest(g)).toBe(false)
   expect(readBest(id)?.seconds).toBe(75)
  }
  expect(entries.size).toBe(5)
 })
 test('partial runs never set a full campaign time and invalid bests do not prevent playing',()=>{
  const entries=storage()
  const g=win('heaven')
  g.run.fromWave=7
  expect(keepBest(g)).toBe(true)
  expect(readBest('heaven')).toEqual({stars:3,seconds:null,accuracy:'—'})
  const key=Array.from(entries.keys())[0]
  for(const input of ['{','null','{"stars":100}','{"stars":2,"seconds":-3,"precision":101}']){
   entries.set(key,input)
   expect(readBest('heaven')).toBeUndefined()
  }
  expect(keepBest(g)).toBe(true)
  g.run.fromWave=1
  expect(keepBest(g)).toBe(true)
  expect(readBest('heaven')?.seconds).toBe(132)
 })
})
