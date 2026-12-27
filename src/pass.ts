import type {Campaign} from './campaigns'
import {campaignRewards} from './balance.json'

// Apply regional prices per kill, so neither frame timing nor reloading a
// checkpoint changes the next payout. Combo gold is included in the HUD total.
export function passGold(id:Campaign,base:number,bonus:number){
 const percent=campaignRewards[id].lootPercent
 return Math.round(base*percent/100)+Math.round(bonus*percent/100)
}

// One continuous battle. Kills from the same impact can carry over into
// the next objective. Camp is entered only after the entire hit resolves.
export const passTargets=[30,40,50,60,70,80,90,100,120,150] as const
export const finalWave=passTargets.length
export const campAfter=(wave:number)=>wave>0&&wave<finalWave&&wave%3===0
// Twenty-one files can all reach the gate. Space out their follow-up hits
// and scale siege damage for a defence lasting through three camps.
export const passSiegeScale=.125
export const crawlerPeriod=5.4
export const passOrders=[
 'Đại quân Ma Trảo', 'Lang Kỵ xung phong', 'Kỵ Tướng tập kích',
 'Phá Thiết Vệ để hạ xe đá', 'Tiểu tướng Ngưu Ma xuất trận',
 'Huyết Ưng bổ nhào', 'Ma môn mở ở hai cánh', 'Xe đá và cự thú',
 'Đại quân tổng tiến công', 'Hạ Thiết Giáp Vương hoặc 150 địch'
] as const

// A ship or an armoured guard takes several times as many bolts as a crawler.
// The same goals drive the HUD, win checks and validation of stored camps.
type Ten<T> = readonly [T,T,T,T,T,T,T,T,T,T]
function plan(targets:Ten<number>,damage:number,orders:Ten<string>){
 const totals=[0]
 for(const n of targets)totals.push(totals[totals.length-1]+n)
 return {targets,totals,damage,orders}
}
export const campaigns={
 mountain:plan(passTargets,passSiegeScale,passOrders),
 coast:plan([10,12,14,16,18,20,22,24,28,36],.46,[
  'Đánh chìm thuyền vận binh', 'Ngăn cung thủ chiếm bãi cát', 'Ma Kỵ Binh xung phong',
  'Chặn thuyền vận binh trước khi đổ bộ', 'Thủy Quái Chúa trồi lên', 'Huyết Ưng sà xuống',
  'Thủy Quái yểm trợ đoàn thuyền', 'Chặn kỵ binh và quân đổ bộ',
  'Hải quân tổng tiến công', 'Nhắm lõi khi Hải Long Vương gọi sóng thần'
 ]),
 grove:plan([14,16,18,20,22,24,26,30,34,40],.54,[
  'Mộc Quỷ xuyên rừng', 'Ảnh Quỷ phục kích', 'Huyết Ưng trên tán rừng',
  'Bắn lõi Độc Hoa để ngắt độc', 'Độc Hoa Chúa thức tỉnh', 'Ảnh Quỷ đánh hai cánh',
  'Độc Hoa kết trận', 'Phục kích dưới màn độc', 'Bầy quỷ tổng tiến công', 'Bắn lõi Mộc Yêu Vương để ngắt sương độc'
 ]),
 heaven:plan([8,10,12,14,16,18,20,22,26,30],.56,[
  'Vân Hồ lướt qua tầng mây', 'Huyết Ưng lao xuống', 'Lôi Ưng xuất hiện',
  'Bắn lõi Kiếm Trận để chặn phi kiếm', 'Lôi Ưng Vương sà xuống', 'Bầy ưng hợp kích',
  'Hai Kiếm Trận mở cùng lúc', 'Vân Hồ luồn dưới phi kiếm', 'Quần ưng tổng tiến công',
  'Bắn lõi Thiên Hỏa Phượng để phá phi kiếm'
 ]),
 abyss:plan([12,14,16,18,20,22,24,28,32,38],.34,[
  'Hắc Vệ tiến qua ma đạo', 'Ma Thú Kỵ đánh hai cánh', 'Huyết Ưng yểm trợ',
  'Phá Ma Ấn để gỡ giáp', 'Huyết Tướng xuất trận', 'Ngưu Ma phá thành',
  'Ma Ấn trấn giữ hai cánh', 'Kỵ thú yểm trợ Ngưu Ma', 'Ma quân tổng tiến công',
  'Phá Ma Ấn để hạ Ma Đế'
 ])
} satisfies Record<Campaign,ReturnType<typeof plan>>
export const passTotals=campaigns.mountain.totals
