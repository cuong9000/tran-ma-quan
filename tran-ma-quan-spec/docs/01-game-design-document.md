# 01 — Game Design Document

## 1. High concept

**TRẤN MA QUAN – IMMORTAL SIEGE** is a stylized 3D, browser-based first-person tower-defense shooter set in an ancient xianxia world. The player is a fortress guardian defending Hải Long Quan against escalating enemy waves from land, sea and sky.

**Player fantasy:** stand on the ramparts of an ancient fortress, wield mystical weapons, identify the greatest threat and repel an overwhelming supernatural siege.

## 2. Design pillars

- Fixed-position FPS combat with broad but bounded camera movement.
- Mixed battlefield with simultaneous threat lanes.
- Short, intense, wave-based encounters.
- Distinct fantasy weapons and readable magical effects.
- Upgrade decisions between waves.
- Stylized visuals that remain performant in a browser.

## 3. Target experience

- Session length: 8–15 minutes for the first stage, subject to playtest.
- Primary input: mouse and keyboard.
- Secondary input: touch controls for mobile browsers.
- Single-player, offline/local progression for MVP.
- No multiplayer, account service, live operations or monetization in MVP.

## 4. Setting and world

The Ma Vực seal is weakening. Enemy forces gather across mountain passes, ocean routes and storm clouds. Hải Long Quan is a strategic coastal fortress protecting the inner realm.

### Regions

| Region | Identity | Main threat |
|---|---|---|
| Sơn Môn | Mountain pass and stone gate | Infantry, cavalry, siege engines |
| Hải Long Quan | Coastal fortress and harbor | Warships, transports, sea monsters |
| U Minh Cốc | Haunted valley and corrupted forest | Demons, ambushes, poison mist |
| Thiên Tiên Đài | Celestial platforms and floating temples | Flying beasts, sword formations |
| Ma Vực | Demon stronghold | Elite armies and final bosses |

## 5. Core game loop

1. Prepare loadout and review the next wave.
2. Enemies spawn from authored lanes.
3. Aim and fire to eliminate threats.
4. Prioritize enemies that can damage the fortress or deploy reinforcements.
5. Clear the wave and receive resources.
6. Repair the fortress or upgrade equipment.
7. Continue until the final boss is defeated or fortress HP reaches zero.

## 6. MVP stage: Hải Long Quan

A coastal fortress viewed from a fixed defensive tower. The sea occupies the left/central distance; a mountain road and gate approach occupy the right/central distance. The sky lane sits above the horizon and can be enabled in later MVP iterations.

### Battlefield lanes

- **Land lane:** infantry and siege units follow authored ground paths toward the gate.
- **Sea lane:** ships follow spline/waypoint paths toward the harbor. Transport ships deploy infantry when they reach the landing trigger.
- **Sky lane:** reserved for a later content increment; flying enemies use curved paths and dive attacks.

## 7. Win and lose conditions

- Win: defeat the final wave boss and all required support enemies.
- Lose: fortress HP reaches zero.
- Optional performance grade: remaining fortress HP, accuracy, critical hits and wave clear time.

## 8. Progression

Currencies:
- **Kim Nguyên:** common reward for kills and wave completion.
- **Linh Thạch:** rarer reward for elite enemies and bosses.
- **Ma Hồn:** optional later currency for advanced magic unlocks; not required for the first playable build.

Upgrade categories:
- Weapon damage, fire rate, reload speed.
- Fortress maximum HP and repair effectiveness.
- Mana capacity, skill damage and cooldown.

## 9. Content beyond MVP

- Additional chapters and environments.
- Sky lane and multi-directional boss encounters.
- More weapons, skills, enemy factions and weather modifiers.
- Account/cloud save and leaderboards only if a backend is justified.
