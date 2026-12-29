import {describe,expect,test} from 'vitest'
import {Game} from './game'
import {Workshop} from './workshop'
import {english} from './i18n'

function visit(){
 const g=new Game(),w=new Workshop()
 g.startCampaign('coast',45)
 g.state='intermission'
 g.wave=9;g.kills=70
 w.reset(g)
 let writes=0
 function press(...steps:string[]){
  for(const step of steps)w.handle(step,g,()=>{writes++})
 }
 press('construct')
 return {g,w,press,html:()=>w.html(g,0,''),writes:()=>writes}
}

describe('defense review and confirmation',()=>{
 test('preview is reversible and a stale or duplicate action cannot spend an order',()=>{
  const {g,w,press,writes,html}=visit()
  press('site-0','choose-ward','build-tower')
  expect(w.plan.current(g)).toEqual({kind:'ward',level:1,art:'ward'})
  expect(g.garrison.sites[0]).toBeNull()
  press('overview','site-3','build-tower','build-tower')
  expect(writes()).toBe(1)
  expect(g.garrison.sites[3]?.level).toBe(1)
  press('overview','site-3')
  expect(w.plan.current(g)?.level).toBe(2)
  press('inspect','build-tower')
  expect(w.plan.current(g)?.level).toBe(1)
  expect(writes()).toBe(1)
  press('inspect','build-tower','inspect','build-tower','inspect','build-tower')
  expect(writes()).toBe(3)
  expect(html()).toContain('Đã đạt bậc tối đa')
  expect(g.garrison.orders(g)).toBe(3)
 })

 test('a magic preview targets just the selected site and cancels without payment',()=>{
  const {g,w,press,writes,html}=visit()
  press('arts','site-1')
  expect(w.plan.selected).toBe(-1)
  press('construct','site-1','build-tower','change','element-ice','attune-flame')
  expect(w.plan.current(g)?.art).toBe('ice')
  expect(g.garrison.sites[1]?.art).toBe('arrow')
  expect(html()).toContain('Tháp Băng Phong')
  press('overview','site-1')
  expect(w.plan.current(g)?.art).toBe('arrow')
  press('element-lotus','attune-lotus')
  expect(writes()).toBe(1)
  expect(g.command.souls(g)).toBe(84)
  press('element-ice','attune-ice','attune-ice')
  expect(writes()).toBe(2)
  expect(g.command.souls(g)).toBe(56)
  expect(g.garrison.sites[1]?.art).toBe('ice')
  press('cards','construct')
  expect(w.plan.selected).toBe(-1)
  expect(w.plan.magic).toBe(false)
 })

 test('identical formations display capped group shield, and previewing a new element keeps the equipped ward',()=>{
  const {g,press,html}=visit()
  press('site-0','choose-ward','build-ward','inspect','build-ward','overview','site-1','choose-ward','build-ward','inspect')
  expect(html()).toContain('72 → <strong>72')
  expect(html()).toContain('Cùng hệ cộng tối đa 3 bậc')
  press('change','element-lotus')
  expect(g.garrison.maxShield).toBe(72)
  press('attune-lotus')
  expect(g.garrison.maxShield).toBe(84)
 })

 test('mobile and keyboard inputs use the same disabled states in both languages',()=>{
  const {g,press,html}=visit()
  g.kills=0;g.wave=3
  press('site-2','build-tower','inspect','build-tower','overview','site-1')
  expect(html()).toContain('Hết lệnh')
  press('build-tower','overview','site-2','change','element-thunder','attune-thunder')
  expect(g.garrison.sites[1]).toBeNull()
  expect(html()).toContain('Thiếu 32 Ma Hồn')
  expect(english('Thiếu 32 Ma Hồn')).toMatch(/32.*Souls/)
  expect(english('Cánh trái · Bệ trong · Chưa xây')).not.toMatch(/[À-ỹ]/)
  expect(g.garrison.sites[2]?.art).toBe('arrow')
 })
})
