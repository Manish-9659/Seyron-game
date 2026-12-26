import muruganStatueUrl from '../assets/images/murugan_temple_statue_1798284025958.jpg';
import {
  drawArticulatedMilitaryFigure,
  getCinematicPose,
  getFighterPose,
  getParkourPose,
} from './animator';
import { MISSIONS, WORLD_GROUND_Y } from './constants';
import { drawEnvFxBack, drawEnvFxFront, EnvFxState } from './envEffects';
import { drawParallaxEnvImage, getRoomImage, RoomAssetKey } from './environments';

const muruganStatueImg = typeof Image !== 'undefined' ? new Image() : null;
if (muruganStatueImg) {
  muruganStatueImg.src = muruganStatueUrl;
}
import {
  drawAnchoredSprite,
  drawNormalizedSprite,
  ERASE_SOLDIER_ANIMS,
  EXPLOSION_FRAMES,
  getSprite,
  pickAnimFrame,
  pickAnimFrameWithMeta,
  PROP_URLS,
  SEYRON_ANIMS,
  SEYRON_EAR_OFFSETS,
  SEYRON_PX_PER_SRC,
  SOUR_ANIMS,
  SOUR_H2H_PX_PER_SRC,
  VFX_URLS,
  ZOMBIE_ANIMS,
} from './sprites';
import {
  BuildingRoom,
  BuildingShell,
  Bullet,
  CoverBlock,
  Enemy,
  FighterState,
  GrenadeEntity,
  Interactable,
  Ladder,
  Landmine,
  MissionId,
  MissionMode,
  ParkourState,
  Particle,
  Pickup,
  Platform,
  RoadHazard,
  RoomKind,
  VehicleEntity,
  WeaponId,
  ZombieEntity,
} from './types';

export interface RenderContextData {
  missionId: MissionId;
  mode: MissionMode;
  time: number;
  camX: number;
  camY: number;
  camZoom: number;
  shakeX: number;
  shakeY: number;
  worldW: number;
  worldH: number;
  platforms: Platform[];
  ladders: Ladder[];
  covers: CoverBlock[];
  pickups: Pickup[];
  interactables: Interactable[];
  buildings?: BuildingShell[];
  rooms?: BuildingRoom[];
  mines: Landmine[];
  grenades?: GrenadeEntity[];
  enemies: Enemy[];
  bullets: Bullet[];
  particles: Particle[];
  envFx?: EnvFxState;
  reunionProgress?: number;
  knockoutTargetId: string | null;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    facing: 1 | -1;
    vx: number;
    vy: number;
    crouching: boolean;
    hiding?: boolean;
    prone?: boolean;
    inCover: boolean;
    onGround: boolean;
    onLadder: boolean;
    weaponId: WeaponId;
    animPhase: number;
    hitFlash: number;
    earpieceActive: boolean;
    reloading: boolean;
    recoil: number;
    shootFlashTimer?: number;
    landSquash: number;
    takedownTimer: number;
    pickupTimer?: number;
    groundYBelow?: number;
    aimAngle: number;
    coverTarget: { x: number; y: number } | null;
    parkour?: ParkourState | null;
    turnSkidTimer?: number;
    flinchTimer?: number;
    weaponCheckTimer?: number;
  };
  alarmActive: boolean;
  countdownSeconds: number | null;
  vehicles: VehicleEntity[];
  hazards: RoadHazard[];
  roadScroll: number;
  zombies: ZombieEntity[];
  turretAimX: number;
  turretAimY: number;
  turretHp: number;
  turretMaxHp: number;
  playerFighter: FighterState | null;
  sourFighter: FighterState | null;
  quality: 'high' | 'medium' | 'low';
}

const THEME_PALETTES = {
  battlefield: {
    skyTop: '#080c15',
    skyMid: '#181e2f',
    skyBot: '#2c1e22',
    fog: 'rgba(62, 72, 92, 0.24)',
    moon: '#d8e2ff',
    farBuild: '#101522',
    midBuild: '#0b0f18',
    lampColor: 'rgba(255, 168, 76, 0.24)',
  },
  facility: {
    skyTop: '#050911',
    skyMid: '#111c2d',
    skyBot: '#1b2b3d',
    fog: 'rgba(110, 148, 162, 0.16)',
    moon: '#dbeafe',
    farBuild: '#0d1524',
    midBuild: '#090f19',
    lampColor: 'rgba(251, 191, 90, 0.22)',
  },
  highway: {
    skyTop: '#070b15',
    skyMid: '#151e34',
    skyBot: '#281f2a',
    fog: 'rgba(84, 96, 118, 0.18)',
    moon: '#e0ecff',
    farBuild: '#0d1422',
    midBuild: '#0a0f1a',
    lampColor: 'rgba(255, 196, 110, 0.22)',
  },
  prison: {
    skyTop: '#070a10',
    skyMid: '#141b24',
    skyBot: '#1d2732',
    fog: 'rgba(105, 128, 140, 0.16)',
    moon: '#cbd5e1',
    farBuild: '#0f141d',
    midBuild: '#0a0e16',
    lampColor: 'rgba(250, 204, 108, 0.18)',
  },
  lab: {
    skyTop: '#04080d',
    skyMid: '#0b141c',
    skyBot: '#142028',
    fog: 'rgba(56, 112, 118, 0.16)',
    moon: '#94a3b8',
    farBuild: '#091118',
    midBuild: '#060c12',
    lampColor: 'rgba(248, 113, 113, 0.18)',
  },
  temple: {
    skyTop: '#090b1a',
    skyMid: '#1e1d36',
    skyBot: '#3a2926',
    fog: 'rgba(217, 168, 104, 0.12)',
    moon: '#fde68a',
    farBuild: '#171424',
    midBuild: '#13111c',
    lampColor: 'rgba(251, 191, 96, 0.28)',
  },
};

export function renderGameFrame(ctx: CanvasRenderingContext2D, w: number, h: number, data: RenderContextData): void {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (data.mode === 'VEHICLE_CHASE') {
    renderVehicleChase(ctx, w, h, data);
    ctx.restore();
    return;
  }
  if (data.mode === 'TURRET_POV') {
    renderTurretPOV(ctx, w, h, data);
    ctx.restore();
    return;
  }
  if (data.mode === 'HAND_TO_HAND') {
    renderHandToHand(ctx, w, h, data);
    ctx.restore();
    return;
  }
  if (data.mode === 'REUNION') {
    renderLiveReunion(ctx, w, h, data);
    ctx.restore();
    return;
  }

  const mission = MISSIONS[data.missionId - 1];
  const pal = THEME_PALETTES[mission.theme];

  drawSkyAndMoon(ctx, w, h, pal, data.time, data.camX, data.alarmActive, data.missionId);
  const envLoaded = drawParallaxEnvImage(
    ctx,
    mission.theme,
    w,
    h,
    data.camX * 0.16,
    mission.theme === 'lab' ? 0.94 : 0.95,
    1.08
  );
  if (!envLoaded) {
    drawParallaxWorld(ctx, w, h, pal, data.camX, data.time, data.missionId);
  } else if (data.missionId === 1 || data.missionId === 2) {
    // Keep only subtle tower searchlight beam without dimming the painted skyline
    ctx.save();
    ctx.globalAlpha = 0.22;
    drawParallaxWorld(ctx, w, h, pal, data.camX, data.time, data.missionId);
    ctx.restore();
  }

  // Light atmospheric mist preserving full clarity of painted environment backdrops
  const mist = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.98);
  mist.addColorStop(0, 'rgba(6,10,18,0.06)');
  mist.addColorStop(0.65, 'rgba(18,24,34,0.12)');
  mist.addColorStop(1, 'rgba(6,9,15,0.34)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);

  // Camera transform
  ctx.save();
  const baseScale = Math.max(0.76, Math.min(1.24, h / 720));
  const scale = baseScale * data.camZoom;
  ctx.translate(w / 2 + data.shakeX, h / 2 + data.shakeY);
  ctx.scale(scale, scale);
  ctx.translate(-data.camX, -data.camY);

  const hasBuildings = (data.buildings?.length ?? 0) > 0;
  drawEnvironmentProps(ctx, data, pal);

  // Dark gritty multi-floor cutaway buildings & interconnected rooms
  if (hasBuildings) {
    drawCutawayBuildings(ctx, data);
  }

  // Thick reinforced concrete & steel I-beam floor slabs
  for (const p of data.platforms) {
    drawPlatform(ctx, p, data.missionId, hasBuildings);
  }

  // Living environmental props behind characters (cables, spark panels, bulbs, small crates)
  if (data.envFx) {
    drawEnvFxBack(ctx, data.envFx, data.camX - w * 0.7, w * 1.4, data.time, data.missionId);
  }

  // Industrial steel staircases & climbable vertical shafts
  for (const l of data.ladders) {
    drawLadder(ctx, l, hasBuildings);
  }

  for (const it of data.interactables) {
    if (!it.hidden) drawInteractable(ctx, it, data.time);
  }

  // Solid depth-shaded crates, containers & barriers
  for (const c of data.covers) {
    drawCover(ctx, c);
  }

  for (const pk of data.pickups) {
    if (!pk.collected || (pk.collectFxTimer && pk.collectFxTimer > 0)) {
      drawPickup(ctx, pk, data.time, data.player.x + data.player.w / 2, data.player.y + data.player.h);
    }
  }

  for (const m of data.mines) {
    if (!m.exploded) drawMine(ctx, m, data.time);
  }

  // Active thrown grenades with blinking fuse LED
  if (data.grenades && data.grenades.length > 0) {
    for (const g of data.grenades) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 6.8, g.vx * 0.01 + data.time * 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0a0f08';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const blink = Math.sin(data.time * (g.fuse < 0.55 ? 28 : 10)) > 0;
      if (blink) {
        ctx.fillStyle = g.fuse < 0.55 ? '#ef4444' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, -6, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Mission 06 sanctum shrine statue anchored near the temple boss arena
  if (data.missionId === 6) {
    drawMuruganStatueShrine(ctx, 2240, WORLD_GROUND_Y, 260, data.time);
  }

  for (const e of data.enemies) {
    if (!e.alive && e.deadTimer > 2.2 && (e.searched || e.kind === 'ally')) continue;
    drawArticulatedEnemy(ctx, e, data.time, data.knockoutTargetId === e.id, data.missionId);
  }

  drawArticulatedSeyron(ctx, data.player, data.time, data.missionId);

  // Cover shooting target lock reticle
  if (data.player.inCover && data.player.coverTarget) {
    ctx.save();
    const tx = data.player.coverTarget.x;
    const ty = data.player.coverTarget.y;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(data.player.x + data.player.w / 2, data.player.y + 20);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    const rad = 12 + Math.sin(data.time * 10) * 2;
    ctx.beginPath();
    ctx.arc(tx, ty, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 18, ty);
    ctx.lineTo(tx + 18, ty);
    ctx.moveTo(tx, ty - 18);
    ctx.lineTo(tx, ty + 18);
    ctx.stroke();
    ctx.restore();
  }

  for (const b of data.bullets) {
    drawBulletTracer(ctx, b);
  }

  drawParticles(ctx, data.particles);

  // Foreground floating dust/embers & dynamic explosion world-lighting wash
  if (data.envFx) {
    drawEnvFxFront(ctx, data.envFx, data.camX - w * 0.7, w * 1.4, data.missionId);
  }

  ctx.restore();

  if (data.quality !== 'low' && data.missionId !== 5) {
    drawRainOverlay(ctx, w, h, data.time, data.missionId === 6 ? 0.14 : 0.34);
  }

  if (data.alarmActive) {
    const pulse = (Math.sin(data.time * 6.5) + 1) * 0.5;
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.65);
    vg.addColorStop(0, 'rgba(220, 38, 38, 0)');
    vg.addColorStop(1, `rgba(220, 38, 38, ${0.14 + pulse * 0.18})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  } else {
    const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, w * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.44)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

function drawSkyAndMoon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: (typeof THEME_PALETTES)['facility'],
  time: number,
  camX: number,
  alarmActive: boolean,
  missionId: MissionId
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.55, pal.skyMid);
  skyGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Drifting night clouds
  ctx.save();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.045)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 330 - camX * 0.04 + time * 4) % (w + 420)) - 210;
    const cy = 58 + (i % 3) * 56;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 180, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (missionId !== 5) {
    const mx = w * 0.68 - (camX * 0.02) % 120;
    const my = h * 0.16;
    const glow = ctx.createRadialGradient(mx, my, 18, mx, my, 130);
    glow.addColorStop(0, missionId === 6 ? 'rgba(253, 230, 138, 0.52)' : 'rgba(219, 234, 254, 0.44)');
    glow.addColorStop(1, 'rgba(219, 234, 254, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  if (alarmActive) {
    const alpha = 0.06 + (Math.sin(time * 8) + 1) * 0.04;
    ctx.fillStyle = `rgba(220, 38, 38, ${alpha})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function drawParallaxWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: (typeof THEME_PALETTES)['facility'],
  camX: number,
  time: number,
  missionId: MissionId
): void {
  ctx.save();
  // Far steel superstructure silhouettes
  ctx.fillStyle = pal.farBuild;
  const scroll1 = -(camX * 0.12) % 380;
  for (let x = scroll1 - 380; x < w + 380; x += 190) {
    const bh = 160 + Math.abs(Math.sin(x * 0.014)) * 150;
    ctx.fillRect(x, h - bh - 90, 136, bh + 90);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.07)';
    ctx.fillRect(x + 24, h - bh - 54, 14, 16);
    ctx.fillRect(x + 70, h - bh - 34, 12, 14);
    ctx.fillStyle = pal.farBuild;
  }

  if (missionId === 1 || missionId === 2) {
    const towerX = w * 0.42 - camX * 0.15 + 180;
    ctx.fillStyle = '#0f1622';
    ctx.fillRect(towerX, h * 0.16, 132, h * 0.84);
    ctx.fillRect(towerX - 18, h * 0.12, 168, 46);
    const blink = Math.sin(time * 3.5) > 0.2 ? 1 : 0.22;
    ctx.fillStyle = `rgba(239, 68, 68, ${blink})`;
    ctx.beginPath();
    ctx.arc(towerX + 66, h * 0.09, 5, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping searchlight beam
    const angle = Math.sin(time * 0.52) * 0.3 + 0.54;
    ctx.save();
    ctx.translate(towerX + 132, h * 0.17);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, 0, 420);
    beam.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
    beam.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(86, 420);
    ctx.lineTo(-86, 420);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (missionId === 6) {
    drawTempleBackdrop(ctx, w * 0.72 - camX * 0.12 + 160, h - 100, time);
  }

  ctx.fillStyle = pal.midBuild;
  const scroll2 = -(camX * 0.24) % 440;
  for (let x = scroll2 - 440; x < w + 440; x += 260) {
    const mh = 88 + Math.abs(Math.cos(x * 0.02)) * 90;
    ctx.fillRect(x, h - mh - 60, 194, mh + 60);
  }
  ctx.restore();
}

function drawMuruganStatueShrine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  height: number,
  time: number
): void {
  if (!muruganStatueImg || !muruganStatueImg.complete || muruganStatueImg.naturalWidth === 0) return;
  const aspect = muruganStatueImg.naturalWidth / muruganStatueImg.naturalHeight;
  const drawW = height * aspect;
  const drawH = height;
  const left = cx - drawW / 2;
  const top = groundY - drawH;

  ctx.save();
  // Warm flickering oil-lamp halo behind shrine
  const glow = ctx.createRadialGradient(cx, top + drawH * 0.45, 22, cx, top + drawH * 0.45, drawH * 0.78);
  glow.addColorStop(0, `rgba(251, 191, 36, ${0.26 + Math.sin(time * 3.1) * 0.04})`);
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, top + drawH * 0.45, drawH * 0.78, 0, Math.PI * 2);
  ctx.fill();

  // Clip rounded temple arch so statue blends seamlessly into surrounding dark stone
  ctx.beginPath();
  ctx.roundRect(left, top, drawW, drawH, [drawW * 0.48, drawW * 0.48, 0, 0]);
  ctx.save();
  ctx.clip();
  ctx.drawImage(muruganStatueImg, left, top, drawW, drawH);
  // Subtle dark edge vignette unifying image borders with world lighting
  const edge = ctx.createRadialGradient(cx, top + drawH * 0.48, drawW * 0.18, cx, top + drawH * 0.5, drawH * 0.62);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(8,6,5,0.72)');
  ctx.fillStyle = edge;
  ctx.fillRect(left, top, drawW, drawH);
  ctx.restore();

  // Subtle carved stone arch outline
  ctx.strokeStyle = 'rgba(138, 102, 62, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Flickering brass oil lamp flames at base
  for (const ox of [-drawW * 0.34, drawW * 0.34]) {
    const f = Math.sin(time * 9 + ox) * 1.6;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + ox, groundY - 8 + f * 0.3, 3.8 + f * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTempleBackdrop(ctx: CanvasRenderingContext2D, cx: number, groundY: number, time: number): void {
  ctx.save();
  const aura = ctx.createRadialGradient(cx, groundY - 220, 30, cx, groundY - 220, 320);
  aura.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
  aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, groundY - 220, 320, 0, Math.PI * 2);
  ctx.fill();

  const tiers = [
    { w: 224, h: 90, y: groundY - 90 },
    { w: 186, h: 66, y: groundY - 156 },
    { w: 150, h: 58, y: groundY - 214 },
    { w: 112, h: 48, y: groundY - 262 },
    { w: 78, h: 42, y: groundY - 304 },
  ];
  for (const t of tiers) {
    ctx.fillStyle = '#2a201b';
    ctx.fillRect(cx - t.w / 2, t.y, t.w, t.h);
    ctx.fillStyle = '#533c2a';
    ctx.fillRect(cx - t.w / 2 - 4, t.y, t.w + 8, 6);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    for (let sx = -t.w / 2 + 20; sx < t.w / 2 - 14; sx += 28) {
      ctx.fillRect(cx + sx, t.y + 18, 6, 12);
    }
  }
  ctx.fillStyle = '#f59e0b';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 14, groundY - 310, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3b2b1e';
  ctx.beginPath();
  ctx.roundRect(cx - 46, groundY - 155, 92, 155, [46, 46, 0, 0]);
  ctx.fill();
  const nicheGlow = ctx.createRadialGradient(cx, groundY - 82, 8, cx, groundY - 82, 68);
  nicheGlow.addColorStop(0, `rgba(253, 224, 71, ${0.32 + Math.sin(time * 2) * 0.05})`);
  nicheGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = nicheGlow;
  ctx.beginPath();
  ctx.arc(cx, groundY - 82, 68, 0, Math.PI * 2);
  ctx.fill();
  // Vel (sacred spear)
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 22, groundY - 22);
  ctx.lineTo(cx + 22, groundY - 122);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(cx + 22, groundY - 140);
  ctx.lineTo(cx + 30, groundY - 118);
  ctx.lineTo(cx + 22, groundY - 110);
  ctx.lineTo(cx + 14, groundY - 118);
  ctx.closePath();
  ctx.fill();
  // Statue silhouette
  ctx.fillStyle = '#1d140e';
  ctx.beginPath();
  ctx.arc(cx - 2, groundY - 108, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 14, groundY - 94, 24, 42);
  ctx.fillRect(cx - 12, groundY - 52, 20, 40);
  // Oil lamps
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx + i * 38, groundY - 6 - Math.sin(time * 7 + i) * 1.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function isInsideAnyBuilding(x: number, buildings?: BuildingShell[]): boolean {
  if (!buildings) return false;
  return buildings.some((b) => x >= b.x - 16 && x <= b.x + b.w + 16);
}

function drawEnvironmentProps(
  ctx: CanvasRenderingContext2D,
  data: RenderContextData,
  pal: (typeof THEME_PALETTES)['facility']
): void {
  const hasBuildings = (data.buildings?.length ?? 0) > 0;

  // Exterior structural silhouettes only where there is no cutaway building
  if (!hasBuildings) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 34, 0.28)';
    ctx.lineWidth = 6;
    for (let x = 320; x < data.worldW; x += 840) {
      ctx.beginPath();
      ctx.moveTo(x, 150);
      ctx.lineTo(x + 260, WORLD_GROUND_Y);
      ctx.moveTo(x + 260, 150);
      ctx.lineTo(x, WORLD_GROUND_Y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Exterior perimeter floodlights / yard lamps (skip inside buildings since rooms have their own fixtures)
  for (let x = 220; x < data.worldW; x += 380) {
    if (isInsideAnyBuilding(x, data.buildings)) continue;
    const ly = data.missionId === 4 ? 140 : 210;
    const g = ctx.createLinearGradient(x, ly, x, WORLD_GROUND_Y);
    g.addColorStop(0, pal.lampColor);
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 10, ly);
    ctx.lineTo(x + 10, ly);
    ctx.lineTo(x + 125, WORLD_GROUND_Y);
    ctx.lineTo(x - 125, WORLD_GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = data.missionId === 5 ? '#f87171' : '#fde68a';
    ctx.fillRect(x - 10, ly - 3, 20, 5);
  }
}

function mapRoomKindToAsset(kind: RoomKind): RoomAssetKey {
  switch (kind) {
    case 'storage':
    case 'armory':
      return 'storage_armory';
    case 'control':
    case 'office':
      return 'control_office';
    case 'prison':
      return 'prison_cells';
    case 'lab':
      return 'biolab';
    case 'corridor':
    case 'stairwell':
    default:
      return 'corridor';
  }
}

function drawCutawayBuildings(ctx: CanvasRenderingContext2D, data: RenderContextData): void {
  const buildings = data.buildings ?? [];
  const rooms = data.rooms ?? [];

  // 1. Exterior reinforced concrete cutaway shells & rooftop superstructure
  for (const b of buildings) {
    ctx.save();

    // Soft cast shadow on exterior ground/sky to separate the cutaway structure cleanly
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(b.x - 24, b.y - 18, b.w + 48, b.h + 24);

    // Dark recessed structural backing wall behind all rooms
    ctx.fillStyle = '#090c11';
    ctx.fillRect(b.x - 14, b.y - 14, b.w + 28, b.h + 18);

    if (b.underground) {
      // Subterranean bunker earth/concrete cap slab above Mission 05 lab
      ctx.fillStyle = '#0d1116';
      ctx.fillRect(b.x - 20, b.y - 110, b.w + 40, 110);
      ctx.fillStyle = '#1d242c';
      ctx.fillRect(b.x - 20, b.y - 22, b.w + 40, 22);
      // Heavy riveted ceiling girders
      ctx.fillStyle = '#141a21';
      for (let gx = b.x + 80; gx < b.x + b.w; gx += 220) {
        ctx.fillRect(gx, b.y - 24, 24, 26);
        ctx.fillStyle = '#2d3744';
        ctx.fillRect(gx + 3, b.y - 21, 18, 4);
        ctx.fillStyle = '#141a21';
      }
    } else if (b.roofProps) {
      // Concrete parapet cap & beveled flashing
      ctx.fillStyle = '#1c232d';
      ctx.fillRect(b.x - 24, b.y - 22, b.w + 48, 22);
      ctx.fillStyle = '#33404f';
      ctx.fillRect(b.x - 26, b.y - 24, b.w + 52, 4);

      // Rooftop industrial HVAC units, exhaust vents & access penthouse
      for (let rx = b.x + 120; rx < b.x + b.w - 180; rx += 420) {
        ctx.fillStyle = '#141920';
        ctx.fillRect(rx, b.y - 54, 74, 30);
        ctx.strokeStyle = '#05070a';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, b.y - 54, 74, 30);
        // Louver slats
        ctx.fillStyle = '#252e3a';
        for (let sy = b.y - 48; sy < b.y - 28; sy += 6) {
          ctx.fillRect(rx + 8, sy, 36, 3);
        }
        // Exhaust stack
        ctx.fillStyle = '#1a2029';
        ctx.fillRect(rx + 104, b.y - 68, 16, 44);
        ctx.fillRect(rx + 99, b.y - 72, 26, 5);
      }

      // Comms mast antenna with blinking red aviation warning light
      const ax = b.x + b.w - 110;
      ctx.strokeStyle = '#2e3845';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, b.y - 24);
      ctx.lineTo(ax, b.y - 122);
      ctx.moveTo(ax - 12, b.y - 54);
      ctx.lineTo(ax + 12, b.y - 54);
      ctx.moveTo(ax - 8, b.y - 84);
      ctx.lineTo(ax + 8, b.y - 84);
      ctx.stroke();
      const beaconOn = Math.sin(data.time * 3.2 + b.x * 0.01) > 0.1;
      ctx.fillStyle = beaconOn ? '#ef4444' : '#450a0a';
      ctx.beginPath();
      ctx.arc(ax, b.y - 125, 3.8, 0, Math.PI * 2);
      ctx.fill();
      if (beaconOn) {
        const bglow = ctx.createRadialGradient(ax, b.y - 125, 1, ax, b.y - 125, 22);
        bglow.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
        bglow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = bglow;
        ctx.beginPath();
        ctx.arc(ax, b.y - 125, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle weathered architectural sector stencil on outer parapet fascia
    if (b.title) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(b.title, b.x + 8, b.y - 8);
    }

    // Thick poured-concrete cutaway LEFT & RIGHT exterior wall cross-sections
    const wallThick = 18;
    ctx.fillStyle = '#181e26';
    ctx.fillRect(b.x - wallThick, b.y - 18, wallThick, b.h + 22);
    ctx.fillRect(b.x + b.w, b.y - 18, wallThick, b.h + 22);
    // Crisp cutaway edge highlight & dark inner shadow
    ctx.fillStyle = '#313c4b';
    ctx.fillRect(b.x - wallThick, b.y - 18, 3, b.h + 22);
    ctx.fillRect(b.x + b.w + wallThick - 3, b.y - 18, 3, b.h + 22);
    ctx.fillStyle = '#070a0e';
    ctx.fillRect(b.x - 2, b.y - 18, 2, b.h + 22);
    ctx.fillRect(b.x + b.w, b.y - 18, 2, b.h + 22);
    // Concrete form seams along outer cutaway walls
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let wy = b.y; wy < b.y + b.h; wy += 36) {
      ctx.fillRect(b.x - wallThick, wy, wallThick, 1.5);
      ctx.fillRect(b.x + b.w, wy, wallThick, 1.5);
    }

    ctx.restore();
  }

  // 2. Individual interconnected room interiors clipped precisely inside each bay
  for (const r of rooms) {
    drawBuildingRoom(ctx, r, data.time, data.alarmActive);
  }
}

function drawBuildingRoom(
  ctx: CanvasRenderingContext2D,
  r: BuildingRoom,
  time: number,
  alarmActive: boolean
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();

  // Base dark interior concrete backing (visible while plate loads)
  ctx.fillStyle = '#0e1319';
  ctx.fillRect(r.x, r.y, r.w, r.h);

  // Gritty illustrated military interior plate (cover fit + flip/offset variety)
  const assetKey = mapRoomKindToAsset(r.kind);
  const img = getRoomImage(assetKey);
  if (img) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(r.w / iw, r.h / ih) * 1.06;
    const dw = iw * scale;
    const dh = ih * scale;
    const v = r.variant ?? 0;
    const flipX = v % 2 === 1;
    const shiftFrac = (v % 3) * 0.12 - 0.12;
    const dx = (r.w - dw) * 0.5 + shiftFrac * Math.max(0, dw - r.w);
    const dy = (r.h - dh) * 0.58; // Keep rich ground/furniture level aligned near floor

    ctx.save();
    if (flipX) {
      ctx.translate(r.x + r.w, r.y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -dx, dy, dw, dh);
    } else {
      ctx.drawImage(img, r.x + dx, r.y + dy, dw, dh);
    }
    ctx.restore();
  }

  // Subtle atmospheric darkening pass so dark rooms recede behind bright readable sprites
  ctx.fillStyle = r.kind === 'lab' ? 'rgba(6, 12, 16, 0.34)' : 'rgba(6, 9, 14, 0.36)';
  ctx.fillRect(r.x, r.y, r.w, r.h);

  // Optional recessed barred exterior window looking dimly out to rainy night sky
  if (r.hasWindow && r.w >= 340) {
    const winW = Math.min(92, r.w * 0.22);
    const winH = 44;
    const winX = r.x + r.w * 0.72 - winW / 2;
    const winY = r.y + 30;
    ctx.fillStyle = '#070b11';
    ctx.fillRect(winX - 4, winY - 4, winW + 8, winH + 8);
    const skyG = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    skyG.addColorStop(0, '#132033');
    skyG.addColorStop(1, '#263448');
    ctx.fillStyle = skyG;
    ctx.fillRect(winX, winY, winW, winH);
    // Faint rain streaks on window pane
    ctx.strokeStyle = 'rgba(186, 214, 245, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const rx = winX + ((i * 19 + time * 18) % winW);
      const ry = winY + ((i * 11 + time * 58) % winH);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, Math.min(winY + winH, ry + 11));
    }
    ctx.stroke();
    // Steel security bars
    ctx.fillStyle = '#0b1016';
    for (let bx = winX + 12; bx < winX + winW - 4; bx += 16) {
      ctx.fillRect(bx, winY, 3, winH);
    }
    ctx.fillRect(winX, winY + winH * 0.5, winW, 2.5);
    // Subtle moonlight spill cast downward onto wall
    const spill = ctx.createLinearGradient(winX, winY + winH, winX - 24, r.y + r.h);
    spill.addColorStop(0, 'rgba(148, 182, 224, 0.14)');
    spill.addColorStop(1, 'rgba(148, 182, 224, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.lineTo(winX + winW + 26, r.y + r.h);
    ctx.lineTo(winX - 22, r.y + r.h);
    ctx.closePath();
    ctx.fill();
  }

  // Overhead industrial lamp fixture + realistic volumetric downward cone
  const isEmergencyRed = alarmActive || r.lightTone === 'red';
  const lampCount = r.w > 540 ? 2 : 1;
  const flicker = isEmergencyRed
    ? 0.55 + 0.45 * Math.sin(time * 7.2 + r.x * 0.02)
    : 0.94 + 0.06 * Math.sin(time * 23 + r.x * 0.13);

  for (let i = 0; i < lampCount; i++) {
    const lx = r.x + ((i + 0.5) / lampCount) * r.w;
    const ly = r.y + 8;
    const coneColor = isEmergencyRed
      ? `rgba(220, 38, 38, ${0.18 * flicker})`
      : r.lightTone === 'cold'
        ? `rgba(176, 212, 232, ${0.13 * flicker})`
        : r.lightTone === 'dim'
          ? `rgba(180, 174, 152, ${0.09 * flicker})`
          : `rgba(245, 184, 92, ${0.15 * flicker})`;
    const cone = ctx.createLinearGradient(lx, ly, lx, r.y + r.h);
    cone.addColorStop(0, coneColor);
    cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lx - 22, ly);
    ctx.lineTo(lx + 22, ly);
    ctx.lineTo(lx + 115, r.y + r.h);
    ctx.lineTo(lx - 115, r.y + r.h);
    ctx.closePath();
    ctx.fill();

    // Caged ceiling light bar
    ctx.fillStyle = '#090d12';
    ctx.fillRect(lx - 22, ly - 6, 44, 6);
    ctx.fillStyle = isEmergencyRed
      ? `rgba(248, 113, 113, ${0.85 * flicker})`
      : r.lightTone === 'cold'
        ? `rgba(220, 238, 248, ${0.82 * flicker})`
        : `rgba(253, 224, 152, ${0.8 * flicker})`;
    ctx.fillRect(lx - 18, ly - 3, 36, 3);
  }

  // Diegetic stenciled concrete wall room label (subtle world signage — NOT a UI badge)
  if (r.label) {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.label, r.x + 22, r.y + 21);
  }

  // Exposed horizontal steel ceiling beam & subtle room-edge ambient occlusion shadows
  const topAO = ctx.createLinearGradient(0, r.y, 0, r.y + 24);
  topAO.addColorStop(0, 'rgba(0,0,0,0.62)');
  topAO.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(r.x, r.y, r.w, 24);

  const botAO = ctx.createLinearGradient(0, r.y + r.h - 18, 0, r.y + r.h);
  botAO.addColorStop(0, 'rgba(0,0,0,0)');
  botAO.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = botAO;
  ctx.fillRect(r.x, r.y + r.h - 18, r.w, 18);

  const leftAO = ctx.createLinearGradient(r.x, 0, r.x + 26, 0);
  leftAO.addColorStop(0, 'rgba(0,0,0,0.58)');
  leftAO.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftAO;
  ctx.fillRect(r.x, r.y, 26, r.h);

  const rightAO = ctx.createLinearGradient(r.x + r.w - 26, 0, r.x + r.w, 0);
  rightAO.addColorStop(0, 'rgba(0,0,0,0)');
  rightAO.addColorStop(1, 'rgba(0,0,0,0.58)');
  ctx.fillStyle = rightAO;
  ctx.fillRect(r.x + r.w - 26, r.y, 26, r.h);

  // Subtle interior cutaway divider wall + OPEN passable blast-doorway frame on room edge
  const doorH = Math.min(92, r.h - 38);
  const drawDoorwayEdge = (edgeX: number, isRight: boolean) => {
    const px = isRight ? edgeX - 10 : edgeX;
    // Upper solid concrete divider header above doorway
    ctx.fillStyle = '#151b23';
    ctx.fillRect(px, r.y, 10, r.h - doorH);
    // Steel doorway lintel & bolted frame
    ctx.fillStyle = '#2c3745';
    ctx.fillRect(px - (isRight ? 2 : 0), r.y + r.h - doorH - 6, 12, 6);
    ctx.fillStyle = '#090d12';
    ctx.fillRect(isRight ? edgeX - 1 : edgeX, r.y, 1, r.h);
    // Small hazard stripe corner marking beside doorway
    ctx.fillStyle = 'rgba(217, 164, 65, 0.32)';
    ctx.fillRect(px + 2, r.y + r.h - doorH - 12, 6, 3);
  };

  if (r.doorLeft) drawDoorwayEdge(r.x, false);
  if (r.doorRight) drawDoorwayEdge(r.x + r.w, true);

  ctx.restore();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  missionId: MissionId,
  hasBuildings = false
): void {
  if (p.kind === 'catwalk' || (hasBuildings && p.kind === 'concrete' && p.h <= 28)) {
    // Heavy cutaway reinforced-concrete & riveted steel I-beam floor slab
    ctx.fillStyle = '#0d1218';
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Top scuffed walkway lip
    ctx.fillStyle = '#384658';
    ctx.fillRect(p.x, p.y, p.w, 4);

    // Mid structural steel girder web with bolted splice plates
    ctx.fillStyle = '#1a232e';
    ctx.fillRect(p.x, p.y + 4, p.w, Math.max(4, p.h - 7));
    ctx.fillStyle = '#283444';
    for (let sx = p.x + 60; sx < p.x + p.w - 20; sx += 140) {
      ctx.fillRect(sx, p.y + 4, 4, p.h - 7);
    }

    // Bottom flange lip + subtle underside conduit pipe
    ctx.fillStyle = '#2b3644';
    ctx.fillRect(p.x, p.y + p.h - 3, p.w, 3);
    if (hasBuildings) {
      ctx.fillStyle = '#151c24';
      ctx.fillRect(p.x + 12, p.y + p.h, p.w - 24, 4);
      // Exposed steel truss rivets
      ctx.fillStyle = '#475569';
      for (let rx = p.x + 16; rx < p.x + p.w - 10; rx += 34) {
        ctx.fillRect(rx, p.y + Math.floor(p.h * 0.5), 2, 2);
      }
    } else {
      // Exterior catwalk guardrail & support columns when outside buildings
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 26);
      ctx.lineTo(p.x + p.w, p.y - 26);
      ctx.stroke();
      for (let x = p.x; x <= p.x + p.w; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, p.y - 26);
        ctx.lineTo(x, p.y);
        ctx.stroke();
      }
      ctx.fillStyle = '#090d14';
      for (let x = p.x + 70; x < p.x + p.w; x += 300) {
        ctx.fillRect(x, p.y + p.h, 18, 155);
      }
    }
  } else {
    ctx.fillStyle = missionId === 6 ? '#241e1a' : '#10151d';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = missionId === 6 ? '#4e3c2f' : '#303e50';
    ctx.fillRect(p.x, p.y, p.w, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.48)';
    ctx.lineWidth = 1;
    for (let x = p.x; x < p.x + p.w; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, p.y);
      ctx.lineTo(x, p.y + p.h);
      ctx.stroke();
    }
  }
}

function drawLadder(ctx: CanvasRenderingContext2D, l: Ladder, hasBuildings = false): void {
  ctx.save();
  if (hasBuildings) {
    // Dark recessed stairwell hatch cutout through the floor slab above
    ctx.fillStyle = 'rgba(4, 6, 10, 0.88)';
    ctx.fillRect(l.x - 10, l.yTop - 3, l.w + 20, 22);

    // Subtle industrial steel staircase flight behind the vertical ladder for clear floor-to-floor reading
    const stairRight = l.x + l.w + 42;
    ctx.strokeStyle = 'rgba(45, 58, 72, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(l.x - 16, l.yBottom);
    ctx.lineTo(stairRight, l.yTop + 2);
    ctx.stroke();
    // Parallel handrail
    ctx.strokeStyle = 'rgba(84, 102, 122, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(l.x - 16, l.yBottom - 26);
    ctx.lineTo(stairRight, l.yTop - 24);
    ctx.stroke();
    // Stair treads
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.lineWidth = 2.2;
    const steps = 8;
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const sx = l.x - 16 + (stairRight - (l.x - 16)) * f;
      const sy = l.yBottom + (l.yTop + 2 - l.yBottom) * f;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy);
      ctx.lineTo(sx + 6, sy);
      ctx.stroke();
    }
  }

  // Climbable steel vertical ladder rails & rungs
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(l.x + 8, l.yTop);
  ctx.lineTo(l.x + 8, l.yBottom);
  ctx.moveTo(l.x + l.w - 8, l.yTop);
  ctx.lineTo(l.x + l.w - 8, l.yBottom);
  ctx.stroke();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#6b7c90';
  for (let y = l.yTop + 14; y < l.yBottom; y += 22) {
    ctx.beginPath();
    ctx.moveTo(l.x + 8, y);
    ctx.lineTo(l.x + l.w - 8, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCover(ctx: CanvasRenderingContext2D, c: CoverBlock): void {
  ctx.save();
  // Ground contact shadow giving visual depth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(c.x + c.w / 2, c.y + c.h + 2, c.w * 0.56, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (c.kind === 'container_red' || c.kind === 'container_blue') {
    const img = getSprite(c.kind === 'container_red' ? PROP_URLS.container_red : PROP_URLS.container_blue);
    if (img) {
      ctx.drawImage(img, c.x, c.y, c.w, c.h);
    } else {
      const base = c.kind === 'container_red' ? '#632124' : '#1b3149';
      const hi = c.kind === 'container_red' ? '#8c3136' : '#2a4c6e';
      const gr = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
      gr.addColorStop(0, hi);
      gr.addColorStop(1, base);
      ctx.fillStyle = gr;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#070a0f';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
  } else if (c.kind === 'crate') {
    const img = getSprite(PROP_URLS.crate);
    if (img) {
      ctx.drawImage(img, c.x - 2, c.y - 2, c.w + 4, c.h + 4);
    } else {
      const gr = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
      gr.addColorStop(0, '#6a5036');
      gr.addColorStop(1, '#3b2b1b');
      ctx.fillStyle = gr;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = '#1b120a';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
  } else if (c.kind === 'pillar') {
    ctx.fillStyle = '#3f3126';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = '#634b39';
    ctx.fillRect(c.x - 4, c.y, c.w + 8, 8);
    ctx.strokeStyle = '#140f0a';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
  } else {
    const img = getSprite(PROP_URLS.barrier);
    if (img) {
      ctx.drawImage(img, c.x - 4, c.y - 3, c.w + 8, c.h + 4);
    } else {
      ctx.fillStyle = c.kind === 'sandbag' ? '#524b3a' : '#2d3748';
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(c.x, c.y, c.w, 4);
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
  }
  ctx.restore();
}

function drawInteractable(ctx: CanvasRenderingContext2D, it: Interactable, time: number): void {
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  if (it.kind === 'exit_door') {
    ctx.fillStyle = it.used ? '#14532d' : '#1b2434';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(it.x, it.y, it.w, it.h);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(it.x + 8, it.y + 44, 10, 6);
  } else if (it.kind === 'terminal_download' || it.kind === 'hack_console') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.strokeStyle = it.used ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(it.x, it.y, it.w, it.h);
    ctx.fillStyle = it.used ? 'rgba(34,197,94,0.4)' : `rgba(239,68,68,${0.32 + pulse * 0.3})`;
    ctx.fillRect(it.x + 10, it.y + 12, it.w - 20, 34);
  } else if (it.kind === 'escape_car') {
    ctx.fillStyle = it.locked ? '#1e293b' : '#26364d';
    ctx.beginPath();
    ctx.roundRect(it.x, it.y + 22, it.w, it.h - 22, 8);
    ctx.fill();
    ctx.fillRect(it.x + 28, it.y, 84, 26);
    ctx.fillStyle = '#090d14';
    ctx.beginPath();
    ctx.arc(it.x + 30, it.y + it.h - 2, 14, 0, Math.PI * 2);
    ctx.arc(it.x + it.w - 30, it.y + it.h - 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = it.locked ? '#64748b' : '#fde68a';
    ctx.fillRect(it.x + it.w - 8, it.y + 30, 8, 10);
  } else if (it.kind === 'prison_cell') {
    ctx.fillStyle = it.used ? '#0f172a' : '#181c24';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    if (!it.used) {
      const count = it.rescuedCount || 2;
      ctx.fillStyle = '#475569';
      for (let i = 0; i < count; i++) {
        const px = it.x + 20 + i * 24;
        ctx.beginPath();
        ctx.arc(px, it.y + 36, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(px - 6, it.y + 44, 12, 34);
      }
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      for (let bx = it.x + 12; bx < it.x + it.w; bx += 16) {
        ctx.beginPath();
        ctx.moveTo(bx, it.y);
        ctx.lineTo(bx, it.y + it.h);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = it.used ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(it.x, it.y, it.w, it.h);
  } else if (it.kind === 'hide_room') {
    // Dark recessed stealth locker/alcove bay
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.strokeStyle = `rgba(148, 163, 184, ${0.35 + pulse * 0.25})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(it.x, it.y, it.w, it.h);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.fillRect(it.x + 6, it.y + 8, it.w - 12, 8);
    ctx.fillRect(it.x + 6, it.y + 20, it.w - 12, 8);
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE', it.x + it.w / 2, it.y + it.h - 10);
  } else if (it.kind === 'keypad_door') {
    ctx.fillStyle = it.used ? '#14532d' : '#1b222c';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.strokeStyle = it.locked ? '#f59e0b' : '#22c55e';
    ctx.lineWidth = 2;
    ctx.strokeRect(it.x, it.y, it.w, it.h);
    // Glowing keypad panel
    ctx.fillStyle = '#090d14';
    ctx.fillRect(it.x + it.w - 18, it.y + 36, 13, 20);
    ctx.fillStyle = it.locked ? (pulse > 0.5 ? '#ef4444' : '#991b1b') : '#22c55e';
    ctx.fillRect(it.x + it.w - 15, it.y + 39, 7, 5);
  }

  if (!it.used && !it.locked) {
    ctx.fillStyle = '#fbbf24';
    const my = it.y - 16 + Math.sin(time * 4.5) * 4;
    ctx.beginPath();
    ctx.moveTo(it.x + it.w / 2, my + 8);
    ctx.lineTo(it.x + it.w / 2 - 6, my);
    ctx.lineTo(it.x + it.w / 2 + 6, my);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  pk: Pickup,
  time: number,
  playerX = -9999,
  playerFootY = -9999
): void {
  ctx.save();
  // Ground pickup squarely ON its supporting surface (missions store y = floorY - 28)
  const surfaceY = pk.y + 28;
  const isPopping = pk.collected && (pk.collectFxTimer ?? 0) > 0;
  const popProg = isPopping ? 1 - (pk.collectFxTimer ?? 0) / 0.32 : 0;
  const rattle = !pk.collected && (pk.pickupAnim ?? 0) > 0 ? Math.sin(time * 52) * 2.2 * (pk.pickupAnim ?? 0) : 0;
  const near = !pk.collected && Math.abs(playerX - pk.x) <= 72 && Math.abs(playerFootY - surfaceY) <= 34;

  // Ground contact shadow
  ctx.fillStyle = `rgba(0,0,0,${isPopping ? 0.45 * (1 - popProg) : 0.5})`;
  ctx.beginPath();
  ctx.ellipse(pk.x, surfaceY + 1, isPopping ? 16 * (1 - popProg * 0.4) : 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(pk.x + rattle, surfaceY - (isPopping ? popProg * 14 : 0));
  if (isPopping) {
    const s = Math.max(0.05, 1 - popProg * 0.72);
    ctx.scale(s, s);
    ctx.globalAlpha = Math.max(0, 1 - popProg);
  }

  // Subtle proximity glow ring when Seyron is inside collection distance
  if (near) {
    const glowR = 18 + Math.sin(time * 6) * 2;
    ctx.strokeStyle = pk.kind === 'medkit' ? 'rgba(74,222,128,0.68)' : 'rgba(251,191,36,0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, -1, glowR, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (pk.kind === 'medkit') {
    // Grounded white/red field medkit case with handle
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5, -21, 10, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(-12, -18, 24, 18, 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-2, -14, 4, 10);
    ctx.fillRect(-5, -11, 10, 4);
  } else if (pk.kind === 'mine') {
    // Grounded directional anti-personnel canister
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, -5, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-8, -9, 16, 4);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -7, 2.2 + Math.sin(time * 8) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (pk.kind === 'key' || pk.kind === 'intel') {
    ctx.fillStyle = pk.kind === 'key' ? '#38bdf8' : '#f59e0b';
    ctx.fillRect(-10, -14, 20, 14);
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-10, -14, 20, 14);
  } else if (pk.kind === 'grenade') {
    ctx.fillStyle = '#365314';
    ctx.beginPath();
    ctx.ellipse(0, -9, 7.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0f08';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-3, -20, 6, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -10, 12, 2.5);
  } else if (pk.kind === 'shield') {
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(11, -17);
    ctx.lineTo(9, -5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-9, -5);
    ctx.lineTo(-11, -17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = 'rgba(186,230,253,0.4)';
    ctx.fillRect(-4, -14, 8, 2.5);
  } else {
    // Grounded olive-drab military steel ammo crate with brass latches & stencil strip
    ctx.fillStyle = '#2d4019';
    ctx.beginPath();
    ctx.roundRect(-14, -17, 28, 17, 2);
    ctx.fill();
    ctx.fillStyle = '#3f5a21';
    ctx.fillRect(-14, -17, 28, 5);
    ctx.strokeStyle = '#0a0f08';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-14, -17, 28, 17);
    // Brass latch clasps & yellow ammo stripe
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-9, -15, 3, 5);
    ctx.fillRect(6, -15, 3, 5);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-11, -8, 22, 2.5);
  }

  // Crisp subtle key badge ONLY when close
  if (near) {
    ctx.fillStyle = 'rgba(9,13,20,0.9)';
    ctx.fillRect(-10, -34, 20, 12);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.strokeRect(-10, -34, 20, 12);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('E', 0, -25);
  }
  ctx.restore();
}

function drawMine(ctx: CanvasRenderingContext2D, m: Landmine, time: number): void {
  ctx.save();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y - 2, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const blink = m.armed && Math.sin(time * 12) > 0;
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(m.x, m.y - 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Multi-joint articulated skeletal side-view military character drawing helper.
 */
function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  len1: number,
  ang1: number,
  len2: number,
  ang2: number,
  width: number,
  color1: string,
  color2: string,
  padColor?: string
): { x: number; y: number } {
  const x2 = x1 + Math.sin(ang1) * len1;
  const y2 = y1 + Math.cos(ang1) * len1;
  const x3 = x2 + Math.sin(ang1 + ang2) * len2;
  const y3 = y2 + Math.cos(ang1 + ang2) * len2;

  ctx.lineCap = 'round';
  ctx.strokeStyle = color1;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = color2;
  ctx.lineWidth = width * 0.88;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();

  if (padColor) {
    ctx.fillStyle = padColor;
    ctx.beginPath();
    ctx.arc(x2, y2, width * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  return { x: x3, y: y3 };
}

const enemyFacingSmooth = new Map<string, number>();

const MISSION_LIGHT_TINT: Record<MissionId, { color: string; alpha: number; brightness: string; saturate: string }> = {
  1: { color: '#3b4a62', alpha: 0.24, brightness: 'brightness(0.92)', saturate: 'saturate(0.86)' },
  2: { color: '#1e3652', alpha: 0.26, brightness: 'brightness(0.9)', saturate: 'saturate(0.84)' },
  3: { color: '#1e2c44', alpha: 0.2, brightness: 'brightness(0.92)', saturate: 'saturate(0.88)' },
  4: { color: '#283645', alpha: 0.25, brightness: 'brightness(0.9)', saturate: 'saturate(0.82)' },
  5: { color: '#1c3a3a', alpha: 0.24, brightness: 'brightness(0.88)', saturate: 'saturate(0.85)' },
  6: { color: '#6b4928', alpha: 0.2, brightness: 'brightness(0.95)', saturate: 'saturate(0.94)' },
};

let tintCanvas: HTMLCanvasElement | null = null;
let tintCtx: CanvasRenderingContext2D | null = null;

/**
 * Draws a transparent character sprite with mission-matched environmental color grading
 * using an offscreen `source-atop` mask so transparent pixels stay 100% crisp (zero box halos).
 */
function drawLitNormalizedSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  anchorX: number,
  footY: number,
  worldPxPerSrc: number,
  facing: 1 | -1,
  pivotX: number,
  missionId: MissionId,
  srcScale = 1,
  squashX = 1,
  squashY = 1,
  hitFlash = false
): void {
  const effectiveScale = worldPxPerSrc * srcScale;
  const dh = img.naturalHeight * effectiveScale * squashY;
  const dw = img.naturalWidth * effectiveScale * squashX;

  if (hitFlash) {
    ctx.save();
    ctx.filter = 'brightness(2.2)';
    drawNormalizedSprite(ctx, img, anchorX, footY, worldPxPerSrc, facing, pivotX, srcScale, squashX, squashY);
    ctx.restore();
    return;
  }

  const grade = MISSION_LIGHT_TINT[missionId] ?? MISSION_LIGHT_TINT[1];
  const cw = Math.max(4, Math.ceil(img.naturalWidth));
  const ch = Math.max(4, Math.ceil(img.naturalHeight));
  if (!tintCanvas) {
    tintCanvas = document.createElement('canvas');
    tintCtx = tintCanvas.getContext('2d');
  }
  if (tintCanvas && tintCtx) {
    if (tintCanvas.width !== cw || tintCanvas.height !== ch) {
      tintCanvas.width = cw;
      tintCanvas.height = ch;
    } else {
      tintCtx.clearRect(0, 0, cw, ch);
    }
    tintCtx.save();
    tintCtx.globalCompositeOperation = 'source-over';
    tintCtx.filter = `${grade.brightness} ${grade.saturate} contrast(1.04)`;
    tintCtx.drawImage(img, 0, 0, cw, ch);
    tintCtx.filter = 'none';
    tintCtx.globalCompositeOperation = 'source-atop';
    tintCtx.fillStyle = grade.color;
    tintCtx.globalAlpha = grade.alpha;
    tintCtx.fillRect(0, 0, cw, ch);
    tintCtx.restore();

    ctx.save();
    ctx.translate(anchorX, footY);
    ctx.scale(facing, 1);
    ctx.drawImage(tintCanvas, -dw * pivotX, -dh, dw, dh);
    ctx.restore();
    return;
  }

  drawNormalizedSprite(ctx, img, anchorX, footY, worldPxPerSrc, facing, pivotX, srcScale, squashX, squashY);
}

function drawArticulatedSeyron(
  ctx: CanvasRenderingContext2D,
  p: RenderContextData['player'],
  time: number,
  missionId: MissionId
): void {
  const cx = p.x + p.w / 2;
  const footY = p.y + p.h;
  const groundY = p.groundYBelow ?? footY;
  const heightAboveGround = Math.max(0, groundY - footY);
  const spd = Math.abs(p.vx);

  // Altitude-aware ground contact shadow projected strictly onto surface below Seyron
  const shadowFade = Math.max(0.18, 1 - heightAboveGround / 170);

  // Hidden inside shadow alcove — render faint stealth outline only
  if (p.hiding) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(cx, footY - 26, 12, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Prone tactical crawl posture using articulated rig
  if (p.prone && !p.parkour) {
    const pose = getParkourPose('prone', 0.5, time);
    if (p.hitFlash > 0) pose.hitFlash = Math.min(1, p.hitFlash * 5);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.54 * shadowFade})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 1, 32, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawArticulatedMilitaryFigure(ctx, cx, footY, p.facing, pose, 1.0, {
      weaponId: p.weaponId,
      scarfSway: -p.facing * 4,
    });
    ctx.restore();
    return;
  }

  // Expressive Vector-inspired parkour & cinematic reaction rig
  if (p.parkour) {
    const pk = p.parkour;
    const prog = pk.kind === 'ledge_hang' ? 0 : Math.min(1, pk.timer / Math.max(0.05, pk.duration));
    const pose = getParkourPose(pk.kind, prog, time);
    if (p.hitFlash > 0) pose.hitFlash = Math.min(1, p.hitFlash * 5);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.48 * shadowFade})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 1, pk.kind === 'slide' ? 34 : 24, 5.2 * shadowFade, 0, 0, Math.PI * 2);
    ctx.fill();
    drawArticulatedMilitaryFigure(ctx, cx, footY, pk.facing, pose, 1.02, {
      weaponId: p.weaponId,
      scarfSway: -pk.facing * Math.min(14, spd * 0.045),
    });
    ctx.restore();
    return;
  }

  if (((p.flinchTimer ?? 0) > 0 || (p.weaponCheckTimer ?? 0) > 0) && spd < 18 && !p.reloading && p.onGround && !p.crouching) {
    const gesture = (p.flinchTimer ?? 0) > 0 ? 'flinch' : 'weapon_check';
    const pose = getCinematicPose(gesture, time);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.52 * shadowFade})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 1, 24, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawArticulatedMilitaryFigure(ctx, cx, footY, p.facing, pose, 1.02, {
      weaponId: p.weaponId,
      rimColor: gesture === 'flinch' ? 'rgba(255, 190, 110, 0.72)' : 'rgba(186, 210, 238, 0.42)',
    });
    ctx.restore();
    return;
  }

  // Pick illustrated animation state mapped strictly to player state.
  // Note: during pickupTimer > 0, Seyron kneels cleanly to collect the crate/ammo box.
  let animKey = 'idle';
  if ((p.pickupTimer ?? 0) > 0) animKey = 'crouch';
  else if (p.reloading) animKey = 'reload';
  else if (p.takedownTimer > 0 || (p.shootFlashTimer ?? 0) > 0 || p.recoil > 0.25) animKey = 'shoot';
  else if (!p.onGround && !p.onLadder) animKey = 'jump';
  else if (p.crouching || p.inCover) animKey = 'crouch';
  else if (spd > 280) animKey = 'sprint';
  else if (spd > 190) animKey = 'run';
  else if (spd > 18) animKey = 'walk';

  const animDef = SEYRON_ANIMS[animKey];
  // Sync cycle phase to physical foot-step phase when moving on ground so feet match steps!
  const phaseClock = animKey === 'walk' || animKey === 'run' || animKey === 'sprint'
    ? p.animPhase / Math.max(0.5, Math.PI)
    : time;
  const framePick = pickAnimFrameWithMeta(animDef, phaseClock);

  if (framePick) {
    const { img: spriteImg, meta } = framePick;
    ctx.save();

    // Altitude-aware ground contact shadow projected strictly onto surface below Seyron
    const shadowFade = Math.max(0.18, 1 - heightAboveGround / 170);
    const shadowW = (animKey === 'crouch' ? 28 : 22) * (0.65 + shadowFade * 0.35);
    ctx.fillStyle = `rgba(0,0,0,${0.54 * shadowFade})`;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 1, shadowW, 5.2 * shadowFade, 0, 0, Math.PI * 2);
    ctx.fill();

    // Micro landing squash, recoil kickback, and subtle momentum lean on turn skids
    const squashY = 1 - p.landSquash * 0.05;
    const squashX = 1 + p.landSquash * 0.04;
    const kickOffset = -p.facing * p.recoil * 4.2;
    const leanSkew = (p.turnSkidTimer ?? 0) > 0 ? -p.facing * 0.14 : animKey === 'sprint' ? p.facing * 0.04 : 0;

    if (leanSkew !== 0) {
      ctx.translate(cx + kickOffset, footY);
      ctx.transform(1, 0, leanSkew, 1, 0, 0);
      ctx.translate(-(cx + kickOffset), -footY);
    }

    drawLitNormalizedSprite(
      ctx,
      spriteImg,
      cx + kickOffset,
      footY,
      SEYRON_PX_PER_SRC,
      p.facing,
      meta.pivotX,
      missionId,
      meta.srcScale ?? 1.0,
      squashX,
      squashY,
      p.hitFlash > 0
    );

    if (p.earpieceActive) {
      const ear = SEYRON_EAR_OFFSETS[animKey] ?? SEYRON_EAR_OFFSETS.idle;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx + kickOffset + p.facing * ear.dx, footY + ear.dy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (p.reloading) {
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(cx - 18, p.y - 20, 36, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cx - 17, p.y - 19, ((time * 1.4) % 1) * 34, 2);
    }
    return;
  }

  // Fallback procedural rig (used ONLY while sprite frame is loading)
  ctx.save();
  ctx.translate(cx, footY);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Landing squash & stretch
  const squashY = 1 - p.landSquash * 0.14;
  const squashX = 1 + p.landSquash * 0.1;
  ctx.scale(p.facing * squashX, squashY);

  if (p.hitFlash > 0) ctx.filter = 'brightness(2.2)';

  const moving = Math.abs(p.vx) > 20 && p.onGround;
  const crouchDrop = p.crouching || p.inCover ? 19 : 0;
  const breathe = Math.sin(time * 2.8) * 1.1;
  const stride = moving ? Math.sin(p.animPhase) : 0;
  const jumpPose = !p.onGround && !p.onLadder;
  const lean = moving ? (Math.abs(p.vx) > 280 ? 0.22 : 0.1) : p.crouching || p.inCover ? 0.24 : 0.04;

  const hipY = -30 + crouchDrop;
  const legAng1 = p.onLadder
    ? Math.sin(time * 9) * 0.5
    : jumpPose
      ? 0.48
      : p.crouching || p.inCover
        ? 0.85
        : stride * 0.52;
  const knee1 = p.onLadder ? -0.6 : jumpPose ? -0.85 : p.crouching || p.inCover ? -1.45 : Math.max(-0.9, -Math.abs(stride) * 0.6);
  const legAng2 = p.onLadder
    ? -Math.sin(time * 9) * 0.5
    : jumpPose
      ? -0.35
      : p.crouching || p.inCover
        ? -0.45
        : -stride * 0.52;
  const knee2 = p.onLadder ? -0.6 : jumpPose ? -0.55 : p.crouching || p.inCover ? -1.15 : Math.max(-0.85, -Math.abs(stride) * 0.5);

  // Back leg
  const f1 = drawLimb(ctx, -2, hipY, 16, legAng2, 16, knee2, 8, '#131922', '#0d121a', '#1f2937');
  ctx.fillStyle = '#070a0f';
  ctx.fillRect(f1.x - 4, f1.y - 2, 11, 5);
  // Front leg
  const f2 = drawLimb(ctx, 2, hipY, 16, legAng1, 16, knee1, 8.5, '#1e2736', '#141c28', '#334155');
  ctx.fillStyle = '#090d14';
  ctx.fillRect(f2.x - 4, f2.y - 2, 12, 5);

  // Torso rotated with athletic lean
  ctx.save();
  ctx.translate(0, hipY + breathe);
  ctx.rotate(lean);

  // Tactical backpack
  ctx.fillStyle = '#12161f';
  ctx.beginPath();
  ctx.roundRect(-15, -26, 9, 20, 3);
  ctx.fill();

  // Torso armor jacket
  ctx.fillStyle = '#1f2735';
  ctx.beginPath();
  ctx.roundRect(-10, -29, 20, 31, 4);
  ctx.fill();
  ctx.strokeStyle = '#090d14';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Tactical plate carrier vest
  ctx.fillStyle = '#0f1722';
  ctx.fillRect(-8, -26, 16, 19);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-4, -22, 8, 5);
  ctx.fillRect(-5, -13, 10, 4);

  // Head & Neck
  ctx.fillStyle = '#b98766';
  ctx.fillRect(-3, -34, 6, 6);
  ctx.beginPath();
  ctx.arc(1, -41, 8.5, 0, Math.PI * 2);
  ctx.fill();
  // Rugged stubble beard
  ctx.fillStyle = '#202226';
  ctx.beginPath();
  ctx.arc(2.5, -38, 6.2, 0.1, Math.PI * 0.95);
  ctx.fill();
  // Short military hair
  ctx.fillStyle = '#0e1014';
  ctx.beginPath();
  ctx.arc(0, -44, 9, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();
  // Brow & focused eye
  ctx.fillStyle = '#090d14';
  ctx.fillRect(3.5, -42.5, 4.5, 1.8);

  // Earpiece glow when talking
  if (p.earpieceActive) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-4.5, -39.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weapon + Recoil + Arms
  const kick = p.recoil * 6;
  ctx.save();
  ctx.translate(2 - kick * 0.4, -21);
  if (p.takedownTimer > 0) {
    drawLimb(ctx, 0, 0, 14, -1.2, 12, -0.3, 6.5, '#1e2736', '#c89572');
  } else {
    ctx.rotate(p.reloading ? 0.35 : -0.05 * p.recoil);
    // Rear support arm
    drawLimb(ctx, -2, 1, 11, 1.15, 12, -0.8, 6, '#151c27', '#0f1722');
    // Detailed weapon silhouette
    ctx.fillStyle = '#0c1017';
    if (p.weaponId === 'pistol') {
      ctx.fillRect(8 - kick, -3, 17, 5);
      ctx.fillRect(10 - kick, 1, 4, 6);
    } else if (p.weaponId === 'shotgun') {
      ctx.fillRect(-2 - kick, -4, 34, 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(12 - kick, 1, 11, 3);
    } else if (p.weaponId === 'vortex') {
      ctx.fillRect(-2 - kick, -5, 36, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(16 - kick, -7, 6, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(8 - kick, 2, 5, 8);
    } else {
      ctx.fillRect(-2 - kick, -4, 34, 6);
      ctx.fillStyle = '#334155';
      ctx.fillRect(12 - kick, -7, 8, 3);
      ctx.fillRect(9 - kick, 2, 4, 8);
    }
    // Front trigger arm
    drawLimb(ctx, -1, 0, 10, 0.95, 10, -0.9, 6.2, '#243041', '#141c28');
  }
  ctx.restore();

  ctx.restore(); // torso
  ctx.restore();

  // Reload micro-bar
  if (p.reloading) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(cx - 18, p.y - 16, 36, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 17, p.y - 15, ((time * 1.8) % 1) * 34, 2);
  }
}

function drawArticulatedEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  time: number,
  showKnockoutIcon: boolean,
  missionId: MissionId = 1
): void {
  ctx.save();
  const cx = e.x + e.w / 2;
  const footY = e.y + e.h;

  // Faint vision cone
  if (e.alive && !e.knockedOut && e.kind !== 'ally' && !e.woundedPleading) {
    const visionRange = e.state === 'COMBAT' ? 290 : 215;
    const coneColor =
      e.state === 'COMBAT' || e.state === 'ALERT'
        ? 'rgba(239, 68, 68, 0.14)'
        : e.state === 'SUSPICIOUS' || e.state === 'SEARCH'
          ? 'rgba(245, 158, 11, 0.14)'
          : 'rgba(148, 163, 184, 0.08)';
    ctx.fillStyle = coneColor;
    ctx.beginPath();
    ctx.moveTo(cx, e.y + 18);
    ctx.lineTo(cx + e.facing * visionRange, e.y - 26);
    ctx.lineTo(cx + e.facing * visionRange, e.y + 62);
    ctx.closePath();
    ctx.fill();
  }

  // Normalized illustrated sprite frames for ERASE Soldier & S.O.U.R (consistent scale + pivots + lighting)
  if (e.kind === 'soldier' || e.kind === 'sour') {
    const bank = e.kind === 'sour' ? SOUR_ANIMS : ERASE_SOLDIER_ANIMS;
    let stateKey = 'idle';
    if (!e.alive || e.knockedOut) stateKey = e.kind === 'sour' ? 'knockdown' : 'dead';
    else if (e.staggerTimer > 0) stateKey = 'hurt';
    else if (e.reloading && e.kind === 'soldier') stateKey = 'reload';
    else if (e.recoil > 0.15 && e.kind === 'soldier') stateKey = 'shoot';
    else if (e.state === 'COMBAT' || e.state === 'ALERT') stateKey = 'aim';
    else if (Math.abs(e.vx) > 8) stateKey = e.kind === 'sour' ? 'walk' : 'patrol';

    const animDef = bank[stateKey];
    const framePick = pickAnimFrameWithMeta(animDef, time + (e.animPhase * 0.08));
    if (framePick) {
      const { img: spriteImg, meta } = framePick;
      ctx.save();
      if (!e.alive || e.knockedOut) {
        const minAlpha = !e.searched ? 0.85 : 0.32;
        ctx.globalAlpha = Math.max(minAlpha, 1 - Math.max(0, e.deadTimer - 0.9) * 0.35);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(cx, footY + 1, 21, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Smooth patrol turning scale so enemies turn with weight instead of snapping
      const prevF = enemyFacingSmooth.get(e.id) ?? e.facing;
      const nextF = prevF + (e.facing - prevF) * 0.24;
      enemyFacingSmooth.set(e.id, Math.abs(nextF - e.facing) < 0.04 ? e.facing : nextF);
      const turnWidth = Math.max(0.22, Math.abs(nextF));
      const turnSign: 1 | -1 = nextF >= 0 ? 1 : -1;

      // Subtle forward athletic tilt when vaulting over crates/cover
      if (e.vaultTimer && e.vaultTimer > 0) {
        ctx.translate(cx, footY - 24);
        ctx.rotate(e.facing * 0.28);
        ctx.translate(-cx, -(footY - 24));
      }

      drawLitNormalizedSprite(
        ctx,
        spriteImg,
        cx - (e.alive ? e.facing * e.recoil * 4.5 : 0),
        footY,
        animDef.worldPxPerSrc,
        e.alive && !e.knockedOut ? turnSign : e.facing,
        meta.pivotX,
        missionId,
        meta.srcScale ?? 1.0,
        e.alive && !e.knockedOut ? turnWidth : 1,
        1,
        e.hitFlash > 0
      );
      ctx.restore();

      // Still render shield dome, alert symbol, health bar & stealth knockout icon!
      drawEnemyOverlays(ctx, e, cx, time, showKnockoutIcon);
      ctx.restore();
      return;
    }
  }

  ctx.translate(cx, footY);
  // Smooth fall/death collapse (fallback procedural rig)
  if (!e.alive || e.knockedOut) {
    const collapse = Math.min(1, e.deadTimer * 4);
    ctx.rotate(e.facing * -Math.PI * 0.48 * collapse);
    const minAlpha = !e.searched && e.kind !== 'ally' ? 0.85 : 0.28;
    ctx.globalAlpha = Math.max(minAlpha, 1 - Math.max(0, e.deadTimer - 0.8) * 0.35);
  }
  ctx.scale(e.facing, 1);

  if (e.hitFlash > 0) ctx.filter = 'brightness(2.3)';

  const stride = Math.abs(e.vx) > 8 && e.alive && !e.woundedPleading ? Math.sin(e.animPhase) : 0;
  const kneel = e.woundedPleading ? 18 : 0;
  const hipY = -30 + kneel;

  const legCol1 = e.kind === 'ally' ? '#2c3d29' : '#0f141d';
  const legCol2 = e.kind === 'ally' ? '#1e2c1c' : '#090c12';
  const f1 = drawLimb(ctx, -2, hipY, 16 - kneel * 0.3, -stride * 0.42, 15 - kneel * 0.3, -0.2, 7.5, legCol1, legCol2);
  ctx.fillStyle = '#05070a';
  ctx.fillRect(f1.x - 4, f1.y - 2, 10, 5);
  const f2 = drawLimb(ctx, 2, hipY, 16 - kneel * 0.3, stride * 0.42, 15 - kneel * 0.3, -0.2, 7.5, legCol1, legCol2);
  ctx.fillStyle = '#05070a';
  ctx.fillRect(f2.x - 4, f2.y - 2, 11, 5);

  // Torso
  ctx.save();
  ctx.translate(0, hipY);
  if (e.staggerTimer > 0) ctx.rotate(-0.22);

  if (e.kind === 'sour') {
    ctx.fillStyle = '#080a0f';
    ctx.beginPath();
    ctx.roundRect(-10, -30, 20, 32, 3);
    ctx.fill();
    // White shirt collar + crimson tie
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-2, -29);
    ctx.lineTo(5, -29);
    ctx.lineTo(1, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, -27, 2, 14);
  } else if (e.kind === 'commander') {
    ctx.fillStyle = '#1d1822';
    ctx.beginPath();
    ctx.roundRect(-13, -33, 26, 35, 4);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10, -29, 20, 8);
  } else if (e.kind === 'ally') {
    ctx.fillStyle = '#365314';
    ctx.beginPath();
    ctx.roundRect(-10, -28, 20, 30, 4);
    ctx.fill();
  } else {
    ctx.fillStyle = '#11161f';
    ctx.beginPath();
    ctx.roundRect(-10, -28, 20, 30, 4);
    ctx.fill();
    ctx.fillStyle = '#252f3f';
    ctx.fillRect(-8, -24, 16, 17);
  }

  // Head
  if (e.kind === 'sour') {
    ctx.fillStyle = '#c89a7a';
    ctx.beginPath();
    ctx.arc(0, -40, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(-9, -49, 18, 6);
    // Agent glasses
    ctx.fillStyle = '#020617';
    ctx.fillRect(2, -43, 7, 4);
    // Earpiece
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-5, -39, 2, 3);
  } else {
    ctx.fillStyle = '#090d14';
    ctx.beginPath();
    ctx.arc(0, -39, 9, 0, Math.PI * 2);
    ctx.fill();
    // Visor / mask optic glint
    ctx.fillStyle = e.kind === 'ally' ? '#a3e635' : e.kind === 'commander' ? '#f59e0b' : '#ef4444';
    ctx.fillRect(3, -41, 5, 2.5);
  }

  // Arm & weapon
  if (!e.woundedPleading && e.alive) {
    const kick = e.recoil * 5;
    drawLimb(ctx, 0, -20, 10, 0.9, 10, -0.8, 6, '#1a202c', '#0f172a');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(2 - kick, -23, 28, 5);
  }

  ctx.restore();
  ctx.restore();

  // S.O.U.R Shield Dome
  if (e.alive && e.kind === 'sour' && (e.shield || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, e.y + e.h / 2, 34, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Commander Weak Point
  if (e.alive && e.kind === 'commander' && e.weakPointActive && !e.woundedPleading) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, e.y + 12, 11 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Alert state symbol (! or ?) — clean, minimal
  if (e.alive && !e.knockedOut && e.kind !== 'ally') {
    if (e.state === 'ALERT' || e.state === 'COMBAT') {
      ctx.save();
      ctx.font = '700 22px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, e.y - 14);
      ctx.restore();
    } else if (e.state === 'SUSPICIOUS' || e.state === 'SEARCH') {
      ctx.save();
      ctx.font = '700 20px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, e.y - 14);
      ctx.restore();
    }

    // Detection arc bar only while actively filling
    if (e.detection > 10 && e.state !== 'COMBAT') {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(cx - 15, e.y - 9, 30, 3.5);
      ctx.fillStyle = e.detection > 65 ? '#ef4444' : '#f59e0b';
      ctx.fillRect(cx - 14, e.y - 8, (e.detection / 100) * 28, 1.5);
    }

    if (e.hp < e.maxHp && e.kind === 'soldier') {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(cx - 16, e.y - 4, 32, 3.5);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx - 15, e.y - 3, (e.hp / e.maxHp) * 30, 1.5);
    }
  }

  // Contextual small STEALTH KNOCKOUT ICON (appears ONLY when takedown is valid!)
  if (showKnockoutIcon) {
    ctx.save();
    const iy = e.y - 26 + Math.sin(time * 7) * 2.5;
    ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, iy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stylized silent-strike crossed blade/chevron icon
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, iy - 5);
    ctx.lineTo(cx + 5, iy + 5);
    ctx.moveTo(cx + 5, iy - 5);
    ctx.lineTo(cx - 5, iy + 5);
    ctx.stroke();
    // Small F indicator pill below ring
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('F', cx, iy + 22);
    ctx.restore();
  }
}

function drawEnemyOverlays(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  cx: number,
  time: number,
  showKnockoutIcon: boolean
): void {
  if (e.alive && e.kind === 'sour' && (e.shield || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, e.y + e.h / 2, 34, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (e.alive && e.kind === 'commander' && e.weakPointActive && !e.woundedPleading) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, e.y + 12, 11 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (e.alive && !e.knockedOut && e.kind !== 'ally') {
    if (e.state === 'ALERT' || e.state === 'COMBAT') {
      ctx.save();
      ctx.font = '700 22px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx, e.y - 18);
      ctx.restore();
    } else if (e.state === 'SUSPICIOUS' || e.state === 'SEARCH') {
      ctx.save();
      ctx.font = '700 20px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx, e.y - 18);
      ctx.restore();
    }
    if (e.detection > 10 && e.state !== 'COMBAT') {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(cx - 15, e.y - 12, 30, 3.5);
      ctx.fillStyle = e.detection > 65 ? '#ef4444' : '#f59e0b';
      ctx.fillRect(cx - 14, e.y - 11, (e.detection / 100) * 28, 1.5);
    }
    if (e.alarmOperator && !e.alarmTriggered) {
      ctx.save();
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = (e.alarmCharge ?? 0) > 0 ? '#ef4444' : '#f59e0b';
      ctx.textAlign = 'center';
      ctx.fillText((e.alarmCharge ?? 0) > 0 ? 'CALLING ALARM' : 'RADIO', cx, e.y - 30);
      if ((e.alarmCharge ?? 0) > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(cx - 18, e.y - 26, 36, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 17, e.y - 25, (e.alarmCharge ?? 0) * 34, 2);
      }
      ctx.restore();
    }
    if (e.hp < e.maxHp && e.kind === 'soldier') {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(cx - 16, e.y - 6, 32, 3.5);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx - 15, e.y - 5, (e.hp / e.maxHp) * 30, 1.5);
    }
  }
  if (showKnockoutIcon) {
    ctx.save();
    const iy = e.y - 30 + Math.sin(time * 7) * 2.5;
    ctx.fillStyle = 'rgba(9, 13, 20, 0.92)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, iy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, iy - 5);
    ctx.lineTo(cx + 5, iy + 5);
    ctx.moveTo(cx + 5, iy - 5);
    ctx.lineTo(cx - 5, iy + 5);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('F', cx, iy + 22);
    ctx.restore();
  }
}

function drawBulletTracer(ctx: CanvasRenderingContext2D, b: Bullet): void {
  ctx.save();
  const len = b.owner === 'turret' ? 32 : 24;
  const ang = Math.atan2(b.vy, b.vx);
  const color =
    b.owner === 'enemy' ? '#f87171' : b.owner === 'ally' ? '#a3e635' : b.owner === 'turret' ? '#fbbf24' : '#fef08a';
  const gr = ctx.createLinearGradient(b.x, b.y, b.x - Math.cos(ang) * len, b.y - Math.sin(ang) * len);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = gr;
  ctx.lineWidth = b.owner === 'turret' ? 3.5 : 2.6;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - Math.cos(ang) * len, b.y - Math.sin(ang) * len);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  ctx.save();
  for (const pt of particles) {
    const prog = 1 - pt.life / Math.max(0.001, pt.maxLife);
    ctx.globalAlpha = Math.max(0, pt.alpha * (pt.kind === 'explosion_fx' ? 1 : pt.life / pt.maxLife));

    if (pt.kind === 'explosion_fx') {
      const fIdx = Math.min(7, Math.max(0, Math.floor(prog * 8)));
      const img = getSprite(EXPLOSION_FRAMES[fIdx]);
      if (img) {
        const expScale = 0.86 + prog * 0.34;
        const drawSz = pt.size * expScale;
        ctx.globalAlpha = Math.max(0, pt.alpha * (prog > 0.72 ? 1 - (prog - 0.72) / 0.28 : 1));
        ctx.drawImage(img, pt.x - drawSz / 2, pt.y - drawSz / 2, drawSz, drawSz);
      }
    } else if (
      pt.kind === 'muzzle_rifle' ||
      pt.kind === 'muzzle_shotgun' ||
      pt.kind === 'muzzle_pistol' ||
      pt.kind === 'spark_metal' ||
      pt.kind === 'impact_concrete' ||
      pt.kind === 'hit_kinetic'
    ) {
      const img = getSprite(VFX_URLS[pt.kind]);
      if (img) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.translate(pt.x, pt.y);
        if (pt.rot !== undefined) ctx.rotate(pt.rot);
        const s = pt.size * (pt.kind === 'hit_kinetic' ? 0.8 + prog * 0.45 : 1);
        ctx.drawImage(img, pt.kind.startsWith('muzzle') ? -s * 0.14 : -s / 2, -s / 2, s, s * 0.72);
        ctx.restore();
      }
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      const r = pt.size * (1.85 - pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2, r), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'casing') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot || 0);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-3.5, -1.4, 7, 2.8);
      ctx.restore();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRainOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, intensity: number): void {
  ctx.save();
  ctx.strokeStyle = `rgba(186, 210, 240, ${intensity * 0.45})`;
  ctx.lineWidth = 1;
  const count = Math.floor(85 * intensity * 2.4);
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const rx = ((i * 97 + time * 190) % (w + 140)) - 70;
    const ry = ((i * 173 + time * 820) % (h + 100)) - 50;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 9, ry + 26);
  }
  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// MISSION 03: VEHICLE CHASE
// =========================================================================
function renderVehicleChase(ctx: CanvasRenderingContext2D, w: number, h: number, data: RenderContextData): void {
  const pal = THEME_PALETTES.highway;
  drawSkyAndMoon(ctx, w, h, pal, data.time, data.roadScroll * 0.15, false, 3);
  const hwLoaded = drawParallaxEnvImage(ctx, 'highway', w, h, data.roadScroll * 0.14, 0.82, 1.06);
  if (!hwLoaded) {
    ctx.fillStyle = '#0d1422';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56);
    for (let x = 0; x <= w + 60; x += 60) {
      ctx.lineTo(x, h * 0.46 + Math.sin((x + data.roadScroll * 0.08) * 0.008) * 32);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  const roadTop = h * 0.52;
  const roadH = h * 0.42;
  ctx.fillStyle = '#181c26';
  ctx.fillRect(0, roadTop, w, roadH);
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, roadTop - 6, w, 6);

  const lOff = -(data.roadScroll % 260);
  for (let x = lOff; x < w + 260; x += 260) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, roadTop - 115, 6, 115);
    ctx.fillRect(x, roadTop - 115, 28, 5);
    const cone = ctx.createLinearGradient(x + 22, roadTop - 110, x + 22, roadTop + 90);
    cone.addColorStop(0, 'rgba(255, 198, 112, 0.25)');
    cone.addColorStop(1, 'rgba(255, 198, 112, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x + 16, roadTop - 110);
    ctx.lineTo(x + 28, roadTop - 110);
    ctx.lineTo(x + 88, roadTop + 90);
    ctx.lineTo(x - 42, roadTop + 90);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  const dashOff = -(data.roadScroll % 90);
  for (let lane = 1; lane < 3; lane++) {
    const ly = roadTop + (roadH / 3) * lane;
    for (let x = dashOff; x < w + 90; x += 90) ctx.fillRect(x, ly - 2, 46, 4);
  }

  const laneToY = (lane: number) => roadTop + (lane + 0.52) * (roadH / 3);
  const scaleX = w / 1280;
  const scaleY = h / 720;

  for (const hz of data.hazards) {
    if (!hz.active) continue;
    const hx = (hz.x - data.roadScroll) * scaleX;
    if (hx < -120 || hx > w + 120) continue;
    const hy = laneToY(hz.lane);
    if (hz.kind === 'gas_drum') {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(hx - 18, hy - 36, 36, 38);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(hx - 18, hy - 22, 36, 8);
    } else if (hz.kind === 'barricade') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(hx - 36, hy - 28, 72, 30);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(hx - 34, hy - 22, 68, 7);
    } else {
      ctx.fillStyle = '#4e3c29';
      ctx.fillRect(hx - 24, hy - 32, 48, 32);
    }
  }

  const sorted = [...data.vehicles].sort((a, b) => a.lane - b.lane);
  for (const v of sorted) {
    if (!v.alive) continue;
    const vx = v.x * scaleX;
    const vy = laneToY(v.lane);
    const susp = Math.sin(data.time * 18 + v.x * 0.05) * 1.4;
    ctx.save();
    ctx.translate(vx + data.shakeX, vy + susp + data.shakeY);
    if (v.hitFlash > 0) ctx.filter = 'brightness(2)';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 12 - susp, v.w * 0.48, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = v.kind === 'player' ? '#253549' : v.kind === 'erase_truck' ? '#171923' : '#261419';
    ctx.beginPath();
    ctx.roundRect(-v.w / 2, -v.h * 0.52, v.w, v.h * 0.62, 8);
    ctx.fill();
    ctx.fillRect(-v.w * 0.28, -v.h * 0.88, v.w * 0.54, v.h * 0.4);
    ctx.fillStyle = v.kind === 'player' ? '#475569' : '#7f1d1d';
    ctx.fillRect(-v.w * 0.2, -v.h * 0.8, v.w * 0.38, v.h * 0.26);

    // Leaning shooter silhouette inside car side window!
    if (v.kind === 'player') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-v.w * 0.14, -v.h * 0.72, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-v.w * 0.24, -v.h * 0.66, 16, 4);
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(v.w * 0.12, -v.h * 0.72, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(v.w * 0.12, -v.h * 0.66, 16, 3.5);
    }

    ctx.fillStyle = '#fde68a';
    ctx.fillRect(v.w / 2 - 6, -v.h * 0.38, 8, 10);

    // Rotating wheels with spinning spokes
    for (const wx of [-v.w * 0.3, v.w * 0.3]) {
      ctx.fillStyle = '#070a0f';
      ctx.beginPath();
      ctx.arc(wx, 6, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      const spoke = data.roadScroll * 0.06;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(spoke) * 9, 6 + Math.sin(spoke) * 9);
      ctx.lineTo(wx - Math.cos(spoke) * 9, 6 - Math.sin(spoke) * 9);
      ctx.moveTo(wx + Math.cos(spoke + 1.57) * 9, 6 + Math.sin(spoke + 1.57) * 9);
      ctx.lineTo(wx - Math.cos(spoke + 1.57) * 9, 6 - Math.sin(spoke + 1.57) * 9);
      ctx.stroke();
    }

    if (v.kind !== 'player') {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-42, -v.h - 14, 84, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-41, -v.h - 13, (v.hp / v.maxHp) * 82, 5);
    }
    ctx.restore();
  }

  for (const b of data.bullets) {
    drawBulletTracer(ctx, { ...b, x: b.x * scaleX, y: b.y * scaleY });
  }
  drawParticles(
    ctx,
    data.particles.map((pt) => ({
      ...pt,
      x: pt.x * scaleX,
      y: pt.y * scaleY,
      size: pt.size * scaleY,
    }))
  );
  if (data.quality !== 'low') drawRainOverlay(ctx, w, h, data.time, 0.25);
}

// =========================================================================
// MISSION 05: DEFENSE MACHINE TURRET POV
// =========================================================================
function renderTurretPOV(ctx: CanvasRenderingContext2D, w: number, h: number, data: RenderContextData): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#070a0f');
  bg.addColorStop(0.5, '#111a1e');
  bg.addColorStop(1, '#1a2428');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const labLoaded = drawParallaxEnvImage(ctx, 'lab', w, h, 0, 0.72, 1.04);

  const warning = data.turretHp / data.turretMaxHp <= 0.25;
  const flash = warning ? (Math.sin(data.time * 14) > 0 ? 0.24 : 0.06) : 0.04;
  ctx.fillStyle = `rgba(220, 38, 38, ${flash})`;
  ctx.fillRect(0, 0, w, h);

  if (!labLoaded) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 4;
    for (let x = 120; x < w; x += 210) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.fillStyle = '#0e151a';
    ctx.fillRect(0, h * 0.45, w, h * 0.55);
  } else {
    ctx.fillStyle = 'rgba(5, 10, 14, 0.48)';
    ctx.fillRect(0, h * 0.48, w, h * 0.52);
  }

  const scaleX = w / 1280;
  // Sort by laneY so nearer zombies naturally overlap farther ones
  const sortedZombies = [...data.zombies].sort((a, b) => a.laneY - b.laneY);

  for (const z of sortedZombies) {
    if (!z.alive && z.deadTimer > 2.4) continue;
    const zx = z.x * scaleX + data.shakeX;
    const zy = (z.laneY / 720) * h + data.shakeY;
    if (zx > w + 120) continue;

    const bank = ZOMBIE_ANIMS[z.variant || 'hazmat'];
    let zState: 'walk' | 'attack' | 'hurt' | 'dead' = 'walk';
    if (!z.alive) zState = 'dead';
    else if (z.hurtTimer > 0) zState = 'hurt';
    else if (z.attacking) zState = 'attack';

    const def = bank[zState];
    const sprite = pickAnimFrame(def, z.animPhase * 0.25);
    const footY = zy + 28 * z.scale;

    if (sprite) {
      ctx.save();
      if (!z.alive) {
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (z.deadTimer - 1.1) / 1.3));
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(zx, footY, 26 * z.scale, 7 * z.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (z.hitFlash > 0) ctx.filter = 'brightness(2.3)';
      // Source zombie sheets face RIGHT; flip horizontally (-1) so they charge LEFT at the turret
      const baseH = 98 * z.scale * def.heightScale;
      const lungeBump = z.attacking && z.alive ? -Math.abs(Math.sin(data.time * 12 + z.animPhase)) * 6 : 0;
      drawAnchoredSprite(ctx, sprite, zx + lungeBump, footY, baseH, -1, 1, 1, 0.5);

      if (z.alive && z.hp < z.maxHp) {
        ctx.filter = 'none';
        const barY = footY - baseH - 10;
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(zx - 22, barY, 44, 5);
        ctx.fillStyle = z.variant === 'brute' ? '#f59e0b' : '#84cc16';
        ctx.fillRect(zx - 21, barY + 1, Math.max(0, z.hp / z.maxHp) * 42, 3);
      }
      ctx.restore();
      continue;
    }

    if (!z.alive) continue;
    ctx.save();
    ctx.translate(zx, zy);
    ctx.scale(z.scale, z.scale);
    if (z.hitFlash > 0) ctx.filter = 'brightness(2.5)';

    const sway = Math.sin(z.animPhase) * 6;
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawLimb(ctx, -4, 0, 14, sway * 0.04, 14, 0.1, 7, '#1f2937', '#111827');
    drawLimb(ctx, 4, 0, 14, -sway * 0.04, 14, 0.1, 7, '#1f2937', '#111827');
    ctx.fillStyle = '#3f4f44';
    ctx.beginPath();
    ctx.roundRect(-12 + sway * 0.18, -36, 24, 38, 4);
    ctx.fill();
    ctx.fillStyle = '#657a67';
    ctx.fillRect(-30, -30 + sway * 0.3, 20, 6);
    ctx.fillRect(-26, -22 - sway * 0.3, 18, 6);
    ctx.beginPath();
    ctx.arc(-2 + sway * 0.18, -46, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bef264';
    ctx.fillRect(-9, -49, 4, 3);
    if (z.hp < z.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(-18, -66, 36, 4);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(-17, -65, (z.hp / z.maxHp) * 34, 2);
    }
    ctx.restore();
  }

  ctx.save();
  const gunX = 48;
  const gunY = h * 0.62;
  const ang = Math.atan2(data.turretAimY - gunY, data.turretAimX - gunX);
  ctx.translate(gunX, gunY);
  ctx.rotate(Math.max(-0.55, Math.min(0.45, ang)));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, -18, 92, 36);
  ctx.fillStyle = '#334155';
  ctx.fillRect(88, -10, 44, 7);
  ctx.fillRect(88, 3, 44, 7);
  ctx.restore();

  for (const b of data.bullets) drawBulletTracer(ctx, { ...b, x: b.x * scaleX, y: (b.y / 720) * h });
  drawParticles(ctx, data.particles.map((p) => ({ ...p, x: p.x * scaleX, y: (p.y / 720) * h })));

  ctx.save();
  ctx.strokeStyle = warning ? '#ef4444' : '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(data.turretAimX, data.turretAimY, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(data.turretAimX - 32, data.turretAimY);
  ctx.lineTo(data.turretAimX - 10, data.turretAimY);
  ctx.moveTo(data.turretAimX + 10, data.turretAimY);
  ctx.lineTo(data.turretAimX + 32, data.turretAimY);
  ctx.moveTo(data.turretAimX, data.turretAimY - 32);
  ctx.lineTo(data.turretAimX, data.turretAimY - 10);
  ctx.moveTo(data.turretAimX, data.turretAimY + 10);
  ctx.lineTo(data.turretAimX, data.turretAimY + 32);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
}

// =========================================================================
// MISSION 06 PHASE 2: ARTICULATED HAND-TO-HAND SHOWDOWN
// =========================================================================
function renderHandToHand(ctx: CanvasRenderingContext2D, w: number, h: number, data: RenderContextData): void {
  const pal = THEME_PALETTES.temple;
  drawSkyAndMoon(ctx, w, h, pal, data.time, 0, false, 6);
  const groundY = h * 0.78;
  const templeLoaded = drawParallaxEnvImage(ctx, 'temple', w, h, 0, 0.85, 1.04);
  if (!templeLoaded) {
    drawTempleBackdrop(ctx, w * 0.5, groundY, data.time);
  } else {
    const aura = ctx.createRadialGradient(w * 0.5, groundY - 120, 30, w * 0.5, groundY - 120, 420);
    aura.addColorStop(0, 'rgba(251, 191, 36, 0.14)');
    aura.addColorStop(1, 'rgba(8, 6, 6, 0.55)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);
  }
  drawMuruganStatueShrine(ctx, w * 0.5, groundY, Math.min(250, h * 0.42), data.time);

  ctx.fillStyle = 'rgba(24, 18, 14, 0.82)';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = '#5c4636';
  ctx.fillRect(0, groundY, w, 4);

  const scaleX = w / 1000;
  if (data.playerFighter) drawArticulatedFighter(ctx, data.playerFighter, scaleX, groundY, false, data.shakeX, data.shakeY, data.time);
  if (data.sourFighter) drawArticulatedFighter(ctx, data.sourFighter, scaleX, groundY, true, data.shakeX, data.shakeY, data.time);
  drawParticles(ctx, data.particles.map((p) => ({ ...p, x: p.x * scaleX, y: groundY - (590 - p.y) })));
}

function drawArticulatedFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterState,
  scaleX: number,
  groundY: number,
  isSour: boolean,
  shakeX: number,
  shakeY: number,
  time: number
): void {
  const fx = f.x * scaleX + shakeX;
  const fy = groundY + f.y + shakeY;

  // Real illustrated 16-pose H2H animation set for S.O.U.R
  if (isSour) {
    let key = 'guard';
    if (f.state === 'knockdown') key = 'knockdown';
    else if (f.state === 'recovery') key = 'recovery';
    else if (f.state === 'stagger') key = 'stagger';
    else if (f.state === 'hurt') key = 'hurt';
    else if (f.state === 'dodge') key = 'dodge';
    else if (f.state === 'jump_kick') key = 'jump_kick';
    else if (f.state === 'kick') key = 'kick';
    else if (f.state === 'light') key = 'light';
    else if (f.state === 'heavy') key = 'heavy';
    else if (f.state === 'counter') key = 'counter';
    else if (f.state === 'break') key = 'punch';
    else if (f.state === 'move') key = 'walk';
    else if (f.state === 'block') key = 'guard';
    else if (f.state === 'idle') key = 'idle';

    const def = SOUR_ANIMS[key];
    const framePick = pickAnimFrameWithMeta(def, time);
    if (framePick) {
      const { img, meta } = framePick;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(fx, groundY, 36, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (f.state === 'dodge') ctx.globalAlpha = 0.72;
      // jump_kick.png kicks LEFT in source sheet; flip facing so it drives toward opponent
      const drawFacing: 1 | -1 = key === 'jump_kick' ? (f.facing === 1 ? -1 : 1) : f.facing;
      const airborneLift = key === 'jump_kick' ? -24 : 0;
      // Normalize using SOUR_H2H_PX_PER_SRC * meta.srcScale so 350px and 680px poses are 100% locked!
      drawLitNormalizedSprite(
        ctx,
        img,
        fx,
        fy + airborneLift,
        SOUR_H2H_PX_PER_SRC,
        drawFacing,
        meta.pivotX,
        6,
        meta.srcScale ?? 1.0,
        1,
        1,
        f.state === 'hurt'
      );
      // Expressive Hollow Knight / Shadow Fight crescent smear trail on S.O.U.R's attacks
      const sDur = f.duration || 0.36;
      const sProg = 1 - Math.max(0, f.timer) / sDur;
      const isSourAtk = f.state === 'light' || f.state === 'heavy' || f.state === 'kick' || f.state === 'jump_kick' || f.state === 'counter';
      if (isSourAtk && sProg > 0.22 && sProg < 0.78) {
        ctx.save();
        ctx.translate(fx, fy - 86);
        ctx.scale(f.facing, 1);
        ctx.globalAlpha = Math.sin(((sProg - 0.22) / 0.56) * Math.PI) * 0.85;
        ctx.strokeStyle = f.state === 'heavy' || f.state === 'counter' ? '#ef4444' : '#f97316';
        ctx.lineWidth = f.state === 'heavy' ? 18 : 11;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(24, f.state === 'kick' ? 18 : -8, f.state === 'heavy' ? 68 : 52, -1.05, 0.55);
        ctx.stroke();
        ctx.restore();
      }
      if (f.state === 'stagger') {
        ctx.font = '700 15px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        ctx.fillText('STAGGER · PUNISH!', fx, fy - 180);
      }
      ctx.restore();
      return;
    }
  } else {
    // Full Street Fighter / Shadow Fight articulated H2H combat rig for Seyron!
    const pDur = f.duration || 0.32;
    const prog = Math.max(0, Math.min(1, 1 - f.timer / Math.max(0.05, pDur)));
    const pose = getFighterPose(f.state, prog, time, (f.vx ?? 0) / 260);
    if ((f.hitFlash ?? 0) > 0) pose.hitFlash = Math.min(1, f.hitFlash ?? 0);

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(fx, groundY, 38, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Scale 1.98x matches S.O.U.R's height (~152px tall) cleanly in the temple arena
    drawArticulatedMilitaryFigure(ctx, fx, fy, f.facing, pose, 1.98, {
      rimColor: 'rgba(253, 224, 148, 0.55)',
      scarfSway: -f.facing * (10 + Math.abs(f.vx ?? 0) * 0.06),
    });

    if (f.state === 'parry') {
      ctx.font = '700 16px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText('PARRY!', fx, fy - 178);
    } else if (f.state === 'finisher') {
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#fb923c';
      ctx.textAlign = 'center';
      ctx.fillText('FINISHER', fx, fy - 188);
    } else if (f.state === 'stagger') {
      ctx.font = '700 15px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#f87171';
      ctx.textAlign = 'center';
      ctx.fillText('GUARD BROKEN', fx, fy - 174);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.beginPath();
  ctx.ellipse(0, -f.y, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(f.facing * 1.5, 1.5);
  if (f.state === 'knockdown') {
    ctx.rotate(-Math.PI * 0.48);
  } else if (f.state === 'recovery') {
    ctx.rotate(-Math.PI * 0.2);
  } else if (f.state === 'stagger' || f.state === 'hurt') {
    ctx.rotate(-0.18);
  } else if (f.state === 'dodge') {
    ctx.rotate(-0.28);
    ctx.globalAlpha = 0.72;
  }

  if (f.state === 'hurt') ctx.filter = 'brightness(2)';

  const stride = f.state === 'move' ? Math.sin(time * 12) * 0.45 : 0;
  const isKick = f.state === 'kick' || f.state === 'jump_kick';
  const isPunch = f.state === 'light' || f.state === 'heavy' || f.state === 'counter' || f.state === 'break';

  const legCol = isSour ? '#090b10' : '#1a2230';
  const bootCol = '#05070a';
  // Back leg
  drawLimb(ctx, -4, -34, 18, -0.25 - stride, 17, -0.1, 8, legCol, bootCol);
  // Front leg (kicks extend dynamically)
  if (isKick) {
    drawLimb(ctx, 4, -34, 20, f.state === 'jump_kick' ? 1.45 : 1.32, 18, 0.05, 8.5, legCol, bootCol);
  } else {
    drawLimb(ctx, 4, -34, 18, 0.2 + stride, 17, -0.1, 8, legCol, bootCol);
  }

  // Torso
  ctx.fillStyle = isSour ? '#0a0d13' : '#1f2836';
  ctx.beginPath();
  ctx.roundRect(-12, -70, 24, 38, 4);
  ctx.fill();
  if (isSour) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-2, -69);
    ctx.lineTo(5, -69);
    ctx.lineTo(1, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, -67, 2, 15);
  } else {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-9, -65, 18, 22);
  }

  // Head
  ctx.fillStyle = '#c89572';
  ctx.beginPath();
  ctx.arc(0, -80, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-10, -90, 20, 7);
  if (isSour) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(2, -82, 8, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-6, -79, 2, 3);
  } else {
    ctx.fillStyle = '#242428';
    ctx.beginPath();
    ctx.arc(3, -76, 6.5, 0, Math.PI);
    ctx.fill();
  }

  // Arms
  if (f.state === 'block') {
    drawLimb(ctx, 4, -62, 12, 1.3, 13, -1.6, 7, isSour ? '#111620' : '#253142', '#c89572');
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, -80);
    ctx.lineTo(20, -38);
    ctx.stroke();
  } else if (isPunch) {
    const ext = f.state === 'heavy' || f.state === 'break' || f.state === 'counter' ? 1.55 : 1.38;
    drawLimb(ctx, 4, -62, 14, ext, 14, 0, 7, isSour ? '#111620' : '#253142', '#c89572');
    if (f.state === 'break' || f.state === 'counter' || f.state === 'heavy') {
      ctx.fillStyle = f.state === 'break' ? '#f59e0b' : '#ef4444';
      ctx.beginPath();
      ctx.arc(32, -62, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawLimb(ctx, 4, -62, 12, 0.7, 12, -1.1, 6.5, isSour ? '#111620' : '#253142', '#c89572');
  }

  if (f.state === 'stagger') {
    ctx.scale(f.facing, 1);
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText('STAGGER', 0, -104);
  }

  ctx.restore();
}

// =========================================================================
// MISSION 06 FINALE: LIVE ANIMATED DEIVA REUNION (Canvas 2D)
// =========================================================================
function renderLiveReunion(ctx: CanvasRenderingContext2D, w: number, h: number, data: RenderContextData): void {
  const prog = Math.max(0, Math.min(1, data.reunionProgress ?? 0));
  const groundY = h * 0.78;

  // Dawn-breaking temple sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0f1320');
  sky.addColorStop(0.55, '#2b1e1c');
  sky.addColorStop(1, '#1c120d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  drawParallaxEnvImage(ctx, 'temple', w, h, 0, 0.72, 1.04);

  const glow = ctx.createRadialGradient(w * 0.5, groundY - 140, 20, w * 0.5, groundY - 140, w * 0.45);
  glow.addColorStop(0, `rgba(251, 191, 36, ${0.18 + prog * 0.18})`);
  glow.addColorStop(1, 'rgba(10, 7, 6, 0.52)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Lord Murugan sanctum statue centered behind reunion
  drawMuruganStatueShrine(ctx, w * 0.5, groundY, Math.min(280, h * 0.46), data.time);

  ctx.fillStyle = 'rgba(22, 16, 12, 0.88)';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = '#6c4d32';
  ctx.fillRect(0, groundY, w, 3);

  // Exhausted Seyron kneeling on left-center, lowering his guard
  const seyronX = w * 0.43;
  const seyronPose = getCinematicPose(prog > 0.55 ? 'salute' : 'kneel', data.time);
  drawArticulatedMilitaryFigure(ctx, seyronX, groundY, 1, seyronPose, 1.9, {
    rimColor: 'rgba(253, 224, 148, 0.7)',
    scarfSway: -6,
  });

  // Brotherhood soldiers approaching and saluting respectfully on the far left
  const allyOffset = Math.max(0, 1 - prog * 2.1) * 90;
  for (const ax of [w * 0.19 - allyOffset, w * 0.27 - allyOffset]) {
    drawArticulatedMilitaryFigure(ctx, ax, groundY, 1, getCinematicPose('salute', data.time + 0.2), 1.68, {
      rimColor: 'rgba(251, 191, 36, 0.45)',
    });
  }

  // Child Deiva running smoothly across the courtyard into Seyron's arms!
  const runT = Math.min(1, Math.max(0, (prog - 0.1) / 0.52));
  const ease = 1 - Math.pow(1 - runT, 2.2);
  const deivaX = w * 0.86 + (seyronX + 34 - w * 0.86) * ease;
  const bob = runT < 1 ? Math.abs(Math.sin(data.time * 13)) * 7 : Math.sin(data.time * 2.4) * 1.4;
  ctx.save();
  ctx.translate(deivaX, groundY - bob);
  // Warm grounded shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, bob, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Small running girl figure
  const legSwing = runT < 1 ? Math.sin(data.time * 13) * 0.55 : 0;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -24);
  ctx.lineTo(-2 - legSwing * 14, 0);
  ctx.moveTo(2, -24);
  ctx.lineTo(2 + legSwing * 14, 0);
  ctx.stroke();
  // Warm mustard-gold dress
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.lineTo(10, -22);
  ctx.lineTo(13, -10);
  ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.roundRect(-7, -44, 14, 24, 4);
  ctx.fill();
  // Head & outstretched arms when close
  ctx.fillStyle = '#c89572';
  ctx.beginPath();
  ctx.arc(0, -53, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17110d';
  ctx.beginPath();
  ctx.arc(2, -55, 8.5, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  ctx.strokeStyle = '#c89572';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-4, -39);
  ctx.lineTo(runT > 0.72 ? -22 : -15, runT > 0.72 ? -42 : -33);
  ctx.stroke();
  ctx.restore();

  // Soft embrace glow once Deiva reaches Seyron
  if (runT >= 0.92) {
    const hugAura = ctx.createRadialGradient(seyronX + 18, groundY - 58, 8, seyronX + 18, groundY - 58, 95);
    hugAura.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
    hugAura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = hugAura;
    ctx.beginPath();
    ctx.arc(seyronX + 18, groundY - 58, 95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle cinematic letterbox bars & caption
  const barH = Math.max(40, h * 0.085);
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  ctx.font = '700 18px "Chakra Petch", sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.fillText(
    runT < 0.88 ? '“DAD…!”' : '“I FOUND YOU, DEIVA. YOU’RE SAFE.”',
    w / 2,
    h - barH * 0.45
  );
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText('PRESS ENTER / CLICK TO CONTINUE', w - 24, barH * 0.62);
}
