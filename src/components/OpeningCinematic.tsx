import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { audio } from '../game/audio';
import { getEnvImage } from '../game/environments';
import {
  EXPLOSION_FRAMES,
  getSprite,
  preloadAllSprites,
  PROP_URLS,
  SEYRON_CINEMATIC_URLS,
} from '../game/sprites';
import { voiceManager } from '../game/voice';

interface OpeningCinematicProps {
  onComplete: () => void;
}

interface SmokePuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  dark: boolean;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface Missile {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
  exploded: boolean;
}

interface Blast {
  x: number;
  y: number;
  t: number;
  maxT: number;
  scale: number;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  life: number;
}

interface DialogueLine {
  id: string;
  speaker: 'SEYRON';
  text: string;
}

const OPENING_LINES: DialogueLine[] = [
  {
    id: 'M01_OPEN_01',
    speaker: 'SEYRON',
    text: 'My shoulder… my leg… I can’t feel them. ERASE took everything.',
  },
  {
    id: 'M01_OPEN_02',
    speaker: 'SEYRON',
    text: 'Deiva… I promised you I would come home… no matter what.',
  },
  {
    id: 'M01_OPEN_03',
    speaker: 'SEYRON',
    text: 'I can’t die. Not today.',
  },
];

type ShotId =
  | 'shot1_wide'
  | 'shot2_wounded'
  | 'shot3_erase'
  | 'shot4_closeup'
  | 'shot5_standup'
  | 'shot6_transition';

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function drawGroundedPose(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  footY: number,
  targetH: number,
  alpha = 1,
  scaleX = 1,
  scaleY = 1,
  rotation = 0,
  biasX = 0.5
) {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dh = targetH * scaleY;
  const dw = targetH * aspect * scaleX;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, footY);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.drawImage(img, -dw * biasX, -dh, dw, dh);
  ctx.restore();
}

function drawGroundRifle(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#0c1118';
  ctx.fillRect(-44, -6, 88, 10);
  ctx.fillStyle = '#243040';
  ctx.fillRect(-18, -11, 28, 6);
  ctx.fillRect(6, 2, 10, 18); // magazine
  ctx.fillRect(42, -3, 28, 4.5); // barrel
  ctx.fillRect(-58, -5, 16, 12); // stock
  ctx.restore();
}

/**
 * Draws the matching illustrated close-up portrait of Seyron (exact same artist/style
 * as his gameplay sprite), with breathing shoulders, warm firelight rim pulse, rain sheen,
 * periodic eye blink shadows, and subtle mouth articulation ONLY when real audio plays.
 */
function drawIllustratedCloseUp(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  shotT: number,
  flash: number,
  mouthOpen: number,
  isSpeaking: boolean
) {
  const portrait = getSprite(SEYRON_CINEMATIC_URLS.portrait);
  if (!portrait) return;

  const zoom = 1.0 + Math.min(0.08, shotT * 0.013);
  const breathY = Math.sin(t * 2.15) * 4.5;
  const breathScale = 1 + Math.sin(t * 2.15) * 0.008;
  const size = Math.min(w, h) * 0.96 * zoom;
  const px = (w - size) / 2;
  const py = h * 0.05 + breathY;

  ctx.save();
  // Dark vignette plate behind portrait so it blends seamlessly with the war ruins
  ctx.fillStyle = '#060a12';
  ctx.fillRect(0, 0, w, h);

  // Soft pulsing orange battlefield glow from right side behind him
  const firePulse = 0.24 + Math.sin(t * 8.5) * 0.06 + flash * 0.45;
  const sideGlow = ctx.createRadialGradient(w * 0.72, h * 0.45, 30, w * 0.72, h * 0.45, w * 0.58);
  sideGlow.addColorStop(0, `rgba(255, 120, 38, ${firePulse})`);
  sideGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sideGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle head tilt as he reflects on his promise
  const lookShiftX = Math.sin(shotT * 0.55) * 6;
  ctx.translate(w / 2 + lookShiftX, h / 2);
  ctx.scale(breathScale, breathScale);
  ctx.rotate(Math.sin(t * 0.9) * 0.008);
  ctx.translate(-w / 2, -h / 2);

  // Draw portrait with feathered circular/portrait edges
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.5, size * 0.5, size * 0.56, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(portrait, px, py, size, size);

  // Sweeping firelight rim reflection across right cheek/shoulder + diagonal warm wash
  const sweepX = px + size * (0.48 + Math.sin(shotT * 0.85) * 0.12);
  const rimGrad = ctx.createLinearGradient(sweepX, 0, px + size * 0.94, 0);
  rimGrad.addColorStop(0, 'rgba(255, 140, 50, 0)');
  rimGrad.addColorStop(1, `rgba(255, 148, 56, ${0.18 + flash * 0.36 + Math.sin(t * 10.5) * 0.05})`);
  ctx.fillStyle = rimGrad;
  ctx.fillRect(px, py, size, size);

  // Subtle cool moonlit left fill so portrait sits inside stormy night lighting
  const moonFill = ctx.createLinearGradient(px, 0, px + size * 0.45, 0);
  moonFill.addColorStop(0, `rgba(110, 155, 220, ${0.14 + Math.sin(shotT * 0.6) * 0.03})`);
  moonFill.addColorStop(1, 'rgba(110, 155, 220, 0)');
  ctx.fillStyle = moonFill;
  ctx.fillRect(px, py, size, size);

  // Faint diagonal rain glints passing across face & jacket
  ctx.strokeStyle = 'rgba(210, 228, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const rx = px + ((i * 89 + shotT * 90) % size);
    const ry = py + ((i * 131 + shotT * 420) % size);
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 18);
  }
  ctx.stroke();

  // Subtle natural eye blink every ~3.4s aligned to the painted portrait's eye positions
  const blinkPhase = shotT % 3.4;
  if (blinkPhase > 3.22 && blinkPhase < 3.38) {
    const blinkAmt = Math.sin(((blinkPhase - 3.22) / 0.16) * Math.PI);
    ctx.fillStyle = `rgba(116, 79, 54, ${blinkAmt * 0.92})`;
    // Left eye (viewer left, portrait's right eye)
    ctx.beginPath();
    ctx.ellipse(px + size * 0.56, py + size * 0.422, size * 0.046, size * 0.017 * blinkAmt, -0.05, 0, Math.PI * 2);
    ctx.fill();
    // Right eye (viewer right, portrait's left eye)
    ctx.beginPath();
    ctx.ellipse(px + size * 0.695, py + size * 0.415, size * 0.036, size * 0.016 * blinkAmt, 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth articulation strictly driven by real playing voice FFT energy (closed when silent)
  if (isSpeaking && mouthOpen > 0.05) {
    const openPx = Math.min(1, mouthOpen) * size * 0.022;
    const mx = px + size * 0.652;
    const my = py + size * 0.565;
    ctx.fillStyle = 'rgba(28, 12, 12, 0.9)';
    ctx.beginPath();
    ctx.ellipse(mx, my, size * 0.048, Math.max(2, openPx), -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Edge fade vignette so the portrait blends naturally into the stormy scene
  const fade = ctx.createRadialGradient(w / 2, h * 0.5, size * 0.28, w / 2, h * 0.5, size * 0.58);
  fade.addColorStop(0, 'rgba(6, 10, 18, 0)');
  fade.addColorStop(1, 'rgba(6, 10, 18, 0.92)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

export const OpeningCinematic: React.FC<OpeningCinematicProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [subtitle, setSubtitle] = useState<{ speaker: string; text: string } | null>(null);
  const [shotLabel, setShotLabel] = useState('MISSION 01 · OPENING');
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [muted, setMuted] = useState(false);
  const [barsProgress, setBarsProgress] = useState(1);
  const [waveBars, setWaveBars] = useState([0.15, 0.2, 0.15, 0.2, 0.15]);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    audio.stopAmbience();
    audio.setMuted(false);
    voiceManager.stop();
    onComplete();
  };

  useEffect(() => {
    completedRef.current = false;
    audio.unlock();
    audio.setMuted(false);
    audio.setMissionAmbience('battlefield');
    void audio.preloadAllBuffers();
    voiceManager.unlock();
    void getEnvImage('battlefield');
    preloadAllSprites();
    void voiceManager.preloadIds(OPENING_LINES.map((l) => l.id));

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const smokes: SmokePuff[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * 1600,
      y: Math.random() * 820,
      r: 80 + Math.random() * 150,
      vx: 10 + Math.random() * 20,
      vy: -8 - Math.random() * 14,
      alpha: 0.12 + (i % 5) * 0.04,
      dark: i % 3 !== 0,
    }));
    const embers: Ember[] = Array.from({ length: 58 }, () => ({
      x: Math.random() * 1440,
      y: Math.random() * 850,
      vx: 16 + Math.random() * 28,
      vy: -32 - Math.random() * 68,
      size: 1.5 + Math.random() * 2.5,
      life: Math.random() * 3,
      maxLife: 2 + Math.random() * 3,
    }));
    const missiles: Missile[] = [];
    const blasts: Blast[] = [];
    const debris: Debris[] = [];

    let elapsed = 0;
    let lastTs = performance.now();
    let flash = 0;
    let shake = 0;
    let nextMissileAt = 0.55;
    let triggeredLine0 = false;
    let triggeredLine1 = false;
    let triggeredLine2 = false;
    let line0EndedAt: number | null = null;
    let line1EndedAt: number | null = null;
    let line2EndedAt: number | null = null;
    let lastShot: ShotId = 'shot1_wide';
    let eraseCuePlayed = false;
    let introBedStarted = false;
    let openingBoomPlayed = false;
    let heartPlayed = false;
    let heart2Played = false;
    let breath1Played = false;
    let breath2Played = false;
    let nextDistantGunAt = 1.1;
    let rustlePlayed = false;
    let rackPlayed = false;
    let transitionFadeDone = false;
    let uiTick = 0;
    let rafId = 0;
    const timers: number[] = [];

    const triggerLine = (lineIdx: number, onAfter?: () => void) => {
      const line = OPENING_LINES[lineIdx];
      // Show speaker & subtitle cleanly without indefinite "Connecting voice..."
      void voiceManager.speak(
        line.speaker,
        line.text,
        {
          onStart: () => {
            setSubtitle({ speaker: line.speaker, text: line.text });
            setVoiceActive(true);
            setVoiceUnavailable(false);
          },
          onEnd: () => {
            setVoiceActive(false);
            onAfter?.();
          },
          onUnavailable: () => {
            setVoiceUnavailable(true);
            setVoiceActive(false);
            setSubtitle({ speaker: line.speaker, text: line.text });
            const tid = window.setTimeout(() => onAfter?.(), Math.max(2600, line.text.length * 46));
            timers.push(tid);
          },
        },
        line.id
      );
    };

    const spawnMissile = (w: number, h: number) => {
      const sx = w * (0.08 + Math.random() * 0.54);
      const tx = w * (0.32 + Math.random() * 0.58);
      const ty = h * (0.46 + Math.random() * 0.25);
      missiles.push({
        sx,
        sy: -40,
        tx,
        ty,
        t: 0,
        duration: 0.68 + Math.random() * 0.34,
        exploded: false,
      });
      audio.missileWhistle();
    };

    const spawnBlast = (x: number, y: number, scale = 1) => {
      blasts.push({ x, y, t: 0, maxT: 0.96, scale });
      flash = Math.min(1, flash + 0.5 * scale);
      shake = Math.max(shake, 13 * scale);
      const vw = Math.max(1, window.innerWidth);
      const pan = Math.max(-0.82, Math.min(0.82, ((x / vw) - 0.5) * 1.5));
      // Use debris explosion for close wide-shot strikes, primary boom for heavy distant blasts
      if (scale >= 1) {
        audio.explosionWithDebris(0.82, { distance: 210, maxDistance: 1400, pan });
      } else {
        audio.explosion(0.62, { distance: 520, maxDistance: 1400, pan });
      }
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 280;
        debris.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 120,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 14,
          size: 3 + Math.random() * 6,
          life: 0.8 + Math.random() * 0.8,
        });
      }
    };

    const getShot = (t: number): { shot: ShotId; shotT: number } => {
      if (t < 5.8) return { shot: 'shot1_wide', shotT: t };
      if (t < 11.4) return { shot: 'shot2_wounded', shotT: t - 5.8 };
      if (t < 15.8) return { shot: 'shot3_erase', shotT: t - 11.4 };
      if (t < 21.8) return { shot: 'shot4_closeup', shotT: t - 15.8 };
      if (t < 27.6) return { shot: 'shot5_standup', shotT: t - 21.8 };
      return { shot: 'shot6_transition', shotT: t - 27.6 };
    };

    const SHOT_TITLES: Record<ShotId, string> = {
      shot1_wide: 'SHOT 01 · FALL OF THE NATION',
      shot2_wounded: 'SHOT 02 · SURVIVOR',
      shot3_erase: 'SHOT 03 · ERASE INSIGNIA',
      shot4_closeup: 'SHOT 04 · THE PROMISE',
      shot5_standup: 'SHOT 05 · RISING UP',
      shot6_transition: 'MISSION 01 · DEPLOYING',
    };

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const { shot, shotT } = getShot(elapsed);

      if (shot !== lastShot) {
        lastShot = shot;
        setShotLabel(SHOT_TITLES[shot]);
      }

      // Voice cues synced to shots
      if (!triggeredLine0 && elapsed >= 0.85) {
        triggeredLine0 = true;
        triggerLine(0, () => {
          line0EndedAt = elapsed;
        });
      }
      if (!triggeredLine1 && elapsed >= 16.0) {
        triggeredLine1 = true;
        triggerLine(1, () => {
          line1EndedAt = elapsed;
        });
      }
      if (!triggeredLine2 && elapsed >= 26.2) {
        triggeredLine2 = true;
        triggerLine(2, () => {
          line2EndedAt = elapsed;
        });
      }

      if (line0EndedAt !== null && elapsed - line0EndedAt > 0.7 && !triggeredLine1) setSubtitle(null);
      if (line1EndedAt !== null && elapsed - line1EndedAt > 0.6 && !triggeredLine2) setSubtitle(null);
      if (line2EndedAt !== null && elapsed - line2EndedAt > 0.8) setSubtitle(null);

      // Layered Mission 01 cinematic audio synced to camera shots & action beats
      if (!introBedStarted && elapsed >= 0.05) {
        introBedStarted = true;
        audio.distantBlastAmbience(0.42);
      }
      if (!openingBoomPlayed && elapsed >= 0.25) {
        openingBoomPlayed = true;
        audio.majorBlastRumble(0.54);
      }
      if (shot === 'shot1_wide' && elapsed >= nextDistantGunAt) {
        nextDistantGunAt = elapsed + 1.5 + Math.random() * 1.1;
        audio.distantBattlefieldGunfire(0.22, (Math.random() - 0.5) * 1.3);
      }
      if (elapsed >= 6.1 && !breath1Played) {
        breath1Played = true;
        audio.woundedBreathing();
      }
      if (elapsed >= 6.4 && !heartPlayed) {
        heartPlayed = true;
        audio.heartbeat();
      }
      if (elapsed >= 8.2 && !heart2Played) {
        heart2Played = true;
        audio.heartbeat();
      }
      if (elapsed >= 8.8 && !breath2Played) {
        breath2Played = true;
        audio.woundedBreathing();
      }
      if (elapsed >= 11.5 && !eraseCuePlayed) {
        eraseCuePlayed = true;
        audio.eraseRevealImpact(0.72);
        audio.alarmBeep();
      }
      if (elapsed >= 23.0 && !rustlePlayed) {
        rustlePlayed = true;
        audio.clothRustle();
      }
      if (elapsed >= 25.3 && !rackPlayed) {
        rackPlayed = true;
        audio.reloadFull(0.86);
      }
      if (shot === 'shot6_transition' && shotT >= 0.45 && !transitionFadeDone) {
        transitionFadeDone = true;
        audio.stopAmbience();
      }

      // Missile barrages during Shot 1 and occasional distant blast in Shot 2/3
      if (elapsed < 10.2 && elapsed >= nextMissileAt) {
        spawnMissile(w, h);
        nextMissileAt = elapsed + (shot === 'shot1_wide' ? 1.35 + Math.random() * 0.75 : 2.9);
      }

      flash = Math.max(0, flash - dt * 1.9);
      shake = Math.max(0, shake - dt * 26);
      const sx = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
      const sy = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;

      const mouth = voiceManager.getMouthState();
      uiTick += dt;
      if (uiTick > 0.08) {
        uiTick = 0;
        const e = mouth.energy;
        setWaveBars([
          0.14 + e * (0.45 + Math.random() * 0.3),
          0.2 + e * (0.7 + Math.random() * 0.25),
          0.16 + e * (0.85 + Math.random() * 0.15),
          0.2 + e * (0.65 + Math.random() * 0.3),
          0.14 + e * (0.4 + Math.random() * 0.3),
        ]);
        if (shot === 'shot6_transition') {
          setBarsProgress(Math.max(0, 1 - shotT / 1.4));
        }
      }

      for (const m of missiles) {
        if (m.exploded) continue;
        m.t += dt;
        if (m.t >= m.duration) {
          m.exploded = true;
          spawnBlast(m.tx, m.ty, shot === 'shot1_wide' ? 1.1 : 0.7);
        }
      }
      for (let i = blasts.length - 1; i >= 0; i--) {
        blasts[i].t += dt;
        if (blasts[i].t >= blasts[i].maxT) blasts.splice(i, 1);
      }
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.vy += 680 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vr * dt;
        d.life -= dt;
        if (d.life <= 0) debris.splice(i, 1);
      }
      for (const s of smokes) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x > w + s.r * 2) s.x = -s.r;
        if (s.y < -s.r) s.y = h + s.r * 0.5;
      }
      for (const e of embers) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.life += dt;
        if (e.life > e.maxLife || e.y < -20) {
          e.x = Math.random() * w;
          e.y = h * (0.72 + Math.random() * 0.32);
          e.life = 0;
        }
      }

      ctx.save();
      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(sx, sy);

      const envImg = getEnvImage('battlefield');
      const drawBg = (zoom: number, panX: number, panY: number, dim: number) => {
        if (envImg) {
          const cover = Math.max(w / envImg.naturalWidth, h / envImg.naturalHeight) * zoom;
          const dw = envImg.naturalWidth * cover;
          const dh = envImg.naturalHeight * cover;
          ctx.drawImage(envImg, (w - dw) / 2 + panX, (h - dh) / 2 + panY, dw, dh);
        } else {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#0a0f1c');
          g.addColorStop(0.55, '#2b1b1d');
          g.addColorStop(1, '#090a0e');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.fillStyle = `rgba(6, 9, 14, ${dim})`;
        ctx.fillRect(-40, -40, w + 80, h + 80);
      };

      const woundedImg = getSprite(SEYRON_CINEMATIC_URLS.wounded);
      const pushupImg = getSprite(SEYRON_CINEMATIC_URLS.pushup);
      const pickupImg = getSprite(SEYRON_CINEMATIC_URLS.pickup);
      const checkImg = getSprite(SEYRON_CINEMATIC_URLS.check);
      const idleImg = getSprite('/assets/characters/seyron/idle.png');
      const barrierImg = getSprite(PROP_URLS.barrier);

      const groundY = h * 0.81;
      const baseScale = Math.min(w / 1100, h / 620);

      if (shot === 'shot1_wide') {
        const pan = (shotT / 5.8) * -86 + 43;
        drawBg(1.14 + shotT * 0.015, pan, -12 + shotT * 3, 0.22);

        // Collapsing distant building silhouette with rising dust plume
        const collapseP = Math.max(0, Math.min(1, (shotT - 1.6) / 3.4));
        const bx = w * 0.72 + pan * 0.45;
        const bW = 110 * baseScale;
        const bH = 260 * baseScale * (1 - collapseP * 0.42);
        ctx.save();
        ctx.translate(bx, h * 0.72);
        ctx.rotate(collapseP * 0.22);
        ctx.fillStyle = '#0e131d';
        ctx.fillRect(-bW / 2, -bH, bW, bH);
        ctx.restore();
        if (collapseP > 0.08) {
          const dust = ctx.createRadialGradient(bx, h * 0.7, 10, bx, h * 0.7, 140 * collapseP * baseScale + 40);
          dust.addColorStop(0, `rgba(92, 82, 74, ${0.42 * (1 - collapseP * 0.3)})`);
          dust.addColorStop(1, 'rgba(30, 26, 24, 0)');
          ctx.fillStyle = dust;
          ctx.beginPath();
          ctx.arc(bx, h * 0.7, 140 * collapseP * baseScale + 40, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (shot === 'shot2_wounded') {
        drawBg(1.18, 44 - shotT * 9, 14, 0.44);

        const breathScaleY = 1 + Math.sin(elapsed * 2.9) * 0.024;
        const painFlinch = shotT > 2.0 && shotT < 2.5 ? Math.sin((shotT - 2.0) * 18) * 0.028 : 0;
        const headShake = Math.sin(shotT * 1.1) * 0.015;
        const cx = w * 0.43;

        // Ground shadow puddle
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(cx + 12, groundY + 4, 145 * baseScale, 15 * baseScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dropped rifle resting on the rubble ahead of Seyron (NO rifle in his hands!)
        drawGroundRifle(ctx, cx + 122 * baseScale, groundY - 8 * baseScale, baseScale * 1.05);

        if (woundedImg) {
          ctx.save();
          ctx.shadowColor = `rgba(255, 132, 42, ${0.38 + flash * 0.4})`;
          ctx.shadowBlur = 18;
          drawGroundedPose(
            ctx,
            woundedImg,
            cx - 12 * baseScale,
            groundY,
            209 * baseScale,
            1,
            1,
            breathScaleY,
            painFlinch + headShake,
            0.5
          );
          ctx.restore();
        }

        // Broken concrete barrier IN FRONT (right edge) for real depth
        if (barrierImg) {
          const bw = 230 * baseScale;
          const bh = bw * (barrierImg.naturalHeight / Math.max(1, barrierImg.naturalWidth));
          ctx.drawImage(barrierImg, cx + 44 * baseScale, groundY + 10 - bh, bw, bh);
        }
      } else if (shot === 'shot3_erase') {
        drawBg(1.24 - shotT * 0.012, -48, -24, 0.56);

        const revealAlpha = Math.min(1, shotT / 1.4) * Math.min(1, (4.5 - shotT) / 0.7);
        const tx = w * 0.5;
        const ty = h * 0.47;
        ctx.save();
        ctx.globalAlpha = Math.max(0, revealAlpha);
        ctx.fillStyle = '#0a101b';
        ctx.fillRect(tx - 160, h * 0.08, 320, h * 0.92);
        ctx.fillRect(tx - 190, h * 0.08, 380, 44);

        // Sweeping searchlight
        ctx.save();
        ctx.translate(tx + 120, h * 0.14);
        ctx.rotate(Math.sin(elapsed * 0.9) * 0.36 + 0.4);
        const beam = ctx.createLinearGradient(0, 0, 0, h * 0.78);
        beam.addColorStop(0, 'rgba(226, 232, 240, 0.34)');
        beam.addColorStop(1, 'rgba(226, 232, 240, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.lineTo(148, h * 0.78);
        ctx.lineTo(-148, h * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Red atmospheric triangular insignia glow
        const glow = ctx.createRadialGradient(tx, ty - 20, 10, tx, ty - 20, 195);
        glow.addColorStop(0, 'rgba(220, 38, 38, 0.38)');
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tx, ty - 20, 195, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(241, 245, 249, 0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 106);
        ctx.lineTo(tx + 72, ty + 18);
        ctx.lineTo(tx - 72, ty + 18);
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(tx - 40, ty - 24);
        ctx.lineTo(tx + 40, ty - 24);
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 44px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('E R A S E', tx, ty + 72);
        ctx.restore();
      } else if (shot === 'shot4_closeup') {
        drawIllustratedCloseUp(ctx, w, h, elapsed, shotT, flash, mouth.openness, mouth.isSpeaking);
      } else if (shot === 'shot5_standup') {
        drawBg(1.16, 28 - shotT * 5, 10, 0.42);
        const cx = w * 0.42;

        // Concrete barrier on right that Seyron braces his hand against when pushing up
        if (barrierImg) {
          const bw = 225 * baseScale;
          const bh = bw * (barrierImg.naturalHeight / Math.max(1, barrierImg.naturalWidth));
          ctx.drawImage(barrierImg, cx + 68 * baseScale, groundY + 12 - bh, bw, bh);
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.46)';
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 4, 130 * baseScale, 14 * baseScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ground rifle disappears once he bends down to grab it
        if (shotT < 2.95) {
          drawGroundRifle(ctx, cx + 64 * baseScale, groundY - 8 * baseScale, baseScale * 1.05);
        }

        // 4 distinct illustrated action poses scaled by one unified px/src ratio
        // so Seyron's head, torso & boots stay anatomically consistent across cross-fades.
        // Source heights: wounded=476, pushup=640, pickup=507, check=684.
        const cinePxPerSrc = (300 / 684) * baseScale;
        const woundedH = 476 * cinePxPerSrc;
        const pushupH = 640 * cinePxPerSrc;
        const pickupH = 507 * cinePxPerSrc;
        const standH = 684 * cinePxPerSrc;

        if (shotT < 1.2 && woundedImg) {
          const outA = shotT > 0.9 ? 1 - (shotT - 0.9) / 0.3 : 1;
          drawGroundedPose(ctx, woundedImg, cx, groundY, woundedH, outA, 1, 1 + Math.sin(elapsed * 3) * 0.012, 0, 0.5);
        }
        if (shotT >= 0.9 && shotT < 2.9 && pushupImg) {
          const inA = shotT < 1.25 ? (shotT - 0.9) / 0.35 : shotT > 2.55 ? 1 - (shotT - 2.55) / 0.35 : 1;
          const lift = easeInOut((shotT - 0.9) / 1.7) * 6 * baseScale;
          drawGroundedPose(ctx, pushupImg, cx, groundY - lift * 0.15, pushupH, inA, 1, 1, -0.015 + lift * 0.002, 0.43);
        }
        if (shotT >= 2.55 && shotT < 4.4 && pickupImg) {
          const inA = shotT < 2.9 ? (shotT - 2.55) / 0.35 : shotT > 4.05 ? 1 - (shotT - 4.05) / 0.35 : 1;
          drawGroundedPose(ctx, pickupImg, cx, groundY, pickupH, inA, 1, 1, 0, 0.44);
        }
        if (shotT >= 4.05 && checkImg) {
          const inA = shotT < 4.4 ? (shotT - 4.05) / 0.35 : 1;
          drawGroundedPose(ctx, checkImg, cx, groundY, standH, inA, 1, 1 + Math.sin(elapsed * 2.5) * 0.008, 0, 0.48);
        }
      } else {
        // SHOT 6: Camera pull-back toward exact live gameplay Seyron scale & position
        const p = easeInOut(shotT / 2.2);
        drawBg(1.12 - p * 0.08, 10 - p * 12, 8 - p * 8, 0.36 + p * 0.28);

        const fromX = w * 0.42;
        const toX = w * 0.18;
        const x = fromX + (toX - fromX) * p;
        const fromH = 300 * baseScale;
        const liveCamScale = Math.max(0.76, Math.min(1.24, h / 720));
        const toH = 78 * liveCamScale; // Exact match to SEYRON_PX_PER_SRC * 328 * camScale
        const charH = fromH + (toH - fromH) * p;
        const fromY = groundY;
        const toY = h * 0.78;
        const charY = fromY + (toY - fromY) * p;

        if (idleImg && checkImg) {
          drawGroundedPose(ctx, checkImg, x, charY, charH, Math.max(0, 1 - p * 1.4), 1, 1, 0, 0.48);
          drawGroundedPose(ctx, idleImg, x, charY, charH, Math.min(1, p * 1.4), 1, 1, 0, 0.388);
        } else if (idleImg) {
          drawGroundedPose(ctx, idleImg, x, charY, charH, 1, 1, 1, 0, 0.388);
        }

        // Smooth dissolve into live playable Mission 01
        if (shotT > 1.35) {
          const fade = Math.min(1, (shotT - 1.35) / 1.05);
          ctx.fillStyle = `rgba(5, 8, 13, ${fade})`;
          ctx.fillRect(0, 0, w, h);
          if (fade >= 1) {
            finish();
            return;
          }
        }
      }

      // Missiles (shots 1–3 only)
      if (shot !== 'shot4_closeup') {
        for (const m of missiles) {
          if (m.exploded) continue;
          const p = m.t / m.duration;
          const x = m.sx + (m.tx - m.sx) * p;
          const y = m.sy + (m.ty - m.sy) * p * p;
          const grad = ctx.createLinearGradient(x - (m.tx - m.sx) * 0.14, y - 90, x, y);
          grad.addColorStop(0, 'rgba(251, 146, 60, 0)');
          grad.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x - (m.tx - m.sx) * 0.14, y - 90);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const b of blasts) {
          const p = Math.min(0.999, Math.max(0, b.t / b.maxT));
          const rad = (24 + p * 165) * b.scale;
          const fIdx = Math.min(EXPLOSION_FRAMES.length - 1, Math.floor(p * EXPLOSION_FRAMES.length));
          const expImg = getSprite(EXPLOSION_FRAMES[fIdx]);
          if (expImg) {
            const drawSize = (180 + p * 230) * b.scale;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (p - 0.72) / 0.28));
            ctx.drawImage(expImg, b.x - drawSize * 0.5, b.y - drawSize * 0.62, drawSize, drawSize);
            ctx.restore();
          }
          ctx.strokeStyle = `rgba(255, 232, 196, ${Math.max(0, 0.48 - p * 0.52)})`;
          ctx.lineWidth = Math.max(1, 4.5 * (1 - p));
          ctx.beginPath();
          ctx.arc(b.x, b.y, rad * 1.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#1f1b1a';
        for (const d of debris) {
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot);
          ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.7);
          ctx.restore();
        }
      }

      // Smoke plumes
      for (const s of smokes) {
        const sg = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
        const col = s.dark ? '12, 16, 22' : '48, 46, 48';
        sg.addColorStop(0, `rgba(${col}, ${s.alpha * (shot === 'shot3_erase' ? 1.4 : shot === 'shot4_closeup' ? 0.55 : 0.8)})`);
        sg.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Embers
      for (const e of embers) {
        const alpha = Math.sin((e.life / e.maxLife) * Math.PI) * 0.85;
        ctx.fillStyle = `rgba(255, 164, 62, ${alpha})`;
        ctx.fillRect(e.x, e.y, e.size, e.size);
      }

      // Rain streaks
      ctx.strokeStyle = 'rgba(200, 220, 248, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < 95; i++) {
        const rx = ((i * 173 + elapsed * 240) % (w + 180)) - 90;
        const ry = ((i * 97 + elapsed * 840) % (h + 100)) - 50;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 6, ry + 24);
      }
      ctx.stroke();

      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255, 198, 128, ${flash * 0.24})`;
        ctx.fillRect(-40, -40, w + 80, h + 80);
      }

      const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(2,4,8,0.68)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', resize);
      audio.stopAmbience();
      audio.setMuted(false);
      voiceManager.stop();
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    audio.setMuted(next);
    voiceManager.setEnabled(!next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#05080d] overflow-hidden select-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* 2.39:1 Letterbox Cinema Bars retracting smoothly on Shot 6 */}
      <div
        className="fixed inset-x-0 top-0 bg-black pointer-events-none transition-transform duration-500"
        style={{ height: '9vh', transform: `translateY(${(barsProgress - 1) * 100}%)` }}
      />
      <div
        className="fixed inset-x-0 bottom-0 bg-black pointer-events-none transition-transform duration-500"
        style={{ height: '10vh', transform: `translateY(${(1 - barsProgress) * 100}%)` }}
      />

      {/* Minimal Top Cinema Controls */}
      <div className="fixed top-3 inset-x-6 flex items-center justify-between z-10">
        <span className="font-display text-xs tracking-[0.26em] text-slate-300">
          {shotLabel}
        </span>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMute}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            aria-label={muted ? 'Unmute Voice' : 'Mute Voice'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={finish}
            className="px-3.5 py-1 text-xs font-medium tracking-wider text-slate-200 border border-slate-700/80 bg-black/55 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            Skip Intro
          </button>
        </div>
      </div>

      {/* Compact Bottom Subtitle Box with consistent Seyron portrait */}
      {subtitle && (
        <div className="fixed bottom-4 inset-x-4 flex justify-center z-10 pointer-events-none">
          <div className="w-full max-w-2xl bg-black/84 border border-slate-700/80 px-3.5 py-2.5 shadow-2xl flex items-center gap-3">
            <img
              src="/assets/characters/seyron/portrait_closeup.jpg"
              alt="Seyron"
              className="w-12 h-12 object-cover border border-slate-600/80 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-3 mb-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-[0.2em] text-amber-400">
                    {subtitle.speaker}
                  </span>
                  {voiceActive && (
                    <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                      {waveBars.map((ht, i) => (
                        <span
                          key={i}
                          className="w-0.5 bg-amber-400 transition-all duration-75"
                          style={{ height: `${Math.round(ht * 100)}%` }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {voiceUnavailable && (
                  <span className="text-[10px] text-slate-400">No voice recording · captions</span>
                )}
              </div>
              <p className="text-sm sm:text-[15px] text-slate-100 leading-snug">{subtitle.text}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
