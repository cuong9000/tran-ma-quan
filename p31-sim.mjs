// Run from the repository root. This runner never starts a web server or writes dist.
import {build} from 'vite'
import {fork} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const here=fileURLToPath(import.meta.url)
const p32=args.includes('--p32'),pilot=p32&&args.includes('--pilot')
const out=fileURLToPath(new URL(p32?'./artifacts/p32/sim/':'./artifacts/p31/sim/',import.meta.url))
const quick=args.includes('--quick'),baseline=args.includes('--baseline')
if(baseline&&!quick)throw Error('Only a pilot may omit the P31 director')
const total=pilot?300:quick?40:10000,batchSize=pilot?10:quick?8:40,workers=p32?7:5,limit=600
const zones=['mountain','coast','grove','heaven','abyss']
const profiles=['beginner','regular','artillery','commander']
const cache=join(out,'cache')
const shard=args.indexOf('--worker')
const stem=pilot?'pilot':baseline?'baseline':quick?'quick':'summary'
const median=arr=>{
 const xs=arr.sort((a,b)=>a-b)
 return xs.length?round((xs[(xs.length-1)>>1]+xs[xs.length>>1])/2):null
}
const round=x=>Math.round(x*100)/100
const count=xs=>Object.fromEntries([...new Set(xs)].sort().map(k=>[k,xs.filter(x=>x===k).length]))
const seedFor=i=>Math.imul(i+1,0x9e3779b1)>>>0
const modes=['normal','nightmare','calamity']
// Each block of 100 has 3 normal runs and 1 per challenge for each region and play style.
const scenario=i=>({zone:zones[i%5],profile:profiles[Math.floor(i/5)%4],seed:seedFor(i),
 ...(p32?{mode:modes[Math.max(0,Math.floor(i/20)%5-2)]}:{})})
const batchFile=(key,n)=>join(cache,key+'-'+stem+'-'+n+'.json')
const bundleFile=key=>join(cache,key+'.mjs')
function save(file,data){
 writeFileSync(file+'.tmp',data)
 renameSync(file+'.tmp',file)
}
// All workers use the same frozen bundle even if the working tree changes mid-run.
export async function coreBundle(){
 const entry='p31-sim-entry.ts'
 const bundle=await build({configFile:false,logLevel:'error',plugins:[{
  name:'campaign-entry',
  resolveId(id){if(id.endsWith(entry))return '\0'+entry},
  load(id){if(id==='\0'+entry)return [
   "export {Game} from '/src/game.ts'",
   "export {centre,shellSpeed} from '/src/cannon.ts'",
   "export {landed} from '/src/honours.ts'",
   "export {towers,summons} from '/src/command.ts'"
  ].join('\n')}
 }],build:{ssr:entry,write:false,minify:false,copyPublicDir:false,target:'es2022'}})
 const chunks=bundle.output.filter(o=>o.type==='chunk')
 assert.equal(chunks.length,1)
 return chunks[0].code
}
async function prepare(){
 const code=await coreBundle()
 const key=createHash('sha256').update(code).update(readFileSync(here)).digest('hex').slice(0,20)
 mkdirSync(cache,{recursive:true})
 if(!existsSync(bundleFile(key)))save(bundleFile(key),code)
 return key
}
function random(seed){
 let s=seed
 return ()=>{
  s=(s+0x6D2B79F5)>>>0
  let x=Math.imul(s^(s>>>15),s|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
export function battle({Game,centre,shellSpeed,landed,towers,summons},id,{paced=false,observe,secondsLimit=limit,guardian}={}){
 const {zone,profile,seed}=id
 const novice=profile==='beginner',expert=profile==='commander'
 const gun=novice||profile==='regular'?0:1
 const skill=random(seed^0xa11ce),timing=random(seed^0x516a1),aim=random(seed^0x1010),spot=random(seed^0xface)
 const accuracy=novice?.32+skill()*.30:expert?.73+skill()*.21:.50+skill()*.31
 const reaction=novice?.75+skill()*1.5:expert?.12+skill()*.3:.34+skill()*.66
 const weakChance=novice?.07:expert?.65:.25
 let retarget=novice?3+skill()*8:expert?.5+skill()*2:1+skill()*4
 let nextCast=retarget+(novice?10:3),target,targetUid,shell,firstKill=null
 let tier=0,treasure=false,progress=0,lastKill=0,maxGap=0,priorKills=0
 const g=new Game(),adaptations=new Set(),camps=[]
 if(paced)g.startCampaign(zone,seed,id.mode)
 else g.startPass(zone,seed,id.mode)
 if(!baseline)assert.ok(Array.isArray(g.director?.history),'P31 director history missing')
 g.next(300);g.switchWeapon(gun)
 const visible=e=>e.z<0&&Math.abs(e.x)<Math.max(12,-e.z*1.1)
 const focus=e=>(e.x-target.x)**2+(e.y-target.y)**2+(e.z-target.z)**2
 const cast=i=>g.skill(i,visible,focus)
 const record=()=>{
  observe?.(g)
  const d=g.director
  if(d){
   if(d.adaptation)adaptations.add(d.adaptation)
   if(d.tier>tier)tier=d.tier
   if(d.treasureUid)treasure=true
  }
  if(g.kills!==priorKills){
   firstKill??=round(g.run.seconds)
   maxGap=Math.max(maxGap,g.run.seconds-lastKill)
   lastKill=g.run.seconds
   priorKills=g.kills
  }
 }
 for(let step=0;step<secondsLimit*10;step++){
  record()
  if(g.state==='intermission'){
   assert.equal(g.wave,(camps.length+1)*3)
   camps.push(g.wave)
   while(g.pendingCards){
    const choices=g.offers
    assert.ok(g.pickCard(novice?choices[0]:choices.find(i=>i===1||i===4||i===0)??choices[0]))
   }
   if(!novice){
    if(g.garrison.orders(g))g.garrison.build(g,'tower')
    if(expert&&g.garrison.tower&&!g.command.learned('thunder')&&g.command.souls(g)>=towers.thunder.cost)
     assert.ok(g.command.attune(g,'thunder'))
    g.evolve(gun)
    g.train('walls')
   }
   g.upgrade()
   while(g.hp+50<g.maxHp&&g.repair()){}
   g.next(300);target=undefined;retarget=g.run.seconds+.2
  }
  if(g.state!=='combat')break
  const t=g.run.seconds
  if(shell&&t>=shell.at){
   const e=shell.enemy
   if(e.uid===shell.uid&&e.hp>0&&!e.hidden&&g.enemies.includes(e)){
    const weak=shell.weak&&e.weak
    if(g.hit(e,1,weak)>0)landed(g.run,!!weak)
   }else if(!shell.launch&&g.detonate(shell.spot).hits)landed(g.run,false)
   shell=undefined
  }
  if(g.state!=='combat')continue
  if(t>=retarget){
   retarget=t+reaction*(.7+.6*timing())
   const range=g.stats(gun).range
   let best=-Infinity
   target=undefined
   for(const e of g.enemies){
    if(!e.hp||e.hidden||e.z>=0||e.x*e.x+e.z*e.z>range*range)continue
    const bonus=novice?0:e.id==='abyss_ward'?190:e.def.isBoss?140:
     expert&&e.uid===g.director?.hostUid?70:e.critical?14:0
    const score=e.z-Math.abs(e.x)*(novice?1:.2)+bonus
    if(score>best){best=score;target=e}
   }
   targetUid=target?.uid
   if(target&&expert&&guardian!==null&&!g.musterLeft&&!g.command.cooldown){
    const ally=guardian??(g.wave===10?'tiger':'phoenix')
    if(g.command.souls(g)>=summons[ally].cost)g.command.summon(g,ally)
   }
   if(target&&t>=nextCast){
    if(novice){
     cast(1);nextCast=t+23+timing()*12
    }else{
     if(g.ultimate>=100&&!g.cooldowns[3])cast(3)
     else if(expert&&g.mana>=85&&!g.cooldowns[1]&&!g.cooldowns[0]){
      cast(0)
      if(g.state==='combat')cast(1)
     }else if(g.mana>=65&&!g.cooldowns[2])cast(2)
     nextCast=t+reaction
    }
   }
  }
  if(g.state!=='combat')continue
  if(expert&&g.breach.target&&g.breach.target.age>reaction){
   if(g.fire(true)&&aim()<accuracy&&g.intercept(gun))landed(g.run,false)
  }else if(target&&target.uid===targetUid&&target.hp>0&&!target.hidden&&g.fire(true)&&aim()<accuracy){
   const weak=!!target.weak&&spot()<weakChance
   if(gun===1){
    shell={enemy:target,uid:targetUid,weak,launch:!!target.launch,spot:centre(target),at:t+Math.hypot(target.x,target.z)/shellSpeed}
   }else if(g.hit(target,0,weak)>0)landed(g.run,weak)
  }
  if(g.state==='combat'){
   g.update(.1)
   if(g.state==='combat'&&!(g.run.seconds>t))throw Error('stalled combat clock')
   progress++
  }
 }
 record()
 const {shots,hits,seconds}=g.run
 assert.ok([g.hp,g.mana,g.kills,g.gold,g.gems,hits,shots,seconds].every(Number.isFinite))
 assert.ok(g.hp>=0&&g.hp<=g.maxHp&&hits<=shots&&g.wave>=1&&g.wave<=10&&progress>0)
 assert.ok(g.enemies.every(e=>[e.x,e.y,e.z,e.hp].every(Number.isFinite)))
 const outcome=g.state==='victory'?(g.bossSlain?'boss':'quota'):g.state==='defeat'?'loss':'timeout'
 if(outcome==='boss'||outcome==='quota'){
  assert.ok(g.wave===10&&camps.length===3)
  assert.ok(g.bossSlain||(paced?g.battle.done&&g.waveKills>=g.waveTarget:g.kills>=g.quota))
 }
 const events=g.director?.history.slice()??[]
 assert.ok(events.every(e=>typeof e==='string'&&e.length>0))
 return {...id,outcome,wave:g.wave,seconds:round(seconds),kills:g.kills,hp:g.hp,shots,hits,
  ...(p32||paced?{eliteKills:g.challenge.elites,bonus:g.challenge.bonus}:{}),
  firstKill,maxGap:round(Math.max(maxGap,seconds-lastKill)),tier,treasure,adaptations:[...adaptations],events}
}
function stats(rows){
 const r=rows.filter(x=>x.outcome!=='error')
 const wins=r.filter(x=>x.outcome==='boss'||x.outcome==='quota')
 const loss=r.filter(x=>x.outcome==='loss')
 const events=r.flatMap(x=>x.events)
 let pairs=0,repeats=0
 for(const x of r)for(let i=1;i<x.events.length;i++){
  pairs++
  if(x.events[i]===x.events[i-1])repeats++
 }
 const nonempty=r.filter(x=>x.events.length)
 return {runs:rows.length,wins:wins.length,winPct:round(100*wins.length/rows.length),boss:wins.filter(x=>x.outcome==='boss').length,
  quota:wins.filter(x=>x.outcome==='quota').length,loss:loss.length,lossByWave:count(loss.map(x=>x.wave)),
  errors:rows.length-r.length,timeouts:r.filter(x=>x.outcome==='timeout').length,
  medianSeconds:median(r.map(x=>x.seconds)),medianWinSeconds:median(wins.map(x=>x.seconds)),
  medianLossSeconds:median(loss.map(x=>x.seconds)),longestSeconds:r.reduce((m,x)=>Math.max(m,x.seconds),0),
  medianFirstKill:median(r.map(x=>x.firstKill).filter(t=>t!==null)),
  longestGap:r.reduce((m,x)=>Math.max(m,x.maxGap),0),
  sequences:new Set(nonempty.map(x=>JSON.stringify(x.events))).size,
  noEvents:r.length-nonempty.length,events:events.length,uniqueEffects:new Set(events).size,effectCounts:count(events),
  pairs,repeats,repeatPct:pairs?round(100*repeats/pairs):null,
  adaptations:count(r.flatMap(x=>x.adaptations)),peakTier:count(r.map(x=>x.tier)),
  treasureSeen:r.filter(x=>x.treasure).length}
}
async function run(){
 const start=Date.now()
 const key=await prepare()
 console.log(p32?'P32':'P31',stem,key,'runs',total,'workers',workers)
 let done=0
 const children=[]
 try{
  await Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
   const p=fork(here,[...args,'--worker',String(i),key],{stdio:'inherit'})
   children.push(p)
    p.on('message',()=>{done+=batchSize;if(pilot||quick||done%400===0)console.log(done+'/'+total,'elapsed',round((Date.now()-start)/1000),'s')})
   p.on('error',reject)
   p.on('exit',code=>code===0?resolve():reject(Error('worker '+i+' ended with '+code)))
  })))
 }catch(e){
  for(const p of children)if(p.exitCode===null)p.kill()
  throw e
 }
 const rows=Array.from({length:total/batchSize},(_,i)=>JSON.parse(readFileSync(batchFile(key,i)))).flat()
 assert.equal(rows.length,total)
 for(const [i,row] of rows.entries()){
  const {zone,profile,seed}=scenario(i)
  assert.ok(row.zone===zone&&row.profile===profile&&row.seed===seed&&row.mode===scenario(i).mode)
 }
 assert.equal(new Set(rows.map(r=>r.seed)).size,total)
 const groups=(rs,field,keys)=>Object.fromEntries(keys.map(k=>[k,stats(rs.filter(x=>x[field]===k))]))
 const byZone=groups(rows,'zone',zones)
 for(const zone of zones)byZone[zone].profiles=groups(rows.filter(x=>x.zone===zone),'profile',profiles)
 const failures=rows.filter(r=>r.outcome==='error'||r.outcome==='timeout'||r.events.some((v,i)=>i>0&&r.events[i-1]===v))
 const overall=stats(rows)
 const result={key,node:process.version,secondsLimit:limit,baseline,overall,profiles:groups(rows,'profile',profiles),byZone,
  exceptions:failures.slice(0,25),samples:zones.map(zone=>rows.find(r=>r.zone===zone&&r.wave===10)??rows.find(r=>r.zone===zone))}
 if(p32){
  result.byMode={}
  for(const mode of modes){
   const selected=rows.filter(r=>r.mode===mode)
   const report=result.byMode[mode]={...stats(selected),profiles:groups(selected,'profile',profiles),byZone:groups(selected,'zone',zones),
    eliteKills:selected.reduce((n,r)=>n+(r.eliteKills||0),0)}
   for(const z of zones)report.byZone[z].profiles=groups(selected.filter(r=>r.zone===z),'profile',profiles)
   console.log(mode,profiles.map(k=>report.profiles[k].winPct),zones.map(z=>report.byZone[z].profiles.beginner.winPct))
  }
 }
 save(join(out,stem+'.json'),JSON.stringify(result,null,2)+'\n')
 console.log('Duration',round((Date.now()-start)/1000),'s')
 console.log(JSON.stringify(overall))
 if(failures.length||!baseline&&!overall.events){
  console.error('See',stem+'.json for exceptions',failures[0]??'No events')
  process.exitCode=1
 }
}
if(shard<0){
 if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run()
}
else{
 const key=args[shard+2]
 const core=await import(pathToFileURL(bundleFile(key)).href)
 if(!baseline)assert.ok(new core.Game().director,'P31 unavailable. Use --quick --baseline only for a pre-integration smoke test.')
 for(let i=Number(args[shard+1]);i<total/batchSize;i+=workers){
  const file=batchFile(key,i)
  if(!args.includes('--resume')||!existsSync(file)){
   const rows=[]
   for(let j=0;j<batchSize;j++){
    const id=scenario(i*batchSize+j)
    try{rows.push(battle(core,id))}
    catch(error){rows.push({...id,outcome:'error',error:String(error.stack??error)})}
   }
   save(file,JSON.stringify(rows)+'\n')
  }
  process.send(i)
 }
}
