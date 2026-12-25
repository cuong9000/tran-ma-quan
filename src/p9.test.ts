import {expect,test} from 'vitest'
import {Game} from './game'
import {snapshot,restore,migrate} from './save'

function begin(wave=1){
 const g=new Game()
 g.start();g.wave=wave;g.next()
 return g
}

test('fire locks the selected area, respects pause and burns over time',()=>{
 const g=begin(10),dragon=g.enemies[0],hp=dragon.hp
 expect(g.skill(2,()=>false)).toBe(false)
 expect(g.mana).toBe(100)
 expect(g.skill(2)).toBe(true)
 expect(g.mana).toBe(35)
 expect(g.cooldowns[2]).toBe(32)
 g.pause();g.update(6);g.resume();g.update(.5)
 expect(dragon.hp).toBe(hp)
 g.update(.1)
 expect(dragon.hp).toBe(hp-105)
 g.update(1.8)
 expect(dragon.hp).toBe(hp-171)
})
test('swords home on eight or fewer targets, award only one combo per kill',()=>{
 const g=begin()
 g.update(8.5)
 expect(g.enemies).toHaveLength(8)
 expect(g.skill(3)).toBe(true)
 expect(g.mana).toBe(20)
 expect(g.cooldowns[3]).toBe(45)
 g.update(.56)
 expect(g.combo).toBe(8)
 expect(g.comboBonus).toBe(25)
 expect(g.gold).toBe(8*8+25+40)
 expect(g.state).toBe('intermission')
 g.next()
 expect(g.combo).toBe(0)
})
test('charge earned from hits waives mana once, cooldown still applies',()=>{
 const g=begin(10)
 g.mana=0
 expect(g.skill(3)).toBe(false)
 while(g.ultimate<100&&g.enemies[0]?.hp)g.hit(g.enemies[0],2,true)
 expect(g.ultimate).toBe(100)
 expect(g.skill(3)).toBe(true)
 expect(g.ultimate).toBe(0)
 expect(g.mana).toBe(0)
 g.ultimate=100
 expect(g.skill(3)).toBe(false)
 expect(g.ultimate).toBe(100)
})
test('combo expires at four active seconds',()=>{
 const g=begin()
 g.update(2)
 for(const e of [...g.enemies])g.hit(e,2,true)
 expect(g.combo).toBe(2)
 g.pause();g.update(6);g.resume()
 expect(g.comboBonus).toBe(1)
 g.update(4)
 expect(g.combo).toBe(0)
})
test('save charge and cooldowns, upgrade legacy P8 saves',()=>{
 const g=begin()
 g.ultimate=87;g.cooldowns=[0,1,12,22]
 const record=snapshot(g,0)
 g.start();restore(g,migrate(record)!)
 expect(g.ultimate).toBe(87)
 expect(g.cooldowns).toEqual([0,1,12,22])
 g.start();restore(g,migrate({...record,ultimate:undefined,cooldowns:[0,1]})!)
 expect(g.cooldowns).toEqual([0,1,0,0])
 expect(g.ultimate).toBe(0)
 expect(migrate({...record,ultimate:101})).toBeUndefined()
})
