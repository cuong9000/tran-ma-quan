import {describe,expect,it} from 'vitest'
import {Game} from './game'
import {briefing} from './briefing'
import {commandPanel} from './commandPanel'
import {summons,summonsList} from './command'
import {english} from './i18n'
import {arsenal} from './arsenal'
import {Workshop} from './workshop'

describe('Thiên Cơ Đài',()=>{
 it('offers the same free inspection for all five passes, with live costs and the actual shortcuts',()=>{
  for(const campaign of ['coast','mountain','grove','heaven','abyss'] as const){
   const g=new Game()
   g.startCampaign(campaign,48)
   const html=briefing(g,'',3)
   expect(html).toContain(g.regionName)
   expect(html).toContain('data-a="continue"')
   expect(html).toContain('data-a="next"')
   expect(html).toContain('<kbd>C</kbd> rồi <kbd>1–5</kbd>')
   expect(html).toContain('Chỉ huy')
   expect(html.match(/data-a="preview-/g)).toHaveLength(5)
   for(const id of summonsList){
    expect(html).toContain('data-a="preview-'+id+'"')
    expect(html).toContain('Triệu hồi '+summons[id].cost+' Ma Hồn')
   }
  }
 })
 it('keeps orders, withdrawals and paid summons out of preview',()=>{
  const g=new Game()
  g.startCampaign('coast',50)
  const souls=g.command.souls(g)
  for(const id of summonsList){
   const view=commandPanel(g,undefined,undefined,id)
   expect(view).toContain('data-a="inspect-'+id+'" aria-pressed="true"')
   expect(view).toContain('data-a="guardian-skill"')
   expect(view).toContain('data-a="guardian-art"')
   expect(view).not.toMatch(/data-a="(summon-|order-|withdraw)/)
   expect(view).not.toContain('gọi nhanh')
   for(const text of view.split(/<[^>]*>/))expect(english(text)).not.toMatch(/[àáâãèéêìíòóôõùúýăđĩũơưạ-ỹ]/iu)
  }
  expect(g.command.souls(g)).toBe(souls)
  expect(g.state).toBe('preparation')
  expect(g.command.active).toBeFalsy()
  expect(commandPanel(g)).toContain('data-a="summon-dragon"')
 })
 it('keeps the original non-campaign briefing without advertising unavailable commands',()=>{
  const g=new Game()
  g.start('coast')
  expect(briefing(g)).not.toContain('data-a="preview-')
  const shop=new Workshop()
  shop.reset(g);shop.page='forging'
  for(const html of [briefing(g),arsenal(0,1,0,undefined),shop.html(g,0,'')]){
   expect(html).toContain('id="showcase"')
   expect(html).not.toContain('data-view="reset"')
   expect(html).not.toContain('Nhấn Home')
  }
 })
})
