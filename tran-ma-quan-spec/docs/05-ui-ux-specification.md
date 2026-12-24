# 05 — UI/UX Specification

## 1. UX goals

- Keep the combat view dominant.
- Show critical threats without forcing the player to read long text.
- Keep health, wave, ammo and skill state visible at a glance.
- Support mouse/keyboard and touch without mixing their interaction models.
- Use consistent iconography, color and feedback.

## 2. Main menu

Primary actions:
- Continue / Start Battle
- World Map
- Arsenal
- Upgrade
- Achievements (later)
- Settings

The main menu uses a 3D fortress backdrop. Keep primary action visually dominant. Avoid placing too many secondary actions over the center of the scene.

## 3. Combat HUD layout

- Top-left: Fortress HP bar and percentage.
- Top-center: Wave number, enemies remaining and optional timer.
- Top-right: Kim Nguyên and Linh Thạch.
- Center: crosshair and target hit feedback.
- Screen edges: directional threat indicators.
- Bottom-left: selected weapon, ammo and reload state.
- Bottom-center/right: skills, mana and cooldowns.
- Pause control: top-right or a consistent mobile-safe location.

## 4. Feedback states

- Hit: short hit marker.
- Critical: gold hit marker and stronger sound.
- Reload: visible reload progress/state.
- Low fortress HP: pulsing warning, not constant flashing.
- Off-screen threat: directional arrow with threat class icon.
- Boss: boss health bar and attack telegraph.
- Wave clear: concise reward summary and upgrade access.

## 5. Controls

### Desktop
| Action | Input |
|---|---|
| Aim | Mouse move |
| Fire | Left click |
| Zoom | Right click / configurable |
| Reload | R |
| Weapon 1/2/3 | 1 / 2 / 3 |
| Skill 1/2/3 | Q / E / F (configurable) |
| Pause | Escape |

### Mobile
- Drag on the main right-side view area to aim.
- Large Fire button on the right.
- Reload and weapon controls near the lower edge.
- Skills placed away from the fire/aim interaction region.
- Support landscape orientation recommendation and show a rotate-device hint in portrait if the layout is not designed for portrait.

## 6. Settings

- Mouse/touch sensitivity.
- Invert Y.
- Master/music/SFX volume.
- Camera shake toggle.
- Graphics quality: Low, Medium, High.
- Effects density: Reduced / Standard.

## 7. UI visual language

- Dark navy translucent panels.
- Ancient gold for headings, rewards and selected states.
- Cyan for player energy and active weapon feedback.
- Red for urgent danger only.
- Use legible modern sans-serif UI fonts; reserve decorative display typography for titles.
- Do not use color as the only status indicator.
