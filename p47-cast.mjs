// Run against the local Vite server. This is a timed rig study, separate
// from the game capture in p47-qa.mjs. GLBs contain the resting pose only.
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir='artifacts/p47/',out=dir+'checks/glb/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,160))}})
 await p.routeWebSocket('**/*',()=>{})
 await p.route('**/p47-cast.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><script type=module src="/artifacts/p47/gallery.js"></script></body>'}))
 await p.goto('http://127.0.0.1:5173/p47-cast.html')
 await p.waitForFunction(()=>!!window.cast)
 const frames=[]
 for(let i=0;i<36;i++){
  const data=await p.evaluate(t=>window.cast(t),i/15)
  const jpg=Buffer.from(data,'base64')
  if(i%5===0)await sharp(jpg).resize(760).toFile(dir+'checks/cast-'+i+'.jpg')
  frames.push(await sharp(jpg).resize(900,414).raw().toBuffer())
 }
 await sharp(Buffer.concat(frames),{raw:{width:900,height:414*frames.length,channels:3,pageHeight:414}})
  .webp({quality:84,delay:67,loop:0}).toFile(dir+'activation.webp')
 const records=[]
 for(const art of ['ward','blades','lotus'])for(const rank of [1,2,3]){
  const {data,...record}=await p.evaluate(([art,rank])=>window.pose(art,rank),[art,rank])
  writeFileSync(out+art+'-'+rank+'.glb',Buffer.from(data,'base64'))
  records.push({art,rank,...record})
 }
 if(errors.length)throw Error(errors.join(' '))
 writeFileSync(dir+'geometry.json',JSON.stringify(records,null,2))
 console.log('9 GLB round trips and',frames.length,'activation frames verified')
}finally{await browser.close()}
