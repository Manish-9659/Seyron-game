import React, { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audio } from '../game/audio';
import { EraseInsignia } from './EraseInsignia';
import { SeyronTitleCard } from './SeyronTitleCard';

interface EraseLoadingScreenProps {
  onComplete: () => void;
  /** Optional mode when replayed manually from Main Menu. */
  isReplay?: boolean;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  color: string;
  kind: 'shard' | 'spark' | 'ember';
}

const MESSAGES = [
  'SIGNAL LOCK ACQUIRED',
  'DECRYPTING ERASE ARCHIVE',
  'CALIBRATING TACTICAL FEED',
  'SYSTEM READY',
];

/**
 * 8-Stage Cinematic Title Reveal:
 *  1. Black screen + deep low-frequency bass drone
 *  2. Fragments of the ERASE insignia emerge from darkness
 *  3. Metallic shards & sparks sweep across the viewport
 *  4. Red laser scan sweeps across the forged frame
 *  5. Letters of SEYRON slam into place one by one with mechanical impacts
 *  6. Metallic scratches, sparks & controlled glitch
 *  7. THE LAST SAVIOUR emerges underneath
 *  8. Final title holds with alive embers, scan glow & Continue/Skip control
 */
export const EraseLoadingScreen: React.FC<EraseLoadingScreenProps> = ({
  onComplete,
  isReplay = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState<number>(1);
  const [lettersLocked, setLettersLocked] = useState<number>(0);
  const [glitch, setGlitch] = useState(false);
  const [shake, setShake] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const stageRef = useRef(1);
  stageRef.current = stage;

  const doneRef = useRef(false);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    window.setTimeout(onComplete, 420);
  };

  // Particle & shard canvas loop (metallic shards, sparks, drifting embers)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const shards: Shard[] = [];
    const spawnAmbientEmber = () => {
      shards.push({
        x: Math.random() * window.innerWidth,
        y: window.innerHeight + 12,
        vx: (Math.random() - 0.5) * 28,
        vy: -(24 + Math.random() * 52),
        size: 1.5 + Math.random() * 2.5,
        rot: 0,
        vrot: 0,
        alpha: 0.4 + Math.random() * 0.55,
        color: Math.random() > 0.35 ? '#ef4444' : '#f59e0b',
        kind: 'ember',
      });
    };

    let lastShardBurst = 0;
    let rafId = 0;
    let prev = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const st = stageRef.current;

      // Stage 3: metallic shard sweep across screen
      if (st === 3 && now - lastShardBurst > 42) {
        lastShardBurst = now;
        for (let i = 0; i < 4; i++) {
          shards.push({
            x: -30,
            y: h * (0.2 + Math.random() * 0.6),
            vx: 620 + Math.random() * 760,
            vy: (Math.random() - 0.5) * 140,
            size: 6 + Math.random() * 14,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 12,
            alpha: 0.85,
            color: i % 3 === 0 ? '#cbd5e1' : i % 3 === 1 ? '#64748b' : '#f87171',
            kind: 'shard',
          });
        }
      }

      // Stage 5-6: sparks on letter assembly and scratch burst
      if ((st === 5 || st === 6) && Math.random() < (st === 6 ? 0.65 : 0.45)) {
        const cx = w * (0.28 + Math.random() * 0.44);
        const cy = h * (0.38 + Math.random() * 0.2);
        for (let i = 0; i < 3; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 290;
          shards.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            size: 2 + Math.random() * 3,
            rot: ang,
            vrot: 0,
            alpha: 1,
            color: Math.random() > 0.35 ? '#fef08a' : '#ef4444',
            kind: 'spark',
          });
        }
      }

      // Stage 4+: continuous rising embers
      if (st >= 4 && shards.length < 110 && Math.random() < 0.32) {
        spawnAmbientEmber();
      }

      // Subtle atmospheric red light sweep during stage 4
      if (st === 4) {
        const p = ((now % 900) / 900) * 1.4 - 0.2;
        const grad = ctx.createLinearGradient(w * p - 140, 0, w * p + 140, 0);
        grad.addColorStop(0, 'rgba(220,38,38,0)');
        grad.addColorStop(0.5, 'rgba(220,38,38,0.22)');
        grad.addColorStop(1, 'rgba(220,38,38,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Update & draw particles
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;

        if (s.kind === 'spark') {
          s.vy += 420 * dt;
          s.alpha -= dt * 1.9;
        } else if (s.kind === 'shard') {
          s.alpha -= dt * 0.55;
        } else {
          s.vx += Math.sin(now * 0.002 + i) * 10 * dt;
          s.alpha -= dt * 0.14;
        }

        if (s.alpha <= 0.02 || s.x > w + 80 || s.y < -40) {
          shards.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        if (s.kind === 'shard') {
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.moveTo(-s.size, -s.size * 0.24);
          ctx.lineTo(s.size * 1.1, 0);
          ctx.lineTo(-s.size * 0.35, s.size * 0.36);
          ctx.closePath();
          ctx.fill();
        } else if (s.kind === 'spark') {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-s.size * 2.2, 0);
          ctx.lineTo(s.size * 2.2, 0);
          ctx.stroke();
        } else {
          ctx.fillStyle = s.color;
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, 0, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Preload hero background + run 8-stage timeline
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/Rainy_Moonlit_Industrial_Stealth_Mission_b66a176e.png';

    setAudioActive(audio.isReady());
    if (audio.isReady()) {
      audio.titleBassDrone();
    }

    const timers: number[] = [];
    const pulseShake = () => {
      setShake(true);
      timers.push(window.setTimeout(() => setShake(false), 110));
    };

    // Stage 1 -> 2 (ERASE fragments emerge)
    timers.push(
      window.setTimeout(() => {
        setStage(2);
      }, 480)
    );

    // Stage 3 (metallic shards sweep)
    timers.push(
      window.setTimeout(() => {
        setStage(3);
        audio.titleShardSweep();
      }, 1150)
    );

    // Stage 4 (red laser scan sweep)
    timers.push(
      window.setTimeout(() => {
        setStage(4);
        audio.titleLaserScan();
      }, 1780)
    );

    // Stage 5 (S-E-Y-R-O-N assemble sequentially with impacts)
    timers.push(
      window.setTimeout(() => {
        setStage(5);
      }, 2480)
    );
    for (let i = 0; i < 6; i++) {
      timers.push(
        window.setTimeout(() => {
          setLettersLocked(i + 1);
          audio.titleLetterSlam(i);
          if (i === 0 || i === 3 || i === 5) pulseShake();
        }, 2560 + i * 165)
      );
    }

    // Stage 6 (metallic scratches, sparks & controlled glitch)
    timers.push(
      window.setTimeout(() => {
        setStage(6);
        setGlitch(true);
        audio.titleSparkBurst();
        audio.titleGlitchHit();
        timers.push(window.setTimeout(() => setGlitch(false), 260));
      }, 3720)
    );

    // Stage 7 (THE LAST SAVIOUR emerges underneath)
    timers.push(
      window.setTimeout(() => {
        setStage(7);
        audio.titleSubReveal();
      }, 4220)
    );

    // Stage 8 (Final alive title hold)
    timers.push(
      window.setTimeout(() => {
        setStage(8);
        setProgress(100);
      }, 4950)
    );

    // Auto-advance gracefully after hold when booting
    if (!isReplay) {
      timers.push(
        window.setTimeout(() => {
          finish();
        }, 6200)
      );
    }

    // Smooth preload progress synced with reveal stages
    const startMs = performance.now();
    const progInterval = window.setInterval(() => {
      const elapsed = performance.now() - startMs;
      const pct = Math.min(100, Math.round((elapsed / 4900) * 100));
      setProgress((p) => (p >= 100 ? 100 : pct));
      if (elapsed >= 4950) window.clearInterval(progInterval);
    }, 80);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(progInterval);
    };
  }, [isReplay]);

  const unlockAudioNow = () => {
    audio.unlock();
    setAudioActive(true);
    audio.titleBassDrone();
  };

  const msgIndex = progress < 28 ? 0 : progress < 58 ? 1 : progress < 94 ? 2 : 3;

  return (
    <div
      onClick={() => {
        if (!audioActive) unlockAudioNow();
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030508] overflow-hidden transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${shake ? 'animate-title-shake' : ''}`}
    >
      {/* Subtle atmospheric dark steel vignette backdrop */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          opacity: stage >= 4 ? 0.55 : 0.12,
          background:
            'radial-gradient(circle at 50% 48%, rgba(127,29,29,0.22) 0%, rgba(15,23,42,0.45) 42%, #020306 88%)',
        }}
      />

      {/* Canvas layer for sweeping metal shards, sparks & embers */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Central impact flash when final letter locks or Stage 6 scratches hit */}
      <div
        className={`absolute inset-0 bg-red-600/18 pointer-events-none transition-opacity duration-150 ${
          glitch ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Subtle horizontal scanline texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.07]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.6) 2px, rgba(255,255,255,0.6) 3px)',
        }}
      />

      {/* Stage 1: pure black + pulsing crimson core */}
      {stage === 1 && (
        <div className="relative z-10 w-3 h-3 rounded-full bg-red-600 shadow-[0_0_28px_10px_rgba(220,38,38,0.85)] animate-erase-core" />
      )}

      {/* Stage 2–4: ERASE insignia emerging from darkness with scan sweep */}
      {stage >= 2 && stage <= 4 && (
        <div className="relative z-10 flex flex-col items-center px-6">
          <div className="relative p-4 overflow-hidden">
            <EraseInsignia
              size={stage >= 3 ? 188 : 156}
              animated
              glowIntensity={stage === 4 ? 'high' : 'medium'}
            />
            {stage === 4 && (
              <div className="absolute inset-x-0 top-0 h-1 bg-red-500 shadow-[0_0_18px_4px_rgba(239,68,68,0.9)] animate-erase-scan pointer-events-none" />
            )}
          </div>
          <p
            className="font-mono-num text-[11px] sm:text-xs tracking-[0.42em] text-slate-300 mt-3 uppercase"
            style={{ opacity: stage >= 3 ? 0.9 : 0.45, transition: 'opacity 400ms ease' }}
          >
            ERASE · CLASSIFIED INITIATIVE
          </p>
        </div>
      )}

      {/* Stage 5–8: Forged Metallic SEYRON Wordmark + THE LAST SAVIOUR */}
      {stage >= 5 && (
        <div className="relative z-10 flex flex-col items-center px-6">
          {/* Ghosted ERASE crest watermark behind forged steel title */}
          <div
            className="absolute -top-14 sm:-top-20 pointer-events-none transition-opacity duration-700"
            style={{ opacity: stage >= 7 ? 0.14 : 0.28 }}
          >
            <EraseInsignia size={260} glowIntensity="low" />
          </div>

          <SeyronTitleCard
            stage={stage}
            lettersLocked={lettersLocked}
            glitch={glitch}
            variant="hero"
          />

          {/* Compact progress/status bar during load or Continue button on replay hold */}
          <div className="mt-10 h-12 flex flex-col items-center justify-center">
            {isReplay && stage >= 8 ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  audio.uiClick();
                  finish();
                }}
                className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-display text-sm font-bold tracking-[0.26em] border border-red-400/60 transition-colors cursor-pointer"
              >
                RETURN TO MENU
              </button>
            ) : (
              <div className="w-60 sm:w-72">
                <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400 mb-1.5 tracking-[0.18em]">
                  <span className={msgIndex === 3 ? 'text-red-400 font-semibold' : 'text-slate-300'}>
                    {MESSAGES[msgIndex]}
                  </span>
                  <span className="text-slate-200">{progress}%</span>
                </div>
                <div className="h-[3px] w-full bg-slate-900 border border-slate-700/70 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-900 via-red-600 to-slate-200 transition-[width] duration-100"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quiet bottom-left sound unlock prompt when browser blocks autoplay */}
      {!audioActive && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            unlockAudioNow();
          }}
          className="fixed bottom-7 left-7 z-20 inline-flex items-center gap-2 px-3 py-1.5 text-[11px] font-mono-num tracking-wider text-slate-300 border border-slate-700/80 bg-slate-950/75 hover:border-red-500 hover:text-white transition-colors cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5 text-red-400" />
          TAP FOR AUDIO
        </button>
      )}

      {/* Skip control */}
      {stage >= 2 && !exiting && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
          className="fixed bottom-7 right-7 z-20 px-4 py-2 text-xs font-medium tracking-[0.18em] uppercase text-slate-300 border border-slate-700/80 bg-slate-950/75 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isReplay ? 'Close' : 'Skip Title'}
        </button>
      )}
    </div>
  );
};
