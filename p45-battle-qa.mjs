import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],views=[]
mkdirSync('artifacts/p45/checks',{recursive:true})
try{
 for(const mobile of [false,true]){
  const p=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile})
  await p.routeWebSocket('**/*',()=>{})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,750));errors.push(m.text())}})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(quality=>localStorage.setItem('tmqSettings',JSON.stringify({quality,muted:true})),mobile?0:1)
  await p.goto('http://127.0.0.1:5173/?pass=son-mon')
  await p.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  for(const zone of ['coast','mountain','grove','heaven','abyss']){
   const result=await p.evaluate(async zone=>{
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone,wave:9,camp:true,trial:true,seconds:8,age:8})
    const act=a=>{
     const el=document.querySelector('main [data-a="'+a+'"]:enabled')
     if(!el)throw Error('missing '+a+': '+document.querySelector('main').innerText)
     el.click()
    }
    act('construct')
    const data=zone==='coast'?[['tower','ice'],['tower','thunder'],['ward','lotus'],['ward','blades']]:[['ward','ward'],['tower','arrow'],['tower','arrow'],['tower','arrow']]
    for(const i of [0,1,2,3]){
     const [kind,art]=data[i]
     act('site-'+i)
     act('choose-'+kind)
     act('build-'+kind)
     if(i===0||i===3){
      act('inspect')
      act('build-'+kind)
     }
     if(art!=='arrow'&&art!=='ward'){
      act('change')
      act('element-'+art)
      act('attune-'+art)
     }
     act('overview')
     act('construct')
    }
    const budget=document.querySelector('.fort-bank').innerText
    act('cards')
    act('next')
    return {budget}
   },zone)
   console.log({mobile,zone,result})
   for(const yaw of [0,80,-80]){
    const view=await p.evaluate(({yaw,zone})=>{
     const h=window.__THREE_GAME_TEST_HOOKS__
     h.advanceForScreenshot(.15)
     return h.p42View({yaw,pitch:zone==='coast'?(yaw?-17:-31.5):!yaw&&zone==='heaven'?10:-4})
    },{yaw,zone})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    views.push({zone,mobile,yaw,visible:view.posts.map(o=>o.visible)})
    await p.screenshot({path:'artifacts/p45/'+(zone==='coast'?'':'checks/')+'combat-'+zone+'-'+(mobile?'mobile':'desktop')+'-'+yaw+'.jpg',quality:91})
    assert.deepEqual(view.posts.map(o=>o.visible),[yaw>0,yaw<0])
   }
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync('artifacts/p45/battle.json',JSON.stringify({views,errors},null,2))
 await browser.close()
}
