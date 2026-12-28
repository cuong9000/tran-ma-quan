// Spin the real guardian rig at a fixed scale under gallery lighting.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='artifacts/p40',before=process.argv.includes('--before')
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1344,height:540}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.route('**/face-panel',route=>route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><link rel="icon" href="data:,">'}))
 await page.goto((process.env.TMQ_URL??'http://127.0.0.1:5173/')+'face-panel')
 const info=await page.evaluate(async()=>{
  const {immortal,guardianKit}=await import('/src/guardianModels.ts')
  const url=(await (await fetch('/src/guardianModels.ts')).text()).match(/from\s*["']([^"']*\/three\.js[^"']*)["']/)[1]
  const T=await import(url)
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  document.body.append(r.domElement)
  r.setSize(1344,540)
  r.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-.41,.41,.494,-.494,.1,20)
  const key=new T.DirectionalLight(0xfff2db,1.87),rim=new T.DirectionalLight(0xffd99c,3.48)
  key.position.set(4,6,3);rim.position.set(-4,2,-3)
  scene.add(root,key,rim,new T.HemisphereLight(0xc2e7ff,0x4d4657,1.55))
  camera.position.set(0,1.17,6);camera.lookAt(0,1.17,0)
  const kit=guardianKit(root)
  const done=new Promise(resolve=>T.DefaultLoadingManager.onLoad=resolve)
  kit.begin();immortal(kit,.25,0,false,true);kit.end()
  await done
  const face=root.children.find(o=>o.name.includes('Kiếm Tiên'))
  if(!face.material.map?.image)throw Error('Missing albedo')
  r.setScissorTest(true)
  for(const [i,angle] of [-Math.PI/2+.25,-.69,.25].entries()){
   root.rotation.y=angle
   r.setClearColor(i===1?0x26394e:0x19293b)
   r.setScissor(i*448,0,448,540);r.setViewport(i*448,0,448,540)
   r.render(scene,camera)
  }
  return {tris:r.info.render.triangles,face:face.geometry.index.count/3}
 })
 console.log(info,errors)
 assert.equal(errors.length,0)
 await page.screenshot({path:dir+(before?'/face-before.png':'/face.png')})
}finally{await browser.close()}
