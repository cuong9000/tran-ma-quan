// Rebuild the three loops from the local 96-second stereo Sound master.
// Usage: node ops/prepare-score.mjs path/to/master.wav
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const input=readFileSync(process.argv[2])
assert.equal(input.toString('ascii',0,4),'RIFF')
assert.equal(input.toString('ascii',8,16),'WAVEfmt ')
assert.equal(input.readUInt16LE(20),1)
assert.equal(input.readUInt16LE(22),2)
assert.equal(input.readUInt32LE(24),48000)
assert.equal(input.readUInt16LE(34),16)
assert.equal(input.toString('ascii',36,40),'data')
assert.equal(input.length,44+96*48000*4)
const rate=24000
const samples=new Int16Array(input.buffer,input.byteOffset+44)
const mono=new Float32Array(samples.length/2)
for(let n=0;n<mono.length;n++)mono[n]=(samples[2*n]+samples[2*n+1])/65536

// Low-pass before 2:1 decimation. Bake the overlap into the PCM so looping
// needs one native source, including when the browser throttles background tabs.
const half=32
const filter=Array.from({length:half*2+1},(_,j)=>{
 const i=j-half,x=Math.PI*i
 return (i===0?.45:Math.sin(.45*x)/x)*(.5+.5*Math.cos(x/half))
})

function loop(name,start,seconds,overlap){
 const length=Math.round(seconds*rate),fade=Math.round(overlap*rate)
 const pcm=new Float32Array(length+fade)
 for(let i=0;i<pcm.length;i++){
  const base=Math.round(start*48000)+i*2-half
  let value=0
  for(let j=0;j<filter.length;j++)value+=mono[base+j]*filter[j]
  pcm[i]=value
 }
 let power=0,peak=0
 for(let i=0;i<length;i++){
  if(i<fade){
   const angle=i*Math.PI/(2*fade)
   pcm[i]=pcm[i]*Math.sin(angle)+pcm[i+length]*Math.cos(angle)
  }
  peak=Math.max(peak,Math.abs(pcm[i]))
  power+=pcm[i]**2
 }
 const gain=Math.min(.76/peak,.1/Math.sqrt(power/length))
 const wav=Buffer.alloc(44+length*2)
 input.copy(wav,0,0,44)
 wav.writeUInt32LE(wav.length-8,4)
 wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(rate,24)
 wav.writeUInt32LE(rate*2,28)
 wav.writeUInt16LE(2,32)
 wav.writeUInt32LE(length*2,40)
 for(let n=0;n<length;n++)wav.writeInt16LE(Math.round(pcm[n]*gain*32767),44+n*2)
 assert.ok(Math.abs(pcm[length-1]-pcm[0])*gain<.08,'Check loop seam')
 writeFileSync('public/'+name+'.wav',wav)
 console.log(name,seconds+'s','peak',(peak*gain).toFixed(3),'RMS',Math.sqrt(power/length*gain*gain).toFixed(3))
}
loop('lanterns',.08,30.8,.84)
loop('siege',31.9,32,.112)
loop('tempest',64.08,30,1.46)
