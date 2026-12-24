# 04 — Visual & Art Direction

## 1. Art direction

**Stylized 3D – Ancient Chinese Fantasy – Xianxia.** The target is premium game art with clear silhouettes and controlled detail, not photorealism and not overly simplified low-poly art.

## 2. Visual principles

- Strong readable silhouettes for enemies and ships.
- Slightly exaggerated forms and proportions for quick recognition.
- Distinct materials: weathered stone, lacquered wood, bronze, jade, cloth and magical energy.
- Layered composition: foreground defensive emplacement, midground fortress and battle lanes, background sea/mountains/sky.
- Environment colors remain subdued enough for enemies and projectiles to read clearly.
- Magic effects are vivid but short and do not obscure the crosshair.

## 3. Palette

| Token | Hex | Use |
|---|---|---|
| Deep Navy | #172C43 | Dark environment / UI base |
| Ocean Blue | #176A91 | Sea and ambient accents |
| Spirit Cyan | #16B9D4 | Player magic and friendly feedback |
| Ancient Gold | #C79A4B | UI highlights, rewards, sacred details |
| Demon Purple | #702D70 | Corruption and enemy magic |
| Danger Red | #E94C43 | Critical warnings and damage |
| Stone | #A77B48 | Architecture and terrain |

## 4. Hải Long Quan composition

- Foreground: watchtower platform, stone parapet, mounted crossbow/cannon, banners.
- Midground: coastal wall, gate, harbor, mountain road, landing area.
- Sea lane: ships enter from the horizon and move toward the harbor.
- Land lane: ground units follow the mountain road toward the gate.
- Sky lane: reserved upper silhouette area for flying enemies.
- Background: distant islands, layered mountains, sky and weather.

## 5. Environment sets

- Fortress: modular wall sections, gate, towers, roof modules, stairs, banners, lanterns.
- Coast: cliffs, beach, harbor piers, rocks, foam and water surface.
- Mountain: path segments, rock formations, trees, fog layers.
- Sky: clouds, distant birds, flying creature paths and storm effects.

## 6. Character and enemy visual hierarchy

- Basic soldier: compact silhouette, low visual complexity, large group readability.
- Elite/cavalry: larger armor shapes, stronger color contrast and clear weapon silhouette.
- Siege unit: visually communicates its threat through size and equipment.
- Sea monster: large organic silhouette with readable head/weak point.
- Boss: distinct outline, scale and color language; telegraph attacks before damage.

## 7. VFX language

- Player projectile: cyan/blue energy trail.
- Critical hit: brief gold flash and clear hit marker.
- Demon projectile: purple/red energy.
- Ship impact: sparks, smoke, flame and water splash.
- Ship sinking: staged damage, tilt, smoke, then sink; avoid excessive particles.
- Magic: clear cast cue, travel/impact cue and cooldown feedback.

## 8. Lighting and weather

Start with a clear daylight baseline for gameplay readability. Sunset, night, fog and storm are later variants. Weather must not reduce visibility to the point that threats become unfair. Night levels should provide readable enemy rim lights or magical cues.

## 9. Asset technical guidelines

- Prefer GLB with optimized meshes and shared materials.
- Use consistent scale and origin conventions.
- Use named animation clips.
- Keep texture resolution proportional to on-screen size.
- Provide LODs for large/recurring assets where useful.
- Separate collision proxies from detailed render meshes.
- Avoid unnecessary transparent materials and overlapping particles.

## 10. Reference image

See `assets/reference/tran-ma-quan-concept-board.png`. It is a mood and direction board only; generated lettering and small UI details are not authoritative. Follow the written specifications for exact text and behavior.
