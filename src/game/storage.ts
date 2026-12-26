import { Difficulty, GameSettings, MissionId, SaveData } from './types';

const SAVE_KEY = 'seyron_save_v2';
const SETTINGS_KEY = 'seyron_settings_v2';

export const DEFAULT_SAVE: SaveData = {
  unlockedMission: 1,
  completedMissions: [],
  worldMapUnlocked: false,
  lastMission: 1,
  unlockedWeapons: ['rifle', 'pistol', 'shotgun'],
  intelFound: false,
  gameCompleted: false,
  difficulty: 'normal',
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.45,
  sfxVolume: 0.78,
  voiceVolume: 0.9,
  sensitivity: 1.0,
  difficulty: 'normal',
  quality: 'high',
  showTouchControls: 'auto',
};

function sanitizeDiff(v: unknown): Difficulty {
  return v === 'hard' || v === 'elite' ? v : 'normal';
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('seyron_save_v1');
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const completed = Array.isArray(parsed.completedMissions)
      ? (parsed.completedMissions.filter((m) => m >= 1 && m <= 6) as MissionId[])
      : [];
    const unlocked = Math.min(6, Math.max(1, Number(parsed.unlockedMission) || 1)) as MissionId;
    return {
      unlockedMission: unlocked,
      completedMissions: completed,
      worldMapUnlocked: completed.includes(2),
      lastMission: Math.min(unlocked, Math.max(1, Number(parsed.lastMission) || 1)) as MissionId,
      unlockedWeapons:
        Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
          ? parsed.unlockedWeapons
          : ['rifle', 'pistol', 'shotgun'],
      intelFound: Boolean(parsed.intelFound),
      gameCompleted: Boolean(parsed.gameCompleted),
      difficulty: sanitizeDiff(parsed.difficulty),
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...save,
        worldMapUnlocked: save.completedMissions.includes(2),
      })
    );
  } catch {
    // ignore
  }
}

export function resetSave(difficulty: Difficulty = 'normal'): SaveData {
  const fresh: SaveData = {
    ...DEFAULT_SAVE,
    completedMissions: [],
    unlockedWeapons: ['rifle', 'pistol', 'shotgun'],
    difficulty,
  };
  writeSave(fresh);
  return fresh;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem('seyron_settings_v1');
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.45,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.78,
      voiceVolume: typeof parsed.voiceVolume === 'number' ? Math.max(0, Math.min(1, parsed.voiceVolume)) : 0.9,
      sensitivity: typeof parsed.sensitivity === 'number' ? Math.max(0.5, Math.min(1.5, parsed.sensitivity)) : 1.0,
      difficulty: sanitizeDiff(parsed.difficulty),
      quality: parsed.quality === 'low' || parsed.quality === 'medium' ? parsed.quality : 'high',
      showTouchControls:
        parsed.showTouchControls === 'always' || parsed.showTouchControls === 'off' ? parsed.showTouchControls : 'auto',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
