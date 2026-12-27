import type {Game} from './game'
import {skills} from '../tran-ma-quan-spec/specs/skills.json'

const lessons=[
 ['Băng Phong Trận','Chặn quân áp sát rồi gọi Lôi','Băng','Q'],
 ['Thiên Lôi','Đánh vào nhóm đang đóng băng','Lôi','E'],
 ['Thiên Hỏa','Nhắm giữa cụm quân để đốt cả vùng','Hỏa','F'],
 ['Vạn Kiếm','Đầy tuyệt kỹ · Thi triển miễn phí','Kiếm','G']
] as const

// A successful cast retires its lesson, including when returning from camp.
// Urgent warnings and active omens take precedence in the single HUD ribbon.
export function suggestedSpell(g:Game){
 if(!g.unified||g.state!=='combat'||g.musterLeft||g.run.seconds<8.5||g.wave>6||
   g.director.active||g.director.hostUid||g.director.treasureUid||g.challenge.wardLeft(g)||
   g.breach.target||g.rain||g.meteor||g.storm)return -1
 const known=g.challenge.casts
 const ready=(i:number)=>!(known&(1<<i))&&!g.cooldowns[i]&&(g.director.free||g.mana>=skills[i].manaCost)
 if(!g.enemies.some(e=>e.hp&&!e.launch&&!e.hidden&&!e.reserve))return -1
 if(g.frost&&ready(1))return 1
 if(g.ultimate>=100&&!(known&8)&&!g.cooldowns[3])return 3
 if(ready(2)&&g.enemies.length>=3)return 2
 if(ready(0)&&g.wave>=2&&g.enemies.some(e=>e.z>-30&&!e.hidden&&!e.launch))return 0
 return -1
}
export function lesson(i:number,touch:boolean){
 const [spell,hint,button,key]=lessons[i]
 return {title:touch?'Chạm '+button:'['+key+'] '+spell,hint}
}
export function retryTip(g:Game){
 if(!(g.challenge.casts&4))return 'Dùng Thiên Hỏa khi địch tụ thành nhóm.'
 if(!(g.challenge.casts&8))return 'Dùng Vạn Kiếm khi thanh tuyệt kỹ đầy.'
 if(g.wave>=4&&!g.garrison.tower&&!g.garrison.ward)return 'Vào Xây dựng ở trại để đặt tháp.'
 if(g.wave===10)return 'Ghép hai phép để ngắt chiêu trùm.'
 if(g.beach)return 'Bắn chìm thuyền trước khi hạ ván.'
 return 'Đóng băng rồi gọi Lôi trong 4 giây.'
}
