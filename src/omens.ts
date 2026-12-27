import type {Campaign} from './campaigns'

export const kinds={
 assault:['flank','swarm','heavy','sky','mini'],
 tactic:['evolve','rage','mist'],
 aid:['treasure','shield','rescue','mana'],
 rare:['ancient','twins']
} as const
export type Kind=keyof typeof kinds
export type Omen=typeof kinds[Kind][number]
export const effects=Object.values(kinds).flat()
export type Side=-1|0|1
export type Encounter={id:number,side:Side,kind:Kind,effect:Omen,clue:string,title:string,hint:string,
 age:number,warning:number,duration:number}
type Order=readonly [string,string,string,string] // clue, reveal, unit, response
type Front=Record<'flank'|'swarm'|'heavy'|'sky',Order>&{
 host:string,champion:string,partner:string,ancient:string,mini:string,sign:string
}
export const regions:Record<Campaign,Front>={
 mountain:{
  flank:['Tiếng chân dồn bên sườn núi','Lang Kỵ tập kích','cavalry','Đón đầu kỵ thú ở sườn núi'],
  swarm:['Đất đá rơi trên đường đèo','Thú triều','cavalry','Băng rồi bắn pháo giữa đàn'],
  heavy:['Mặt đất rung từng nhịp','Ngưu Ma phá núi','bull_demon','Bắn lõi vàng khi giơ chùy'],
  sky:['Chim rừng bay tán loạn','Huyết Ưng tập kích','blood_hawk','Nhìn lên · Chặn cú bổ nhào'],
  host:'cavalry',champion:'bull_demon',partner:'cavalry',mini:'Lang Vương',ancient:'Ngưu Ma Thái Cổ',sign:'Hai mắt đỏ sau khe núi'
 },
 coast:{
  flank:['Bóng đen lướt sát mặt biển','Hải Ưng tập kích','blood_hawk','Chặn cánh chim trước khi bổ nhào'],
  swarm:['Tiếng tù và sau màn sương','Hạm đội ma','light_warship','Bắn thuyền trước khi hạ ván'],
  heavy:['Mặt biển sủi bọt trắng','Hải yêu trồi lên','sea_drake','Canh lúc trồi lên · Nhắm lõi'],
  sky:['Gió xoáy bên cột buồm','Lôi Ưng vượt biển','storm_hawk','Dùng cung hạ mục tiêu bay'],
  host:'blood_hawk',champion:'sea_drake',partner:'storm_hawk',mini:'Lôi Ưng Hải Vực',ancient:'Giao Long Thái Cổ',sign:'Vệt sáng cuộn dưới đáy vịnh'
 },
 grove:{
  flank:['Bụi cây rung ngược chiều gió','Ảnh Quỷ phục kích','shade','Đợi hiện hình rồi đóng băng'],
  swarm:['Nhiều mắt đỏ trong rừng','Mộc Quỷ vây thành','thorn_imp','Bắn pháo vào nơi địch tụ lại'],
  heavy:['Rễ cây xuyên mặt đất','Độc Hoa thức tỉnh','venom_bloom','Bắn lõi ngắt phun độc'],
  sky:['Tán cây rung chuyển','Đàn ưng rừng sâu','blood_hawk','Chặn cú bổ nhào bằng nỏ'],
  host:'thorn_imp',champion:'venom_bloom',partner:'shade',mini:'Ảnh Quỷ Vương',ancient:'Độc Hoa Ngàn Tuổi',sign:'Tiếng gầm vọng dưới rễ cổ thụ'
 },
 heaven:{
  flank:['Mây tách thành hai dải','Vân Hồ xuyên mây','cloud_fox','Ngắm thấp theo đường lướt'],
  swarm:['Lông vũ rơi như mưa','Ưng triều','blood_hawk','Ghép Băng và Lôi'],
  heavy:['Tiếng kiếm ngân trong mây','Kiếm trận nhập ma','sword_circle','Phá lõi để chặn phi kiếm'],
  sky:['Bóng cánh che tầng mây','Lôi Ưng giáng thế','storm_hawk','Bắn khi hạ thấp độ cao'],
  host:'cloud_fox',champion:'storm_hawk',partner:'blood_hawk',mini:'Huyết Ưng Vương',ancient:'Cửu Thiên Lôi Ưng',sign:'Tầng mây lóe điện tím'
 },
 abyss:{
  flank:['Vó thú vang bên khe nứt','Ma Thú Kỵ bọc sườn','dread_rider','Đóng băng kỵ thú đang lao tới'],
  swarm:['Ma môn rực lửa','Hắc Vệ vượt ma môn','dread_guard','Phá Ma Ấn trước khi bắn giáp'],
  heavy:['Dung nham bắn tung tóe','Cự thú dung nham','bull_demon','Nhắm lõi vàng của cự thú'],
  sky:['Tro đen bay ngược lên trời','Huyết Ưng Ma Vực','blood_hawk','Dùng cung chặn cánh trên cao'],
  host:'dread_rider',champion:'blood_marshal',partner:'dread_rider',mini:'Kỵ Tướng Ma Vực',ancient:'Huyết Tướng Viễn Cổ',sign:'Tiếng rìu vọng từ vực sâu'
 }
}
const shared={
 evolve:['Hồn tím đang hội tụ','Thôn hồn','Hạ vật chủ hoặc đợi tiến hóa'],
 rage:['Ánh đỏ lan khắp trận địa','Huyết Nguyệt','Quân xung kích đánh nhanh hơn'],
 mist:['Sương lạnh tràn xuống','Hàn giáp','Địch mới kháng Băng · Dùng Hỏa'],
 treasure:['Kim quang ở phía xa','Yêu thú giữ báu','Hạ dấu vàng trong 12 giây'],
 shield:['Tiếng chuông từ trên thành','Kết giới hộ thành','Chặn sát thương trong 8 giây'],
 rescue:['Kiếm khí xé mây','Kiếm Tiên cứu viện','Phi kiếm trợ chiến trong 8 giây'],
 mana:['Linh khí hội tụ','Linh tuyền','Thi triển miễn linh lực trong 8 giây'],
 twins:['Hai tiếng gầm đáp nhau','Song tướng','Tập trung hạ từng tướng']
}
export function encounter(region:Campaign,effect:Omen,id:number,side:Side):Encounter{
 const r=regions[region]
 const kind=(Object.keys(kinds) as Kind[]).find(k=>(kinds[k] as readonly string[]).includes(effect))!
 const order=effect==='mini'||effect==='ancient'?
  [r.sign,r[effect],'Hạ tướng để nhận Linh Thạch']:
  effect in shared?shared[effect as keyof typeof shared]:r[effect as keyof typeof r] as Order
 const [clue,title,hint]=order.length===4?[order[0],order[1],order[3]]:order
 const duration=effect==='treasure'?12:kind==='aid'||effect==='rage'||effect==='mist'?8:4
 return {id,side,effect,kind,clue,title,hint,age:0,warning:kind==='rare'?5:kind==='aid'?2:effect==='mini'?4:3,duration}
}
