import type {Enemy} from './game'
import {boss,siege,grove,heaven,abyss} from './balance.json'
import {ritualTime,ritualFlash} from './ascension'

const timing:Record<string,number>={
 mountain_king:siege.warning,hai_long_vuong:boss.warning,grove_lord:grove.warning,
 sky_phoenix:heaven.warning,demon_emperor:abyss.warning
}
// Read the simulation clock directly. A reused rig, paused game or frozen
// boss must never carry on charging from a renderer-local timer.
export function gathering(e:Enemy){
 const a=e.awakening
 if(a&&a.left>0)return 1-a.left/ritualTime(a.phase)
 if(!e.critical)return 0
 const warning=timing[e.id]+(e.id==='grove_lord'&&e.phase===2?.8:0)
 return Math.max(0,Math.min(1,1-e.attack/warning))
}

export function aftermath(e:Enemy){
 const a=e.awakening
 if(a&&a.flash>0)return a.flash/(a.broken?ritualFlash.broken:ritualFlash.release)
 return e.lastSurge===undefined?0:Math.max(0,1-(e.age-e.lastSurge)/.67)
}
