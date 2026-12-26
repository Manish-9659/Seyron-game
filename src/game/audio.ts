import { WeaponId } from './types';

export type AudioAssetKey =
  | 'pistol'
  | 'rifle'
  | 'hmg'
  | 'erase_repeated'
  | 'erase_sustained'
  | 'reload'
  | 'explosion_primary'
  | 'explosion_debris'
  | 'explosion_nuclear'
  | 'distant_blast'
  | 'double_blast'
  | 'distant_gunshot'
  | 'zombie_crowd_ambience'
  | 'zombie_growl_attack'
  | 'zombie_layer'
  | 'peacock_call';

export type AudioLoadStatus = 'pending' | 'loading' | 'loaded' | 'error';

export interface AudioManifestEntry {
  key: AudioAssetKey;
  filename: string;
  url: string;
  durationSec: number;
  sampleRateHz: number;
  channels: number;
  bus: 'sfx' | 'music';
  category: 'weapon' | 'reload' | 'explosion' | 'zombie' | 'ambience' | 'temple';
  assignedEvents: string;
  notes?: string;
  status: AudioLoadStatus;
  error?: string;
}

export interface SpatialOptions {
  /** World-space distance from listener (player or camera center). */
  distance?: number;
  /** Distance where attenuation reaches silence. Default 980px. */
  maxDistance?: number;
  /** Normalized stereo pan in [-1, 1] (left to right). */
  pan?: number;
  /** Optional volume multiplier [0..1.5]. */
  gain?: number;
}

interface BufferPlayOptions extends SpatialOptions {
  bus?: 'sfx' | 'music';
  offset?: number;
  duration?: number;
  fadeIn?: number;
  fadeOut?: number;
  playbackRate?: number;
  cooldownKey?: string;
  cooldownMs?: number;
  voiceKey?: string;
  maxVoices?: number;
  lowpassHz?: number;
  trackAmbience?: boolean;
}

export const AUDIO_MANIFEST: AudioManifestEntry[] = [
  {
    key: 'pistol',
    filename: 'freesound_community-9mm-pistol-shoot-short-reverb-7152_0472482a.mp3',
    url: '/assets/aistudio/freesound_community-9mm-pistol-shoot-short-reverb-7152_0472482a.mp3',
    durationSec: 1.49,
    sampleRateHz: 44100,
    channels: 1,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'Seyron Pistol (K9 Suppressed Sidearm) single shot',
    notes: 'Sliced 0.00-0.95s with smooth fade-out for crisp transient.',
    status: 'pending',
  },
  {
    key: 'rifle',
    filename: 'dragon-studio-gunshot3-634318_59c4e5f5.mp3',
    url: '/assets/aistudio/dragon-studio-gunshot3-634318_59c4e5f5.mp3',
    durationSec: 3.03,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'Seyron Assault Rifle (M4-TAC) shot (side-scroll & highway)',
    notes: 'Sliced 0.00-0.92s to prevent echo stacking during rapid fire.',
    status: 'pending',
  },
  {
    key: 'hmg',
    filename: 'dragon-studio-machine-gun-sfx-631486_353e9571.mp3',
    url: '/assets/aistudio/dragon-studio-machine-gun-sfx-631486_353e9571.mp3',
    durationSec: 4.05,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'Seyron Heavy Machine Gun / VORTEX-7 & Mission 05 Defense Turret',
    notes: 'Active burst window 0.00-1.59s; sliced into tight 0.28-0.36s bursts.',
    status: 'pending',
  },
  {
    key: 'erase_repeated',
    filename: 'dragon-studio-gunshots-firing-repeatedly-511326_395a175c.mp3',
    url: '/assets/aistudio/dragon-studio-gunshots-firing-repeatedly-511326_395a175c.mp3',
    durationSec: 2.23,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'ERASE repeated gunfire (soldiers, highway interceptors, ally bursts)',
    notes: 'Randomized 0.42s burst slice with distance attenuation & stereo pan.',
    status: 'pending',
  },
  {
    key: 'erase_sustained',
    filename: 'foisal72-gun-fire-346766_6d744d3c.mp3',
    url: '/assets/aistudio/foisal72-gun-fire-346766_6d744d3c.mp3',
    durationSec: 7.55,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'ERASE sustained gunfire (Commander, S.O.U.R Phase 1, heavy suppressive bursts)',
    notes: 'Skips 0.566s leading silence; uses active bursts 0.57-1.45s / 2.61-3.48s / 4.04-4.68s.',
    status: 'pending',
  },
  {
    key: 'reload',
    filename: 'dragon-studio-gun-reload-2-511308_c1acdf30.mp3',
    url: '/assets/aistudio/dragon-studio-gun-reload-2-511308_c1acdf30.mp3',
    durationSec: 1.51,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'reload',
    assignedEvents: 'Player weapon reload milestones & M01 intro rifle handling',
    notes: 'Split cleanly at internal gap: mag action 0.00-0.42s, bolt rack 0.88-1.25s.',
    status: 'pending',
  },
  {
    key: 'explosion_primary',
    filename: 'soundreality-explosion-fx-343683_af7232b2.mp3',
    url: '/assets/aistudio/soundreality-explosion-fx-343683_af7232b2.mp3',
    durationSec: 5.5,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'explosion',
    assignedEvents: 'Primary bombs, gas drums, S.O.U.R shield shatter, major explosions',
    notes: 'Skips 0.13s leading silence so blast hits on frame 0 with screen shake.',
    status: 'pending',
  },
  {
    key: 'explosion_debris',
    filename: 'dragon-studio-explosion-with-debris-494320_3ee1f238.mp3',
    url: '/assets/aistudio/dragon-studio-explosion-with-debris-494320_3ee1f238.mp3',
    durationSec: 2.9,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'explosion',
    assignedEvents: 'Bonus upload: M01 intro missile impacts, landmines, destroyed vehicles',
    notes: 'Active window 0.00-2.08s; crisp blast crack with falling debris tail.',
    status: 'pending',
  },
  {
    key: 'explosion_nuclear',
    filename: 'dragon-studio-nuclear-explosion-386181_84699700.mp3',
    url: '/assets/aistudio/dragon-studio-nuclear-explosion-386181_84699700.mp3',
    durationSec: 7.58,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'explosion',
    assignedEvents: 'Bonus upload: M01 intro deep blast bed & M02 self-destruct failure boom',
    notes: 'Reserved exclusively for massive detonations (never small impacts).',
    status: 'pending',
  },
  {
    key: 'distant_blast',
    filename: 'kalsstockmedia-distant-lightning-or-blast-301703_7574a06a.mp3',
    url: '/assets/aistudio/kalsstockmedia-distant-lightning-or-blast-301703_7574a06a.mp3',
    durationSec: 10.89,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'music',
    category: 'ambience',
    assignedEvents: 'Bonus upload: M01 intro battlefield rumble & distant artillery ambience',
    notes: 'Low-level ambient bed routed to Music & Ambience bus.',
    status: 'pending',
  },
  {
    key: 'double_blast',
    filename: 'kalsstockmedia-double-blast-double-lightning-301708_0889df0f.mp3',
    url: '/assets/aistudio/kalsstockmedia-double-blast-double-lightning-301708_0889df0f.mp3',
    durationSec: 20.85,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'ambience',
    assignedEvents: 'Bonus upload: M01 intro ERASE emblem reveal impact & distant thunder',
    notes: 'Trims trailing silence after 11.84s; uses clean 0.00-6.20s impact swell.',
    status: 'pending',
  },
  {
    key: 'distant_gunshot',
    filename: 'u_f09vejvoga-gun-shot-350315_6299d747.mp3',
    url: '/assets/aistudio/u_f09vejvoga-gun-shot-350315_6299d747.mp3',
    durationSec: 8.52,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'weapon',
    assignedEvents: 'Bonus upload: M01 intro distant gunfire + Seyron M8 Breacher Shotgun heavy blast slice',
    notes: 'Uses clean single-shot slices (0.13-0.85s, 1.38-1.92s, 2.23-2.92s); pitched 0.80x for shotgun.',
    status: 'pending',
  },
  {
    key: 'zombie_crowd_ambience',
    filename: 'artificiallyinspired-group-of-zombie-sound-effect-pack-629321_75455ea4.mp3',
    url: '/assets/aistudio/artificiallyinspired-group-of-zombie-sound-effect-pack-629321_75455ea4.mp3',
    durationSec: 41.43,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'music',
    category: 'zombie',
    assignedEvents: 'Mission 05 distant zombie crowd ambience bed',
    notes: 'Plays randomized 6-8s segments with fade-in/out & gaps on Music/Ambience bus.',
    status: 'pending',
  },
  {
    key: 'zombie_growl_attack',
    filename: 'dragon-studio-zombie-sound-2-357976_0743a5e1.mp3',
    url: '/assets/aistudio/dragon-studio-zombie-sound-2-357976_0743a5e1.mp3',
    durationSec: 8.1,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'zombie',
    assignedEvents: 'Mission 05 zombie growls and close attack vocalizations',
    notes: 'Skips 0.25s leading silence; cooldown-throttled & spatially panned.',
    status: 'pending',
  },
  {
    key: 'zombie_layer',
    filename: 'kunal_acharjee-sound-effects-of-zombies-267964_a58e2f6f.mp3',
    url: '/assets/aistudio/kunal_acharjee-sound-effects-of-zombies-267964_a58e2f6f.mp3',
    durationSec: 35.89,
    sampleRateHz: 44100,
    channels: 2,
    bus: 'sfx',
    category: 'zombie',
    assignedEvents: 'Mission 05 additional zombie crowd & movement groan layers',
    notes: 'Single-voice capped randomized 3.4-4.8s slices with lowpass spatial rolloff.',
    status: 'pending',
  },
  {
    key: 'peacock_call',
    filename: 'tanweraman-peacock-call-sound-effect-238053_c1b71fe1.mp3',
    url: '/assets/aistudio/tanweraman-peacock-call-sound-effect-238053_c1b71fe1.mp3',
    durationSec: 2.4,
    sampleRateHz: 48000,
    channels: 2,
    bus: 'sfx',
    category: 'temple',
    assignedEvents: 'Mission 06 Lord Murugan Temple climax / S.O.U.R boss fight atmosphere',
    notes: 'Authentic peacock call verified present; skips 0.28s leading silence, subtle spatial attenuation.',
    status: 'pending',
  },
];

/**
 * Web Audio SFX & Ambience Engine with preloaded MP3 AudioBuffers,
 * Music/SFX gain buses, distance attenuation, stereo panning, cooldown
 * throttling, and active-voice capping.
 *
 * Character dialogue voice recordings remain strictly isolated in `voice.ts`.
 */
class TacticalAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private rawBuffers = new Map<AudioAssetKey, ArrayBuffer>();
  private decodedBuffers = new Map<AudioAssetKey, AudioBuffer>();
  private fetchPromise: Promise<void> | null = null;
  private decodePromise: Promise<void> | null = null;

  private sfxVol = 0.78;
  private musicVol = 0.45;
  private muted = false;

  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private ambienceMode: 'default' | 'battlefield' | 'facility' | 'highway' | 'prison' | 'zombie' | 'temple' = 'default';

  private ringInterval: number | null = null;
  private unlocked = false;
  private lastPlayed = new Map<string, number>();
  private activeVoices = new Map<string, number>();
  private ambienceNodes = new Set<{ src: AudioBufferSourceNode; gain: GainNode }>();

  private canPlay(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private ensureBuses(): void {
    if (!this.ctx || this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, now);
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.musicVol, now);
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.sfxVol, now);
    this.sfxGain.connect(this.masterGain);
  }

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      this.ensureBuses();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.unlocked) {
        const length = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
        this.unlocked = true;
        this.startSynthAmbience();
      }
      void this.preloadAllBuffers();
    } catch {
      // ignore if Web Audio unavailable
    }
  }

  /** Eagerly fetches & decodes all 16 uploaded MP3 files without blocking gameplay. */
  public preloadAllBuffers(): Promise<void> {
    if (!this.fetchPromise) {
      this.fetchPromise = (async () => {
        await Promise.all(
          AUDIO_MANIFEST.map(async (entry) => {
            if (this.rawBuffers.has(entry.key) || this.decodedBuffers.has(entry.key)) return;
            entry.status = 'loading';
            try {
              const res = await fetch(entry.url);
              if (!res.ok) {
                throw new Error(`HTTP ${res.status} loading ${entry.filename}`);
              }
              const arr = await res.arrayBuffer();
              if (arr.byteLength < 1024) {
                throw new Error(`Empty/invalid audio data (${arr.byteLength} bytes)`);
              }
              this.rawBuffers.set(entry.key, arr);
            } catch (err) {
              entry.status = 'error';
              entry.error = err instanceof Error ? err.message : String(err);
              console.warn(`[Audio] Failed to fetch ${entry.filename}:`, entry.error);
            }
          })
        );
      })();
    }

    if (!this.ctx) {
      return this.fetchPromise;
    }

    if (!this.decodePromise) {
      this.decodePromise = this.fetchPromise.then(async () => {
        const ctx = this.ctx;
        if (!ctx) return;
        await Promise.all(
          AUDIO_MANIFEST.map(async (entry) => {
            if (this.decodedBuffers.has(entry.key)) {
              entry.status = 'loaded';
              return;
            }
            const raw = this.rawBuffers.get(entry.key);
            if (!raw) return;
            try {
              // slice(0) so repeated decodes stay safe if ever needed
              const decoded = await ctx.decodeAudioData(raw.slice(0));
              this.decodedBuffers.set(entry.key, decoded);
              entry.status = 'loaded';
              entry.error = undefined;
            } catch (err) {
              entry.status = 'error';
              entry.error = err instanceof Error ? err.message : String(err);
              console.warn(`[Audio] Failed to decode ${entry.filename}:`, entry.error);
            }
          })
        );
        this.decodePromise = null;
      });
    }

    return this.decodePromise;
  }

  public getAudioManifestStatus(): {
    total: number;
    loaded: number;
    failed: number;
    entries: AudioManifestEntry[];
  } {
    const loaded = AUDIO_MANIFEST.filter((e) => e.status === 'loaded').length;
    const failed = AUDIO_MANIFEST.filter((e) => e.status === 'error').length;
    return {
      total: AUDIO_MANIFEST.length,
      loaded,
      failed,
      entries: AUDIO_MANIFEST,
    };
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
  }

  public setVolumes(music: number, sfx: number): void {
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.06);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.06);
    }
  }

  /** Adjusts subtle rain/wind/drone bed profile for each mission atmosphere. */
  public setMissionAmbience(mode: 'default' | 'battlefield' | 'facility' | 'highway' | 'prison' | 'zombie' | 'temple'): void {
    this.ambienceMode = mode;
    if (!this.ctx || !this.droneGain || !this.rainGain || !this.windGain) return;
    const now = this.ctx.currentTime;
    const profiles = {
      default: { drone: 0.055, rain: 0.032, wind: 0.022 },
      battlefield: { drone: 0.052, rain: 0.042, wind: 0.034 },
      facility: { drone: 0.065, rain: 0.018, wind: 0.014 },
      highway: { drone: 0.06, rain: 0.026, wind: 0.05 },
      prison: { drone: 0.062, rain: 0.022, wind: 0.018 },
      zombie: { drone: 0.045, rain: 0.008, wind: 0.016 },
      temple: { drone: 0.036, rain: 0.028, wind: 0.034 },
    } as const;
    const p = profiles[mode];
    this.droneGain.gain.setTargetAtTime(p.drone, now, 0.35);
    this.rainGain.gain.setTargetAtTime(p.rain, now, 0.35);
    this.windGain.gain.setTargetAtTime(p.wind, now, 0.35);
  }

  /** Smoothly stops all currently playing sampled ambience beds (e.g., Skip Intro / mission change). */
  public stopAmbience(): void {
    if (!this.ctx) {
      this.ambienceNodes.clear();
      return;
    }
    const now = this.ctx.currentTime;
    for (const item of this.ambienceNodes) {
      try {
        item.gain.gain.cancelScheduledValues(now);
        item.gain.gain.setTargetAtTime(0.0001, now, 0.08);
        item.src.stop(now + 0.3);
      } catch {
        // already stopped
      }
    }
    this.ambienceNodes.clear();
  }

  public isReady(): boolean {
    return Boolean(this.unlocked && this.ctx && this.ctx.state === 'running');
  }

  private startSynthAmbience(): void {
    if (!this.ctx || !this.noiseBuffer || !this.musicGain || this.droneOsc1) return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 122;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.055, now);

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 55;

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 82.4;

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.musicGain);
    this.droneOsc1.start();
    this.droneOsc2.start();

    const rainSource = this.ctx.createBufferSource();
    rainSource.buffer = this.noiseBuffer;
    rainSource.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1520;
    rainFilter.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.032, now);
    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.musicGain);
    rainSource.start();

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 330;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.022, now);
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.musicGain);
    windSource.start();

    this.setMissionAmbience(this.ambienceMode);
  }

  private computeSpatial(opts?: SpatialOptions): { atten: number; pan: number } {
    const dist = Math.max(0, opts?.distance ?? 0);
    const maxDist = Math.max(120, opts?.maxDistance ?? 1040);
    if (dist >= maxDist) return { atten: 0, pan: opts?.pan ?? 0 };
    const norm = dist / maxDist;
    const atten = Math.max(0, Math.min(1, Math.pow(1 - norm, 1.35)));
    const pan = Math.max(-0.85, Math.min(0.85, opts?.pan ?? 0));
    return { atten, pan };
  }

  private playBuffer(key: AudioAssetKey, opts: BufferPlayOptions = {}): boolean {
    if (!this.ctx || !this.sfxGain || !this.musicGain || this.muted) return false;
    const buffer = this.decodedBuffers.get(key);
    if (!buffer) return false;

    const bus = opts.bus ?? 'sfx';
    const busVol = bus === 'music' ? this.musicVol : this.sfxVol;
    if (busVol <= 0.01) return false;

    const { atten, pan } = this.computeSpatial(opts);
    const targetGain = (opts.gain ?? 1) * atten;
    if (targetGain <= 0.025) return false;

    if (opts.cooldownKey && opts.cooldownMs && !this.canPlay(opts.cooldownKey, opts.cooldownMs)) {
      return true; // buffer exists, intentionally throttled
    }

    const vKey = opts.voiceKey ?? key;
    const maxVoices = opts.maxVoices ?? 3;
    const curVoices = this.activeVoices.get(vKey) ?? 0;
    if (curVoices >= maxVoices) return true;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const rate = Math.max(0.45, Math.min(1.9, opts.playbackRate ?? 1));
    src.playbackRate.setValueAtTime(rate, now);

    const startOffset = Math.max(0, Math.min(buffer.duration - 0.04, opts.offset ?? 0));
    const rawPlayDur = Math.min(
      buffer.duration - startOffset,
      opts.duration ?? buffer.duration - startOffset
    );
    if (rawPlayDur <= 0.03) return false;
    const realDur = rawPlayDur / rate;

    const env = this.ctx.createGain();
    const fadeIn = Math.min(realDur * 0.35, Math.max(0.004, opts.fadeIn ?? 0.005));
    const fadeOut = Math.min(realDur * 0.65, Math.max(0.02, opts.fadeOut ?? 0.08));

    if (opts.fadeIn && opts.fadeIn > 0.008) {
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(targetGain, now + fadeIn);
    } else {
      env.gain.setValueAtTime(targetGain, now);
    }
    const fadeStart = Math.max(now + fadeIn, now + realDur - fadeOut);
    env.gain.setValueAtTime(targetGain, fadeStart);
    env.gain.exponentialRampToValueAtTime(0.0008, now + realDur);

    let tail: AudioNode = src;
    if (opts.lowpassHz && opts.lowpassHz > 80) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(opts.lowpassHz, now);
      tail.connect(lp);
      tail = lp;
    }

    tail.connect(env);

    const dest = bus === 'music' ? this.musicGain : this.sfxGain;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.015) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, now);
      env.connect(panner);
      panner.connect(dest);
    } else {
      env.connect(dest);
    }

    this.activeVoices.set(vKey, curVoices + 1);
    const ambRecord = opts.trackAmbience ? { src, gain: env } : null;
    if (ambRecord) this.ambienceNodes.add(ambRecord);

    src.onended = () => {
      const c = this.activeVoices.get(vKey) ?? 1;
      this.activeVoices.set(vKey, Math.max(0, c - 1));
      if (ambRecord) this.ambienceNodes.delete(ambRecord);
      try {
        env.disconnect();
      } catch {
        // noop
      }
    };

    try {
      src.start(now, startOffset, rawPlayDur);
      return true;
    } catch {
      this.activeVoices.set(vKey, Math.max(0, (this.activeVoices.get(vKey) ?? 1) - 1));
      if (ambRecord) this.ambienceNodes.delete(ambRecord);
      return false;
    }
  }

  private playNoise(
    duration: number,
    freq: number,
    q: number,
    gainAmt: number,
    type: BiquadFilterType = 'bandpass'
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.muted || this.sfxVol <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    gainAmt: number,
    type: OscillatorType = 'triangle'
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.sfxVol <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmt, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // =========================================================================
  // WEAPON AUDIO (Exact user MP3 mapping + clean fallbacks)
  // =========================================================================
  public shoot(weapon: WeaponId | 'enemy' | 'turret', spatial?: SpatialOptions): void {
    if (weapon === 'enemy') {
      this.enemyShoot('repeated', spatial);
      return;
    }

    const pitchJitter = 0.96 + Math.random() * 0.08;
    if (weapon === 'pistol') {
      const ok = this.playBuffer('pistol', {
        ...spatial,
        gain: (spatial?.gain ?? 1) * 0.72,
        offset: 0,
        duration: 0.95,
        fadeOut: 0.24,
        playbackRate: pitchJitter,
        cooldownKey: 'shoot_pistol',
        cooldownMs: 75,
        voiceKey: 'shoot_pistol',
        maxVoices: 3,
      });
      if (!ok) {
        if (!this.canPlay('shoot_pistol_fb', 65)) return;
        this.playNoise(0.06, 2200, 1.8, 0.14);
        this.playTone(390, 95, 0.055, 0.09, 'sine');
      }
      return;
    }

    if (weapon === 'rifle') {
      const ok = this.playBuffer('rifle', {
        ...spatial,
        gain: (spatial?.gain ?? 1) * 0.78,
        offset: 0,
        duration: 0.92,
        fadeOut: 0.3,
        playbackRate: pitchJitter,
        cooldownKey: 'shoot_rifle',
        cooldownMs: 75,
        voiceKey: 'shoot_rifle',
        maxVoices: 4,
      });
      if (!ok) {
        if (!this.canPlay('shoot_rifle_fb', 55)) return;
        this.playNoise(0.13, 1280, 0.7, 0.24);
        this.playTone(220, 58, 0.1, 0.18, 'sawtooth');
      }
      return;
    }

    if (weapon === 'shotgun') {
      // Heavy spaced single shot slice from u_f09vejvoga pitched down for breacher punch
      const shotStarts = [0.13, 1.38, 2.23];
      const offset = shotStarts[Math.floor(Math.random() * shotStarts.length)];
      const ok = this.playBuffer('distant_gunshot', {
        ...spatial,
        gain: (spatial?.gain ?? 1) * 0.92,
        offset,
        duration: 0.62,
        fadeOut: 0.22,
        playbackRate: 0.78 + Math.random() * 0.06,
        cooldownKey: 'shoot_shotgun',
        cooldownMs: 140,
        voiceKey: 'shoot_shotgun',
        maxVoices: 2,
      });
      if (!ok) {
        if (!this.canPlay('shoot_shotgun_fb', 120)) return;
        this.playNoise(0.32, 480, 0.45, 0.42, 'lowpass');
        this.playTone(135, 34, 0.24, 0.34, 'sawtooth');
      }
      return;
    }

    if (weapon === 'vortex' || weapon === 'turret') {
      const ok = this.playBuffer('hmg', {
        ...spatial,
        gain: (spatial?.gain ?? 1) * (weapon === 'turret' ? 0.68 : 0.72),
        offset: Math.random() * 0.45,
        duration: weapon === 'turret' ? 0.28 : 0.32,
        fadeOut: 0.09,
        playbackRate: weapon === 'turret' ? 0.92 + Math.random() * 0.08 : 0.98 + Math.random() * 0.06,
        cooldownKey: `shoot_${weapon}`,
        cooldownMs: weapon === 'turret' ? 95 : 85,
        voiceKey: `shoot_${weapon}`,
        maxVoices: 3,
      });
      if (!ok) {
        if (!this.canPlay(`shoot_${weapon}_fb`, 75)) return;
        this.playNoise(0.11, 760, 0.65, 0.28, 'lowpass');
        this.playTone(185, 52, 0.09, 0.24, 'square');
      }
    }
  }

  /** Distinct ERASE gunfire profiles: 'repeated' rapid bursts vs 'sustained' automatic fire. */
  public enemyShoot(profile: 'repeated' | 'sustained' = 'repeated', spatial?: SpatialOptions): void {
    const dist = spatial?.distance ?? 0;
    // Slight distance low-pass makes distant ERASE fire sound genuinely far away
    const lowpassHz = dist > 260 ? Math.max(1100, 4800 - dist * 4.5) : undefined;
    if (profile === 'sustained') {
      const bursts = [
        { offset: 0.57, duration: 0.68 },
        { offset: 2.61, duration: 0.66 },
        { offset: 4.04, duration: 0.62 },
      ];
      const pick = bursts[Math.floor(Math.random() * bursts.length)];
      const ok = this.playBuffer('erase_sustained', {
        ...spatial,
        maxDistance: spatial?.maxDistance ?? 1180,
        gain: (spatial?.gain ?? 1) * 0.56,
        offset: pick.offset,
        duration: pick.duration,
        fadeOut: 0.16,
        playbackRate: 0.94 + Math.random() * 0.1,
        lowpassHz,
        cooldownKey: 'erase_sustained',
        cooldownMs: 260,
        voiceKey: 'erase_gunfire',
        maxVoices: 2,
      });
      if (!ok && this.canPlay('enemy_fb', 80)) {
        this.playNoise(0.09, 1020, 0.8, 0.15);
      }
      return;
    }

    const slices = [0.0, 0.52, 1.04];
    const ok = this.playBuffer('erase_repeated', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1120,
      gain: (spatial?.gain ?? 1) * 0.52,
      offset: slices[Math.floor(Math.random() * slices.length)],
      duration: 0.44,
      fadeOut: 0.14,
      playbackRate: 0.95 + Math.random() * 0.1,
      lowpassHz,
      cooldownKey: 'erase_repeated',
      cooldownMs: 185,
      voiceKey: 'erase_gunfire',
      maxVoices: 2,
    });
    if (!ok && this.canPlay('enemy_fb', 80)) {
      this.playNoise(0.09, 1020, 0.8, 0.15);
      this.playTone(195, 68, 0.065, 0.09, 'sawtooth');
    }
  }

  /** Quiet distant battlefield gunfire for Mission 01 intro & atmospheric ruin scenes. */
  public distantBattlefieldGunfire(gain = 0.24, pan = 0): void {
    const offsets = [0.13, 1.38, 2.23];
    this.playBuffer('distant_gunshot', {
      gain,
      pan: pan || (Math.random() - 0.5) * 1.1,
      offset: offsets[Math.floor(Math.random() * offsets.length)],
      duration: 0.65,
      fadeOut: 0.22,
      playbackRate: 0.92 + Math.random() * 0.14,
      lowpassHz: 1750,
      cooldownKey: 'distant_gunfire',
      cooldownMs: 900,
      voiceKey: 'distant_gunfire',
      maxVoices: 1,
    });
  }

  public dryFire(): void {
    if (!this.canPlay('dry_fire', 140)) return;
    this.playTone(1650, 880, 0.032, 0.12, 'square');
  }

  public shellPing(): void {
    if (!this.canPlay('shell_ping', 55)) return;
    this.playTone(3400 + Math.random() * 650, 2850, 0.042, 0.028, 'sine');
  }

  public bulletImpact(metal = false): void {
    if (!this.canPlay(metal ? 'impact_metal' : 'impact_soft', 42)) return;
    if (metal) {
      this.playTone(1850, 620, 0.07, 0.07, 'triangle');
      this.playNoise(0.06, 2400, 1.5, 0.08);
    } else {
      this.playNoise(0.055, 620, 0.9, 0.09, 'lowpass');
    }
  }

  // =========================================================================
  // RELOAD AUDIO (Mapped cleanly to dragon-studio-gun-reload-2-511308.mp3)
  // =========================================================================
  public reloadMagOut(): void {
    const ok = this.playBuffer('reload', {
      gain: 0.85,
      offset: 0.0,
      duration: 0.44,
      fadeOut: 0.08,
      cooldownKey: 'reload_out',
      cooldownMs: 240,
      voiceKey: 'reload',
      maxVoices: 1,
    });
    if (!ok && this.canPlay('reload_out_fb', 120)) {
      this.playTone(620, 380, 0.065, 0.1, 'square');
      this.playNoise(0.05, 1100, 1.5, 0.06);
    }
  }

  public reloadMagIn(): void {
    // Subtle soft seat click so full reload stays faithful to the real recording without double-playing
    if (!this.canPlay('reload_in', 180)) return;
    this.playNoise(0.05, 1550, 1.7, 0.05);
    this.playTone(320, 480, 0.045, 0.045, 'triangle');
  }

  public reloadBoltRack(): void {
    const ok = this.playBuffer('reload', {
      gain: 0.88,
      offset: 0.88,
      duration: 0.4,
      fadeOut: 0.08,
      cooldownKey: 'reload_rack',
      cooldownMs: 240,
      voiceKey: 'reload',
      maxVoices: 1,
    });
    if (!ok && this.canPlay('reload_rack_fb', 120)) {
      this.playTone(460, 860, 0.075, 0.11, 'square');
      this.playNoise(0.07, 2100, 1.6, 0.08);
    }
  }

  public reload(): void {
    this.reloadFull();
  }

  public reloadFull(gain = 0.85): void {
    const ok = this.playBuffer('reload', {
      gain,
      offset: 0,
      duration: 1.32,
      fadeOut: 0.14,
      cooldownKey: 'reload_full',
      cooldownMs: 600,
      voiceKey: 'reload',
      maxVoices: 1,
    });
    if (!ok) this.weaponRack();
  }

  // =========================================================================
  // EXPLOSIONS (Real recordings strictly for bombs/blasts — never small hits!)
  // =========================================================================
  public explosion(intensity = 1, spatial?: SpatialOptions): void {
    const gain = Math.max(0.25, Math.min(1.15, intensity)) * (spatial?.gain ?? 1) * 0.92;
    const dist = spatial?.distance ?? 0;
    const lowpassHz = dist > 320 ? Math.max(900, 4200 - dist * 3.5) : undefined;
    const ok = this.playBuffer('explosion_primary', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1480,
      gain,
      offset: 0.13, // skip verified leading silence so boom hits on frame 0
      duration: 3.3,
      fadeOut: 0.85,
      playbackRate: 0.94 + Math.random() * 0.1,
      lowpassHz,
      cooldownKey: 'explosion_primary',
      cooldownMs: 260,
      voiceKey: 'explosion',
      maxVoices: 2,
    });
    if (!ok && this.canPlay('explosion_fb', 120)) {
      this.playNoise(0.85, 190, 0.35, 0.5, 'lowpass');
      this.playNoise(0.28, 1300, 0.6, 0.3);
      this.playTone(88, 22, 0.68, 0.4, 'sawtooth');
    }
  }

  public explosionWithDebris(intensity = 1, spatial?: SpatialOptions): void {
    const ok = this.playBuffer('explosion_debris', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1480,
      gain: Math.max(0.25, Math.min(1.1, intensity)) * (spatial?.gain ?? 1) * 0.92,
      offset: 0,
      duration: 2.2,
      fadeOut: 0.48,
      playbackRate: 0.95 + Math.random() * 0.08,
      cooldownKey: 'explosion_debris',
      cooldownMs: 300,
      voiceKey: 'explosion',
      maxVoices: 2,
    });
    if (!ok) this.explosion(intensity, spatial);
  }

  /** Massive sub-rumble boom reserved for M01 intro climax & M02 self-destruct failure. */
  public majorBlastRumble(gain = 0.72): void {
    const ok = this.playBuffer('explosion_nuclear', {
      gain,
      offset: 0,
      duration: 5.35,
      fadeOut: 1.4,
      cooldownKey: 'major_blast',
      cooldownMs: 2200,
      voiceKey: 'major_blast',
      maxVoices: 1,
      trackAmbience: true,
    });
    if (!ok) this.distantArtillery();
  }

  /** Subtle rolling distant battlefield rumble bed on Music/Ambience bus. */
  public distantBlastAmbience(gain = 0.36): void {
    this.playBuffer('distant_blast', {
      bus: 'music',
      gain,
      offset: 0,
      duration: 10.4,
      fadeIn: 0.9,
      fadeOut: 1.8,
      cooldownKey: 'distant_blast',
      cooldownMs: 4500,
      voiceKey: 'distant_blast',
      maxVoices: 1,
      trackAmbience: true,
    });
  }

  /** Heavy double-blast swell synced to Mission 01 ERASE insignia reveal. */
  public eraseRevealImpact(gain = 0.68): void {
    const ok = this.playBuffer('double_blast', {
      gain,
      offset: 0,
      duration: 6.4,
      fadeOut: 1.6,
      cooldownKey: 'erase_reveal',
      cooldownMs: 1800,
      voiceKey: 'erase_reveal',
      maxVoices: 1,
      trackAmbience: true,
    });
    if (!ok) this.distantArtillery();
  }

  // =========================================================================
  // MISSION 05 – ZOMBIE AUDIO (3 real layered recordings, throttled + spatial)
  // =========================================================================
  /** Distant zombie crowd bed routed to Music/Ambience bus — never overlaps continuously. */
  public zombieAmbienceTick(gain = 0.28): void {
    const maxStart = 32;
    const offset = Math.random() * maxStart;
    this.playBuffer('zombie_crowd_ambience', {
      bus: 'music',
      gain,
      offset,
      duration: 6.2 + Math.random() * 2.2,
      fadeIn: 1.1,
      fadeOut: 1.6,
      playbackRate: 0.95 + Math.random() * 0.08,
      lowpassHz: 2400,
      cooldownKey: 'zombie_ambience',
      cooldownMs: 7800,
      voiceKey: 'zombie_ambience',
      maxVoices: 1,
      trackAmbience: true,
    });
  }

  /** Close zombie growls & attack vocalizations. */
  public zombieGrowl(spatial?: SpatialOptions): void {
    const segments = [
      { offset: 0.26, duration: 1.25 },
      { offset: 1.75, duration: 1.35 },
      { offset: 3.4, duration: 1.4 },
      { offset: 5.1, duration: 1.5 },
      { offset: 6.6, duration: 1.35 },
    ];
    const seg = segments[Math.floor(Math.random() * segments.length)];
    const ok = this.playBuffer('zombie_growl_attack', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1100,
      gain: (spatial?.gain ?? 1) * 0.62,
      offset: seg.offset,
      duration: seg.duration,
      fadeIn: 0.06,
      fadeOut: 0.28,
      playbackRate: 0.9 + Math.random() * 0.18,
      cooldownKey: 'zombie_growl',
      cooldownMs: 1350,
      voiceKey: 'zombie_growl',
      maxVoices: 2,
    });
    if (!ok && this.canPlay('zombie_growl_fb', 950)) {
      this.playTone(112, 62, 0.32, 0.1, 'sawtooth');
    }
  }

  public zombieAttack(spatial?: SpatialOptions): void {
    this.playBuffer('zombie_growl_attack', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 900,
      gain: (spatial?.gain ?? 1) * 0.72,
      offset: 2.1 + Math.random() * 2.8,
      duration: 1.05,
      fadeIn: 0.04,
      fadeOut: 0.22,
      playbackRate: 0.96 + Math.random() * 0.16,
      cooldownKey: 'zombie_attack',
      cooldownMs: 1050,
      voiceKey: 'zombie_growl',
      maxVoices: 2,
    });
  }

  /** Additional low groan & movement zombie layer for depth inside the lab tunnel/turret. */
  public zombieCrowdLayer(spatial?: SpatialOptions): void {
    const offset = Math.random() * 29;
    this.playBuffer('zombie_layer', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1200,
      gain: (spatial?.gain ?? 1) * 0.38,
      offset,
      duration: 3.6 + Math.random() * 1.4,
      fadeIn: 0.55,
      fadeOut: 0.9,
      lowpassHz: 1900,
      cooldownKey: 'zombie_layer',
      cooldownMs: 5200,
      voiceKey: 'zombie_layer',
      maxVoices: 1,
      trackAmbience: true,
    });
  }

  // =========================================================================
  // MISSION 06 – LORD MURUGAN TEMPLE PEACOCK CALL (Authentic uploaded recording)
  // =========================================================================
  public peacockCall(spatial?: SpatialOptions): void {
    this.playBuffer('peacock_call', {
      ...spatial,
      maxDistance: spatial?.maxDistance ?? 1800,
      gain: (spatial?.gain ?? 1) * 0.28,
      offset: 0.28, // skip verified leading silence
      duration: 1.9,
      fadeIn: 0.08,
      fadeOut: 0.38,
      playbackRate: 0.96 + Math.random() * 0.06,
      lowpassHz: 3200,
      cooldownKey: 'peacock_call',
      cooldownMs: 12000,
      voiceKey: 'peacock_call',
      maxVoices: 1,
      trackAmbience: true,
    });
  }

  // =========================================================================
  // MOVEMENT, FOLEY, UI & INTRO EFFECTS
  // =========================================================================
  public footstep(mode: 'walk' | 'run' | 'sprint' = 'walk'): void {
    const minCd = mode === 'sprint' ? 140 : mode === 'run' ? 190 : 250;
    if (!this.canPlay('footstep', minCd)) return;
    const gain = mode === 'sprint' ? 0.11 : mode === 'run' ? 0.085 : 0.058;
    const freq = mode === 'sprint' ? 360 + Math.random() * 80 : 280 + Math.random() * 60;
    this.playNoise(0.055, freq, 1.25, gain, 'lowpass');
    if (mode !== 'walk') {
      this.playTone(mode === 'sprint' ? 92 : 76, 42, 0.05, gain * 0.65, 'sine');
    }
  }

  public jump(): void {
    if (!this.canPlay('jump', 140)) return;
    this.playNoise(0.085, 520, 0.85, 0.09, 'bandpass');
    this.playTone(130, 195, 0.08, 0.07, 'sine');
  }

  public landing(intensity = 0.7): void {
    if (!this.canPlay('landing', 110)) return;
    const s = Math.max(0.4, Math.min(1.2, intensity));
    this.playNoise(0.12, 220, 0.8, 0.16 * s, 'lowpass');
    this.playTone(110, 42, 0.11, 0.14 * s, 'sine');
  }

  public coverSlide(): void {
    if (!this.canPlay('cover_slide', 240)) return;
    this.playNoise(0.11, 780, 0.7, 0.08, 'bandpass');
  }

  public takedown(): void {
    if (!this.canPlay('takedown', 180)) return;
    this.playNoise(0.16, 260, 0.8, 0.28, 'lowpass');
    this.playTone(150, 38, 0.18, 0.26, 'sine');
  }

  public mineArm(): void {
    if (!this.canPlay('mine_arm', 150)) return;
    this.playTone(1180, 1180, 0.08, 0.1, 'sine');
    window.setTimeout(() => this.playTone(1480, 1480, 0.09, 0.1, 'sine'), 120);
  }

  public radioAlert(): void {
    if (!this.canPlay('radio_alert', 280)) return;
    this.playTone(880, 1320, 0.08, 0.1, 'square');
    window.setTimeout(() => this.playNoise(0.08, 2200, 1.8, 0.08), 80);
  }

  public pickup(): void {
    if (!this.canPlay('pickup', 80)) return;
    this.playTone(540, 880, 0.09, 0.12, 'triangle');
  }

  public ammoPickup(): void {
    if (!this.canPlay('ammo_pickup', 90)) return;
    this.playNoise(0.055, 2200, 2.0, 0.11);
    this.playTone(520, 740, 0.065, 0.11, 'square');
    window.setTimeout(() => this.playTone(760, 1080, 0.075, 0.12, 'triangle'), 65);
  }

  public medkitPickup(): void {
    if (!this.canPlay('medkit_pickup', 90)) return;
    this.playNoise(0.09, 1450, 1.1, 0.08);
    this.playTone(523.25, 659.25, 0.12, 0.1, 'sine');
    window.setTimeout(() => this.playTone(659.25, 783.99, 0.14, 0.1, 'sine'), 90);
  }

  public weaponPickup(): void {
    if (!this.canPlay('weapon_pickup', 120)) return;
    this.reloadFull(0.75);
  }

  public keyPickup(): void {
    if (!this.canPlay('key_pickup', 90)) return;
    this.playTone(1380, 1620, 0.06, 0.09, 'sine');
    window.setTimeout(() => this.playTone(1680, 1980, 0.08, 0.09, 'sine'), 75);
  }

  public doorOpen(): void {
    if (!this.canPlay('door_open', 260)) return;
    this.playTone(210, 95, 0.18, 0.16, 'sawtooth');
    this.playNoise(0.28, 360, 0.7, 0.14, 'lowpass');
  }

  public alarmBeep(): void {
    if (!this.canPlay('alarm_beep', 260)) return;
    this.playTone(720, 520, 0.22, 0.14, 'sawtooth');
  }

  public phoneRingStart(): void {
    if (this.ringInterval !== null) return;
    const pulse = () => {
      this.playTone(920, 920, 0.18, 0.1, 'sine');
      window.setTimeout(() => this.playTone(1180, 1180, 0.22, 0.1, 'sine'), 220);
    };
    pulse();
    this.ringInterval = window.setInterval(pulse, 1750);
  }

  public phoneRingStop(): void {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
  }

  public signalStatic(): void {
    if (!this.canPlay('signal_static', 200)) return;
    this.playNoise(0.32, 1800, 0.9, 0.18, 'bandpass');
  }

  public hitPunch(): void {
    if (!this.canPlay('hit_punch', 55)) return;
    this.playNoise(0.11, 420, 0.9, 0.28, 'lowpass');
    this.playTone(155, 45, 0.12, 0.26, 'triangle');
  }

  public heavyPunch(): void {
    if (!this.canPlay('heavy_punch', 75)) return;
    this.playNoise(0.18, 280, 0.65, 0.36, 'lowpass');
    this.playTone(125, 32, 0.18, 0.34, 'sawtooth');
  }

  public blockHit(): void {
    if (!this.canPlay('block_hit', 65)) return;
    this.playTone(340, 160, 0.09, 0.2, 'square');
    this.playNoise(0.06, 1200, 1.4, 0.14);
  }

  public tireScreech(): void {
    if (!this.canPlay('tire_screech', 180)) return;
    this.playNoise(0.24, 2100, 2.2, 0.08, 'bandpass');
  }

  public hackClick(): void {
    if (!this.canPlay('hack_click', 45)) return;
    this.playTone(960, 1280, 0.05, 0.09, 'sine');
  }

  public hackSuccess(): void {
    if (!this.canPlay('hack_success', 200)) return;
    this.playTone(520, 780, 0.12, 0.12, 'triangle');
    window.setTimeout(() => this.playTone(780, 1040, 0.18, 0.14, 'triangle'), 130);
  }

  public uiClick(): void {
    if (!this.canPlay('ui_click', 40)) return;
    this.playTone(680, 520, 0.04, 0.06, 'triangle');
  }

  public missileWhistle(): void {
    if (!this.canPlay('missile_whistle', 250)) return;
    this.playTone(1180, 220, 0.78, 0.12, 'sine');
    this.playNoise(0.65, 1400, 1.4, 0.08, 'bandpass');
  }

  public distantArtillery(): void {
    if (!this.canPlay('artillery', 350)) return;
    this.playNoise(1.25, 140, 0.4, 0.36, 'lowpass');
    this.playTone(68, 24, 0.95, 0.26, 'sine');
  }

  public woundedBreathing(): void {
    if (!this.canPlay('wounded_breath', 1600)) return;
    // Soft low-filtered inhale/exhale cycle synced to Seyron's wounded breathing animation
    this.playNoise(0.55, 420, 0.9, 0.075, 'bandpass');
    window.setTimeout(() => this.playNoise(0.75, 290, 0.85, 0.06, 'bandpass'), 620);
  }

  public clothRustle(): void {
    if (!this.canPlay('cloth_rustle', 240)) return;
    this.playNoise(0.22, 620, 0.65, 0.08, 'bandpass');
  }

  public weaponRack(): void {
    if (!this.canPlay('weapon_rack', 160)) return;
    this.playTone(940, 420, 0.055, 0.13, 'square');
    window.setTimeout(() => this.playNoise(0.08, 2200, 1.4, 0.12), 70);
    window.setTimeout(() => this.playTone(540, 280, 0.07, 0.11, 'square'), 140);
  }

  public heartbeat(): void {
    if (!this.canPlay('heartbeat', 350)) return;
    this.playTone(72, 34, 0.16, 0.22, 'sine');
    window.setTimeout(() => this.playTone(60, 30, 0.14, 0.16, 'sine'), 190);
  }

  // =========================================================================
  // CINEMATIC TITLE REVEAL AUDIO (Mechanical bass, shards, laser scan, slam)
  // =========================================================================
  public titleBassDrone(): void {
    if (!this.canPlay('title_drone', 2500)) return;
    this.playTone(48, 32, 2.2, 0.26, 'sawtooth');
    this.playTone(72, 46, 1.9, 0.18, 'triangle');
    this.playNoise(1.6, 110, 0.6, 0.16, 'lowpass');
  }

  public titleShardSweep(): void {
    if (!this.canPlay('title_shard', 260)) return;
    this.playNoise(0.45, 2400, 1.6, 0.11, 'bandpass');
    this.playTone(980, 260, 0.32, 0.08, 'sawtooth');
  }

  public titleLaserScan(): void {
    if (!this.canPlay('title_scan', 450)) return;
    this.playTone(180, 620, 0.52, 0.1, 'sawtooth');
    this.playNoise(0.48, 1650, 2.1, 0.09, 'bandpass');
  }

  public titleLetterSlam(index = 0): void {
    if (!this.canPlay(`title_slam_${index}`, 90)) return;
    const base = 98 + (index % 3) * 14;
    this.playNoise(0.11, 340 + index * 90, 0.9, 0.24, 'lowpass');
    this.playTone(base, 36, 0.18, 0.28, 'triangle');
    this.playTone(1480 + index * 110, 420, 0.075, 0.09, 'square');
  }

  public titleSparkBurst(): void {
    if (!this.canPlay('title_spark', 180)) return;
    this.playNoise(0.18, 3400, 2.4, 0.1, 'highpass');
    this.playTone(2150, 680, 0.09, 0.055, 'sawtooth');
  }

  public titleGlitchHit(): void {
    if (!this.canPlay('title_glitch', 140)) return;
    this.playTone(140, 880, 0.045, 0.12, 'square');
    this.playNoise(0.06, 2900, 3.0, 0.12, 'bandpass');
  }

  public titleSubReveal(): void {
    if (!this.canPlay('title_sub', 800)) return;
    this.playTone(110, 55, 0.85, 0.2, 'triangle');
    this.playNoise(0.55, 680, 0.9, 0.11, 'bandpass');
  }

  // =========================================================================
  // PARKOUR, STREET-FIGHT COMBAT & ENVIRONMENT FOLEY
  // =========================================================================
  public parkourVault(heavy = false): void {
    if (!this.canPlay('parkour_vault', 180)) return;
    this.playNoise(0.12, heavy ? 520 : 880, 0.9, heavy ? 0.16 : 0.11, 'bandpass');
    this.playTone(heavy ? 120 : 195, heavy ? 58 : 110, 0.09, heavy ? 0.14 : 0.08, 'sine');
  }

  public parkourClimb(): void {
    if (!this.canPlay('parkour_climb', 220)) return;
    this.playNoise(0.16, 460, 0.8, 0.12, 'bandpass');
    this.playTone(135, 210, 0.1, 0.08, 'triangle');
  }

  public parkourRoll(): void {
    if (!this.canPlay('parkour_roll', 240)) return;
    this.playNoise(0.24, 240, 0.7, 0.18, 'lowpass');
    this.playTone(118, 48, 0.18, 0.16, 'sine');
  }

  public slideScrape(): void {
    if (!this.canPlay('slide_scrape', 260)) return;
    this.playNoise(0.28, 1280, 1.3, 0.13, 'bandpass');
    this.playTone(150, 72, 0.16, 0.07, 'sawtooth');
  }

  public parryClang(): void {
    if (!this.canPlay('parry_clang', 120)) return;
    this.playTone(1680, 1240, 0.22, 0.22, 'triangle');
    this.playTone(2320, 1890, 0.18, 0.14, 'sine');
    this.playNoise(0.09, 3200, 2.2, 0.16, 'highpass');
  }

  public guardBreak(): void {
    if (!this.canPlay('guard_break', 180)) return;
    this.playTone(240, 58, 0.28, 0.34, 'sawtooth');
    this.playNoise(0.24, 920, 1.1, 0.3, 'bandpass');
  }

  public whooshLight(): void {
    if (!this.canPlay('whoosh_l', 80)) return;
    this.playNoise(0.09, 1450, 1.2, 0.09, 'bandpass');
  }

  public whooshHeavy(): void {
    if (!this.canPlay('whoosh_h', 120)) return;
    this.playNoise(0.18, 680, 0.85, 0.16, 'bandpass');
    this.playTone(190, 78, 0.14, 0.1, 'sine');
  }

  public glassBreak(): void {
    if (!this.canPlay('glass_break', 120)) return;
    this.playNoise(0.18, 4200, 1.8, 0.16, 'highpass');
    this.playTone(2860, 1120, 0.08, 0.08, 'triangle');
    window.setTimeout(() => this.playTone(3420, 1460, 0.06, 0.06, 'sine'), 45);
  }

  public weaponCheck(): void {
    if (!this.canPlay('weapon_check', 400)) return;
    this.playTone(760, 520, 0.045, 0.08, 'square');
    window.setTimeout(() => this.playNoise(0.06, 2100, 1.8, 0.07), 90);
  }
}

export const audio = new TacticalAudio();
