import sharp from 'sharp'
for(const name of ['bastion','insignia','long-bay','storm']){
 const path=name==='storm'?'assets/p4/':'assets/p1/'
 const result=await sharp(path+name+'.png').webp({quality:name==='storm'?93:92,effort:5}).toFile('public/'+name+'.webp')
 console.log(name,result.width,result.height,result.size)
}
