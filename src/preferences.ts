export const defaults={
 quality:1,sensitivity:1,invert:false,reduced:false,shake:true,
 volume:.5,music:.55,sfx:1,muted:false
}
export type Preferences=typeof defaults

// Older versions stored only the master and effects channels. Read known fields
// independently so an invalid value can't break the renderer or the audio graph.
export function preferences(raw:unknown):Preferences{
 const prefs={...defaults}
 if(!raw||typeof raw!=='object')return prefs
 const values=raw as Record<string,unknown>
 for(const key of ['invert','reduced','shake','muted'] as const){
  const value=values[key]
  if(typeof value==='boolean')prefs[key]=value
 }
 for(const key of ['volume','music','sfx','sensitivity','quality'] as const){
  const value=values[key]
  if(typeof value!=='number'||!Number.isFinite(value))continue
  if(key==='quality'){
   if(Number.isInteger(value)&&value>=0&&value<=2)prefs.quality=value
  }else if(key==='sensitivity')prefs[key]=Math.round(Math.max(.2,Math.min(3,value))*20)/20
  else prefs[key]=Math.round(Math.max(0,Math.min(1,value))*100)/100
 }
 return prefs
}

export function readPreferences(){
 try{return preferences(JSON.parse(localStorage.getItem('tmqSettings')||'{}'))}
 catch{return {...defaults}}
}
