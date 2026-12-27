import {defineConfig} from 'vite'

// Keep the renderer and Three's shared classes cacheable across game updates.
export default defineConfig({
 build:{rolldownOptions:{output:{
  codeSplitting:{
   includeDependenciesRecursively:false,
   groups:[
    {name:'after-battle',test:/[/\\](afterFlight|aftermath|ruinSmoke|victoryTour)\.ts$/},
    {name:'three-addons',test:/[/\\]three[/\\]examples[/\\]jsm[/\\]/},
    {name:'battle-detail',test:/[/\\](p21ModelRelief|p21SpellFx|spiritSurface|relics|regalia|warbandModels|fortressFx|convergence|warband)\.ts$/},
    {name:'three-core',test:/[/\\]three[/\\]build[/\\]three\.core\.js$/},
    {name:'three-webgl',test:/[/\\]three[/\\]build[/\\]three\.module\.js$/},
   ]
  }
 }}}
})
