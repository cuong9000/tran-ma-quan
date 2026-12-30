import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('artifacts/p48/checks',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],rows=[]
try{
 for(const mobile of [false,true]){
  const width=mobile?844:1440,height=mobile?390:810
  const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.routeWebSocket('**/*',()=>{})
  await p.addInitScript(q=>localStorage.setItem('tmqSettings',JSON.stringify({quality:q,muted:true,sensitivity:1.5})),mobile?0:1)
  await p.goto('http://127.0.0.1:5173/?preview=flanks'+(mobile?'-right':''))
  await p.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__?.phase==='combat',null,{timeout:14000})
  async function capture(state){
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const row=await p.evaluate(()=>{
    const d=window.__THREE_GAME_DIAGNOSTICS__
    return {t:d.simTime,phase:d.phase,yaw:d.landing?.yaw,sites:d.defence.sites,shots:d.defence.shots}
   })
   console.log(mobile,state,row.yaw,row.t)
   rows.push({mobile,state,...row})
   assert.deepEqual(row.sites.map(s=>s.art),['thunder','lotus','blades','flame'])
   await p.screenshot({path:'artifacts/p48/checks/input-'+mobile+'-'+state+'.jpg',quality:90,type:'jpeg'})
   return row
  }
  const first=await capture('start')
  assert.equal(first.yaw,mobile?-84:84)
  if(mobile){
   const c=await p.context().newCDPSession(p)
   const fire=(type,x)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:166}]:[]})
   await fire('touchStart',720)
   await fire('touchMove',453)
   const mid=await capture('front')
   assert(Math.abs(mid.yaw)<3)
   await fire('touchMove',180)
   await fire('touchEnd')
  }else{
   await p.mouse.move(0,0)
   await p.mouse.move(534,0,{steps:3})
   const mid=await capture('front')
   assert(Math.abs(mid.yaw)<3)
   await p.mouse.move(1082,0,{steps:4})
  }
  const end=await capture('turn')
  assert(Math.sign(first.yaw)===-Math.sign(end.yaw)&&Math.abs(end.yaw)>78)
  assert.equal(end.phase,'combat')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 console.log(errors)
 writeFileSync('artifacts/p48/inputs.json',JSON.stringify({rows,errors},null,2))
 await b.close()
}
