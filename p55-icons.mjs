import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 await p.route('**/p55-icons.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Relic icons</title>'}))
 await p.goto((process.env.TMQ_URL||'http://127.0.0.1:5186/')+'p55-icons.html')
 const data=await p.evaluate(async()=> (await import('/ops/relicThumbs.ts')).bake())
 assert(data.startsWith('data:image/webp;base64,'))
 writeFileSync('public/relics.webp',Buffer.from(data.split(',')[1],'base64'))
}finally{await browser.close()}
