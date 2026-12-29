import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('assets/concepts/p46-tru-thap',{recursive:true})
mkdirSync('artifacts/p46/checks',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,470))}})
 await p.routeWebSocket('**/*',()=>{})
 await p.route('**/p46-sheet.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><script type=module src="/artifacts/p46/gallery.js"></script></body>'}))
 await p.goto('http://127.0.0.1:5173/p46-sheet.html')
 await p.waitForFunction(()=>!!window.gallery)
 const {png,metrics}=await p.evaluate(()=>window.gallery)
 const data=Buffer.from(png.split(',')[1],'base64')
 writeFileSync('assets/concepts/p46-tru-thap/12-tru-thap.png',data)
 writeFileSync('artifacts/p46/sheet.json',JSON.stringify(metrics,null,2))
 await sharp(data).resize(1440).jpeg({quality:95}).toFile('artifacts/p46/sheet.jpg')
 console.log('12 towers',data.length)
 const out='artifacts/p46/checks/glb'
 mkdirSync(out,{recursive:true})
 for(const record of metrics){
  const result=await p.evaluate(({art,rank})=>window.exportPose(art,rank),record)
  record.height=result.height
  const path=out+'/'+record.art+'-'+record.rank+'.glb'
  writeFileSync(path,Buffer.from(result.buffer,'base64'))
 }
 if(errors.length)throw Error(errors.join(' '))
 writeFileSync('artifacts/p46/sheet.json',JSON.stringify(metrics,null,2))
 console.log('12 GLB round trips verified')
}finally{await browser.close()}
