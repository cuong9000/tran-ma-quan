import {afterEach,describe,expect,it,vi} from 'vitest'
import {displayed,english,languageKey,readLanguage,selectLanguage} from './i18n'
import {common} from './locales/common'
import {menu} from './locales/menu'
import {battle} from './locales/battle'
import {Game} from './game'
import {campaignNames,type Campaign} from './campaigns'
import {trialIds} from './challenge'
import {cards,maxRank,maxTier} from './progression'
import {branches} from './training'
import {arsenal} from './arsenal'
import {briefing} from './briefing'
import {pausePanel} from './pause'
import {commandPanel} from './commandPanel'
import {outcome} from './outcome'
import {Workshop} from './workshop'

const vietnamese=/[àáâãèéêìíòóôõùúýăđĩũơưạ-ỹ]/iu
describe('VI / EN',()=>{
 afterEach(()=>{
  vi.unstubAllGlobals()
  selectLanguage('vi')
 })
 it('persists only the chosen language and defaults to Vietnamese for missing or obsolete values',()=>{
  const data=new Map([['tmqSettings','{}']])
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)})
  expect(readLanguage()).toBe('vi')
  data.set(languageKey,'es')
  expect(readLanguage()).toBe('vi')
  selectLanguage('en')
  expect(readLanguage()).toBe('en')
  expect(displayed('Xuất trận')).toBe('Deploy')
  selectLanguage('vi')
  expect(displayed('Xuất trận')).toBe('Xuất trận')
  expect(data).toEqual(new Map([['tmqSettings','{}'],[languageKey,'vi']]))
 })
 it('remains usable without storage',()=>{
  const denied=()=>{throw new Error('blocked')}
  vi.stubGlobal('localStorage',{getItem:denied,setItem:denied})
  expect(readLanguage()).toBe('vi')
  selectLanguage('en')
  expect(displayed('Bản đồ thế giới')).toBe('World map')
 })
 it('preserves whitespace, key bindings and changing combat values',()=>{
  expect(english('Trấn Ma Quan • Hải Long Quan')).toBe('Demonhold • Sea Dragon Pass')
  expect(english('  Hải Long Quan · Đợt 3/10 ')).toBe('  Sea Dragon Pass · Wave 3/10 ')
  expect(english('Pháo Linh Lực (2)')).toBe('Spirit Cannon (2)')
  expect(english('Đợt 1/10 · Lượt 3/5 · Hạ 17/40')).toBe('Wave 1/10 · Round 3/5 · Kills 17/40')
  expect(english('Băng Phong Trận, 35 linh lực, hồi sau 3,2s')).toBe('Frost Ward, 35 Mana, ready in 3.2s')
  expect(english('1.000 Kim Nguyên')).toBe('1,000 Gold')
  expect(english('00:45')).toBe('00:45')
  expect(english('HP +250')).toBe('HP +250')
  expect(english('Skyfire')).toBe('Skyfire')
 })
 it('matches every entry and substitutes each value in its intended slot',()=>{
  const example=(s:string)=>s.replace(/\{(\d+)\}/g,(_,n)=>String(23+Number(n)))
  const entries={...menu,...battle,...common}
  for(const [vi,en] of Object.entries(entries)){
   const input=example(vi)
   expect(english(input),vi).toBe(example(en))
  }
 })
 it('covers text and accessibility labels from all regions, difficulties and upgrades',()=>{
  const missing=new Set<string>()
  const check=(s:string)=>{
   if(vietnamese.test(english(s.replaceAll('&nbsp;','\u00a0'))))missing.add(s)
  }
  function inspect(html:string){
   html.replace(/\b(?:aria-label|title|alt|aria-valuetext)="([^"]*)"/g,(_,value)=>{check(value);return ''})
   html.split(/<[^>]*>/).forEach(check)
   expect(html).not.toContain('data-lang=')
  }
  for(const zone of Object.keys(campaignNames) as Campaign[]){
   for(const mode of trialIds){
    const game=new Game()
    game.startCampaign(zone,42,mode)
    for(let i=0;i<3;i++){
     game.switchWeapon(i)
     inspect(briefing(game,'Giữ chuột phải',3))
    }
    inspect(commandPanel(game))
    inspect(pausePanel(game))
    game.state='defeat'
    inspect(outcome(game,true))
    game.state='victory'
    inspect(outcome(game,false,true))
   }
  }
  const game=new Game(),workshop=new Workshop()
  game.startCampaign('mountain',42)
  game.state='intermission'
  game.wave=3
  workshop.reset(game)
  const render=()=>inspect(workshop.html(game,150,''))
  render()
  for(const action of ['construct','arts','training',...branches.map(branch=>'branch-'+branch),'forge']){
   workshop.handle(action,game,()=>{})
   render()
  }
  for(let i=0;i<3;i++)for(let n=1;n<=maxTier;n++){
   inspect(arsenal(i,n,0,undefined))
   workshop.weapon=i
   workshop.tier=n
   render()
  }
  for(const card of cards){
   check(card.name)
   for(let i=1;i<=maxRank;i++)check(card.description(i))
  }
  expect([...missing]).toEqual([])
 })
})
