/**
 * Local Pre-Recorded 5-Character Voice Audio Manager.
 *
 * Uses `/assets/audio/dialogue/index.json` as the single source of truth for which
 * real recorded audio files exist on disk. NEVER repeatedly calls live Gemini TTS
 * during gameplay, NEVER creates fake audio, and NEVER stalls the UI on an
 * indefinite "Connecting voice..." state.
 *
 * When real recordings are supplied and registered in `index.json`, audio buffers
 * are preloaded and decoded before dialogue playback, played immediately with
 * per-character acoustic EQ profiles, and analysed via Web Audio FFT for viseme lip-sync.
 */

import { DIALOGUE_MANIFEST, getDialogueById, resolveDialogueEntry } from './dialogueManifest';

export type VoiceCharacter =
  | 'SEYRON'
  | 'DEIVA'
  | 'UNKNOWN'
  | 'COMMANDER'
  | 'SOLDIER'
  | 'BROTHERHOOD SOLDIER'
  | 'CAMP SOLDIER'
  | 'S.O.U.R';

export type Viseme = 'REST' | 'M' | 'A' | 'E' | 'O';

export interface MouthState {
  openness: number; // 0..1
  width: number; // 0..1 (narrow 'O' -> wide 'E')
  viseme: Viseme;
  energy: number; // 0..1
  isSpeaking: boolean;
}

export interface SpeakCallbacks {
  onStart?: (durationSec: number) => void;
  onEnd?: () => void;
  onUnavailable?: (reason: string) => void;
}

interface AcousticProfile {
  playbackRate: number;
  filterType: BiquadFilterType;
  filterFreq: number;
  filterGainDb?: number;
  filterQ?: number;
  volumeBoost: number;
}

interface AudioIndexJson {
  files?: Record<string, string>;
}

const ACOUSTIC_PROFILES: Record<string, AcousticProfile> = {
  SEYRON: {
    playbackRate: 0.98,
    filterType: 'lowshelf',
    filterFreq: 190,
    filterGainDb: 3.0,
    volumeBoost: 1.04,
  },
  DEIVA: {
    playbackRate: 1.04,
    filterType: 'highshelf',
    filterFreq: 1900,
    filterGainDb: 2.5,
    volumeBoost: 1.0,
  },
  UNKNOWN: {
    playbackRate: 0.92,
    filterType: 'lowpass',
    filterFreq: 2100,
    filterQ: 0.85,
    volumeBoost: 1.1,
  },
  COMMANDER: {
    playbackRate: 0.96,
    filterType: 'bandpass',
    filterFreq: 980,
    filterQ: 0.65,
    volumeBoost: 1.0,
  },
  SOLDIER: {
    playbackRate: 1.0,
    filterType: 'bandpass',
    filterFreq: 1320,
    filterQ: 0.9,
    volumeBoost: 1.06,
  },
  'BROTHERHOOD SOLDIER': {
    playbackRate: 0.99,
    filterType: 'bandpass',
    filterFreq: 1200,
    filterQ: 0.72,
    volumeBoost: 1.05,
  },
  'CAMP SOLDIER': {
    playbackRate: 1.01,
    filterType: 'bandpass',
    filterFreq: 1420,
    filterQ: 0.95,
    volumeBoost: 1.04,
  },
  'S.O.U.R': {
    playbackRate: 1.02,
    filterType: 'highshelf',
    filterFreq: 2400,
    filterGainDb: 4.0,
    volumeBoost: 1.02,
  },
};

const INDEX_URL = '/assets/audio/dialogue/index.json';

class VoiceManager {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private timeData: Uint8Array<ArrayBuffer> | null = null;

  private indexFiles: Record<string, string> = {};
  private indexLoaded = false;
  private indexPromise: Promise<Record<string, string>> | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private missingIds = new Set<string>();
  private inFlight = new Map<string, Promise<AudioBuffer | null>>();

  private enabled = true;
  private volume = 0.92;
  private activeToken = 0;
  private isPlaying = false;
  private smoothOpenness = 0;
  private smoothWidth = 0.45;
  private lastViseme: Viseme = 'REST';

  public unlock(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.55;
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.value = this.volume;
        this.analyser.connect(this.gainNode);
        this.gainNode.connect(this.ctx.destination);
        this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
        this.timeData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  public getIsSpeaking(): boolean {
    return this.isPlaying;
  }

  public hasIndexLoaded(): boolean {
    return this.indexLoaded;
  }

  public hasRecordingFor(dialogueId: string): boolean {
    return Boolean(this.indexFiles[dialogueId]) && !this.missingIds.has(dialogueId);
  }

  public getVoiceSystemStatus(): {
    loaded: boolean;
    total: number;
    available: number;
    missing: number;
    bySpeaker: Record<string, { available: number; total: number }>;
  } {
    const bySpeaker: Record<string, { available: number; total: number }> = {};
    let available = 0;
    for (const entry of DIALOGUE_MANIFEST) {
      const key = entry.speaker.toUpperCase();
      if (!bySpeaker[key]) bySpeaker[key] = { available: 0, total: 0 };
      bySpeaker[key].total++;
      if (this.hasRecordingFor(entry.id)) {
        available++;
        bySpeaker[key].available++;
      }
    }
    return {
      loaded: this.indexLoaded,
      total: DIALOGUE_MANIFEST.length,
      available,
      missing: DIALOGUE_MANIFEST.length - available,
      bySpeaker,
    };
  }

  public stop(): void {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    this.activeToken++;
    this.isPlaying = false;
    this.smoothOpenness = 0;
    this.lastViseme = 'REST';
    if (this.sourceNode) {
      try {
        this.sourceNode.onended = null;
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch {
        // already stopped
      }
      this.sourceNode = null;
    }
  }

  /**
   * Loads `/assets/audio/dialogue/index.json` once so missing voice recordings
   * fail immediately without issuing repeated 404 or HTTP 429 TTS requests.
   */
  public async loadIndex(): Promise<Record<string, string>> {
    if (this.indexLoaded) return this.indexFiles;
    if (this.indexPromise) return this.indexPromise;

    this.indexPromise = (async () => {
      try {
        const res = await fetch(INDEX_URL, { cache: 'no-cache' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('json')) {
          const data = (await res.json()) as AudioIndexJson;
          if (data && typeof data.files === 'object' && data.files !== null) {
            this.indexFiles = data.files;
          }
        }
      } catch {
        this.indexFiles = {};
      } finally {
        this.indexLoaded = true;
      }
      return this.indexFiles;
    })();

    return this.indexPromise;
  }

  private resolveId(speaker: string, text: string, explicitId?: string): string | null {
    if (explicitId && getDialogueById(explicitId)) return explicitId;
    const matched = resolveDialogueEntry(speaker, text);
    return matched?.id ?? null;
  }

  private async loadAndDecodeById(dialogueId: string): Promise<AudioBuffer | null> {
    if (this.missingIds.has(dialogueId)) return null;
    const cached = this.bufferCache.get(dialogueId);
    if (cached) return cached;

    const existingPromise = this.inFlight.get(dialogueId);
    if (existingPromise) return existingPromise;

    const p = (async () => {
      try {
        const files = await this.loadIndex();
        const url = files[dialogueId];
        if (!url) {
          this.missingIds.add(dialogueId);
          return null;
        }

        const res = await fetch(url);
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          this.missingIds.add(dialogueId);
          return null;
        }

        const arrayBuf = await res.arrayBuffer();
        if (arrayBuf.byteLength < 64) {
          this.missingIds.add(dialogueId);
          return null;
        }

        const ctx = this.unlock();
        if (!ctx) return null;

        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        this.bufferCache.set(dialogueId, decoded);
        return decoded;
      } catch {
        this.missingIds.add(dialogueId);
        return null;
      } finally {
        this.inFlight.delete(dialogueId);
      }
    })();

    this.inFlight.set(dialogueId, p);
    return p;
  }

  public async preload(speaker: string, text: string, explicitId?: string): Promise<void> {
    const id = this.resolveId(speaker, text, explicitId);
    if (!id) return;
    await this.loadAndDecodeById(id);
  }

  public async preloadIds(ids: string[]): Promise<void> {
    await this.loadIndex();
    await Promise.all(ids.map((id) => this.loadAndDecodeById(id)));
  }

  private speakWithBrowser(speaker: string, text: string, token: number, cb: SpeakCallbacks): boolean {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth) {
      this.isPlaying = false;
      cb.onUnavailable?.('Audio unavailable · captions');
      return false;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-IN';
    const tone: Record<string, [number, number]> = {
      SEYRON: [0.75, 0.92], DEIVA: [1.6, 0.95], UNKNOWN: [0.45, 0.82],
      COMMANDER: [0.65, 0.85], SOLDIER: [0.95, 1.05],
    };
    [u.pitch, u.rate] = tone[speaker] || tone.SEYRON;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(guard);
      if (token !== this.activeToken) return;
      this.isPlaying = false;
      cb.onEnd?.();
    };
    // Some browsers never fire "end", so the story must not get stuck.
    const guard = window.setTimeout(finish, Math.max(3500, text.length * 95));
    u.onend = finish;
    u.onerror = finish;
    this.isPlaying = true;
    cb.onStart?.(Math.max(2, text.length * 0.07));
    synth.speak(u);
    return true;
  }

  public async speak(
    speaker: string,
    text: string,
    callbacksOrOnEnd?: SpeakCallbacks | (() => void),
    explicitId?: string
  ): Promise<boolean> {
    const cb: SpeakCallbacks =
      typeof callbacksOrOnEnd === 'function' ? { onEnd: callbacksOrOnEnd } : callbacksOrOnEnd || {};

    if (!this.enabled || !text.trim()) {
      cb.onUnavailable?.('Voice muted');
      return false;
    }

    this.stop();
    const token = this.activeToken;
    const normSpeaker = speaker.toUpperCase().trim();
    const id = this.resolveId(normSpeaker, text.trim(), explicitId);

    if (!id) {
      return this.speakWithBrowser(normSpeaker, text.trim(), token, cb);
    }

    const buffer = await this.loadAndDecodeById(id);
    if (token !== this.activeToken) return false;

    if (!buffer) {
      // No recorded file yet: use the browser's built-in voice.
      return this.speakWithBrowser(normSpeaker, text.trim(), token, cb);
    }

    const ctx = this.unlock();
    if (!ctx || !this.analyser || !this.gainNode) {
      cb.onUnavailable?.('Web Audio unavailable · captions');
      return false;
    }

    try {
      const profile = ACOUSTIC_PROFILES[normSpeaker] || ACOUSTIC_PROFILES.SEYRON;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = profile.playbackRate;

      const filter = ctx.createBiquadFilter();
      filter.type = profile.filterType;
      filter.frequency.value = profile.filterFreq;
      if (profile.filterGainDb !== undefined) filter.gain.value = profile.filterGainDb;
      if (profile.filterQ !== undefined) filter.Q.value = profile.filterQ;

      const boost = ctx.createGain();
      boost.gain.value = profile.volumeBoost;

      src.connect(filter);
      filter.connect(boost);
      boost.connect(this.analyser);

      this.sourceNode = src;
      this.isPlaying = true;

      src.onended = () => {
        if (token === this.activeToken) {
          this.isPlaying = false;
          this.sourceNode = null;
          cb.onEnd?.();
        }
      };

      const durationSec = buffer.duration / profile.playbackRate;
      src.start(0);
      cb.onStart?.(durationSec);
      return true;
    } catch {
      this.isPlaying = false;
      cb.onUnavailable?.('Audio playback blocked · captions');
      return false;
    }
  }

  /**
   * Computes real-time mouth openness, lip width, and viseme classification
   * directly from live FFT spectral bands of the playing voice audio.
   */
  public getMouthState(): MouthState {
    if (!this.isPlaying || !this.analyser || !this.freqData || !this.timeData) {
      this.smoothOpenness += (0 - this.smoothOpenness) * 0.25;
      this.smoothWidth += (0.45 - this.smoothWidth) * 0.2;
      if (this.smoothOpenness < 0.04) this.lastViseme = 'REST';
      return {
        openness: this.smoothOpenness,
        width: this.smoothWidth,
        viseme: this.lastViseme,
        energy: 0,
        isSpeaking: false,
      };
    }

    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    let sumSq = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const v = (this.timeData[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this.timeData.length);
    const energy = Math.min(1, rms * 4.4);

    let lowMid = 0;
    let mid = 0;
    let highMid = 0;
    for (let i = 1; i <= 4; i++) lowMid += this.freqData[i];
    for (let i = 5; i <= 10; i++) mid += this.freqData[i];
    for (let i = 11; i <= 22; i++) highMid += this.freqData[i];
    lowMid /= 4 * 255;
    mid /= 6 * 255;
    highMid /= 12 * 255;

    let targetOpen = 0;
    let targetWidth = 0.45;
    let viseme: Viseme = 'REST';

    if (energy < 0.055) {
      targetOpen = 0.02;
      targetWidth = 0.45;
      viseme = 'REST';
    } else if (energy < 0.14) {
      targetOpen = 0.12;
      targetWidth = 0.4;
      viseme = 'M';
    } else if (mid >= lowMid * 0.92 && mid >= highMid * 1.1) {
      targetOpen = Math.min(1, energy * 1.15);
      targetWidth = 0.56;
      viseme = 'A';
    } else if (highMid > lowMid * 0.8) {
      targetOpen = Math.min(0.62, energy * 0.72);
      targetWidth = 0.84;
      viseme = 'E';
    } else {
      targetOpen = Math.min(0.78, energy * 0.85);
      targetWidth = 0.24;
      viseme = 'O';
    }

    this.smoothOpenness += (targetOpen - this.smoothOpenness) * 0.42;
    this.smoothWidth += (targetWidth - this.smoothWidth) * 0.3;
    this.lastViseme = viseme;

    return {
      openness: this.smoothOpenness,
      width: this.smoothWidth,
      viseme,
      energy,
      isSpeaking: true,
    };
  }
}

export const voiceManager = new VoiceManager();
