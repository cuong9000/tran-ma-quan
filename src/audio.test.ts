import {expect,test} from 'vitest'
import {Euler,Vector3} from 'three'
import {makeFoley,type FoleyId} from './foley'
import {defaults,preferences} from './preferences'
import {scoreFor} from './sound'
import {Game} from './game'
import {ImpactRoll,panOf} from './impact'

test('P7 settings keep the existing channels and controls across migration',()=>{
 const legacy={quality:0,sensitivity:2.2,invert:true,reduced:true,volume:.41,sfx:0}
 const migrated=preferences(legacy)
 expect(migrated).toEqual({...defaults,...legacy})
 migrated.volume=1
 expect(preferences(null).volume).toBe(.5)
})

test('invalid settings fall back individually without losing valid settings',()=>{
 expect(preferences({quality:19,muted:'false',sfx:-3,volume:200,music:NaN,shake:false,sensitivity:0})).toEqual(
  {...defaults,volume:1,sfx:0,shake:false,sensitivity:.2})
 expect(preferences({sensitivity:9,quality:1.5,reduced:'true',music:Infinity})).toEqual({...defaults,sensitivity:3})
})

test('pause keeps the wave score, entering the courtyard or an outcome stops it',()=>{
 for(const wave of [1,5,9,10]){
  expect(scoreFor('combat',wave)).toBe(wave===10?'tempest':'siege')
  expect(scoreFor('paused',wave)).toBe(scoreFor('combat',wave))
  for(const s of ['menu','preparation','intermission'] as const)expect(scoreFor(s,wave)).toBe('lanterns')
  for(const s of ['victory','defeat'] as const)expect(scoreFor(s,wave)).toBeNull()
 }
})

test('effects are cached, finite, have headroom and quiet endpoints',()=>{
 const ctx={sampleRate:44100,createBuffer(channels:number,n:number){
  expect(channels).toBe(1)
  const samples=new Float32Array(n)
  return {getChannelData:()=>samples}
 }} as unknown as BaseAudioContext
 const names:FoleyId[]=['tap','back','draw','load','ready','hit','critical','ice','thunder',
  'march','danger','screech','ratchet','forge','loot','win','loss','bow','bolt']
 for(const name of names){
  const buf=makeFoley(ctx,name)
  expect(makeFoley(ctx,name)).toBe(buf)
  const samples=buf.getChannelData(0)
  expect(samples[0]).toBeCloseTo(0,5)
  expect(samples.at(-1)).toBeCloseTo(0,5)
  expect(samples.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0)).toBeCloseTo(.7,5)
 }
})

test('stereo placement follows the camera and keeps the far ear audible',()=>{
 const land={x:-20,z:-50},sea={x:19,z:-50}
 expect(panOf(land,0)).toBeLessThan(0)
 expect(panOf(sea,0)).toBeGreaterThan(0)
 expect(panOf(land,Math.atan(.4)*180/Math.PI)).toBeCloseTo(0,7)
 expect(panOf(land,55)).toBeGreaterThan(0)
 expect(panOf(sea,90)).toBeLessThan(1)
})

test('roll decays, respects reduced motion and never moves the centre ray',()=>{
 const roll=new ImpactRoll()
 roll.kick(.83);roll.kick(1)
 const aim=(k:number)=>new Vector3(0,0,-1).applyEuler(new Euler(-.3,.45,k,'YXZ'))
 const k=roll.update(.02,true)
 expect(k).toBeGreaterThan(0)
 expect(k).toBeLessThanOrEqual(.011)
 expect(aim(k).distanceTo(aim(0))).toBeLessThan(1e-10)
 for(let i=0;i<20;i++)roll.update(.02,true)
 expect(roll.update(0,true)).toBe(0)
 roll.kick(.5)
 expect(roll.update(.01,false)).toBe(0)
 expect(roll.update(.01,true)).toBe(0)
})

test('one warning per dragon surge, no repeated alert during freeze or pause',()=>{
 const game=new Game(),events:string[]=[]
 game.onThreat=(type,e)=>{if(e.def.isBoss)events.push(type)}
 game.start();game.wave=10;game.next()
 game.update(4.6)
 expect(events).toEqual(['warning'])
 const dragon=game.enemies.find(e=>e.def.isBoss)!
 dragon.frozen=1
 game.update(1.1);game.pause();game.update(30);game.resume();game.update(2)
 expect(events).toEqual(['warning'])
 game.update(.4)
 expect(events).toEqual(['warning','strike'])
 game.update(7)
 expect(events).toEqual(['warning','strike','warning','strike'])
})
