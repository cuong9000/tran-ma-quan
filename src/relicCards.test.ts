import {test,expect} from 'vitest'
import {Game} from './game'
import {Workshop} from './workshop'
import {cards} from './progression'
import {english} from './i18n'
import {snapshot,migrate,restore} from './save'

function draw(){
 const g=new Game(),w=new Workshop()
 g.startCampaign('coast',55)
 g.state='intermission';g.wave=6;g.kills=200
 g.ranks=[0,1,2,0,0,1]
 g.gold=345;g.gems=4
 w.reset(g)
 let saves=0
 const press=(action:string)=>w.handle(action,g,()=>saves++)
 return {g,w,press,saves:()=>saves}
}

test('rarity reflects the offered tier and browsing never consumes a choice',()=>{
 const {g,w,press,saves}=draw()
 const old=structuredClone(snapshot(g,0))
 const html=w.html(g,0,'')
 for(const [i,t] of ['Linh phẩm','Tiên phẩm','Thần phẩm'].entries()){
  expect(html).toContain('data-art="'+i+'" data-rank="'+(i+1)+'"')
  expect(html).toContain(t)
  expect(english(t)).not.toBe(t)
  press('select-'+i)
  expect(w.chosen).toBe(i)
 }
 press('select-5')
 expect(w.chosen).toBe(2)
 expect(g.pendingCards).toBe(2)
 expect(snapshot(g,0)).toEqual(old)
 expect(saves()).toBe(0)
})

test('capture the right model before advancing the hand and persist the last selection once',()=>{
 const {g,w,press,saves}=draw()
 press('select-2')
 press('claim')
 expect(w.absorbed).toEqual({id:2,index:2,rank:3})
 expect(g.offers).toEqual([3,4,5])
 expect(g.pendingCards).toBe(1)
 expect(w.chosen).toBe(4)
 press('select-5')
 expect(w.absorbed).toBeUndefined()
 press('claim')
 expect(w.absorbed).toEqual({id:5,index:2,rank:2})
 expect(g.pendingCards).toBe(0)
 expect(g.picked).toBe(5)
 expect([g.gold,g.gems]).toEqual([345,4])
 press('claim')
 expect(w.absorbed).toBeUndefined()
 expect(saves()).toBe(2)
 const data=migrate(snapshot(g,0))!
 expect(data).toBeDefined()
 const restored=new Game()
 restore(restored,data)
 w.reset(restored)
 expect(restored.ranks).toEqual([0,1,3,0,0,2])
 expect(w.chosen).toBe(5)
 const html=w.html(restored,0,'')
 expect(html).not.toContain('data-a="claim"')
 expect(html).toContain('data-art="5" data-rank="2"')
 expect(html).toContain('Đã nhận '+cards[5].name)
})

test('a reserved card can be used mid-battle without starting a new wave or enabling camp actions',()=>{
 const {g,w,press}=draw()
 g.next()
 const wave=g.wave
 expect(g.openCards()).toBe(true)
 w.reset(g)
 expect(w.html(g,0,'')).not.toContain('data-a="training"')
 press('training')
 expect(w.page).toBe('rewards')
 press('select-0')
 press('claim')
 expect(g.ranks[0]).toBe(1)
 expect(g.pendingCards).toBe(1)
 g.next()
 expect(g.state).toBe('combat')
 expect(g.wave).toBe(wave)
 expect(g.pendingCards).toBe(1)
})

test('legacy camps use the same six relics and ranks, including a final tier',()=>{
 const g=new Game(),w=new Workshop()
 g.start()
 g.wave=5;g.state='intermission'
 g.ranks=[2,1,0,0,0,0]
 w.reset(g)
 w.handle('select-0',g,()=>{})
 w.handle('claim',g,()=>{})
 expect(g.picked).toBe(0)
 expect(w.absorbed?.rank).toBe(3)
 expect(w.html(g,0,'')).toContain('data-art="0" data-rank="3"')
})
