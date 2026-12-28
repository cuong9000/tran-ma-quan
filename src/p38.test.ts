import {expect,test} from 'vitest'
import {Game} from './game'
import {Command,summons,summonsList,soulIncome,validCommand,type CommandRecord} from './command'
import {campaigns} from './pass'
import type {Campaign} from './campaigns'
import {snapshot,migrate,restore} from './save'
import {commandPanel} from './commandPanel'

const targets={
 mountain:[92,75,86,63,58],coast:[27,22,25,19,17],grove:[24,20,23,17,15],
 heaven:[18,15,17,13,12],abyss:[23,18,21,16,14]
}
const zones=Object.keys(targets) as Campaign[]
const oldRates={mountain:1,coast:4,grove:3,heaven:4,abyss:3}
for(const paced of [true,false]){
 test.each(zones)((paced?'campaign':'classic')+' · %s · quote the first affordable kill for every guardian',zone=>{
  const g=new Game()
  if(paced)g.startCampaign(zone,38)
  else g.startPass(zone,38)
  g.next()
  g.musterLeft=0
  for(const [index,id] of summonsList.entries()){
   const c=g.command=new Command()
   g.kills=0
   const count=paced?targets[zone][index]:Math.ceil(summons[id].cost/oldRates[zone])
   expect(c.killsNeeded(g,id)).toBe(count)
   if(id==='dragon')expect(commandPanel(g)).toContain('Hạ '+count+' địch nữa')
   g.kills=count-1
   expect(c.killsNeeded(g,id)).toBe(1)
   expect(c.summon(g,id)).toBe(false)
   g.kills++
   expect(c.killsNeeded(g,id)).toBe(0)
   expect(c.summon(g,id)).toBe(true)
   expect(c.souls(g)).toBe(soulIncome(zone,count,paced)-summons[id].cost)
   const after=c.killsNeeded(g,id)
   g.kills+=after-1
   expect(c.souls(g)).toBeLessThan(summons[id].cost)
   g.kills++
   expect(c.souls(g)).toBeGreaterThanOrEqual(summons[id].cost)
  }
 })
}

test.each(zones)('%s · fractional income after an upgrade and a camp reload',zone=>{
 const g=new Game()
 g.startCampaign(zone,38)
 g.wave=3;g.state='intermission';g.garrison.tower=1
 while(g.command.souls(g)<32)g.kills++
 expect(g.command.attune(g,'thunder')).toBe(true)
 const copy=new Game()
 copy.start(zone)
 restore(copy,migrate(snapshot(g,0))!)
 for(let extra=0;extra<100;extra++){
  const need=copy.command.killsNeeded(copy,'phoenix')
  const actual=(n:number)=>soulIncome(zone,copy.kills+n,true)-32
  expect(actual(need)).toBeGreaterThanOrEqual(30)
  if(need)expect(actual(need-1)).toBeLessThan(30)
  copy.kills++
 }
})

function previous(wave:number,age:number,version:number){
 const g=new Game()
 if(version<34)g.startPass('coast',38)
 else g.startCampaign('coast',38)
 g.state='intermission';g.wave=wave;g.kills=version>=34?wave*30:campaigns.coast.totals[wave]
 g.run.seconds=wave*60
 g.gold=346;g.hp=732;g.cooldowns=[0,3,12,6];g.weapon=2;g.tiers=[1,2,3]
 const saved=snapshot(g,49)
 if(version===29){delete saved.challenge;delete saved.fate}
 saved.command={spent:32,unlocked:[],order:'attack',towerType:'arrow',formation:'ward',last:{id:'dragon',at:g.run.seconds-age}}
 return saved
}
function read(data:ReturnType<typeof snapshot>){
 const record=migrate(JSON.parse(JSON.stringify(data)))
 expect(record).toBeDefined()
 const g=new Game()
 g.start('coast')
 expect(restore(g,record!)).toBe(49)
 return g
}
for(const version of [29,33,36]){
 test.each([3,6,9])('P'+version+' · camp %i · original clock survives a second save and only one call',wave=>{
  const data=previous(wave,5,version)
  const g=read(data)
  expect(g.command.active?.duration).toBe(10)
  expect(g.command.cooldown).toBe(11)
  expect(g.command.active?.age).toBe(5)
  expect(!!g.battle).toBe(version>=34)
  expect(g.command.souls(g)).toBe(soulIncome('coast',g.kills,version>=34)-32)
  g.command.active!.hp=555
  const saved=snapshot(g,49)
  expect(saved.command?.last?.legacy).toBe(true)
  const copy=read(saved),c=copy.command
  expect(copy.gold).toBe(346)
  expect(copy.hp).toBe(732)
  expect(copy.tiers).toEqual(data.tiers)
  expect(copy.cooldowns).toEqual(data.cooldowns)
  expect(copy.weapon).toBe(2)
  expect(c.active?.hp).toBe(555)
  expect(c.souls(copy)).toBe(g.command.souls(g))
  expect(commandPanel(copy)).toContain('>16 giây<')
  copy.next()
  copy.pause();copy.update(20);copy.resume()
  expect(c.cooldown).toBe(11)
  copy.update(4.99)
  expect(c.active?.duration).toBe(10)
  copy.update(.01)
  expect(c.active).toBeUndefined()
  expect(c.cooldown).toBeCloseTo(6)
  expect(c.summon(copy,'phoenix')).toBe(false)
  copy.update(6)
  expect(c.summon(copy,'phoenix')).toBe(true)
  expect(c.active?.duration).toBe(30)
  expect(c.cooldown).toBe(45)
  expect(c.record()?.last?.legacy).toBeUndefined()
 })
}
test.each([10,12,15.75,16,21])('old call at %s seconds is not resurrected or extended on repeat load',age=>{
 const first=read(previous(6,age,36))
 const copy=read(snapshot(first,49))
 expect(copy.command.active).toBeUndefined()
 expect(copy.command.cooldown).toBeCloseTo(Math.max(0,16-age))
 expect(copy.command.record()?.last?.legacy).toBe(age<16?true:undefined)
})
test('P37 null vitality is final and still has a 45-second cooldown',()=>{
 const data=previous(6,12,36)
 data.command!.vital=null
 const g=read(data)
 expect(g.command.active).toBeUndefined()
 expect(g.command.cooldown).toBe(33)
 expect(read(snapshot(g,49)).command.cooldown).toBe(33)
})
test('old call withdrawn early stays withdrawn with its original cooldown',()=>{
 const g=read(previous(6,2,36))
 g.next()
 expect(g.command.withdraw(g)).toBe(true)
 const saved=g.command.record()!
 const copy=new Command()
 copy.restore(saved,g.run.seconds)
 expect(copy.active).toBeUndefined()
 expect(copy.cooldown).toBe(14)
})
test('invalid clocks cannot extend an old summon and vitality is copied on migration',()=>{
 const g=read(previous(6,5,36))
 const data=snapshot(g,49),cmd=data.command!
 const migrated=migrate(data)!
 expect(migrated.version===2&&migrated.command?.vital).not.toBe(cmd.vital)
 expect(validCommand(cmd,500,g.run.seconds+5)).toBe(false)
 const invalid={...cmd,last:{...cmd.last!,legacy:'true'}} as unknown as CommandRecord
 expect(validCommand(invalid,500,g.run.seconds)).toBe(false)
})
