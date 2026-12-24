# 02 — Gameplay Specification

## 1. Camera and aiming

- Camera is fixed at a defensive emplacement; player cannot freely walk during combat.
- Horizontal and vertical look are driven by pointer movement.
- Camera yaw and pitch must be clamped to authored limits so all valid threat lanes remain reachable.
- Optional zoom narrows field of view; it must not change the underlying aim ray direction unexpectedly.
- Desktop uses pointer lock after an explicit user gesture. Escape or pause releases pointer lock.
- Mobile uses a right-side drag region for aiming and dedicated action buttons.

Suggested initial tuning values (playtest required):

| Parameter | Initial value |
|---|---:|
| Horizontal yaw | -85° to +85° |
| Vertical pitch | -25° to +45° |
| Base sensitivity | 1.0 |
| Zoom FOV | 45° |
| Default FOV | 65° |
| Hit marker duration | 120 ms |

## 2. Combat flow

1. Input system reads fire action.
2. Weapon checks cooldown, ammo and reload state.
3. Camera generates a ray from screen center.
4. Raycast resolves target hit or world impact.
5. Damage system applies armor, hit zone and modifiers.
6. Target state updates; hit marker, VFX and audio play.
7. Kill reward and wave progress are updated.

Use raycast for crossbow/precision hitscan-style attacks. Use projectile simulation for slower magical cannon shots where travel time and visible trajectory improve gameplay.

## 3. Weapon behavior

### Nỏ Liên Châu
- Default weapon; rapid fire and moderate damage.
- Magazine-based ammo and reload.
- Good against infantry and light boats.

### Pháo Linh Lực
- Slow, high-damage energy projectile.
- Strong against armored ships and bosses.
- Uses charge/energy or a limited magazine; choose one model during implementation and keep UI consistent.

### Cung Thiên Long
- Precision weapon with high single-target damage.
- Optional armor penetration.
- Effective against distant elites and weak points.

## 4. Enemy archetypes

- **Bộ binh:** follows land path, attacks gate at close range.
- **Cung thủ:** stops at a ranged position and fires at fortress.
- **Kỵ binh:** fast land unit with a charge phase.
- **Chiến thuyền:** follows sea waypoints and fires at fortress.
- **Thuyền vận binh:** approaches landing point, deploys infantry, then becomes inactive or retreats.
- **Thủy quái:** dives, emerges, attacks and submerges; boss/elite behavior.
- **Hải Long Vương:** multi-phase boss with wave attack, summon and exposed weak point.

## 5. Enemy state model

Common states: Spawn → Approach → Attack → (optional Special/Retreat) → Dead.

Each movement family implements its own navigation behavior:
- Ground: waypoint/path following.
- Sea: waypoint or spline following with bobbing animation.
- Air: spline/curve movement with dive and hover states.

Enemy AI should be data-driven where practical. Avoid a single monolithic AI class with many type-specific conditionals.

## 6. Threat priority and feedback

Threat level is not the same as target HP. Prioritize enemies by the consequence of allowing them to progress.

- Critical: transport ship about to deploy; siege unit about to damage gate; boss special attack.
- High: artillery ship, cavalry charge, elite flyer.
- Normal: basic infantry and low-threat units.

Feedback requirements:
- Direction indicator for off-screen threats.
- Threat alert when a unit enters a critical distance/time-to-impact threshold.
- Health bar on targeted elite/boss units.
- Distinct sound cues for sea approach, land breach and boss arrival.
- Never rely on color alone; use icon/shape and text where appropriate.

## 7. Wave system

Each wave is a data record containing spawn groups, spawn delays, lanes, enemy IDs and completion rules. Wave progression must be deterministic for a given configuration and random seed where randomness is used.

MVP wave outline:

| Wave | Composition | Intended lesson |
|---|---|---|
| 1 | Basic infantry | Learn aiming and firing |
| 2 | Infantry + archers | Prioritize ranged threats |
| 3 | Light warships | Learn sea lane |
| 4 | Cavalry + warships | Switch targets quickly |
| 5 | Mini-boss | Learn weak-point combat |
| 6 | Transport ship + infantry | Stop reinforcements |
| 7 | Sea monster + archers | Handle mixed pressure |
| 8 | Armored ship + siege unit | Use heavy weapon |
| 9 | Land + sea + air pressure | Multi-lane prioritization |
| 10 | Hải Long Vương | Boss encounter |

## 8. Fortress damage and repair

MVP uses a single fortress HP pool. Enemy attacks reduce fortress HP when their attack completes or they reach the gate/harbor attack trigger. Do not implement separate building health until the basic combat loop is validated.

Between waves, the player can spend Kim Nguyên to repair a capped percentage of missing HP. Repair cannot exceed max HP.

## 9. Skill system

- Băng Phong Trận: slows or briefly freezes eligible enemies.
- Thiên Lôi Giáng Thế: strikes multiple targets.
- Thiên Hỏa Phần Thiên: area damage.
- Vạn Kiếm Quy Tông: multi-target homing or scripted sword volley.

For MVP, implement at most two skills first; ensure cooldown, mana cost, feedback and target selection are consistent.

## 10. UX and accessibility

- Sensitivity setting and invert-Y option.
- Remappable or clearly documented keyboard controls.
- Separate master, music and SFX volume.
- Reduced camera shake option.
- Quality presets and a low-effects option.
- Mobile controls must not obscure the central aiming area.
