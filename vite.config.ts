import {defineConfig} from 'vite'

// Keep the renderer and Three's shared classes cacheable across game updates.
export default defineConfig({
 build:{rolldownOptions:{output:{
  codeSplitting:{
   includeDependenciesRecursively:false,
   groups:[
    {name:'cinematic',test:/[/\\](cinematic|fieldRelics|weaponLight|wind)\.ts$/},
    {name:'command',test:/[/\\](commandPanel|command|guardianModels|guardianFx|arrayFx)\.ts$/},
    // Workshop and training read the fortress data at module initialization.
    // Keep them with the entry point to avoid a circular startup dependency.
    {name:'fortifications',test:/[/\\](defenceFx|dayWeather|regionWeather|passWeather|garrison|tsunami)\.ts$/},
    {name:'after-battle',test:/[/\\](afterFlight|aftermath|ruinSmoke|victoryTour)\.ts$/},
    {name:'three-addons',test:/[/\\]three[/\\]examples[/\\]jsm[/\\]/},
    {name:'battle-detail',test:/[/\\](p21ModelRelief|p21SpellFx|spiritSurface|relics|regalia|warbandModels|fortressFx|convergence|warband)\.ts$/},
    {name:'three-core',test:/[/\\]three[/\\]build[/\\]three\.core\.js$/},
    {name:'three-webgl',test:/[/\\]three[/\\]build[/\\]three\.module\.js$/},
   ]
  }
 }}}
})
