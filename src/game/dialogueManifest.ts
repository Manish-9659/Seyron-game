/**
 * Local Pre-Recorded Dialogue Manifest
 *
 * Maps every spoken line in SEYRON: THE LAST SAVIOUR to a unique dialogue ID,
 * canonical voice identity, and optional drop-in local audio file path.
 * No live Gemini TTS requests are issued during gameplay.
 */

export type VoiceIdentityId = 'seyron' | 'deiva' | 'erase_villain' | 'brotherhood_soldier' | 'sour';

export interface DialogueManifestEntry {
  id: string;
  scene: string;
  speaker: string;
  voiceIdentity: VoiceIdentityId;
  text: string;
  /** Default relative path when a real audio recording is supplied */
  defaultAudioPath: string;
  distorted?: boolean;
}

export const VOICE_IDENTITY_DESCRIPTIONS: Record<VoiceIdentityId, string> = {
  seyron: 'Mature male (30–35), gritty military baritone, restrained emotion',
  deiva: 'Young childlike female (7–10), frightened, vulnerable phone voice',
  erase_villain: 'Deep intimidating male, slow menacing cadence, low resonance',
  brotherhood_soldier: 'Authoritative military male, tactical radio warmth',
  sour: 'Cold confident male, sharp clipped diction, eerie composure',
};

export const DIALOGUE_MANIFEST: DialogueManifestEntry[] = [
  // Mission 01 — Opening Cinematic
  {
    id: 'M01_OPEN_01',
    scene: 'M01_OPENING',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'My shoulder… my leg… I can’t feel them. ERASE took everything.',
    defaultAudioPath: '/assets/audio/dialogue/M01_OPEN_01.wav',
  },
  {
    id: 'M01_OPEN_02',
    scene: 'M01_OPENING',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'Deiva… I promised you I would come home… no matter what.',
    defaultAudioPath: '/assets/audio/dialogue/M01_OPEN_02.wav',
  },
  {
    id: 'M01_OPEN_03',
    scene: 'M01_OPENING',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'I can’t die. Not today.',
    defaultAudioPath: '/assets/audio/dialogue/M01_OPEN_03.wav',
  },

  // Mission 01 — End Call (Deiva)
  {
    id: 'M01_CALL_01',
    scene: 'M01_END_CALL',
    speaker: 'DEIVA',
    voiceIdentity: 'deiva',
    text: 'Dad...?',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_01.wav',
  },
  {
    id: 'M01_CALL_02',
    scene: 'M01_END_CALL',
    speaker: 'DEIVA',
    voiceIdentity: 'deiva',
    text: 'Some people came to our house... They broke everything... and took me away.',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_02.wav',
  },
  {
    id: 'M01_CALL_03',
    scene: 'M01_END_CALL',
    speaker: 'DEIVA',
    voiceIdentity: 'deiva',
    text: 'There were so many other children here, Dad... They said this was a safe house. They said they were good people... They said they wouldn’t hurt us...',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_03.wav',
  },
  {
    id: 'M01_CALL_04',
    scene: 'M01_END_CALL',
    speaker: 'DEIVA',
    voiceIdentity: 'deiva',
    text: 'But Dad... I’m scared. Dad... please come and get me...',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_04.wav',
  },
  {
    id: 'M01_CALL_05',
    scene: 'M01_END_CALL',
    speaker: 'DEIVA',
    voiceIdentity: 'deiva',
    text: 'DAD...?',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_05.wav',
    distorted: true,
  },
  {
    id: 'M01_CALL_06',
    scene: 'M01_END_CALL',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'DEIVA?! DEIVA!!',
    defaultAudioPath: '/assets/audio/dialogue/M01_CALL_06.wav',
    distorted: true,
  },

  // Mission 03 — Highway Mid-Call
  {
    id: 'M03_CALL_01',
    scene: 'M03_MID_CALL',
    speaker: 'SOLDIER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'Hello, is this Seyron?',
    defaultAudioPath: '/assets/audio/dialogue/M03_CALL_01.wav',
  },
  {
    id: 'M03_CALL_02',
    scene: 'M03_MID_CALL',
    speaker: 'SOLDIER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'We have Deiva. She’s safe here. We are the remaining military forces of our nation.',
    defaultAudioPath: '/assets/audio/dialogue/M03_CALL_02.wav',
  },
  {
    id: 'M03_CALL_03',
    scene: 'M03_MID_CALL',
    speaker: 'SOLDIER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'We escaped and reached a safe area, far away from ERASE’s control. Travel south. Use this phone’s location to track us.',
    defaultAudioPath: '/assets/audio/dialogue/M03_CALL_03.wav',
  },
  {
    id: 'M03_CALL_04',
    scene: 'M03_MID_CALL',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'I have your location. I’ll be there in a few hours.',
    defaultAudioPath: '/assets/audio/dialogue/M03_CALL_04.wav',
  },

  // Mission 04 — Detention Block
  {
    id: 'M04_INTRO_01',
    scene: 'M04_INTRO',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'That’s a detention block. Twelve of our military brothers are trapped inside across five floors.',
    defaultAudioPath: '/assets/audio/dialogue/M04_INTRO_01.wav',
  },
  {
    id: 'M04_CMD_01',
    scene: 'M04_COMMANDER',
    speaker: 'COMMANDER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'Please... I have a daughter. She was just 6 months old. I just had to see her once, please leave me.',
    defaultAudioPath: '/assets/audio/dialogue/M04_CMD_01.wav',
  },
  {
    id: 'M04_END_01',
    scene: 'M04_BROTHERHOOD',
    speaker: 'BROTHERHOOD SOLDIER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'You have done a great job. We are proud of it, Seyron. We are going east. We heard our people had been arrested there. We should retrieve them. Are you joining?',
    defaultAudioPath: '/assets/audio/dialogue/M04_END_01.wav',
  },
  {
    id: 'M04_END_02',
    scene: 'M04_BROTHERHOOD',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'No, sir. I want to save my daughter first. I heard there is a military force safe in the south, so I’ll go there, pick up the forces and come back to your team as backup.',
    defaultAudioPath: '/assets/audio/dialogue/M04_END_02.wav',
  },

  // Mission 05 — Camp Soldier Call
  {
    id: 'M05_CALL_01',
    scene: 'M05_END_CALL',
    speaker: 'SOLDIER',
    voiceIdentity: 'brotherhood_soldier',
    text: 'Where are you? Have you reached?',
    defaultAudioPath: '/assets/audio/dialogue/M05_CALL_01.wav',
  },
  {
    id: 'M05_CALL_02',
    scene: 'M05_END_CALL',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'I have your location. I’ll be there in a few hours.',
    defaultAudioPath: '/assets/audio/dialogue/M05_CALL_02.wav',
  },

  // Mission 06 — Final Showdown & Ending
  {
    id: 'M06_DUEL_01',
    scene: 'M06_GUN_DROP',
    speaker: 'S.O.U.R',
    voiceIdentity: 'sour',
    text: '“It’s over, you insect. Let’s end this.”',
    defaultAudioPath: '/assets/audio/dialogue/M06_DUEL_01.wav',
  },
  {
    id: 'M06_END_01',
    scene: 'M06_AFTER_FIGHT',
    speaker: 'S.O.U.R',
    voiceIdentity: 'sour',
    text: '“Do you think this will end with me?”',
    defaultAudioPath: '/assets/audio/dialogue/M06_END_01.wav',
  },
  {
    id: 'M06_END_02',
    scene: 'M06_AFTER_FIGHT',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: '“I don’t know, but I have the strength to fight against ERASE.”',
    defaultAudioPath: '/assets/audio/dialogue/M06_END_02.wav',
  },
  {
    id: 'M06_CALL_01',
    scene: 'M06_ERASE_CALL',
    speaker: 'UNKNOWN',
    voiceIdentity: 'erase_villain',
    text: 'Hello, Seyron. Sorry... Lieutenant Seyron.',
    defaultAudioPath: '/assets/audio/dialogue/M06_CALL_01.wav',
  },
  {
    id: 'M06_CALL_02',
    scene: 'M06_ERASE_CALL',
    speaker: 'UNKNOWN',
    voiceIdentity: 'erase_villain',
    text: 'You have done many things to defeat us. Unfortunately, no use. Do you think destroying WEAPON-Z will stop us?',
    defaultAudioPath: '/assets/audio/dialogue/M06_CALL_02.wav',
  },
  {
    id: 'M06_CALL_03',
    scene: 'M06_ERASE_CALL',
    speaker: 'UNKNOWN',
    voiceIdentity: 'erase_villain',
    text: 'It was just a sample experiment. We have countless weapons to destroy humanity. You will understand this... And you will help me take the world under my control, Seyron.',
    defaultAudioPath: '/assets/audio/dialogue/M06_CALL_03.wav',
    distorted: true,
  },
  {
    id: 'M06_CALL_04',
    scene: 'M06_ERASE_CALL',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: 'BRING IT ON.',
    defaultAudioPath: '/assets/audio/dialogue/M06_CALL_04.wav',
  },

  // Sequel Teaser
  {
    id: 'TEASER_01',
    scene: 'SEQUEL_TEASER',
    speaker: 'SEYRON',
    voiceIdentity: 'seyron',
    text: '“I have reached the destination. Let me take care of this, Brotherhood. Signing off.”',
    defaultAudioPath: '/assets/audio/dialogue/TEASER_01.wav',
  },
];

const BY_ID = new Map<string, DialogueManifestEntry>();
const BY_SPEAKER_TEXT = new Map<string, DialogueManifestEntry>();

for (const entry of DIALOGUE_MANIFEST) {
  BY_ID.set(entry.id, entry);
  const key = `${entry.speaker.toUpperCase().trim()}::${entry.text.trim()}`;
  if (!BY_SPEAKER_TEXT.has(key)) {
    BY_SPEAKER_TEXT.set(key, entry);
  }
}

export function resolveDialogueEntry(speaker: string, text: string): DialogueManifestEntry | null {
  const key = `${speaker.toUpperCase().trim()}::${text.trim()}`;
  return BY_SPEAKER_TEXT.get(key) ?? null;
}

export function getDialogueById(id: string): DialogueManifestEntry | null {
  return BY_ID.get(id) ?? null;
}

export function getSceneDialogueIds(scene: string): string[] {
  return DIALOGUE_MANIFEST.filter((e) => e.scene === scene).map((e) => e.id);
}
