import {afterEach,expect,test,vi} from 'vitest'
import {atlasProgress} from './atlasProgress'
import {Game} from './game'
import {snapshot,type RecordV1} from './save'

afterEach(()=>vi.unstubAllGlobals())

const oldCoast:RecordV1={version:1,wave:4,hp:50,gold:0,gems:0,level:1,mana:0}

test('atlas keeps the five pins in map order and counts cleared waves, not upcoming waves',()=>{
 const g=new Game()
 g.startPass('heaven')
 g.wave=6
 g.state='intermission'
 const heaven=Object.freeze(snapshot(g,0))
 const grove={...heaven,campaign:'grove' as const,intermission:false,wave:10}
 const slots=Object.freeze({heaven,coast:oldCoast,grove})
 const pins=atlasProgress(slots,()=>undefined)
 expect(pins.map(p=>p.completed)).toEqual([0,3,9,6,0])
 expect(pins[3].save).toBe(heaven)
 expect(pins.every(p=>!p.best)).toBe(true)
})

test('current clears take priority over legacy clears, then difficulty takes priority over stars',()=>{
 const medal=Object.freeze({stars:3,seconds:701,accuracy:'85%'})
 const pins=atlasProgress({coast:oldCoast},(id,mode,paced)=>{
  if(id==='coast'&&paced&&mode==='nightmare')return {stars:1,seconds:null,accuracy:'—'}
  if(id==='coast'&&(!paced||mode==='normal'))return medal
  if(id==='abyss'&&!paced)return medal
 })
 expect(pins[1].best).toEqual({stars:1,seconds:null,accuracy:'—',mode:'nightmare',legacy:false})
 expect(pins[1].completed).toBe(3)
 expect(pins[4].best).toEqual({...medal,mode:'calamity',legacy:true})
 expect(pins[4].completed).toBe(0)
 expect(pins.filter(p=>p.best)).toHaveLength(2)
})

test('unavailable storage and corrupt medals leave other map data intact',()=>{
 const getItem=vi.fn((key:string)=>{
  if(key==='tmqHonours.battle.mountain')return '{'
  if(key==='tmqHonours.battle.grove')return JSON.stringify({stars:2,seconds:900,precision:63})
  throw new Error('Storage unavailable')
 })
 const setItem=vi.fn()
 vi.stubGlobal('localStorage',{getItem,setItem})
 const pins=atlasProgress({coast:oldCoast})
 expect(pins[0].best).toBeUndefined()
 expect(pins[1].save).toBe(oldCoast)
 expect(pins[2].best).toEqual({stars:2,seconds:900,accuracy:'63%',mode:'normal',legacy:false})
 expect(setItem).not.toHaveBeenCalled()
})
