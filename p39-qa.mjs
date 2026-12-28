// Wave 6, real incoming hits. Development hooks only stage and advance the campaign.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir='artifacts/p39',runId='p39-'+Date.now()
const sim=JSON.parse(readFileSync(dir+'/sim.json')).results
const pairs=[['dragon','coast'],['tiger','grove'],['phoenix','heaven'],['turtle','abyss'],['immortal','mountain']]
const clips={
 dragon:['Thanh Long','Lôi Đình Hộ Thể',6],
 tiger:['Bạch Hổ','Cuồng Nộ',7],
 phoenix:['Chu Tước','Niết Bàn',1.5],
 turtle:['Huyền Vũ','Kim Cang Bất Hoại',5],
 immortal:['Kiếm Tiên','Vạn Kiếm Quy Tông',1.5]
}
const results=[],videos=[],errors=[]
const modes=['desktop','mobile']
const captures=modes.flatMap(mode=>pairs.flatMap(([id])=>['art','battle'].map(kind=>({mode,state:id+'-'+kind,report:dir+'/'+mode+'-'+id+'-'+kind+'.json'}))))
mkdirSync(dir+'/motion',{recursive:true})
const save=(key,obj)=>writeFileSync(dir+'/'+key+'.json',JSON.stringify(obj,null,2)+'\n')
save('manifest',{version:1,runId,captures})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const mode of modes){
  const mobile=mode==='mobile',width=mobile?844:1152,height=mobile?390:648
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  await page.routeWebSocket('**/*',()=>{})
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.addInitScript(m=>localStorage.setItem('tmqSettings',JSON.stringify({quality:m?0:1,muted:true})),mobile)
  await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'?pass=son-mon')
  await page.waitForFunction(()=>window.__THREE_GAME_TEST_HOOKS__)
  const wait=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const diag=()=>page.evaluate(()=>window.__THREE_GAME_DIAGNOSTICS__)
  const btn=a=>page.locator('[data-a="'+a+'"]:visible').first()
  const use=async a=>{await btn(a)[mobile?'tap':'click']();await wait()}
  const step=async n=>{await page.evaluate(n=>{
   const h=window.__THREE_GAME_TEST_HOOKS__
   if(n>5){h.p34Advance(n);return}
   while(n>.00001){h.advanceForScreenshot(Math.min(5,n));n-=5}
  },n);await wait()}
  async function open(){
   if(mobile)await use('command')
   else await page.keyboard.press('c')
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.open&&!document.pointerLockElement)
   await wait()
  }
  async function shot(id,kind){
   const d=await diag(),state=id+'-'+kind,name=mode+'-'+state
   const pixels=await page.screenshot({path:dir+'/'+name+'.png'})
   const channels=(await sharp(pixels).stats()).channels.slice(0,3).map(x=>Math.round(x.stdev))
   assert.ok(Math.max(...channels)>10)
   const row={runId,mode,state,phase:d.phase,command:d.command,zone:d.region,renderer:d.renderer,channels}
   if(kind==='art'){
    const info=await page.evaluate(()=>{
     const a=document.querySelector('.survival-trait'),r=a.getBoundingClientRect(),b=document.querySelector('.guardian-tools').getBoundingClientRect()
     return {height:r.height,width:r.width,overflow:a.scrollWidth-a.clientWidth,overlap:Math.max(0,r.bottom-b.y)*Math.max(0,r.right-b.x)}
    })
    row.control=info
    assert.ok(info.height>=44&&info.overflow<=1&&info.overlap===0,JSON.stringify(info))
   }
   results.push(row);save(name,row)
   console.log(name,d.renderer.calls,d.renderer.triangles,d.command.active?.skillAt??'')
  }
  for(const [index,[id,zone]] of pairs.entries()){
   await page.evaluate(async zone=>{
    if(document.pointerLockElement)await new Promise(resolve=>{
     document.addEventListener('pointerlockchange',resolve,{once:true});document.exitPointerLock()
    })
    const h=window.__THREE_GAME_TEST_HOOKS__
    h.setPausedForScreenshot(true)
    await h.p24Scene({zone,wave:6,age:zone==='coast'?16:10,seconds:37,trial:true})
   },zone)
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.phase==='combat')
   await open()
   const before=await diag()
   await use('inspect-'+id)
   await use('guardian-art')
   await step(id==='immortal'?.7:id==='phoenix'?.74:.61)
   assert.equal(await btn('guardian-art').getAttribute('aria-pressed'),'true')
   await shot(id,'art')
   await step(2)
   assert.equal(await btn('guardian-art').getAttribute('aria-pressed'),'false')
   await use('guardian-skill');await use('guardian-art')
   assert.equal(await btn('guardian-skill').getAttribute('aria-pressed'),'false')
   await use('guardian-art')
   const after=await diag()
   assert.equal(after.run.seconds,before.run.seconds)
   assert.equal(after.command.souls,before.command.souls)
   await use('order-attack')
   await page.waitForTimeout(210)
   await open()
   if(mobile){await use('inspect-'+id);await use('summon-'+id)}
   else await page.keyboard.press(String(index+1))
   await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active)
   const at=sim.find(v=>v.id===id&&v.zone===zone).at
   await step(at-1.25)
   if(!mobile){
    await page.waitForTimeout(220)
    const {data,states}=await page.evaluate(async([name,skill,duration])=>{
     const h=window.__THREE_GAME_TEST_HOOKS__,read=()=>window.__THREE_GAME_DIAGNOSTICS__.command.active
     const states=[],parts=[]
   // Headless Chrome can return only a container header when directly
   // recording an unpreserved WebGL buffer. Copy within the same RAF.
   const source=document.querySelector('canvas'),canvas=document.createElement('canvas')
   canvas.width=source.width;canvas.height=source.height
   const ctx=canvas.getContext('2d',{alpha:false})
   // This small playback legend is recorded from the same frame's live state.
   function copy(){
    ctx.drawImage(source,0,0)
    const s=read()
    const active=s&&s.skillAt>=0&&s.age-s.skillAt<duration&&(s.id!=='dragon'||s.shield>0)
    ctx.save()
    ctx.scale(canvas.width/1152,canvas.height/648)
    ctx.fillStyle='#051323df';ctx.fillRect(24,22,302,94)
    ctx.fillStyle=active?'#ffd389':'#9faec8';ctx.fillRect(24,22,3,94)
    ctx.font='bold 21px Georgia';ctx.fillText(name,42,50)
    ctx.font='bold 15px Arial';ctx.fillStyle='#fff';ctx.textAlign='right'
    ctx.fillText(s?s.hp+' / '+s.maxHp+' HP':'Đã rời trận',310,49)
    ctx.fillStyle='#412332';ctx.fillRect(42,63,268,6)
    if(s){ctx.fillStyle='#f76958';ctx.fillRect(42,63,268*s.hp/s.maxHp,6)}
    ctx.textAlign='left';ctx.fillStyle=active?'#ffdc95':'#c0cce2'
    ctx.fillText(active?skill:s&&s.skillAt<0?'Chưa kích hoạt':'Đã kết thúc',42,98)
    if(s?.shield){ctx.textAlign='right';ctx.fillStyle='#6befff';ctx.fillText('Khiên +'+s.shield,310,98)}
    ctx.restore()
   }
   const stream=canvas.captureStream(0)
   const [track]=stream.getVideoTracks()
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4400000})
   const done=new Promise(resolve=>recorder.onstop=resolve)
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.start(100)
   for(let j=0;j<60&&parts.length===0;j++)await new Promise(resolve=>requestAnimationFrame(()=>{
    copy()
    track.requestFrame()
    resolve()
   }))
   h.setPausedForScreenshot(false)
   const start=performance.now()
   do{
    await new Promise(resolve=>requestAnimationFrame(()=>{
     copy()
     track.requestFrame()
     resolve()
    }))
    const s=read()
    if(!s){
     const end=states.at(-1)
     if(end){
      const elapsed=performance.now()-start-end.ms
      if(elapsed<1080)continue
     }
     break
    }
    states.push({age:s.age,hp:s.hp,shield:s.shield,skillAt:s.skillAt,strikes:s.strikes,pulse:s.pulse,ms:performance.now()-start})
   }while(performance.now()-start<20000&&(!read()||read().skillAt<0||read().age-read().skillAt<duration+.75))

     h.setPausedForScreenshot(true)
     await new Promise(r=>setTimeout(r,160))
     recorder.stop();await done
     stream.getTracks().forEach(t=>t.stop())
     const reader=new FileReader()
     const data=await new Promise(resolve=>{
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.readAsDataURL(new Blob(parts))
     })
     return {data,states}
    },clips[id])
    assert.ok(states.some(s=>s.skillAt<0)&&states.some(s=>s.skillAt>=0),id+' must activate during recording')
    assert.ok(states.at(-1).age-states.at(-1).skillAt>=clips[id][2],id+' must show the end of the effect')
    const bytes=Buffer.from(data,'base64')
    writeFileSync(dir+'/motion/'+id+'.webm',bytes)
    videos.push({id,zone,bytes:bytes.length,states});save('motion/qa',{videos,errors})
    // Repeat the same encounter for a still on the simulated impact frame.
    await page.evaluate(async zone=>{
     if(document.pointerLockElement)await new Promise(resolve=>{
      document.addEventListener('pointerlockchange',resolve,{once:true});document.exitPointerLock()
     })
     await window.__THREE_GAME_TEST_HOOKS__.p24Scene({zone,wave:6,age:zone==='coast'?16:10,seconds:37,trial:true})
    },zone)
    await wait();await open();await use('order-attack');await page.waitForTimeout(225);await open()
    await page.keyboard.press(String(index+1))
    await page.waitForFunction(()=>window.__THREE_GAME_DIAGNOSTICS__.command.active)
    await step(at-1.25)
   }
   let s=(await diag()).command.active
   for(let i=0;s&&s.skillAt<0&&i<50;i++){await step(.15);s=(await diag()).command.active}
   assert.ok(s&&s.skillAt>=0,id+' should be alive when triggered')
   await step(id==='phoenix'?.54:.3)
   await shot(id,'battle')
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 assert.equal(results.length,captures.length)
}finally{save('qa',{runId,results,errors});await browser.close()}
