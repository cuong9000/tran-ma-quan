import {ImageLoader,Texture} from 'three'
import type {Campaign} from './campaigns'

const shared=['bastion','cards','frost','spirit'] as const
const skies={
 coast:['long-bay','storm'],
 mountain:['son-mon-dusk'],
 grove:['u-minh-coc'],
 heaven:['thien-tien-dai'],
 abyss:['ma-vuc']
} as const satisfies Record<Campaign,readonly string[]>
type Art=typeof shared[number]|typeof skies[Campaign][number]

// Materials can configure their textures at startup without requesting images.
// Keep each texture's identity and settings when the image arrives.
export class BattleAssets {
 private textures=new Map<Art,Texture>()
 private requests=new Map<Art,Promise<void>>()
 constructor(private fetchImage=(url:string)=>new ImageLoader().loadAsync(url)){}

 texture(name:Art){
  let texture=this.textures.get(name)
  if(!texture){
   texture=new Texture()
   this.textures.set(name,texture)
  }
  return texture
 }

 private load(name:Art){
  const pending=this.requests.get(name)
  if(pending)return pending
  const request=this.fetchImage(import.meta.env.BASE_URL+name+'.webp').then(image=>{
   const texture=this.texture(name)
   texture.image=image
   texture.needsUpdate=true
  }).catch(error=>{
   this.requests.delete(name)
   throw error
  })
  this.requests.set(name,request)
  return request
 }

 async prepare(campaign:Campaign){
  await Promise.all([...shared,...skies[campaign]].map(name=>this.load(name)))
 }
}
