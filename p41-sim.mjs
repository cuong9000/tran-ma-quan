// Same commander, difficulty and seeds in every arm. Simulate the full
// campaign, including card choices, camps, artillery and spell cooldowns.
import {Worker,workerData} from 'node:worker_threads'
import {battle,coreBundle} from './p31-sim.mjs'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir='artifacts/p41',zones=['mountain','coast','grove','heaven','abyss']
const tactics=['none','defend','attack','focus']
const seeds=[39,73,127,171,223,313,359,419,523,613,743,877]
const round=n=>Math.round(n*100)/100
const mean=xs=>xs.length?round(xs.reduce((a,b)=>a+b,0)/xs.length):null
const save=(name,rows)=>writeFileSync(dir+'/'+name+'.json',JSON.stringify(rows,null,1)+'\n')
if(workerData){
 const {zone,code}=workerData
 const core=await import('data:text/javascript;base64,'+code)
 const rows=[]
 for(const seed of seeds)for(const tactic of tactics){
  const id={zone,profile:'commander',seed,mode:'calamity'}
  const calls=[]
  let previous,firstBoss=null,focusAt=null,low=null,reached=null
  const result=battle(core,id,{guardian:tactic==='none'?null:'immortal',paced:true,secondsLimit:1200,observe(g){
   const c=g.command,s=c.active
   if(g.wave===10&&reached===null)reached=round(g.run.seconds)
   if(g.wave===10&&g.state==='combat'&&g.battle.bossReady){
    const boss=g.enemies.find(e=>e.def.isBoss&&e.hp>0&&!e.hidden&&!e.reserve)
    if(boss){
     firstBoss??=round(g.run.seconds)
     low=Math.min(low??100,round(100*boss.hp/boss.maxHp))
     if(s&&tactic==='focus'&&c.order!=='focus'&&c.issue(g,'focus',boss))focusAt??=round(g.run.seconds)
    }
   }
   if(previous){
    const row=calls.at(-1)
    row.age=round(previous.age)
    row.skill=previous.skillAt>=0
    if(previous!==s)row.end=c.departure?.reason??g.state
   }
   if(s&&previous!==s){
    assert.equal(s.id,'immortal')
    if(tactic==='attack'&&c.order!=='attack')assert.ok(c.issue(g,'attack'))
    calls.push({wave:g.wave,at:round(g.run.seconds-s.age),end:'finished'})
   }
   previous=s
  }})
  const {outcome,hp,wave,shots,hits,seconds,kills}=result
  assert.notEqual(outcome,'timeout')
  assert.ok(calls.every(r=>r.age>=0&&r.age<=30))
  if(tactic==='none')assert.equal(calls.length,0)
  rows.push({zone,seed,tactic,outcome,wave,hp,seconds,kills,shots,hits,reached,firstBoss,focusAt,bossLeft:outcome==='boss'?0:low,calls})
 }
 save('checks/'+zone,rows)
}else{
 mkdirSync(dir+'/checks',{recursive:true})
 const code=Buffer.from(await coreBundle()).toString('base64')
 await Promise.all(zones.map(zone=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{zone,code}})
  w.on('error',reject)
  w.on('exit',status=>status?reject(Error(zone+' worker failed')):resolve(zone))
 })))
 const rows=zones.flatMap(z=>JSON.parse(readFileSync(dir+'/checks/'+z+'.json','utf8')))
 assert.equal(rows.length,zones.length*seeds.length*tactics.length)
 const p40=JSON.parse(readFileSync('artifacts/p40/campaigns-after.json','utf8'))
 // The overlapping seeds and unchanged orders must replay identically.
 for(const prior of p40.filter(x=>x.mode==='calamity'&&(!x.id||x.id==='immortal'))){
  const row=rows.find(x=>x.seed===prior.seed&&x.zone===prior.zone&&x.tactic===(prior.id?'defend':'none'))
  for(const key of ['outcome','hp','wave','kills','hits','shots'])assert.equal(row[key],prior[key])
 }
 const summary=[]
 for(const zone of ['all',...zones])for(const tactic of tactics){
  const group=rows.filter(r=>r.tactic===tactic&&(zone==='all'||zone===r.zone))
  const calls=group.flatMap(r=>r.calls)
  const stats={zone,tactic,total:group.length,win:group.filter(r=>r.outcome!=='loss').length,
   quota:group.filter(r=>r.outcome==='quota').length,boss:group.filter(r=>r.outcome==='boss').length,
   metBoss:group.filter(r=>r.firstBoss!==null).length,focused:group.filter(r=>r.focusAt!==null).length,
   hp:mean(group.map(r=>r.hp)),summons:calls.length,seconds:mean(calls.map(r=>r.age)),
   fallen:calls.filter(r=>r.end==='fallen').length,skills:calls.filter(r=>r.skill).length}
  summary.push(stats)
  if(zone==='all')console.log(stats)
 }
 save('campaigns',rows)
 save('summary',summary)
}
