import type {Campaign} from './campaigns'
import type {Game} from './game'
import type {Trial} from './challenge'
import {campAfter} from './pass'

export function newRun(fromWave=1){
 return {fromWave,seconds:0,shots:0,hits:0,weakHits:0}
}
export type Run=ReturnType<typeof newRun>

// Older checkpoints have no telemetry. Never award them a best clear time
// measured only from the last camp, or discard their equipment and progress.
export function restoreRun(data:unknown,wave:number):Run{
 const fallback=newRun(wave+1)
 if(!data||typeof data!=='object')return fallback
 const {fromWave,seconds,shots,hits,weakHits}=data as Run
 if(![fromWave,shots,hits,weakHits].every(Number.isSafeInteger)||
    fromWave<1||fromWave>wave+1||fromWave!==1&&!campAfter(fromWave-1)||
    !validTime(seconds)||weakHits<0||hits<weakHits||shots<hits)return fallback
 return {fromWave,seconds,shots,hits,weakHits}
}

// Record once at weapon impact. A pierced row and an entire blast each
// represent a single shot. Skills, burning and secondary hits are separate.
export function landed(run:Run,weak:boolean){
 if(run.hits>=run.shots)return
 run.hits++
 if(weak)run.weakHits++
}

function percent(run:Run){
 return run.shots?Math.floor(100*run.hits/run.shots):null
}
function label(value:number|null){return value===null?'—':value+'%'}
export function accuracy(run:Run){return label(percent(run))}
export function clockText(seconds:number){
 const total=Math.floor(seconds+1e-7)
 const pad=(n:number)=>String(n).padStart(2,'0')
 return (total>=3600?pad(Math.floor(total/3600))+':':'')+pad(Math.floor(total/60)%60)+':'+pad(total%60)
}

export function grade(game:Game){
 if(!game.unified||game.state!=='victory')return 0
 return 1+Number(game.hp*2>=game.maxHp)+Number((percent(game.run)??0)>=60)
}

// A two-minute P33 victory cannot be compared to a ten-minute defence.
const key=(id:Campaign,mode:Trial,paced:boolean)=>(paced?'tmqHonours.battle.':'tmqHonours.v1.')+id+(mode==='normal'?'':'.'+mode)
type Medal={stars:number,seconds:number|null,precision:number|null}
const validTime=(s:number)=>Number.isFinite(s)&&s>=0&&s<=Number.MAX_SAFE_INTEGER
export function readBest(id:Campaign,mode:Trial='normal',paced=false){
 try{
  const raw=localStorage.getItem(key(id,mode,paced))
  if(!raw)return
  const {stars,seconds,precision}=JSON.parse(raw) as Medal
  if(!Number.isInteger(stars)||stars<1||stars>3||
     seconds!==null&&!validTime(seconds)||
     precision!==null&&(!Number.isInteger(precision)||precision<0||precision>100))return
  return {stars,seconds,accuracy:label(precision)}
 }catch{return}
}

export function keepBest(game:Game){
 const stars=grade(game)
 if(!stars)return false
 const {run,campaign}=game
 const old=readBest(campaign,game.challenge.mode,!!game.battle)
 const full=run.fromWave===1
 const seconds=full?Math.floor(run.seconds+1e-7):null
 if(old&&(old.stars>stars||old.stars===stars&&(seconds===null||old.seconds!==null&&seconds>=old.seconds)))return false
 const entry:Medal={stars,seconds,precision:full?percent(run):null}
 localStorage.setItem(key(campaign,game.challenge.mode,!!game.battle),JSON.stringify(entry))
 return true
}
