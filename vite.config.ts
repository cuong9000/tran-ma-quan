/// <reference types="vitest/config" />
import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'

// Both hosting sync scripts accept HTML. Keep the entire MIT notice with
// the game even on hosts that reject standalone text files.
const credit=readFileSync(new URL('./ops/pixelfx-LICENSE.txt',import.meta.url),'utf8').trim().replace(/\r\n/g,'\n')

// Keep the renderer and Three's shared classes cacheable across game updates.
export default defineConfig({
 // The cPanel release command has a 65s deadline and a single worker.
 // Reuse that worker across files. Normal local and CI runs keep file isolation.
 test:{isolate:!process.argv.includes('--maxWorkers=1')},
 plugins:[{name:'pixelfx-notice',transformIndexHtml:{
  order:'post',
  handler:html=>html+'\n<!-- pixelfx\n'+credit+'\n-->\n'
 }}],
 build:{rolldownOptions:{output:{
  codeSplitting:{
   includeDependenciesRecursively:false,
   groups:[
    // Keep atlasProgress in the menu entry point with honours and challenge.
    {name:'atlas',test:/[/\\]atlas(Camera|Fleet|Land|Monuments|Weather)?\.ts$/},
    {name:'training-gallery',test:/[/\\](training(Gallery|Dusk|Gate|StationKit|Stations|Power)|city\w*|passScenery)\.ts$/},
    {name:'relic-gallery',test:/[/\\](blessingDeck|relic(Stage|Attack|Support|Demo))\.ts$/},
    {name:'weapon-gallery',test:/[/\\](celestialDais|forgeDetails|evolution|showcase)\.ts$/},
    {name:'defence-effects',test:/[/\\](towerProjectiles|bastionPulse|gateTerrace)\.ts$/},
    {name:'ward-models',test:/[/\\](spiritWard|wardCrowns|wardLotus|wardPavilion|wardGallery)\.ts$/},
    {name:'tower-models',test:/[/\\](spiritTower|towerCrown|towerCrownKit)\.ts$/},
    {name:'bastion',test:/[/\\]bastion\w*\.ts$/},
    {name:'harbour',test:/[/\\]gate(?:Air|Citadel|Bridge|Ship|Land|Water)?\.ts$/},
    {name:'languages',test:/[/\\](locales[/\\][^/\\]+|i18n|languageUI)\.ts$/},
    {name:'omens',test:/[/\\](omenFx|omens|director|battlePlan)\.ts$/},
    {name:'enemy-detail',test:/[/\\](rider|mountGiant|boss(Regalia|Beasts|Lords|Mount|Motion|Signature)|beastCarving|wound|rankLod)\.ts$/},
    {name:'cinematic',test:/[/\\](cinematic|fieldRelics|weaponLight|wind)\.ts$/},
    {name:'command',test:/[/\\](commandPanel|command|guardianCombat|guardianArts|guardianLight|guardianModels|guardianFaces|immortalHead|guardianTiger|guardianSculpt|guardianPreview|guardianBattle|guardianFx|arrayFx)\.ts$/},
    // Workshop and training read the fortress data at module initialization.
    // Keep them with the entry point to avoid a circular startup dependency.
    {name:'fortifications',test:/[/\\](defenceFx|fortressFx|watchtower|sentry|compactPosts|rampart|dayWeather|regionWeather|passWeather|garrison|towerSkills|tsunami)\.ts$/},
    {name:'passage',test:/[/\\](passageSky|arrivalFlight)\.ts$/},
    {name:'after-battle',test:/[/\\](afterFlight|aftermath|ruinSmoke|victoryTour)\.ts$/},
    {name:'three-addons',test:/[/\\]three[/\\]examples[/\\]jsm[/\\]/},
    {name:'battle-detail',test:/[/\\](p21ModelRelief|p21SpellFx|spiritSurface|relics|regalia|warbandModels|convergence|warband|bossHud)\.ts$/},
    {name:'three-core',test:/[/\\]three[/\\]build[/\\]three\.core\.js$/},
    {name:'three-webgl',test:/[/\\]three[/\\]build[/\\]three\.module\.js$/},
   ]
  }
 }}}
})
