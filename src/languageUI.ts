import {displayed,language,selectLanguage,type Language} from './i18n'
import './languageUI.css'

export function languageSwitch(){
 return `<div class="language-switch" role="group" aria-label="Ngôn ngữ">
  <button type="button" data-lang="vi" lang="vi" translate="no" title="Tiếng Việt" aria-label="Tiếng Việt" aria-pressed="${language()==='vi'}">VI</button>
  <button type="button" data-lang="en" lang="en" translate="no" title="English" aria-label="English" aria-pressed="${language()==='en'}">EN</button>
 </div>`
}

const attributes=['title','aria-label','aria-description','aria-valuetext','alt','placeholder']
const skip='script,style,[translate=no]'
// Store only translated nodes. A game screen may be replaced, or just one counter
// may change. Weak keys let discarded screens and combat effects be collected.
const originals=new WeakMap<Node,Map<string,{vi:string,en:string}>>()
function update(node:Node,key:string,raw:string){
 const saved=originals.get(node)
 const previous=saved?.get(key)
 const vi=previous?.en===raw?previous.vi:raw
 const output=displayed(vi)
 if(output!==vi){
  const values=saved??new Map()
  values.set(key,{vi,en:output})
  if(!saved)originals.set(node,values)
 }else saved?.delete(key)
 if(output===raw)return
 if(key)(node as Element).setAttribute(key,output)
 else node.nodeValue=output
}
function visit(node:Node){
 if(node.nodeType===Node.TEXT_NODE){
  if(node.nodeValue?.trim())update(node,'',node.nodeValue)
 }else if(node instanceof Element){
  if(node.matches(skip))return
  for(const key of attributes){
   const raw=node.getAttribute(key)
   if(raw)update(node,key,raw)
  }
  node.childNodes.forEach(visit)
 }
}

export function installLanguage(){
 const title=document.title
 // Translate rendered text, never HTML, action ids, save data or simulation state.
 // Apply a batch before paint without observing our own writes.
 const observer=new MutationObserver(records=>{
  observer.disconnect()
  for(const change of records){
   const node=change.target
   if(!node.isConnected)continue
   const parent=node instanceof Element?node:node.parentElement
   if(parent?.closest(skip))continue
   if(change.type==='childList')change.addedNodes.forEach(visit)
   else if(change.attributeName&&node instanceof Element){
    const raw=node.getAttribute(change.attributeName)
    if(raw)update(node,change.attributeName,raw)
   }else visit(node)
  }
  watch()
 })
 function watch(){
  if(language()==='en')observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:attributes})
 }
 function refresh(){
  observer.disconnect()
  document.documentElement.lang=language()
  document.title=displayed(title)
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===language())))
  visit(document.body)
  watch()
 }
 function change(next:Language){
  if(language()===next)return
  selectLanguage(next)
  refresh()
 }
 document.addEventListener('click',e=>{
  const next=(e.target as Element).closest<HTMLElement>('main.home:not([hidden]) [data-lang]')?.dataset.lang
  if(next==='en'||next==='vi')change(next)
 })
 refresh()
}
