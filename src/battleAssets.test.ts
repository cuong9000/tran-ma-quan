import {describe,expect,it,vi} from 'vitest'
import {BattleAssets} from './battleAssets'
import type {Campaign} from './campaigns'

const image={} as HTMLImageElement
const skies:Record<Campaign,string[]>={
 mountain:['son-mon-dusk'],coast:['long-bay','storm'],
 grove:['u-minh-coc'],heaven:['thien-tien-dai'],abyss:['ma-vuc']
}
describe('BattleAssets',()=>{
 for(const [key,sky] of Object.entries(skies)){
  it('loads shared art and only the selected sky for '+key,async()=>{
   const fetch=vi.fn(async(_url:string)=>image)
   const assets=new BattleAssets(fetch)
   const atlas=assets.texture('bastion')
   atlas.anisotropy=4
   expect(fetch).not.toHaveBeenCalled()
   expect(atlas.image).toBeNull()
   await assets.prepare(key as Campaign)
   expect(fetch.mock.calls.map(([url])=>url).sort()).toEqual(
    ['bastion','cards','frost','spirit',...sky].map(x=>import.meta.env.BASE_URL+x+'.webp').sort())
   expect(assets.texture('bastion')).toBe(atlas)
   expect(atlas.anisotropy).toBe(4)
   expect(atlas.image).toBe(image)
   expect(atlas.version).toBe(1)
  })
 }
 it('shares in-flight loads and reuses images on a return visit',async()=>{
  const fetch=vi.fn(async(_url:string)=>image)
  const assets=new BattleAssets(fetch)
  await Promise.all([assets.prepare('mountain'),assets.prepare('abyss'),assets.prepare('mountain')])
  await assets.prepare('abyss')
  expect(fetch).toHaveBeenCalledTimes(6)
  expect(assets.texture('son-mon-dusk').version).toBe(1)
 })
 it('retries a missing image without redownloading the rest',async()=>{
  let fail=true
  const fetch=vi.fn(async(url:string)=>{
   if(fail&&url.endsWith('storm.webp'))throw Error('offline')
   return image
  })
  const assets=new BattleAssets(fetch)
  await expect(assets.prepare('coast')).rejects.toThrow('offline')
  expect(assets.texture('storm').image).toBeNull()
  fail=false
  await assets.prepare('coast')
  expect(fetch).toHaveBeenCalledTimes(7)
  expect(fetch).toHaveBeenLastCalledWith(import.meta.env.BASE_URL+'storm.webp')
  expect(assets.texture('storm').image).toBe(image)
 })
})
