// Verify the output that cPanel will actually accept before publishing an artifact.
import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {join,relative,sep} from 'node:path'
import assert from 'node:assert/strict'

const files=new Set()
function scan(dir){
 for(const name of readdirSync(dir)){
  const path=join(dir,name),stat=lstatSync(path)
  const file=relative('dist',path).split(sep).join('/')
  if(stat.isDirectory()){
   assert.equal(file,'assets')
   scan(path)
   continue
  }
  assert.ok(stat.isFile()&&stat.size>0,'Invalid build output '+file)
  assert.match(file,/^(?:(?:assets\/)?[a-zA-Z0-9_-]+\.(?:css|js|webp|wav|png|svg)|index\.html)$/)
  if(file.endsWith('.js')){
   const js=readFileSync(path,'utf8')
   assert.doesNotMatch(js,/__THREE_GAME_(?:DIAGNOSTICS|TEST_HOOKS)__/)
  }
  files.add(file)
 }
}
scan('dist')
const html=readFileSync('dist/index.html','utf8')
for(const [,file] of html.matchAll(/(?:href|src)="\/([^"]+)"/g))assert.ok(files.has(file),'Missing '+file)
assert.match(html,/script type="module"[^>]*src="\/assets\/[^"]+\.js"/)
for(const file of readdirSync('public'))assert.ok(files.has(file),'Missing public file '+file)
const credit=readFileSync('ops/pixelfx-LICENSE.txt','utf8').trim().replace(/\r\n/g,'\n')
assert.ok(credit.startsWith('MIT License')&&html.replace(/\r\n/g,'\n').includes(credit),'Missing pixelfx license')
console.log('Verified production entry, public assets, allowed paths and debug gates in',files.size,'files.')
