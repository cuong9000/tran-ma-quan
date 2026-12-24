# 06 — Production Roadmap & Acceptance Criteria

## 1. Suggested 12-week roadmap

| Phase | Weeks | Deliverables |
|---|---|---|
| Foundation | 1–2 | Vite/Three.js setup, scene, camera, input, game loop |
| Core Combat | 3–4 | Weapon, raycast/projectile, damage, basic enemy, wave manager |
| World Building | 5–6 | Hải Long Quan blockout, land path, sea path, ship movement, environment art pass |
| Gameplay Systems | 7–8 | Boss, skills, fortress HP, repair, upgrades, rewards |
| UI/UX & Polish | 9–10 | Main menu, HUD, mobile controls, VFX and audio |
| Optimization & Release | 11–12 | Performance profiling, browser testing, balancing, deployment |

This is a planning estimate, not a guaranteed schedule. Asset creation and team size can materially change it.

## 2. Milestones

- **M1 – Technical prototype:** camera aim and one target can be hit.
- **M2 – Combat prototype:** weapon, damage, enemy lifecycle and wave loop work.
- **M3 – Mixed battlefield:** land enemy and ship can attack in the same wave.
- **M4 – First playable:** one complete stage, boss, victory/defeat and basic progression.
- **M5 – Web release candidate:** responsive controls, save, performance and browser validation.

## 3. Acceptance criteria

### Camera and input
- Camera responds to mouse movement and clamps at configured limits.
- Fire action only triggers when weapon is ready.
- Touch aim and fire controls work without blocking each other.

### Combat
- Hit detection matches the visible aim point within expected tolerance.
- Damage, armor and death events are deterministic.
- Reload and cooldown cannot be bypassed by repeated input.

### Mixed battlefield
- At least one land enemy and one sea enemy can be active simultaneously.
- Ship path and land path do not depend on the same movement implementation.
- Transport ship can deploy infantry at the landing trigger.
- Off-screen threats provide a directional cue.

### Wave and progression
- Wave starts, spawns groups and completes according to data configuration.
- Intermission begins only when all required enemies are resolved.
- Upgrades deduct the correct currency and affect gameplay values.
- Victory and defeat states cannot both trigger.

### Performance and stability
- No unbounded accumulation of projectiles, particles or disposed scene objects.
- No uncaught errors during a full 10-wave run.
- Quality settings visibly reduce GPU cost.
- WebGL context loss is handled with a recoverable message.

## 4. Playtest questions

- Can a new player understand the threat lanes within the first wave?
- Is the player able to see and reach all active threats?
- Does target prioritization feel meaningful rather than random?
- Is the sea lane visually distinct from the land lane?
- Are upgrades understandable and impactful?
- Does the final boss create a memorable but fair challenge?
