// Durations in seconds. The tail belongs to the event, even after the weapon changes.
const lengths={
 tap:.18,back:.19,draw:.43,load:.48,ready:.24,hit:.18,critical:.55,
 ice:.89,thunder:1.56,march:.96,danger:1,screech:.93,ratchet:1.15,forge:.84,loot:.46,win:1,loss:.94,bow:.45,bolt:.23
}
export type FoleyId=keyof typeof lengths
const banks=new WeakMap<BaseAudioContext,Map<FoleyId,AudioBuffer>>()

export function makeFoley(ctx:BaseAudioContext,id:FoleyId):AudioBuffer{
 let bank=banks.get(ctx)
 if(!bank){bank=new Map();banks.set(ctx,bank)}
 const cached=bank.get(id)
 if(cached)return cached
 const rate=ctx.sampleRate
 const buffer=ctx.createBuffer(1,Math.round(rate*lengths[id]),rate)
 const out=buffer.getChannelData(0)
 let seed=173
 for(const c of id)seed=Math.imul(seed,31)+c.charCodeAt(0)
 function random(){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
  return (seed>>>0)/4294967296
 }

 // Short excitation followed by exponential decay. Ramp the residual to zero.
 function layer(at:number,len:number,amp:number,rise:number,sample:()=>number){
  const start=Math.round(at*rate),n=Math.min(out.length-start,Math.round(len*rate))
  const attack=Math.max(1,Math.round(rise*rate))
  const decay=Math.exp(-5/Math.max(1,n-attack)),tail=Math.max(1,n*.12)
  for(let i=0;i<n;i++){
   out[start+i]+=sample()*amp*Math.min(i/attack,1,(n-1-i)/tail)
   if(i>=attack)amp*=decay
  }
 }
 // A struck surface settles from the initial pitch offset as it loses tension.
 function mode(at:number,hz:number,len:number,amp:number,offset=0,rise=.0007){
  if(hz+Math.max(0,offset)>rate*.46)return
  const rad=2*Math.PI/rate,fall=Math.exp(-14/(rate*len))
  let phase=0
  layer(at,len,amp,rise,()=>{
   phase+=rad*(hz+offset);offset*=fall
   return Math.sin(phase)
  })
 }
 // Band-limited friction and debris. Compensate the quieter narrow noise bands.
 function wash(at:number,low:number,high:number,len:number,amp:number,rise=.001){
  const a=1-Math.exp(-2*Math.PI*low/rate),b=1-Math.exp(-2*Math.PI*high/rate)
  const energy=a/(2-a)+b/(2-b)-2*a*b/(a+b-a*b)
  let slow=0,fast=0
  layer(at,len,amp/Math.sqrt(energy),rise,()=>{
   const x=2*random()-1
   slow+=a*(x-slow);fast+=b*(x-fast)
   return fast-slow
  })
 }
 function metal(at:number,hz:number,len:number,amp:number){
  wash(at,1650,7600,.024,.5*amp)
  mode(at,hz,len,amp,hz*.019)
  mode(at,hz*1.614,len*.84,.55*amp)
  mode(at,hz*2.78,len*.55,.34*amp)
  mode(at,hz*4.19,len*.32,.21*amp)
 }
 function knock(at:number,hz:number,amp:number){
  mode(at,hz,.125,amp,hz*.73)
  wash(at,130,760,.088,amp*.74)
  wash(at+.004,900,5300,.047,amp*.5)
 }
 switch(id){
  case 'tap':
   knock(0,505,.63)
   metal(.007,1750,.152,.48)
   break
  case 'back':
   wash(0,360,2400,.14,.43,.026)
   knock(.043,288,.69)
   break
  case 'draw':
   knock(0,245,.64)
   wash(0,570,4300,.36,.35,.093)
   mode(.045,843,.23,.16,-330,.055)
   metal(.205,675,.22,.37)
   break
  case 'load':
   wash(0,230,2400,.34,.28,.082)
   for(let i=0;i<7;i++)metal(.018+i*(.022+i*.003),930+random()*165,.06,.32)
   knock(.314,185,.69)
   metal(.336,610,.14,.37)
   break
  case 'ready':
   metal(0,853,.092,.39)
   knock(.041,337,.57)
   metal(.047,1372,.19,.6)
   break
  case 'hit':
   knock(0,145,.94)
   wash(.013,470,2740,.143,.32)
   break
  case 'critical':
   knock(0,105,1)
   metal(.009,1287,.53,.77)
   wash(.023,1820,8400,.32,.26,.038)
   break
  case 'ice':
   wash(0,1060,6900,.73,.41,.115)
   wash(.04,164,680,.48,.4,.083)
   for(let i=0;i<15;i++){
    const t=.03+random()*.46
    wash(t,1760,8100,.052,.39)
    mode(t,1580+random()*3150,.35,.15)
   }
   metal(.091,1023,.73,.36)
   break
  case 'thunder':
   wash(0,810,7100,.15,.78)
   for(const t of [.016,.065,.15,.33,.51,.82]){
    const force=1-t*.8
    wash(t,110,1050,.45,force*.54,.006)
    wash(t,28,130,.73,force*.83,.032)
   }
   mode(.053,56,.87,.62,102,.015)
   break
  case 'march':
   // Uneven hoof pairs approaching over stone.
   for(const [i,t] of [0,.086,.237,.286,.487,.581,.727,.79].entries()){
    const force=(.57+i*.072)*(i%2?.7:1)
    knock(t,129+random()*40,force)
    mode(t+.011,436+random()*181,.071,.49*force)
    wash(t+.02,630,1370,.14,.23*force)
   }
   break
  case 'ratchet':
   // Tension in the winch followed by the iron latch engaging.
   wash(0,85,610,.83,.31,.14)
   for(let i=0;i<6;i++){
    const at=i*.148-i*i*.006
    knock(at,86+i*5,.62)
    metal(at+.019,348+i*9,.18,.26)
   }
   knock(.79,65,1)
   metal(.8,216,.34,.51)
   break
  case 'screech':
   // A rasping downward call followed by the rush of two wing beats.
   wash(0,1100,4400,.6,.23,.06)
   mode(.025,990,.62,.42,1390,.033)
   mode(.056,1660,.5,.17,2100,.045)
   for(const t of [.18,.49])wash(t,160,1100,.42,.55,.11)
   break
  case 'danger':
   // Two pressure surges below a breaking wave.
   wash(0,62,480,.98,.47,.43)
   wash(.16,460,2800,.82,.31,.51)
   for(const t of [0,.38]){
    mode(t,152,.58,.55,-49,.07)
    mode(t,313,.45,.3,-97,.074)
    wash(t,28,95,.43,.44,.028)
   }
   break
  case 'forge':
   knock(0,84,1)
   metal(.004,536,.82,.79)
   metal(.01,953,.54,.29)
   wash(.024,1970,6300,.65,.24,.078)
   break
  case 'loot':
   for(const t of [0,.04,.089,.102,.18,.2])metal(t,1710+random()*720,.25,.43-t)
   break
  case 'win':
   knock(0,102,.76)
   metal(.006,242,.99,.59)
   mode(.013,185,.98,.67,-26,.054)
   mode(.016,385,.975,.43,-44,.077)
   mode(.029,627,.96,.24,-86,.081)
   wash(.025,270,3400,.92,.22,.17)
   break
  case 'loss':
   knock(0,79,1)
   wash(.015,44,340,.84,.72,.023)
   mode(.009,116,.73,.64,135)
   for(let i=0;i<12;i++){
    const t=.038+random()*.58
    knock(t,195+random()*300,.46*(1-t))
    metal(t,663+random()*1240,.28,.24*(1-t))
   }
   break
  case 'bolt':
   knock(0,245,.88)
   mode(.003,470,.14,.62,360)
   metal(.006,1310,.127,.33)
   wash(.012,570,4600,.21,.59,.012)
   knock(.066,380,.26)
   break
  case 'bow':
   wash(0,1300,7600,.055,.63)
   mode(.006,187,.415,.73,157)
   mode(.006,378,.31,.45,232)
   wash(.009,750,4980,.23,.48,.033)
   wash(.034,135,950,.39,.34,.081)
   break
 }
 // Remove subsonic displacement before peak matching the overlapping layers.
 const pole=Math.exp(-2*Math.PI*26/rate)
 let dc=0,peak=0
 for(let i=0;i<out.length;i++){
  const sample=Math.tanh(out[i])
  dc+=(1-pole)*(sample-dc)
  out[i]=(sample-dc)*Math.min(1,(out.length-1-i)/(rate*.009))
  peak=Math.max(peak,Math.abs(out[i]))
 }
 if(peak)for(let i=0;i<out.length;i++)out[i]*=.7/peak
 bank.set(id,buffer)
 return buffer
}
