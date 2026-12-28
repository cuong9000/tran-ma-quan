import {common} from './locales/common'
import {menu} from './locales/menu'
import {battle} from './locales/battle'

export type Language='vi'|'en'
export const languageKey='tmqLanguage'
export function readLanguage():Language{
 try{return localStorage.getItem(languageKey)==='en'?'en':'vi'}catch{return 'vi'}
}
let current:Language=readLanguage()
export const language=()=>current
export function selectLanguage(next:Language){
 current=next
 try{localStorage.setItem(languageKey,next)}catch{/* Private browsing: keep the session choice. */}
}

const entries={...menu,...battle,...common}
const exact=new Map<string,string>()
const folded=new Map<string,string>()
const patterns:{match:RegExp,keys:number[],en:string,separator:boolean}[]=[]
const cache=new Map<string,string>()
const normalize=(s:string)=>s.trim().replace(/\s+/gu,' ')
const escape=(s:string)=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
const slot=/\{(\d+)\}/g
for(const [source,en] of Object.entries(entries)){
 const vi=normalize(source)
 const keys=Array.from(vi.matchAll(slot),m=>Number(m[1]))
 if(!keys.length){
  exact.set(vi,en)
  folded.set(vi.toLowerCase(),en)
 }else{
  // More specific sentences must win over short labels with the same prefix.
  const body=vi.split(/\{\d+\}/).map(escape).join('(.+?)')
  patterns.push({match:new RegExp('^'+body+'$','iu'),keys,en,separator:vi.includes(' · ')})
 }
}
patterns.sort((a,b)=>b.match.source.length-a.match.source.length)
const terms=[...folded.keys()].filter(k=>k.length>1).sort((a,b)=>b.length-a.length)
const phrase=new RegExp('(?<![\\p{L}\\p{M}])(?:'+terms.map(escape).join('|')+')(?![\\p{L}\\p{M}])','giu')
function lookup(s:string){
 const value=exact.get(s)
 if(value!==undefined)return value
 const en=folded.get(s.toLowerCase())
 if(!en)return s
 return s===s.toUpperCase()?en.toUpperCase():en
}
function render(s:string):string{
 const literal=lookup(s)
 if(literal!==s||exact.has(s))return literal
 const compound=s.includes(' · ')
 for(const {match,keys,en,separator} of patterns){
  if(compound!==separator)continue
  const found=match.exec(s)
  if(!found)continue
  return en.replace(slot,(_,i)=>render(found[keys.indexOf(+i)+1]))
 }
 if(compound)return s.split(' · ').map(render).join(' · ')
 // The HUD also composes status lines from short translated labels and live counters.
 return s.replace(phrase,lookup)
}
export function english(raw:string):string{
 if(!raw||!/[a-zA-ZÀ-ỹ]|\d[,.]\d/u.test(raw))return raw
 const prev=cache.get(raw)
 if(prev!==undefined)return prev
 const source=normalize(raw)
 if(!source)return raw
 const result=render(source).replace(/(\d)\.(\d{3})(?=\D|$)/g,'$1,$2').replace(/(\d),(\d{1,2})(?!\d)/g,'$1.$2')
 const value=raw.slice(0,raw.length-raw.trimStart().length)+result+raw.slice(raw.trimEnd().length)
 if(cache.size>=2048)cache.clear()
 cache.set(raw,value)
 return value
}
// Compare against displayed values before writing to frequently updated HUD nodes.
export const displayed=(source:string)=>current==='en'?english(source):source
