import React, { useEffect, useState } from 'react';
import { Maximize, Pause, Play, RotateCcw, Settings, Volume2, X } from 'lucide-react';
import { audio } from '../game/audio';
import { ENV_IMAGE_URLS } from '../game/environments';
import { Difficulty, GameSettings } from '../game/types';
import { voiceManager } from '../game/voice';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onRestart,
  onSettings,
  onMainMenu,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
    <div className="w-full max-w-xs bg-[#090d14] border border-slate-700 p-6 shadow-2xl">
      <div className="flex items-center gap-2 text-amber-400 mb-4">
        <Pause className="w-4 h-4" />
        <h2 className="font-display text-2xl font-bold tracking-wider text-slate-100">PAUSED</h2>
      </div>
      <div className="flex flex-col gap-2">
        <button onClick={onResume} className="inline-flex items-center justify-between px-4 py-2.5 bg-red-700 hover:bg-red-600 text-white text-sm font-medium cursor-pointer">
          <span>Resume</span>
          <Play className="w-4 h-4" />
        </button>
        <button onClick={onRestart} className="inline-flex items-center justify-between px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium cursor-pointer">
          <span>Restart Checkpoint</span>
          <RotateCcw className="w-4 h-4" />
        </button>
        <button onClick={onSettings} className="inline-flex items-center justify-between px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium cursor-pointer">
          <span>Settings</span>
          <Settings className="w-4 h-4" />
        </button>
        <button onClick={onMainMenu} className="px-4 py-2.5 text-left text-sm text-slate-400 hover:text-white border border-slate-800 hover:bg-slate-900 cursor-pointer">
          Return to Main Menu
        </button>
      </div>
    </div>
  </div>
);

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onChange, onClose }) => {
  const [voiceInfo, setVoiceInfo] = useState(() => voiceManager.getVoiceSystemStatus());
  const [sfxInfo, setSfxInfo] = useState(() => audio.getAudioManifestStatus());

  useEffect(() => {
    let active = true;
    void voiceManager.loadIndex().then(() => {
      if (active) setVoiceInfo(voiceManager.getVoiceSystemStatus());
    });
    void audio.preloadAllBuffers().then(() => {
      if (active) setSfxInfo(audio.getAudioManifestStatus());
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md bg-[#090d14] border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-slate-300" />
            <h2 className="font-display text-2xl font-bold tracking-wider text-slate-100">Settings</h2>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-300">Difficulty</span>
            <div className="flex gap-1">
              {(['normal', 'hard', 'elite'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onChange({ ...settings, difficulty: d })}
                  className={`px-3 py-1 text-xs uppercase border cursor-pointer ${
                    settings.difficulty === d
                      ? d === 'elite'
                        ? 'bg-red-700 text-white border-red-400 font-semibold'
                        : 'bg-slate-200 text-slate-950 border-white font-semibold'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Music &amp; Ambience</span>
              <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={settings.musicVolume} onChange={(e) => onChange({ ...settings, musicVolume: Number(e.target.value) })} className="w-full accent-red-500 cursor-pointer" />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Sound Effects</span>
              <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={settings.sfxVolume} onChange={(e) => onChange({ ...settings, sfxVolume: Number(e.target.value) })} className="w-full accent-red-500 cursor-pointer" />
            <p className="text-[11px] text-slate-500 mt-1">
              {sfxInfo.loaded} / {sfxInfo.total} SFX recordings decoded
              {sfxInfo.failed > 0 ? ` · ${sfxInfo.failed} failed (synth fallback)` : ''}
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Character Voice</span>
              <span className="font-mono-num">{Math.round(settings.voiceVolume * 100)}%</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={settings.voiceVolume} onChange={(e) => onChange({ ...settings, voiceVolume: Number(e.target.value) })} className="w-full accent-amber-500 cursor-pointer" />
            <p className="text-[11px] text-slate-500 mt-1">
              {voiceInfo.available} / {voiceInfo.total} voice recordings loaded · {voiceInfo.available === voiceInfo.total ? 'full voice active' : 'subtitles active for missing lines'}
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-300">Visual Quality</span>
            <div className="flex gap-1">
              {(['low', 'medium', 'high'] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => onChange({ ...settings, quality: q })}
                  className={`px-3 py-1 text-xs uppercase border cursor-pointer ${
                    settings.quality === q ? 'bg-slate-200 text-slate-950 border-white font-semibold' : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-300">Mobile Touch Controls</span>
            <div className="flex gap-1">
              {(['auto', 'always', 'off'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => onChange({ ...settings, showTouchControls: t })}
                  className={`px-2.5 py-1 text-xs uppercase border cursor-pointer ${
                    settings.showTouchControls === t ? 'bg-slate-200 text-slate-950 border-white font-semibold' : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button onClick={toggleFullscreen} className="w-full inline-flex items-center justify-center gap-2 mt-3 px-4 py-2 border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200 cursor-pointer">
            <Maximize className="w-3.5 h-3.5" />
            Toggle Fullscreen
          </button>
        </div>
      </div>
    </div>
  );
};

export const CreditsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
    <div className="w-full max-w-md bg-[#090d14] border border-slate-700 p-6 text-center shadow-2xl">
      <h2 className="font-display text-3xl font-bold tracking-wider text-slate-100">SEYRON: THE LAST SAVIOUR</h2>
      <p className="text-xs text-red-400 tracking-[0.2em] mt-1">AS DESTRUCTION ROSE, A SAVIOUR WAS BORN.</p>
      <div className="mt-6 space-y-2 text-xs text-slate-300">
        <p>Original Story, Characters &amp; World · SEYRON</p>
        <p>2D Side-Scrolling Engine · HTML5 Canvas &amp; React</p>
        <p>Sampled Web Audio SFX Engine · Spatial Pan &amp; Attenuation</p>
      </div>
      <button onClick={onClose} className="mt-6 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer">
        Close
      </button>
    </div>
  </div>
);

export interface CutsceneSlide {
  speaker?: string;
  title?: string;
  text: string;
  emphasis?: string;
}

interface CinematicOverlayProps {
  kicker?: string;
  slides: CutsceneSlide[];
  backgroundVariant?: 'battlefield' | 'temple' | 'rooftop' | 'dark' | 'prison';
  finishLabel?: string;
  onFinish: () => void;
}

export const CinematicOverlay: React.FC<CinematicOverlayProps> = ({
  kicker,
  slides,
  backgroundVariant = 'dark',
  finishLabel = 'Continue',
  onFinish,
}) => {
  const [idx, setIdx] = useState(0);
  const [ready, setReady] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'loading' | 'playing' | 'unavailable' | 'none'>('none');
  const slide = slides[idx];

  // Preload all dialogue audio IDs in this cutscene sequence once
  useEffect(() => {
    void voiceManager.loadIndex().then(() => {
      slides.forEach((s) => {
        if (s.speaker && s.text) {
          void voiceManager.preload(s.speaker, s.text);
        }
      });
    });
  }, [slides]);

  useEffect(() => {
    let cancelled = false;

    if (!slide?.text) {
      setReady(true);
      setVoiceStatus('none');
      return;
    }
    if (!slide.speaker) {
      setReady(true);
      setVoiceStatus('none');
      return;
    }

    setReady(false);
    setVoiceStatus('loading');

    void voiceManager.speak(slide.speaker, slide.text, {
      onStart: () => {
        if (!cancelled) {
          setVoiceStatus('playing');
          setReady(true);
        }
      },
      onEnd: () => {
        if (!cancelled) setVoiceStatus('none');
      },
      onUnavailable: () => {
        if (!cancelled) {
          setVoiceStatus('unavailable');
          setReady(true);
        }
      },
    });

    return () => {
      cancelled = true;
      voiceManager.stop();
    };
  }, [idx, slide]);

  const bgImage =
    backgroundVariant === 'battlefield'
      ? ENV_IMAGE_URLS.battlefield
      : backgroundVariant === 'temple'
        ? ENV_IMAGE_URLS.temple
        : backgroundVariant === 'prison'
          ? ENV_IMAGE_URLS.prison
          : backgroundVariant === 'rooftop'
            ? ENV_IMAGE_URLS.highway
            : null;

  const isSeyronSpeaking = slide?.speaker?.toUpperCase() === 'SEYRON';

  const handleNext = () => {
    if (!ready) return;
    voiceManager.stop();
    if (idx + 1 >= slides.length) onFinish();
    else setIdx(idx + 1);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-between overflow-hidden bg-[#05070b]">
      {bgImage && (
        <img
          src={bgImage}
          alt={kicker || 'Cutscene backdrop'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-60 scale-[1.03]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/32 to-black/72" />

      <div className="relative z-10 flex items-center justify-between px-6 sm:px-10 pt-5 text-xs tracking-[0.26em] text-slate-300">
        <span>{kicker || ''}</span>
        <button
          onClick={() => {
            voiceManager.stop();
            onFinish();
          }}
          className="px-3 py-1 border border-slate-700 bg-black/50 text-xs tracking-wider text-slate-300 hover:text-white cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Center hero title/emphasis & animated story silhouette vignettes */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
        {slide.text.toLowerCase().includes('deiva runs') && (
          <svg
            viewBox="0 0 360 150"
            className="w-64 sm:w-80 h-auto mb-2 drop-shadow-[0_0_24px_rgba(251,191,36,0.35)]"
            aria-label="Deiva running to Seyron"
          >
            <defs>
              <radialGradient id="reunion-glow" cx="50%" cy="55%" r="50%">
                <stop offset="0%" stopColor="rgba(251,191,36,0.45)" />
                <stop offset="100%" stopColor="rgba(251,191,36,0)" />
              </radialGradient>
            </defs>
            <ellipse cx="180" cy="88" rx="140" ry="52" fill="url(#reunion-glow)" />
            <rect x="40" y="132" width="280" height="2" fill="rgba(251,191,36,0.32)" />
            {/* Kneeling Seyron silhouette opening arms */}
            <g fill="#0c0f15" stroke="rgba(253,224,148,0.45)" strokeWidth="1.2">
              <circle cx="156" cy="64" r="10" />
              <path d="M144 76 L172 78 L178 108 L164 132 L144 132 L138 104 Z" />
              <path d="M166 84 L190 92 L188 99 L164 94 Z" />
            </g>
            {/* Child Deiva running smoothly toward her father */}
            <g fill="#12161e" stroke="rgba(253,224,148,0.55)" strokeWidth="1">
              <animateTransform
                attributeName="transform"
                type="translate"
                from="68 0"
                to="0 0"
                dur="1.8s"
                fill="freeze"
              />
              <circle cx="196" cy="88" r="7.2" />
              <path d="M190 96 L202 96 L204 118 L196 132 L188 132 L186 116 Z" />
              <path d="M191 100 L176 94 L177 99 L190 106 Z" />
            </g>
          </svg>
        )}

        {slide.text.toLowerCase().includes('proud of it, seyron') && (
          <svg
            viewBox="0 0 320 120"
            className="w-56 sm:w-64 h-auto mb-2 opacity-80"
            aria-label="Brotherhood soldiers"
          >
            <rect x="30" y="108" width="260" height="2" fill="rgba(148,163,184,0.3)" />
            {[110, 160, 210].map((cx, i) => (
              <g key={cx} fill="#111827" stroke="rgba(148,163,184,0.35)" strokeWidth="1">
                <circle cx={cx} cy={44 + (i === 1 ? -4 : 0)} r="8.5" />
                <path d={`M${cx - 10} 54 L${cx + 10} 54 L${cx + 12} 84 L${cx + 8} 108 L${cx - 8} 108 L${cx - 12} 84 Z`} />
              </g>
            ))}
          </svg>
        )}

        {slide.title && (
          <h2 className="font-display text-5xl sm:text-7xl font-bold tracking-[0.14em] text-slate-100 drop-shadow-2xl">
            {slide.title}
          </h2>
        )}
        {slide.emphasis && ready && (
          <p className="font-display text-3xl sm:text-5xl font-bold tracking-[0.18em] text-red-500 mt-4">
            {slide.emphasis}
          </p>
        )}
      </div>

      {/* Compact bottom subtitle bar */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 px-6 sm:px-10 pb-6">
        <span className="text-xs font-mono-num text-slate-400 shrink-0">
          {idx + 1} / {slides.length}
        </span>

        <div className="w-full max-w-2xl bg-black/84 border border-slate-700/85 px-4 py-2.5 shadow-2xl min-h-[66px] flex items-center gap-3">
          {isSeyronSpeaking && (
            <img
              src="/assets/characters/seyron/portrait_closeup.jpg"
              alt="Seyron"
              className="w-12 h-12 object-cover border border-slate-600/80 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            {slide.speaker && (
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="font-display text-xs font-bold tracking-[0.2em] text-amber-400">
                  {slide.speaker}
                </span>
                {voiceStatus === 'unavailable' && (
                  <span className="text-[10px] text-slate-400">No voice recording · captions</span>
                )}
                {voiceStatus === 'playing' && (
                  <span className="text-[10px] text-emerald-400">Audio active</span>
                )}
              </div>
            )}
            <p className="text-sm sm:text-[15px] text-slate-100 leading-snug">
              {ready ? slide.text : <span className="text-xs text-slate-400">Loading dialogue…</span>}
            </p>
          </div>
        </div>

        <button
          onClick={handleNext}
          disabled={!ready}
          className="px-6 py-2.5 bg-slate-100 hover:bg-white disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 text-xs font-bold tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {idx + 1 >= slides.length ? finishLabel : 'Next'}
        </button>
      </div>
    </div>
  );
};
