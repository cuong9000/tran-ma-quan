# 07 — AI Agent Implementation Guide

Use this document when delegating implementation to Codex, GitHub Copilot or Claude Code.

## 1. Operating rules

1. Treat the documents in `docs/` and data files in `specs/` as the source of truth.
2. Do not silently change the fixed-FPS, mixed-battlefield or web-platform pillars.
3. Build in small vertical slices. Each slice must run in the browser before moving on.
4. Keep gameplay data separate from rendering and UI code.
5. Do not invent asset paths. If an asset is missing, create a documented placeholder and add it to the asset manifest.
6. Avoid implementing unapproved scope such as multiplayer, free-roam movement or ship steering.
7. Add tests for state transitions, damage, wave completion and save migrations.
8. Profile before adding optimization complexity; still use pooling for frequently spawned transient objects.

## 2. Recommended implementation order

### Task 01 — Project foundation
- Initialize Vite + TypeScript + Three.js.
- Create responsive canvas and resize handling.
- Add a basic scene, camera, lighting and render loop.
- Add a debug overlay with FPS and renderer information.

**Done when:** the scene loads without errors and resizes correctly.

### Task 02 — Fixed FPS camera and input
- Implement clamped yaw/pitch.
- Add pointer lock after user gesture.
- Add mouse sensitivity and pause/unlock behavior.
- Add touch aim abstraction without coupling gameplay to DOM events.

**Done when:** player can aim at all authored land and sea target areas.

### Task 03 — Weapon and damage
- Implement weapon state, cooldown, ammo and reload.
- Add raycast hit resolution and damage interface.
- Add hit marker and target HP.

**Done when:** shots consistently hit the target under the crosshair.

### Task 04 — Enemy and wave data
- Load enemy and wave configuration from JSON.
- Implement spawn groups and enemy lifecycle.
- Add one ground enemy and one ship enemy.

**Done when:** a mixed wave spawns and resolves correctly.

### Task 05 — Hải Long Quan environment
- Build a graybox fortress with sea and land lanes.
- Add waypoint/spline movement for ships and ground paths for soldiers.
- Add simple water and sky backdrop.

**Done when:** both lanes are readable from the fixed camera.

### Task 06 — Fortress, rewards and progression
- Add fortress HP and enemy attack events.
- Add intermission, repair, currency and one upgrade.
- Add versioned local save.

**Done when:** a stage can be won/lost and progression persists after reload.

### Task 07 — Boss, skills and polish
- Add Hải Long Vương phase logic and telegraphed attacks.
- Add at least two skills.
- Add VFX, audio, HUD and mobile controls.

**Done when:** the 10-wave stage can be completed end-to-end.

## 3. Definition of Done for each task

- TypeScript build passes.
- No console errors in the implemented flow.
- Feature behavior matches its spec.
- Loading, pause and restart states are handled.
- New data fields are documented.
- No unrelated files or features are changed.
- A short manual test procedure is recorded in the task summary.

## 4. Agent prompt template

> Implement Task [NUMBER] from `docs/07-ai-agent-implementation-guide.md`. Read the relevant GDD, gameplay, architecture and JSON specs first. Preserve all design pillars. Before coding, summarize the files to create/change and the acceptance criteria. Implement only this task, run the build and relevant tests, fix failures, and report changed files, test results, known limitations and the next recommended task. Do not fabricate missing assets; use clearly named placeholders and document them.
