# SEYRON: THE LAST SAVIOUR — Audio Asset Manifest

All **16 uploaded MP3 files** are preserved verbatim in `/public/assets/aistudio/` (none renamed, moved, deleted, or replaced).

> **Note:** The prompt text referenced "10 uploaded MP3 files", while **16 valid 256 kbps MP3 recordings** were attached and saved in `/public/assets/aistudio/`. All 10 explicitly mapped files use your exact mappings, and the 6 additional recordings—including an **authentic peacock call**—are thoughtfully integrated into their matching scenes below.

## Web Audio Engine Architecture (`src/game/audio.ts`)
- **Preloading:** Eagerly fetches all 16 MP3 files and decodes them into `AudioBuffer`s on unlock (`ctx.decodeAudioData()`).
- **Separate Mix Buses:**
  - `musicGain` (`settings.musicVolume`): subtle rain/wind/drone beds, distant battlefield rumble, and distant zombie crowd ambience.
  - `sfxGain` (`settings.sfxVolume`): weapons, reload, explosions, close zombie growls/attacks, temple peacock call, footsteps, and UI foley.
  - `voiceManager` (`src/game/voice.ts`, `settings.voiceVolume`): strictly isolated for character dialogue recordings.
- **Spatial Audio & Mixing:** World-space distance attenuation + `StereoPannerNode` left/right panning + distance low-pass rolloff for enemy gunfire, explosions, zombie audio, and the temple peacock call.
- **Overlap Prevention:** Per-effect cooldown throttling (`lastPlayed`) and active-voice capping (`activeVoices`) prevent audio soup or double-triggered clips.
- **Silence Trimming:** Measured with `ffprobe`/`ffmpeg silencedetect` so every shot, explosion, and call triggers immediately on frame 0 without dead air.

---

## Uploaded SFX & Ambience Files (16 / 16 Valid MPEG Layer III)

| # | Exact Filename (`/assets/aistudio/...`) | Duration | Format | Bus | Assigned Game Event(s) | Slice / Trim & Notes |
|---|---|---|---|---|---|---|
| 1 | `freesound_community-9mm-pistol-shoot-short-reverb-7152_0472482a.mp3` | 1.49s | 44.1kHz, 1ch, 47.6 KB | `sfx` | Seyron Pistol (`K9 Suppressed Sidearm`) single shot | Sliced `0.00–0.95s`, fade-out `0.24s`, cd `75ms`, max `3` voices |
| 2 | `dragon-studio-gunshot3-634318_59c4e5f5.mp3` | 3.03s | 44.1kHz, 2ch, 97.0 KB | `sfx` | Seyron Assault Rifle (`M4-TAC`) shot (side-scroll & highway) | Sliced `0.00–0.92s`, fade-out `0.30s`, cd `75ms`, max `4` voices |
| 3 | `dragon-studio-machine-gun-sfx-631486_353e9571.mp3` | 4.05s | 44.1kHz, 2ch, 129.6 KB | `sfx` | Seyron Heavy Machine Gun / `VORTEX-7` & Mission 05 Defense Turret | Active burst window `0.00–1.59s`; tight `0.28–0.32s` slices, max `3` voices |
| 4 | `dragon-studio-gunshots-firing-repeatedly-511326_395a175c.mp3` | 2.23s | 48kHz, 2ch, 71.4 KB | `sfx` | ERASE repeated gunfire (soldiers, allies, highway SUV chasers) | Randomized `0.44s` burst slice, cd `185ms`, max `2` shared ERASE voices, spatial pan/atten |
| 5 | `foisal72-gun-fire-346766_6d744d3c.mp3` | 7.55s | 44.1kHz, 2ch, 241.6 KB | `sfx` | ERASE sustained gunfire (Commander, S.O.U.R Phase 1, heavy truck chaser) | Skips `0.566s` dead air; uses active bursts `0.57–1.25s`, `2.61–3.27s`, `4.04–4.66s`, cd `260ms`, spatial |
| 6 | `dragon-studio-gun-reload-2-511308_c1acdf30.mp3` | 1.51s | 48kHz, 2ch, 48.4 KB | `sfx` | Player weapon reload milestones & M01 intro rifle handling | Split at internal gap: mag action `0.00–0.44s`, bolt rack `0.88–1.28s`; full `0.00–1.32s` in intro & weapon pickup |
| 7 | `soundreality-explosion-fx-343683_af7232b2.mp3` | 5.50s | 48kHz, 2ch, 175.9 KB | `sfx` | Primary bombs, gas drums, S.O.U.R shield shatter, distant intro strikes | Skips `0.13s` leading silence; cd `260ms`, max `2` voices. **Never** triggered by small bullet impacts |
| 8 | `dragon-studio-explosion-with-debris-494320_3ee1f238.mp3` | 2.90s | 48kHz, 2ch, 92.9 KB | `sfx` | **Bonus upload:** M01 intro close missile strikes, landmines, destroyed enemy vehicles | Active `0.00–2.08s`; crisp impact + falling debris tail |
| 9 | `dragon-studio-nuclear-explosion-386181_84699700.mp3` | 7.58s | 44.1kHz, 2ch, 242.4 KB | `sfx` | **Bonus upload:** M01 intro opening deep blast & M02 self-destruct timeout boom | Active `0.00–5.35s`; reserved strictly for massive detonations |
| 10 | `kalsstockmedia-distant-lightning-or-blast-301703_7574a06a.mp3` | 10.89s | 44.1kHz, 2ch, 348.6 KB | `music` | **Bonus upload:** M01 intro & battlefield ambient artillery rumble bed | Routed to Music & Ambience bus, `0.00–10.40s` with soft fade-in/out |
| 11 | `kalsstockmedia-double-blast-double-lightning-301708_0889df0f.mp3` | 20.85s | 44.1kHz, 2ch, 667.1 KB | `sfx` | **Bonus upload:** M01 intro ERASE insignia reveal impact | Trims 9s trailing silence after `11.84s`; plays `0.00–6.40s` reveal swell |
| 12 | `u_f09vejvoga-gun-shot-350315_6299d747.mp3` | 8.52s | 48kHz, 2ch, 272.6 KB | `sfx` | **Bonus upload:** M01 intro distant gunfire + Seyron `M8 Breacher Shotgun` heavy blast | Clean single-shot slices `0.13s`, `1.38s`, `2.23s`; pitched `0.78–0.84x` for shotgun punch, low-passed for distant M01 gunfire |
| 13 | `artificiallyinspired-group-of-zombie-sound-effect-pack-629321_75455ea4.mp3` | 41.43s | 44.1kHz, 2ch, 1.33 MB | `music` | Mission 05 distant zombie crowd ambience bed (tunnel & turret POV) | Random `6.2–8.4s` segments with fade-in/out & `7.8s` cooldown (max `1` voice) |
| 14 | `dragon-studio-zombie-sound-2-357976_0743a5e1.mp3` | 8.10s | 44.1kHz, 2ch, 259.1 KB | `sfx` | Mission 05 close zombie growls & attack vocalizations | Skips `0.25s` leading silence; random `1.05–1.50s` slices, cd `1050–1350ms`, max `2` voices, spatial |
| 15 | `kunal_acharjee-sound-effects-of-zombies-267964_a58e2f6f.mp3` | 35.89s | 44.1kHz, 2ch, 1.15 MB | `sfx` | Mission 05 additional zombie crowd & movement groan layers | Random `3.6–5.0s` low-passed slices, cd `5.2s`, max `1` voice, spatial |
| 16 | `tanweraman-peacock-call-sound-effect-238053_c1b71fe1.mp3` | 2.40s | 48kHz, 2ch, 76.8 KB | `sfx` | **Mission 06 Lord Murugan Temple climax / S.O.U.R boss fight** | **Authentic peacock call verified present.** Skips `0.28s` dead air; subtle distance-attenuated ambience every ~15–26s (`12s` min cooldown, max `1` voice) |

---

## Character Dialogue Voice Recordings (`src/game/voice.ts`)
- **Status:** `0 / 27` pre-recorded character voice files present.
- **Behavior:** No synthetic/fabricated voices are substituted. The 5-character dialogue architecture (`SEYRON`, `DEIVA`, `COMMANDER`, `SOLDIER`/`BROTHERHOOD`, `S.O.U.R`) remains intact and displays clear bottom-screen captions until real voice recordings are provided.

## Procedural Foley Layer (Subtle Companion Effects)
Lightweight synthesized foley remains only for micro-events with no uploaded MP3 recording:
- Footsteps (walk/run/sprint, synced to stride contact), jumps, landings, cover slide, takedowns
- Empty-chamber dry-fire click, brass shell casing ground bounce ping, concrete/metal bullet ricochet ticks
- Pickup cues (ammo latch, medkit chime, key chime), phone ring & static, alarm beeps, hacking UI clicks
- Wounded breathing & heartbeat in Mission 01 Shot 2, missile descent whistle, hand-to-hand hit/block impacts
