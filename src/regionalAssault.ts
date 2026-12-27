import type {Campaign} from './campaigns'
import type {Enemy} from './game'
import {finalWave} from './pass'

type Region=Exclude<Campaign,'mountain'>
type Formation={
 // First packet on entering the wave, followed by recurring mixed packets.
 open:string[][]
 packets:{from:number,ids:string[]}[]
 mini:{id:string,name:string,hp:number}
}

const regions={
 coast:{
  open:[
   ['transport_ship','light_warship'],['archer','archer'],['cavalry','infantry'],
   ['transport_ship','infantry'],['infantry','archer'],['blood_hawk','blood_hawk'],
   ['sea_drake','light_warship'],['transport_ship','cavalry'],['archer','cavalry','blood_hawk'],
   ['infantry','blood_hawk']
  ],
  packets:[
   {from:1,ids:['transport_ship','infantry','light_warship']},
   {from:2,ids:['archer','infantry','infantry']},
   {from:3,ids:['cavalry','infantry','archer']},
   {from:4,ids:['transport_ship','light_warship','infantry']},
   {from:6,ids:['blood_hawk','infantry','archer']},
   {from:7,ids:['sea_drake','light_warship','infantry']},
   {from:8,ids:['cavalry','transport_ship','archer','infantry']}
  ],
  mini:{id:'sea_drake',name:'Thủy Quái Chúa',hp:900}
 },
 grove:{
  open:[
   ['thorn_imp','thorn_imp'],['shade','thorn_imp'],['blood_hawk','thorn_imp'],
   ['venom_bloom','thorn_imp'],['shade','thorn_imp'],['shade','shade'],
   ['venom_bloom','venom_bloom'],['shade','blood_hawk','venom_bloom'],['shade','blood_hawk','thorn_imp'],
   ['venom_bloom','shade']
  ],
  packets:[
   {from:1,ids:['thorn_imp','thorn_imp','thorn_imp']},
   {from:2,ids:['shade','thorn_imp','thorn_imp']},
   {from:3,ids:['blood_hawk','thorn_imp','thorn_imp']},
   {from:4,ids:['venom_bloom','thorn_imp','thorn_imp']},
   {from:6,ids:['shade','shade','thorn_imp']},
   {from:7,ids:['venom_bloom','blood_hawk','thorn_imp','thorn_imp']}
  ],
  mini:{id:'venom_bloom',name:'Độc Hoa Chúa',hp:840}
 },
 heaven:{
  open:[
   ['cloud_fox','cloud_fox'],['blood_hawk','cloud_fox'],['storm_hawk','cloud_fox'],
   ['sword_circle','cloud_fox'],['blood_hawk','cloud_fox'],['storm_hawk','blood_hawk'],
   ['sword_circle','sword_circle'],['sword_circle','cloud_fox','cloud_fox'],['storm_hawk','blood_hawk','cloud_fox'],
   ['cloud_fox','blood_hawk']
  ],
  packets:[
   {from:1,ids:['cloud_fox','cloud_fox']},
   {from:2,ids:['blood_hawk','cloud_fox']},
   {from:3,ids:['storm_hawk','cloud_fox']},
   {from:4,ids:['sword_circle','cloud_fox','cloud_fox']},
   {from:6,ids:['storm_hawk','blood_hawk','cloud_fox']},
   {from:7,ids:['sword_circle','blood_hawk','cloud_fox']}
  ],
  mini:{id:'storm_hawk',name:'Lôi Ưng Vương',hp:760}
 },
 abyss:{
  open:[
   ['dread_guard','dread_guard'],['dread_rider','dread_guard'],['blood_hawk','dread_guard'],
   ['dread_guard','dread_rider'],['dread_guard'],['bull_demon','dread_guard'],
   ['dread_rider','dread_guard'],['bull_demon','dread_rider'],['dread_rider','blood_hawk','dread_guard'],
   ['dread_guard','blood_hawk']
  ],
  packets:[
   {from:1,ids:['dread_guard','dread_guard','dread_guard']},
   {from:2,ids:['dread_rider','dread_guard','dread_guard']},
   {from:3,ids:['blood_hawk','dread_guard','dread_guard']},
   {from:6,ids:['bull_demon','dread_guard','dread_guard']},
   {from:8,ids:['dread_rider','blood_hawk','dread_guard','dread_guard']}
  ],
  mini:{id:'blood_marshal',name:'Huyết Tướng',hp:1150}
 }
} satisfies Record<Region,Formation>

// Split the final escorts across the air and ground so a blast aimed at
// the core cannot also wipe out a full column of foot troops.
const bossEscorts:Partial<Record<Region,string[][]>>={
 grove:[['shade','thorn_imp'],['blood_hawk','venom_bloom'],['thorn_imp','shade','blood_hawk']],
 abyss:[['dread_rider','dread_guard'],['blood_hawk','dread_guard'],['bull_demon','dread_rider','dread_guard']]
}

export function regionalWave(region:Region,wave:number){
 const formation=regions[region]
 const escort=wave===finalWave?bossEscorts[region]:undefined
 return {
  open:formation.open[wave-1],
  packets:escort??formation.packets.filter(group=>group.from<=wave).map(group=>group.ids),
  mini:wave===5?formation.mini:undefined,
  wards:region!=='abyss'?0:wave===4?1:wave===7||wave===10?2:0
 }
}
export function promote(e:Enemy,mini:Formation['mini']){
 e.miniBoss=true
 e.hp=e.maxHp=mini.hp
 e.def={...e.def,isBoss:false,name:mini.name,rewardGold:90}
}
