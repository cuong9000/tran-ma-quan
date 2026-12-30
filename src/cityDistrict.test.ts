import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {Workshop} from './workshop'
import type {Campaign} from './campaigns'
import {branches} from './training'
import {cityWorks} from './cityWorks'
import {citySanctum} from './citySanctum'
import {disposeBastionScene} from './bastionWorld'

function camp(zone?:Campaign){
 const g=new Game(),w=new Workshop()
 if(zone)g.startCampaign(zone,42)
 else g.start()
 g.state='intermission'
 g.gold=3000;g.gems=10;g.wave=6
 w.reset(g)
 let saves=0
 const press=(...keys:string[])=>{
  for(const key of keys)w.handle(key,g,()=>saves++)
  return saves
 }
 return {g,w,press,html:()=>w.html(g,0,'')}
}

for(const zone of ['coast','grove','mountain','heaven','abyss'] as const){
 test(zone+' shares four real sites with the city and never charges for inspections',()=>{
  const {g,w,press,html}=camp(zone)
  press('training')
  expect(html().match(/data-pad=/g)).toHaveLength(4)
  expect(html()).toContain('preview-dragon')
  expect(html()).not.toContain('summon-dragon')
  const orders=g.garrison.orders(g)
  for(let i=0;i<4;i++){
   expect(press('citypost-'+i,'choose-ward')).toBe(0)
   expect(w.plan.selected).toBe(i)
   expect(w.plan.current(g)).toEqual({level:1,art:'ward',kind:'ward'})
   press('overview','cards')
   expect(w.page).toBe('training')
   expect(w.detail).toBe(false)
  }
  expect(g.garrison.orders(g)).toBe(orders)
  expect(press('citypost-3','choose-ward','build-ward','build-ward')).toBe(1)
  expect(g.garrison.orders(g)).toBe(orders-1)
  expect(g.garrison.sites[3]?.level).toBe(1)
  press('overview','cards')
  expect(html().match(/city-pad occupied/g)).toHaveLength(1)
  expect(press('branch-walls','cityfort','cards','cards')).toBe(1)
  expect(w.page).toBe('rewards')
  expect(g.gold).toBe(3000)
 })
}

test('forge returns to city only when entered from there, with one save per purchase',()=>{
 const {g,w,press}=camp('coast')
 expect(press('training','branch-repair','train-repair','cityforge')).toBe(1)
 expect(w.forging).toBe(true)
 const tier=g.tiers[w.weapon]
 expect(press('evolve','cards')).toBe(2)
 expect(g.tiers[w.weapon]).toBe(tier+1)
 expect(g.training.repair).toBe(1)
 expect(w.page).toBe('training')
 expect(press('cards','forge','cards','construct','cards')).toBe(2)
 expect(w.page).toBe('rewards')
})

test('no city defense actions in legacy training or during a mid-wave card break',()=>{
 const {html,w,press}=camp()
 press('training','citypost-1','cityfort')
 expect(html()).not.toMatch(/data-pad=|preview-dragon|cityfort/)
 expect(w.page).toBe('training')
 const unified=camp('mountain')
 unified.g.cardBreak=true
 expect(unified.press('training','citypost-0','build-tower','cityforge','evolve')).toBe(0)
 expect(unified.w.page).toBe('rewards')
})

test('scaffolds only show during assembly, share buffers and do not affect the gate or hall',()=>{
 const scene=new T.Scene(),env=new T.Texture(),works=cityWorks(),hall=citySanctum()
 scene.add(works.root,hall.root)
 const meshes=works.root.children as T.InstancedMesh[]
 expect(meshes).toHaveLength(3)
 const buffers=meshes.map(m=>m.instanceMatrix)
 for(const key of branches)for(const rank of [1,2,3]){
  for(const t of [-1,0,.17,.56,.75,1]){
   works.update(key,rank,t)
   expect(works.root.visible).toBe(key!=='walls'&&t>=0&&t<.74)
   for(const [i,m] of meshes.entries()){
    expect(m.instanceMatrix).toBe(buffers[i])
    expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
   }
  }
 }
 hall.update(1)
 const seal=hall.root.getObjectByName('Spirit seal')!
 expect(seal.rotation.y).toBeGreaterThan(0)
 hall.update(0)
 expect(seal.rotation.y).toBe(0)
 let released=0
 meshes.forEach(m=>m.addEventListener('dispose',()=>released++))
 disposeBastionScene(scene,env)
 expect(released).toBe(3)
 env.dispose()
})
