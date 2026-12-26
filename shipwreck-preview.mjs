// Build a single portable, silent replay. No server or saved campaign needed.
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const result=await build({
 configFile:false,publicDir:false,
 build:{write:false,target:'es2022',minify:true,lib:{entry:'ops/shipwreckPreview.ts',formats:['iife'],name:'Landing'}}
})
const chunks=(Array.isArray(result)?result:[result]).flatMap(r=>r.output)
assert.equal(chunks.length,1)
const code=chunks[0].code
assert.ok(code&&!code.includes('__THREE_GAME_TEST_HOOKS__'))
assert.ok(!/<\/script/i.test(code))
const bay=readFileSync('public/long-bay.webp').toString('base64')
const html=`<!doctype html><html lang="vi">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hải Long Quan · Đổ bộ và đánh chìm thuyền</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#09151d;color:#fff2cf;font:16px system-ui,sans-serif}
canvas{position:fixed;inset:0;width:100%;height:100%}
header,footer{position:fixed;left:0;right:0;padding:clamp(14px,3vw,34px)}
header{top:0;pointer-events:none;background:linear-gradient(#04131be0,transparent)}
b{display:block;color:#ffcf86;letter-spacing:.2em;font-size:12px;text-transform:uppercase}
output{display:block;margin:5px 0;font:600 clamp(19px,2.7vw,34px) Georgia,serif;text-shadow:0 2px 6px #000}
footer{bottom:0;background:linear-gradient(transparent,#04131bf5);text-align:center}
progress{display:block;margin:0 auto 12px;width:min(100%,420px);height:4px;accent-color:#f9b55d}
button{font:600 14px system-ui;color:inherit;min-height:44px;padding:8px 13px;border:1px solid #ffdb974f;border-radius:7px;background:#09202ed9;cursor:pointer}
button:hover,button[aria-pressed=true],#pause{background:#ffd18c;color:#1d1711}
@media(max-width:410px){button{font-size:13px;padding-inline:8px}}
@media(max-height:440px){header,footer{padding:8px 14px}progress{margin-bottom:6px}output{margin:0}}
nav{pointer-events:auto;float:right;display:flex;gap:4px}
@media(max-width:740px){nav{position:absolute;top:76px;left:14px}nav button{font-size:13px;padding:6px 8px}}
@media(max-height:440px) and (min-width:510px){nav{position:static}nav button{padding:4px 7px}output{font-size:16px;max-width:39vw}}
</style>
<img hidden alt="" src="data:image/webp;base64,${bay}"><canvas></canvas>
<header><nav aria-label="Chọn cảnh"><button data-scene="thuyen-chim">Thuyền chìm</button><button data-scene="do-bo">Kỵ binh</button><button data-scene="cung-thu">Cung thủ</button></nav><b>Hải Long Quan</b><output>Đang dựng chiến trường…</output></header>
<footer><progress value="0" max="1" aria-label="Tiến trình"></progress>
<button id="restart">Từ đầu</button> <button id="pause">Tạm dừng</button> <button id="slow" aria-pressed="false">Quay chậm</button></footer>
<script>${code}</script></html>`
mkdirSync('artifacts/beach',{recursive:true})
writeFileSync('artifacts/beach/shipwreck.html',html)
console.log('artifacts/beach/shipwreck.html',Buffer.byteLength(html),'bytes')
