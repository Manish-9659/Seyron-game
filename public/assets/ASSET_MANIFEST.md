# SEYRON: THE LAST SAVIOUR — Asset Manifest (Phase 5 · Batch 1)

Factual inventory of real art and audio assets on disk.

## 1. Illustrated 2D Character Sprites & Portrait (57 files)

### Seyron Master Character (`/public/assets/characters/seyron/` — 13 files)
Gameplay sprites (8 alpha-transparent PNGs):
- `idle.png`, `walk.png`, `run.png`, `sprint.png`, `crouch.png`, `jump.png`, `shoot.png`, `reload.png`

Opening cinematic action poses & consistent portrait (5 files):
- `cinematic_wounded.png`, `cinematic_pushup.png`, `cinematic_pickup.png`, `cinematic_check.png`, `portrait_closeup.jpg`

### ERASE Soldier (`/public/assets/enemies/erase_soldier/` — 8 PNGs)
- `idle.png`, `walk1.png`, `walk2.png`, `aim.png`, `shoot.png`, `reload.png`, `hurt.png`, `dead.png`

### S.O.U.R Boss — Complete H2H Combat Set (`/public/assets/enemies/sour/` — 16 PNGs)
- Base & rifle states (8): `idle.png`, `walk.png`, `aim.png`, `guard.png`, `punch.png`, `kick.png`, `hurt.png`, `knockdown.png`
- Phase 5 H2H combat expansion (8): `walk2.png`, `jab_light.png`, `heavy_uppercut.png`, `jump_kick.png`, `dodge_slip.png`, `counter_strike.png`, `stagger_break.png`, `recovery_rise.png`

### Four Visually Distinct Zombie Archetypes (`/public/assets/enemies/zombies/` — 20 PNGs)
- **Hazmat Walker** (`hazmat/`): `walk1.png`, `walk2.png`, `attack.png`, `hurt.png`, `dead.png`
- **Security Runner** (`runner/`): `walk1.png`, `walk2.png`, `attack.png`, `hurt.png`, `dead.png`
- **Mutated Brute** (`brute/`): `walk1.png`, `walk2.png`, `attack.png`, `hurt.png`, `dead.png`
- **Lab Scientist** (`scientist/`): `walk1.png`, `walk2.png`, `attack.png`, `hurt.png`, `dead.png`

## 2. Industrial Props (`/public/assets/environments/props/` — 5 PNGs)
- `container_red.png`, `container_blue.png`, `crate.png`, `barrier.png`, `catwalk.png`

## 3. VFX Flipbooks & Weapon Effects (14 PNGs)
- Explosion flipbook (`/public/assets/vfx/explosion/`): `frame_0.png` .. `frame_7.png`
- Weapon & impact VFX (`/public/assets/vfx/weapons/`): `muzzle_rifle.png`, `muzzle_shotgun.png`, `muzzle_pistol.png`, `spark_metal.png`, `impact_concrete.png`, `hit_kinetic.png`

## 4. Painted 16:9 Environment Backdrops (`/src/assets/images/` — 6 JPGs)
- `bg_battlefield_ruins_1798006961188.jpg`
- `bg_warehouse_facility_1798006960439.jpg`
- `bg_highway_chase_1798006961397.jpg`
- `bg_prison_block_1798006960168.jpg`
- `bg_underground_lab_1798006962840.jpg`
- `bg_temple_camp_1798006960895.jpg`

## 5. Pending Next Phase 5 Categories (NOT YET Illustrated)
- **ERASE Commander** (still procedural in Mission 04).
- **Heavy ERASE Soldier** (distinct armored variant not yet generated).
- **Brotherhood Soldiers / Ally** (still procedural in Mission 04/05).
- **Highway chase vehicles & turret gun frame** (still procedural).
- **Additional foreground/interactive props:** `pillar`, `ladder`, `exit_door`, `prison_cell`, `console`, pickups.
- **Voice recordings:** 27 IDs documented in `/public/assets/audio/dialogue/VOICE_RECORDING_LIST.md`; `index.json` remains empty until real audio files are supplied.
