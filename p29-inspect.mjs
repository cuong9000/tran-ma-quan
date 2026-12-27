// Optional local inspector from the Three.js QA skill. Use installed Chrome,
// the same browser as the paired captures and campaign input tests.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {inspectPage,summarize} from './.agents/skills/threejs-qa-release/scripts/inspect-threejs-canvas.mjs'
import assert from 'node:assert/strict'
const phase=process.argv.includes('--p30')?'p30':'p29'
const dir='artifacts/'+phase+'/inspection',runId=phase+'-'+Date.now()
mkdirSync(dir,{recursive:true})
const captures=['desktop','mobile'].flatMap(mode=>[phase+'-mountain',phase+'-coast'].map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})))
const save=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n')
save(dir+'/manifest.json',{version:1,runId,captures})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const {state,mode,report} of captures){
  const mobile=mode==='mobile'
  const viewport=mobile?{width:844,height:390}:{width:1280,height:720}
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
  await p.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({muted:true,quality:m?0:2})),mobile)
  const row=await inspectPage(p,{url:process.env.TMQ_URL??'http://127.0.0.1:5190/',mobile,out:dir,state,runId,timeoutMs:40000})
  save(report,row)
  console.log(summarize(row,report))
  assert.ok(row.result.ok&&!row.consoleErrorCount&&!row.pageErrorCount,JSON.stringify(row.result))
  await p.close()
 }
}finally{await browser.close()}
