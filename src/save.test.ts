import {it,expect} from 'vitest'
import {Game} from './game'
import {migrate,restore,snapshot} from './save'
it('validates checkpoints and rejects unsupported saves',()=>{
 const record={version:1,wave:4,hp:340,gold:45,gems:0,level:2,mana:30}
 expect(migrate(record)).toEqual(record)
 for(const invalid of [null,{...record,version:2},{...record,wave:11},{...record,hp:NaN}])expect(migrate(invalid)).toBeUndefined()
})
it('preserves pending and claimed rewards, without sharing mutable data',()=>{
 const g=new Game()
 g.start()
 g.state='intermission'
 g.gold=104
 g.cooldowns=[2,3]
 const pending=snapshot(g,104)
 expect(g.pickCard(0)).toBe(true)
 expect(g.evolve(0)).toBe(true)
 const claimed=snapshot(g,104)
 expect(migrate(pending)).toEqual({...claimed,tiers:[1,1,1],ranks:[0,0,0,0,0,0],gold:104,picked:-1})
 g.start()
 expect(restore(g,migrate(claimed)!)).toBe(104)
 expect(g.pickCard(1)).toBe(false)
 expect(g.gold).toBe(14)
 expect(g.tiers[0]).toBe(2)
 g.next()
 g.update(1)
 expect(g.wave).toBe(2)
 expect(claimed.cooldowns).toEqual([2,3])
 const combat=snapshot(g,0)
 g.start()
 restore(g,migrate(combat)!)
 expect(g.state).toBe('preparation')
 expect(g.ranks[0]).toBe(1)
 g.next()
 expect(g.wave).toBe(2)
})
it('rejects invalid tier, card, wave and timer data',()=>{
 const g=new Game()
 g.state='intermission'
 const data=snapshot(g,40)
 for(const invalid of [{tiers:[1,6,1]},{picked:0},{ranks:[1,,0,0,0,0]},{wave:10},{weapon:3},
 {ranks:[0,0,0,0,0,1],picked:5},{cooldowns:[-2,0]},{tiers:[1,1]},{intermission:false}]){
  expect(migrate({...data,...invalid})).toBeUndefined()
 }
})
