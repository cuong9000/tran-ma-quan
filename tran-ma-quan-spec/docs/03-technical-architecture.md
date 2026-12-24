# 03 — Technical Architecture

## 1. Recommended stack

- TypeScript for game and application logic.
- Three.js for WebGL 2 rendering.
- Vite for development and production builds.
- GLTF/GLB for 3D assets.
- Web Audio API for audio playback and spatial cues.
- Rapier only where rigid-body simulation is genuinely needed. Most combat hit detection can use Three.js Raycaster and simple bounds.
- Vitest for unit tests; Playwright for browser smoke tests if test infrastructure is added.

## 2. High-level architecture

```text
Browser Input
  ├── InputManager
  └── UI Controls
        ↓
GameManager / State Machine
  ├── SceneManager
  ├── CameraController
  ├── CombatSystem
  │    ├── WeaponSystem
  │    ├── ProjectileSystem
  │    └── DamageSystem
  ├── WaveManager
  │    └── EnemyManager / Enemy Behaviors
  ├── DefenseManager
  ├── SkillManager
  ├── UpgradeManager
  ├── AudioManager / VFXManager
  └── SaveManager
```

## 3. Module contracts

- **GameManager:** owns top-level state: boot, loading, menu, preparation, combat, intermission, victory, defeat, paused.
- **SceneManager:** creates, loads and disposes Three.js scenes and stage assets.
- **InputManager:** normalizes mouse, keyboard and touch input into game actions.
- **CameraController:** applies look, clamp, zoom and aim ray.
- **WeaponSystem:** validates weapon state, cooldown, ammo and firing mode.
- **CombatSystem:** coordinates aim query, hit resolution and feedback.
- **DamageSystem:** calculates damage, armor, hit zones and death events.
- **WaveManager:** schedules data-driven spawn groups and checks completion.
- **EnemyManager:** owns active enemy lifecycle and pooling.
- **DefenseManager:** owns fortress HP, incoming damage and repair.
- **SkillManager:** validates cooldown/mana and executes skill effects.
- **UpgradeManager:** validates currency and applies persistent modifiers.
- **SaveManager:** serializes versioned local progression.

## 4. Game states

```text
BOOT → LOADING → MAIN_MENU
MAIN_MENU → PREPARATION → COMBAT
COMBAT → INTERMISSION → COMBAT
COMBAT → VICTORY | DEFEAT
Any active state → PAUSED → previous state
```

State transitions must be centralized. UI components should request actions from the game layer rather than directly mutating unrelated systems.

## 5. Suggested source structure

```text
src/
  app/
  core/
  scenes/
  camera/
  input/
  combat/
  weapons/
  enemies/
  waves/
  defense/
  skills/
  progression/
  audio/
  vfx/
  ui/
  data/
  utils/
  main.ts
public/assets/
  models/
  textures/
  audio/
  vfx/
```

## 6. Performance requirements

- Use delta time for movement and animation updates.
- Pool projectiles, enemies, hit effects and repeated temporary objects.
- Use InstancedMesh for repeated static props where suitable.
- Limit dynamic shadow casters and shadow map resolution.
- Use compressed textures and optimized GLB assets.
- Use frustum culling and distance-based LOD.
- Avoid per-frame allocations in hot update loops.
- Lazy-load chapter assets; do not load all world regions at boot.
- Provide Low/Medium/High quality presets.

Initial targets (validate on actual target devices):
- Desktop: target 60 FPS.
- Mobile: target 30 FPS minimum on supported devices; 60 FPS on capable devices.
- Keep initial stage payload and texture memory within a measured budget; set exact budgets after the first asset benchmark.

## 7. Save data

Use IndexedDB for the primary save record. LocalStorage may hold small user preferences only. Include a save schema version and migration strategy. Local saves are not tamper-proof and can be cleared by the user; cloud save and anti-cheat are out of MVP scope.

## 8. Security and browser constraints

- Do not trust client save data for future competitive economies.
- Do not request pointer lock until a user gesture.
- Handle tab visibility changes and pause/resume safely.
- Handle WebGL context loss with a recoverable message/reload path.
- Provide graceful fallback when WebGL 2 is unavailable.
