import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {Workshop} from './workshop'
import {branches,training,initialTraining} from './training'
import {trainingGate} from './trainingGate'
import {fortressFx} from './fortressFx'
import {terraceLayout} from './gateTerrace'
import {english} from './i18n'

function screen(){
 const g=new Game(),ui=new Workshop()
 g.start()
 g.wave=5;g.state='intermission';g.gold=2000
 ui.reset(g)
 let writes=0
 const run=(a:string)=>ui.handle(a,g,()=>writes++)
 const html=()=>ui.html(g,0,'')
 run('training')
 return {g,ui,run,html,saves:()=>writes}
}

test('branch focus can be replayed or dismissed and never applies an upgrade',()=>{
 const {g,ui,run,html,saves}=screen()
 expect(ui.detail).toBe(false)
 for(const key of branches){
  run('branch-'+key)
  const old=ui.trainingCue
  expect(ui.detail).toBe(true)
  expect(html()).toContain('demonstration')
  run('branch-'+key)
  expect(ui.trainingCue).toBeGreaterThan(old)
  run('train-'+(key==='walls'?'mana':'walls'))
  expect(html()).not.toContain('upgrade-success')
 }
 run('wide')
 expect([ui.branch,ui.detail,saves(),g.training,g.gold]).toEqual(['walls',false,0,initialTraining(),2000])
 run('branch-power');run('cards');run('training')
 expect(ui.detail).toBe(false)
 expect(ui.branch).toBe('walls')
})

test.each(branches)('only paid %s ranks give the matching receipt, even at max',key=>{
 const {g,run,html,saves}=screen()
 run('branch-'+key)
 for(const [n,cost] of training[key].cost.entries()){
  g.gold=cost-1
  run('train-'+key)
  expect(html()).not.toContain('upgrade-success')
  expect(html()).toContain('Thiếu 1 Kim Nguyên')
  expect(saves()).toBe(n)
  g.gold=cost
  run('train-'+key)
  expect([g.gold,saves(),g.training[key]]).toEqual([0,n+1,n+1])
  expect(html()).toContain(key!=='walls'&&n===0?'Xây dựng thành công':'Nâng bậc thành công')
  expect(html()).not.toContain('demonstration')
  if(key==='power'&&n===0)expect(html()).toContain('100% → <strong>115%</strong>')
  if(key==='haste'&&n===1)expect(html()).toContain('10% → <strong>20%</strong>')
 }
 expect(html()).toContain('Đã đạt bậc tối đa')
 expect(html()).not.toContain('data-a="train-'+key+'"')
 g.gold=1000
 run('train-'+key)
 expect([g.gold,saves()]).toEqual([1000,3])
 expect(html()).not.toContain('upgrade-success')
})

test('weapon success belongs to a completed evolution and clears on another selection',()=>{
 const {g,run,html,saves}=screen()
 run('forge')
 g.gold=0
 run('evolve')
 expect(html()).not.toContain('upgrade-success')
 g.gold=700;g.gems=10
 run('evolve')
 expect(html()).toContain('upgrade-success')
 expect(saves()).toBe(1)
 run('weapon-1')
 expect(html()).not.toContain('upgrade-success')
 expect(english('Nâng bậc thành công')).toBe('Upgrade successful')
})

test('a demonstration never equips gate armor and reduced motion suppresses the ward',()=>{
 const gate=trainingGate()
 gate.pose(0,0,.65,-1,false)
 expect(gate.root.children.map(o=>o.visible)).toEqual([true,false,false,false,true])
 gate.pose(2,2,-1,.5,true)
 expect(gate.root.children.map(o=>o.visible)).toEqual([true,true,true,false,false])
 gate.pose(4,3,-1,-1,false)
 expect(gate.root.children.map(o=>o.visible)).toEqual([true,true,true,true,false])
})

test('combat mounts rank accents at the landing, resets on new runs and clears on disposal',()=>{
 const scene=new T.Scene(),fx=fortressFx(scene),g=new Game()
 for(const zone of ['coast','mountain','grove','heaven','abyss'] as const){
  g.startCampaign(zone,42)
  g.state='intermission'
  const tick=()=>fx.update(g,.016,false,false,false)
  tick()
  const crest=scene.getObjectByName('Fort and spell ranks')!
  expect(crest.children).toHaveLength(0)
  g.gold=1500
  for(const key of branches){
   expect(g.train(key)).toBe(true)
   g.state='combat';tick()
   expect(crest.visible).toBe(true)
   expect(crest.children).toHaveLength(key==='walls'?1:2)
   const {top}=terraceLayout(zone)
   expect(crest.position.y).toBeCloseTo(top)
   expect(new T.Box3().setFromObject(crest).max.y).toBeLessThan(top+.48)
   const mesh=crest.children[0]
   tick()
   expect(crest.children[0]).toBe(mesh)
   g.state='intermission'
  }
  fx.update(g,0,true,false,true)
  expect(crest.visible).toBe(false)
 }
 fx.dispose()
 expect(scene.children.length).toBe(0)
})

test('the court has a standing gate, four foundations and no payment control until focus',()=>{
 const {g,html,run,saves}=screen()
 const plus=()=>html().match(/class="site-plus"/g)?.length??0
 expect(plus()).toBe(4)
 expect(html().match(/data-site=/g)).toHaveLength(5)
 expect(html()).not.toContain('training-info')
 expect(html()).not.toContain('data-a="train-')
 run('train-walls')
 expect([saves(),g.gold,g.training.walls]).toEqual([0,2000,0])
 run('branch-repair')
 expect(html()).toContain('Tiệm rèn')
 expect(html()).toContain('Nền móng')
 expect(html()).toContain('>Xây dựng<')
 run('train-repair')
 expect([saves(),g.gold,g.training.repair]).toEqual([1,1940,1])
 expect(html()).toContain('>Nâng bậc<')
 run('wide')
 expect(plus()).toBe(3)
 expect(html()).toContain('Tu bổ</span><b>I</b>')
 expect(english('Xây dựng thành công')).toBe('Construction complete')
})
