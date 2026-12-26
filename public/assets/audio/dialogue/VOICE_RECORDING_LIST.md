# SEYRON: THE LAST SAVIOUR — Required Voice Recording List

No audio recordings are currently bundled in `/public/assets/audio/dialogue/`. No fake or placeholder audio files have been created.

To enable live voice playback and FFT-driven lip-sync across the game, record or supply `.wav`, `.mp3`, or `.ogg` files matching the Dialogue IDs below, place them in `/public/assets/audio/dialogue/`, and register each filename inside `/public/assets/audio/dialogue/index.json`:

```json
{
  "files": {
    "M01_OPEN_01": "/assets/audio/dialogue/M01_OPEN_01.wav"
  }
}
```

## Five Voice Identities

| Voice Identity | Speakers Mapped | Vocal Direction |
|---|---|---|
| **Seyron** | `SEYRON` | Mature male (30–35), gritty grounded military baritone, restrained emotion, calm authority |
| **Deiva** | `DEIVA` | Young female child (7–10), fragile, frightened, breathless phone-line delivery |
| **ERASE Villain** | `UNKNOWN` | Deep intimidating male, slow menacing cadence, cold resonant low register |
| **Brotherhood Soldier** | `SOLDIER`, `BROTHERHOOD SOLDIER`, `CAMP SOLDIER`, `COMMANDER` | Authoritative military male (28–45); desperate/pleading delivery for `M04_CMD_01` |
| **S.O.U.R** | `S.O.U.R` | Cold confident male, razor-sharp clipped diction, eerie composure |

## Dialogue Lines (26 Unique IDs)

### Mission 01 — Opening Cinematic
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M01_OPEN_01` | `SEYRON` | `M01_OPEN_01.wav` | The nation fell in a single night. Our army, our cities, our people… buried under ERASE fire. |
| `M01_OPEN_02` | `SEYRON` | `M01_OPEN_02.wav` | I made a promise to Deiva before I deployed. I told her I would come home… no matter what. |
| `M01_OPEN_03` | `SEYRON` | `M01_OPEN_03.wav` | I can’t die. |

### Mission 01 — End Call (Deiva)
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M01_CALL_01` | `DEIVA` | `M01_CALL_01.wav` | Dad...? |
| `M01_CALL_02` | `DEIVA` | `M01_CALL_02.wav` | Some people came to our house... They broke everything... and took me away. |
| `M01_CALL_03` | `DEIVA` | `M01_CALL_03.wav` | There were so many other children here, Dad... They said this was a safe house. They said they were good people... They said they wouldn’t hurt us... |
| `M01_CALL_04` | `DEIVA` | `M01_CALL_04.wav` | But Dad... I’m scared. Dad... please come and get me... |
| `M01_CALL_05` | `DEIVA` | `M01_CALL_05.wav` | DAD...? |
| `M01_CALL_06` | `SEYRON` | `M01_CALL_06.wav` | DEIVA?! DEIVA!! |

### Mission 03 — Highway Mid-Call (Brotherhood Soldier & Seyron)
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M03_CALL_01` | `SOLDIER` | `M03_CALL_01.wav` | Hello, is this Seyron? |
| `M03_CALL_02` | `SOLDIER` | `M03_CALL_02.wav` | We have Deiva. She’s safe here. We are the remaining military forces of our nation. |
| `M03_CALL_03` | `SOLDIER` | `M03_CALL_03.wav` | We escaped and reached a safe area, far away from ERASE’s control. Travel south. Use this phone’s location to track us. |
| `M03_CALL_04` | `SEYRON` | `M03_CALL_04.wav` | I have your location. I’ll be there in a few hours. |

### Mission 04 — Detention Block
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M04_INTRO_01` | `SEYRON` | `M04_INTRO_01.wav` | That’s a detention block. Twelve of our military brothers are trapped inside across five floors. |
| `M04_CMD_01` | `COMMANDER` | `M04_CMD_01.wav` | Please... I have a daughter. She was just 6 months old. I just had to see her once, please leave me. |
| `M04_END_01` | `BROTHERHOOD SOLDIER` | `M04_END_01.wav` | You have done a great job. We are proud of it, Seyron. We are going east. We heard our people had been arrested there. We should retrieve them. Are you joining? |
| `M04_END_02` | `SEYRON` | `M04_END_02.wav` | No, sir. I want to save my daughter first. I heard there is a military force safe in the south, so I’ll go there, pick up the forces and come back to your team as backup. |

### Mission 05 — Camp Soldier Call
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M05_CALL_01` | `SOLDIER` | `M05_CALL_01.wav` | Where are you? Have you reached? |
| `M05_CALL_02` | `SEYRON` | `M05_CALL_02.wav` | I have your location. I’ll be there in a few hours. |

### Mission 06 — Final Showdown & Ending
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `M06_DUEL_01` | `S.O.U.R` | `M06_DUEL_01.wav` | “It’s over, you insect. Let’s end this.” |
| `M06_END_01` | `S.O.U.R` | `M06_END_01.wav` | “Do you think this will end with me?” |
| `M06_END_02` | `SEYRON` | `M06_END_02.wav` | “I don’t know, but I have the strength to fight against ERASE.” |
| `M06_CALL_01` | `UNKNOWN` | `M06_CALL_01.wav` | Hello, Seyron. Sorry... Lieutenant Seyron. |
| `M06_CALL_02` | `UNKNOWN` | `M06_CALL_02.wav` | You have done many things to defeat us. Unfortunately, no use. Do you think destroying WEAPON-Z will stop us? |
| `M06_CALL_03` | `UNKNOWN` | `M06_CALL_03.wav` | It was just a sample experiment. We have countless weapons to destroy humanity. You will understand this... And you will help me take the world under my control, Seyron. |
| `M06_CALL_04` | `SEYRON` | `M06_CALL_04.wav` | BRING IT ON. |

### Sequel Teaser
| ID | Speaker | Expected File | Spoken Text |
|---|---|---|---|
| `TEASER_01` | `SEYRON` | `TEASER_01.wav` | “I have reached the destination. Let me take care of this, Brotherhood. Signing off.” |
