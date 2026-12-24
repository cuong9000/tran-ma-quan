# TRẤN MA QUAN – IMMORTAL SIEGE
## Spec-Driven Game Development Package

**Version:** 1.0  
**Date:** 2026-12-24  
**Genre:** First-Person Tower Defense / Action Shooter  
**Platform:** Web (desktop first, responsive mobile support)  
**Rendering:** Three.js / WebGL 2  
**Art direction:** Stylized 3D – Ancient Chinese Fantasy / Xianxia  
**Battlefield:** Mixed – land, sea, sky

> Defend the Realm. Conquer the Sea. Slay the Demons.

## 1. Package contents

```text
tran-ma-quan-spec/
├── README.md
├── docs/
│   ├── 01-game-design-document.md
│   ├── 02-gameplay-specification.md
│   ├── 03-technical-architecture.md
│   ├── 04-visual-art-direction.md
│   ├── 05-ui-ux-specification.md
│   ├── 06-production-roadmap-and-acceptance.md
│   └── 07-ai-agent-implementation-guide.md
├── specs/
│   ├── game-config.schema.json
│   ├── weapons.json
│   ├── enemies.json
│   ├── waves-hai-long-quan.json
│   ├── skills.json
│   └── battlefield-hai-long-quan.json
├── config/
│   └── design-tokens.json
├── assets/
│   └── reference/
│       └── tran-ma-quan-concept-board.png
└── prompts/
    ├── environment-prompts.md
    ├── character-and-enemy-prompts.md
    └── weapon-vfx-prompts.md
```

## 2. Product vision

TRẤN MA QUAN is a browser-based first-person defense shooter. The player defends an ancient coastal fortress from coordinated invasions arriving from land, sea and sky. The combat should be immediately understandable: aim, shoot, prioritize threats, survive enemy waves, then upgrade weapons and defenses.

The game takes inspiration from fixed-position arcade defense shooters such as Beach Head, while replacing modern military equipment with ancient fantasy weapons, spirit energy and xianxia magic. It must not become a free-roaming action RPG or a ship-control game.

## 3. Non-negotiable design pillars

1. **Fixed FPS defense:** player remains at a designated defensive emplacement; camera rotates within authored limits.
2. **Mixed battlefield:** land, sea and sky threats can overlap in the same encounter.
3. **Readable combat:** enemy silhouettes, threat indicators, hit feedback and projectiles remain easy to read.
4. **Fantasy weapon identity:** repeating crossbow, spirit cannon, dragon bow and magic skills.
5. **Browser performance:** scalable visuals, pooled entities, limited real-time shadows and progressive asset loading.
6. **Data-driven content:** weapons, enemies, skills and waves are configured in JSON, not hard-coded into gameplay logic.

## 4. How to use this package

- Read `docs/01-game-design-document.md` for the product direction.
- Use `docs/02-gameplay-specification.md` as the gameplay behavior contract.
- Use `docs/03-technical-architecture.md` before creating the codebase.
- Use `docs/04-visual-art-direction.md` and the prompt files for art production.
- Use JSON files in `specs/` as initial balancing/configuration data.
- Use `docs/07-ai-agent-implementation-guide.md` as the task contract for coding agents.

## 5. Scope status

This is a **pre-production specification package**, not a completed game or production-ready source repository. Numeric balance values are initial tuning values and must be validated through playtesting. The included concept board is a visual direction reference; it is not a collection of game-ready 3D assets or a final UI screenshot.

## 6. MVP definition

The first playable build is **Hải Long Quan** with:
- one coastal fortress environment;
- fixed FPS camera and mouse aiming;
- one land approach route and one sea approach route;
- three weapons;
- five enemy archetypes;
- ten waves;
- one boss encounter;
- castle HP, combat HUD, upgrade intermission and local save.

Mobile touch controls are included as a responsive control layer, but desktop mouse-and-keyboard is the first tuning target.
