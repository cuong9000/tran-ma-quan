import {expect,test} from 'vitest'
import {Game} from './game'
import {relicDemo} from './relicDemo'
import {cards,burnDamage,burnTicks} from './progression'
import balance from './balance.json'

function compare(html:string){
 const values=html.match(/<div translate="no">([\d,.]+) <span>→<\/span> <strong>([\d,.]+)<\/strong>/)
 if(!values)throw new Error('Missing preview values')
 return values.slice(1).map(s=>Number(s.replace(',','.')))
}

test('all 18 previews are closed accessible dialogs and leave the campaign untouched',()=>{
 const game=new Game()
 game.startCampaign('grove',18)
 const original=JSON.stringify([game.ranks,game.gold,game.gems,game.picked,game.pendingCards,game.state])
 const effects=['rd-ray','rd-ray','rd-flames','rd-hand','rd-repeat','rd-drop']
 for(const [id,card] of cards.entries())for(const rank of [1,2,3]){
  const s=relicDemo(game,id,rank)
  expect(s).toMatch(/^<dialog class="relic-demo" aria-labelledby="rd-title"/)
  expect(s.match(/<button\b/g)).toHaveLength(1)
  expect(s).toContain('data-a="relic-close" autofocus')
  expect(s).not.toMatch(/<dialog[^>]* open\b|NaN|Infinity|undefined/)
  expect(s).toContain(card.name)
  expect(s).toContain(card.description(rank))
  expect(s).toContain('class="'+effects[id]+'"')
  if(id<=1){
   expect(s.match(/class="rd-ray"/g)).toHaveLength(rank)
   expect(s.match(/href="#rd-board"/g)).toHaveLength(rank+1)
   expect(compare(s)).toEqual([rank-1,rank])
  }
  if(id===2){
   expect(s.match(/class="rd-tick"/g)).toHaveLength(burnTicks)
   expect(compare(s)).toEqual([(rank-1)*burnDamage*burnTicks,rank*burnDamage*burnTicks])
  }
  if(id===5){
   const rate=rank+balance.manaPerSecond
   expect(s.match(/class="rd-drop"/g)).toHaveLength(rate)
   expect(compare(s)).toEqual([rate-1,rate])
  }
 }
 expect(JSON.stringify([game.ranks,game.gold,game.gems,game.picked,game.pendingCards,game.state])).toBe(original)
})

test('preview uses equipped weapon, tier and prior ranks, including a card already absorbed',()=>{
 const g=new Game()
 g.startCampaign('coast',44)
 for(const weapon of [0,1,2])for(const tier of [1,2,3,4,5])for(const rank of [1,2,3])for(const id of [3,4]){
  const key=id===3?'reloadSeconds':'fireRatePerSecond'
  g.weapon=weapon;g.tiers[weapon]=tier;g.ranks[id]=rank-1
  const before=g.stats(weapon)[key],preview=relicDemo(g,id,rank)
  expect(g.ranks[id]).toBe(rank-1)
  g.ranks[id]=rank
  const after=g.stats(weapon)[key]
  expect(preview).toContain(g.stats(weapon).name)
  expect(relicDemo(g,id,rank)).toBe(preview)
  expect(g.ranks[id]).toBe(rank)
  const [oldValue,newValue]=compare(preview)
  expect(oldValue).toBeCloseTo(before,7)
  expect(newValue).toBeCloseTo(after,7)
 }
})
