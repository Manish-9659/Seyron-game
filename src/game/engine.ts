import { audio } from './audio';
import { DIFFICULTY_CONFIGS, PHYSICS, WEAPONS, WORLD_GROUND_Y } from './constants';
import {
  buildEnvFxForMission,
  createEmptyEnvFx,
  emitEnvBlastImpulse,
  EnvFxState,
  updateEnvFx,
} from './envEffects';
import { buildMissionLevel } from './missions';
import { renderGameFrame } from './renderer';
import { SEYRON_MUZZLE_OFFSETS } from './sprites';
import {
  BuildingRoom,
  BuildingShell,
  Bullet,
  CoverBlock,
  Difficulty,
  Enemy,
  FighterState,
  GameScreen,
  GameSettings,
  GameSnapshot,
  GrenadeEntity,
  InputState,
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
  VehicleEntity,
  WeaponId,
  ZombieEntity,
} from './types';

export interface EngineCallbacks {
  onSnapshot: (snap: GameSnapshot) => void;
  onEvent: (
    event:
      | { type: 'MISSION_01_EXIT' }
      | { type: 'MISSION_02_ALARM' }
      | { type: 'MISSION_02_COMPLETE' }
      | { type: 'MISSION_03_MIDCALL' }
      | { type: 'MISSION_03_COMPLETE' }
      | { type: 'MISSION_04_COMMANDER_PLEAD' }
      | { type: 'MISSION_04_COMMANDER_SHOT' }
      | { type: 'MISSION_04_COMMANDER_KNOCKOUT' }
      | { type: 'MISSION_04_COMPLETE' }
      | { type: 'MISSION_05_OPEN_HACK' }
      | { type: 'MISSION_05_COMPLETE' }
      | { type: 'MISSION_06_GUN_DROP' }
      | { type: 'MISSION_06_COMPLETE' }
      | { type: 'OPEN_KEYPAD'; doorId: string; label: string; clue?: string }
      | { type: 'MISSION_FAILED'; reason: string }
  ) => void;
}

function aabbOverlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function segmentIntersectsRect(x1: number, y1: number, x2: number, y2: number, rx: number, ry: number, rw: number, rh: number): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks: Array<[number, number]> = [
    [-dx, x1 - rx],
    [dx, rx + rw - x1],
    [-dy, y1 - ry],
    [dy, ry + rh - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: EngineCallbacks;
  private rafId: number | null = null;
  private lastTs = 0;
  private snapTimer = 0;
  private time = 0;
  private hitStop = 0;
  private slowMoTimer = 0;
  private shakeTimer = 0;
  private shakeMag = 0;

  private screen: GameScreen = 'LOADING';
  private missionId: MissionId = 1;
  private difficulty: Difficulty = 'normal';
  private mode: MissionMode = 'SIDE_SCROLL';
  private settings: GameSettings = {
    musicVolume: 0.45,
    sfxVolume: 0.78,
    voiceVolume: 0.9,
    sensitivity: 1,
    difficulty: 'normal',
    quality: 'high',
    showTouchControls: 'auto',
  };

  private input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    sprint: false,
    jump: false,
    crouch: false,
    shoot: false,
    reload: false,
    interact: false,
    takedown: false,
    mine: false,
    medkit: false,
    grenade: false,
    prone: false,
    aimX: 0,
    aimY: 0,
    mouseScreenX: 640,
    mouseScreenY: 360,
    useMouseAim: false,
    h2hLight: false,
    h2hHeavy: false,
    h2hKick: false,
    h2hBlock: false,
    h2hDodge: false,
    h2hCounter: false,
    h2hBreak: false,
    h2hJump: false,
  };
  private prevJump = false;
  private prevInteract = false;
  private prevTakedown = false;
  private prevMine = false;
  private prevMedkit = false;
  private prevGrenade = false;
  private prevProne = false;
  private prevReload = false;
  private prevShoot = false;
  private prevUp = false;
  private prevDown = false;
  private wasOnGround = true;

  // World
  private worldW = 2800;
  private worldH = 760;
  private platforms: Platform[] = [];
  private ladders: Ladder[] = [];
  private covers: CoverBlock[] = [];
  private pickups: Pickup[] = [];
  private interactables: Interactable[] = [];
  private buildings: BuildingShell[] = [];
  private rooms: BuildingRoom[] = [];
  private mines: Landmine[] = [];
  private grenades: GrenadeEntity[] = [];
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private envFx: EnvFxState = createEmptyEnvFx();

  // Camera
  private camX = 400;
  private camY = 420;
  private camZoom = 1;

  // Player
  private player = {
    x: 100,
    y: WORLD_GROUND_Y - PHYSICS.PLAYER_H,
    vx: 0,
    vy: 0,
    w: PHYSICS.PLAYER_W,
    h: PHYSICS.PLAYER_H,
    facing: 1 as 1 | -1,
    hp: 100,
    maxHp: 100,
    shield: 40,
    maxShield: 100,
    stamina: 100,
    maxStamina: 100,
    onGround: false,
    onLadder: false,
    crouching: false,
    hiding: false,
    inCover: false,
    coverId: null as string | null,
    weaponId: 'rifle' as WeaponId,
    unlockedWeapons: ['rifle', 'pistol', 'shotgun'] as WeaponId[],
    magAmmo: { rifle: 30, pistol: 15, shotgun: 8, vortex: 36 } as Record<WeaponId, number>,
    reserveAmmo: { rifle: 90, pistol: 45, shotgun: 24, vortex: 72 } as Record<WeaponId, number>,
    fireCooldown: 0,
    reloading: false,
    reloadTimer: 0,
    reloadStage: 0,
    medkits: 2,
    mines: 2,
    grenades: 2,
    animPhase: 0,
    prevAnimPhase: 0,
    stepTimer: 0,
    hitFlash: 0,
    recoil: 0,
    shootFlashTimer: 0,
    landSquash: 0,
    takedownTimer: 0,
    pickupTimer: 0,
    pickupTargetId: null as string | null,
    pickupCommitted: false,
    earpieceActive: false,
    coverTarget: null as { x: number; y: number } | null,
    parkour: null as ParkourState | null,
    parkourCooldown: 0,
    prevFacing: 1 as 1 | -1,
    turnSkidTimer: 0,
    flinchTimer: 0,
    weaponCheckTimer: 0,
    prone: false,
    slideCooldown: 0,
    prevSpeedX: 0,
  };

  // Mission state
  private objective = '';
  private subObjective = '';
  private alarmActive = false;
  private alarmBeepTimer = 0;
  private countdownSeconds: number | null = null;
  private hasCarKey = false;
  private hasRouteMap = false;
  private rescuedCount = 0;
  private intelCount = 0;
  private commanderPleadTriggered = false;
  private commanderResolved = false;
  private centerBanner: GameSnapshot['centerBanner'] = null;
  private bannerTimer = 0;

  // Mission 03 Vehicle chase
  private vehicles: VehicleEntity[] = [];
  private hazards: RoadHazard[] = [];
  private roadScroll = 0;
  private chaseGoal = 11200;
  private chaseMidcallTriggered = false;
  private chasePausedForCall = false;
  private chaseEnemiesDestroyed = 0;

  // Mission 05 Turret POV
  private zombies: ZombieEntity[] = [];
  private turretHp = 100;
  private turretMaxHp = 100;
  private turretFireCd = 0;
  private turretWarningBeep = 0;
  private turretTotalZombies = 24;

  // Mission 06 S.O.U.R Boss
  private sourPhase: 1 | 2 = 1;
  private sourGunDropTriggered = false;
  private playerFighter: FighterState | null = null;
  private sourFighter: FighterState | null = null;
  private sourAiCd = 0.7;

  // Mission 06 live reunion animation
  private reunionTimer = 0;
  private reunionDuration = 6.2;

  // Ambient audio timers
  private ambienceTickTimer = 1.5;
  private zombieLayerTimer = 3.2;
  private peacockTimer = 7.0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.cb = callbacks;
    void audio.preloadAllBuffers();
    this.loadMission(1, ['rifle', 'pistol', 'shotgun'], 'normal');
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    audio.stopAmbience();
    audio.phoneRingStop();
  }

  private clearTransientInputs(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.sprint = false;
    this.input.jump = false;
    this.input.crouch = false;
    this.input.shoot = false;
    this.input.reload = false;
    this.input.interact = false;
    this.input.takedown = false;
    this.input.mine = false;
    this.input.medkit = false;
    this.input.grenade = false;
    this.input.prone = false;
    this.input.h2hLight = false;
    this.input.h2hHeavy = false;
    this.input.h2hKick = false;
    this.input.h2hBlock = false;
    this.input.h2hDodge = false;
    this.input.h2hCounter = false;
    this.input.h2hBreak = false;
    this.input.h2hJump = false;
    this.prevJump = false;
    this.prevInteract = false;
    this.prevTakedown = false;
    this.prevMine = false;
    this.prevMedkit = false;
    this.prevGrenade = false;
    this.prevProne = false;
    this.prevReload = false;
    this.prevShoot = false;
    this.prevUp = false;
    this.prevDown = false;
  }

  public setSettings(s: GameSettings): void {
    this.settings = s;
    this.difficulty = s.difficulty;
    audio.setVolumes(s.musicVolume, s.sfxVolume);
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    if (screen !== 'PLAYING') {
      this.clearTransientInputs();
    }
    if (screen === 'MENU' || screen === 'MISSION_COMPLETE' || screen === 'MISSION_FAILED') {
      audio.stopAmbience();
      audio.phoneRingStop();
    }
    if (screen === 'MENU') {
      audio.setMissionAmbience('default');
    }
    this.emitSnapshot();
  }

  private getSpatialFromWorld(wx: number, wy: number, maxDistance = 1080) {
    const lx = this.player.x + this.player.w / 2;
    const ly = this.player.y + this.player.h / 2;
    const dx = wx - lx;
    const dy = wy - ly;
    return {
      distance: Math.hypot(dx, dy),
      maxDistance,
      pan: Math.max(-0.85, Math.min(0.85, dx / 520)),
    };
  }

  public setInput(partial: Partial<InputState>): void {
    Object.assign(this.input, partial);
  }

  public switchWeapon(id: WeaponId): void {
    if (!this.player.unlockedWeapons.includes(id)) return;
    if (this.player.weaponId === id) return;
    this.player.weaponId = id;
    this.player.reloading = false;
    this.player.reloadTimer = 0;
    this.player.reloadStage = 0;
    audio.uiClick();
    this.emitSnapshot();
  }

  public cycleWeapon(): void {
    const idx = this.player.unlockedWeapons.indexOf(this.player.weaponId);
    this.switchWeapon(this.player.unlockedWeapons[(idx + 1) % this.player.unlockedWeapons.length]);
  }

  public setChasePausedForCall(paused: boolean): void {
    this.chasePausedForCall = paused;
    this.player.earpieceActive = paused;
    this.emitSnapshot();
  }

  public showBanner(title: string, subtitle?: string, tone: 'neutral' | 'warning' | 'danger' | 'gold' = 'neutral', seconds = 3.0): void {
    this.centerBanner = { title, subtitle, tone };
    this.bannerTimer = seconds;
    this.emitSnapshot();
  }

  public loadMission(id: MissionId, unlockedWeapons?: WeaponId[], diff?: Difficulty): void {
    this.missionId = id;
    if (diff) this.difficulty = diff;
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const bp = buildMissionLevel(id, this.difficulty);
    this.worldW = bp.worldW;
    this.worldH = bp.worldH;
    this.platforms = bp.platforms;
    this.ladders = bp.ladders;
    this.covers = bp.covers;
    this.enemies = bp.enemies;
    this.pickups = bp.pickups;
    this.interactables = bp.interactables;
    this.buildings = bp.buildings || [];
    this.rooms = bp.rooms || [];
    this.mines = [];
    this.grenades = [];
    this.bullets = [];
    this.particles = [];
    this.reunionTimer = 0;
    this.envFx = buildEnvFxForMission(id, this.worldW, this.worldH, WORLD_GROUND_Y, this.buildings, this.platforms);
    this.vehicles = bp.vehicles || [];
    this.hazards = bp.hazards || [];
    this.zombies = bp.zombies || [];
    this.objective = bp.objective;
    this.subObjective = bp.subObjective;

    this.mode = id === 3 ? 'VEHICLE_CHASE' : 'SIDE_SCROLL';
    this.clearTransientInputs();
    this.hitStop = 0;
    this.slowMoTimer = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.alarmBeepTimer = 0;
    this.turretFireCd = 0;
    this.turretWarningBeep = 0;
    this.sourAiCd = 0.7;
    this.wasOnGround = true;
    this.alarmActive = false;
    this.countdownSeconds = null;
    this.hasCarKey = false;
    this.hasRouteMap = false;
    this.rescuedCount = 0;
    this.commanderPleadTriggered = false;
    this.commanderResolved = false;
    this.centerBanner = null;
    this.bannerTimer = 0;

    this.player.x = bp.spawnX;
    this.player.y = bp.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.h = PHYSICS.PLAYER_H;
    this.player.hp = 100;
    this.player.maxHp = 100;
    this.player.shield = this.difficulty === 'elite' ? 25 : this.difficulty === 'hard' ? 35 : 45;
    this.player.maxShield = 100;
    this.player.stamina = 100;
    this.player.crouching = false;
    this.player.hiding = false;
    this.player.inCover = false;
    this.player.coverId = null;
    this.player.onGround = true;
    this.player.onLadder = false;
    this.player.reloading = false;
    this.player.reloadTimer = 0;
    this.player.reloadStage = 0;
    this.player.medkits = Math.max(1, 2 + cfg.medkitBonus);
    this.player.mines = this.difficulty === 'elite' ? 1 : 2;
    this.player.grenades = this.difficulty === 'elite' ? 1 : 2;
    this.player.facing = 1;
    this.player.earpieceActive = false;
    this.player.coverTarget = null;
    this.player.recoil = 0;
    this.player.shootFlashTimer = 0;
    this.player.landSquash = 0;
    this.player.animPhase = 0;
    this.player.prevAnimPhase = 0;
    this.player.pickupTimer = 0;
    this.player.pickupTargetId = null;
    this.player.pickupCommitted = false;
    this.player.parkour = null;
    this.player.parkourCooldown = 0;
    this.player.turnSkidTimer = 0;
    this.player.flinchTimer = 0;
    this.player.weaponCheckTimer = id === 1 ? 1.1 : 0.7;
    this.player.prone = false;
    this.player.slideCooldown = 0;
    this.player.prevFacing = 1;
    this.player.prevSpeedX = 0;
    if (unlockedWeapons) this.player.unlockedWeapons = [...unlockedWeapons];
    const ammoMult = cfg.ammoMult;
    this.player.magAmmo = { rifle: 30, pistol: 15, shotgun: 8, vortex: 36 };
    this.player.reserveAmmo = {
      rifle: Math.round(90 * ammoMult),
      pistol: Math.round(45 * ammoMult),
      shotgun: Math.round(24 * ammoMult),
      vortex: Math.round(72 * ammoMult),
    };

    this.roadScroll = 0;
    this.chaseGoal = bp.chaseGoal || 11200;
    this.chaseMidcallTriggered = false;
    this.chasePausedForCall = false;
    this.chaseEnemiesDestroyed = 0;

    this.turretHp = 100;
    this.turretMaxHp = 100;
    this.turretTotalZombies = this.zombies.length || 24;

    this.sourPhase = 1;
    this.sourGunDropTriggered = false;
    this.playerFighter = null;
    this.sourFighter = null;

    this.ambienceTickTimer = 1.6;
    this.zombieLayerTimer = 2.8;
    this.peacockTimer = 6.5;
    audio.stopAmbience();
    const ambMap: Record<MissionId, 'battlefield' | 'facility' | 'highway' | 'prison' | 'zombie' | 'temple'> = {
      1: 'battlefield',
      2: 'facility',
      3: 'highway',
      4: 'prison',
      5: 'zombie',
      6: 'temple',
    };
    audio.setMissionAmbience(ambMap[id]);

    this.camX = this.player.x + 220;
    this.camY = id === 4 ? this.player.y - 120 : 420;
    this.camZoom = id === 4 ? 0.94 : 1;
    this.emitSnapshot();
  }

  public startTurretPOV(): void {
    this.mode = 'TURRET_POV';
    this.screen = 'PLAYING';
    this.bullets = [];
    this.particles = [];
    this.turretHp = 100;
    this.turretMaxHp = 100;
    this.objective = 'CONTAINMENT PURGE';
    this.subObjective = 'Eliminate all WEAPON-Z subjects inside the cage.';
    this.showBanner('DEFENSE MACHINE ONLINE', 'Aim with mouse or touch to neutralize all subjects', 'warning', 2.8);
    this.emitSnapshot();
  }

  public startHandToHandPhase(): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.mode = 'HAND_TO_HAND';
    this.sourPhase = 2;
    this.screen = 'PLAYING';
    this.bullets = [];
    this.particles = [];
    this.objective = 'DEFEAT S.O.U.R';
    this.subObjective = 'Hand-to-hand duel before the Lord Murugan temple.';
    this.playerFighter = {
      x: 320,
      y: 0,
      vy: 0,
      hp: 100,
      maxHp: 100,
      guard: 100,
      maxGuard: 100,
      state: 'idle',
      timer: 0,
      facing: 1,
      hitApplied: false,
      comboStep: 0,
      comboWindow: 0,
      invulnTimer: 0,
      parryWindow: 0,
      hitFlash: 0,
      vx: 0,
      duration: 0.25,
    };
    const sourMax = Math.round(165 * cfg.sourHpMult);
    this.sourFighter = {
      x: 660,
      y: 0,
      vy: 0,
      vx: 0,
      hp: sourMax,
      maxHp: sourMax,
      guard: 100,
      maxGuard: 100,
      state: 'idle',
      timer: 0,
      facing: -1,
      hitApplied: false,
      comboStep: 0,
      invulnTimer: 0,
    };
    this.emitSnapshot();
  }

  public unlockWeapon(id: WeaponId): void {
    if (!this.player.unlockedWeapons.includes(id)) this.player.unlockedWeapons.push(id);
    this.player.weaponId = id;
    this.player.magAmmo[id] = WEAPONS[id].magSize;
    this.player.reserveAmmo[id] = Math.max(this.player.reserveAmmo[id], WEAPONS[id].magSize * 2);
  }

  public triggerShake(mag: number, dur: number): void {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  }

  public triggerReload(): void {
    const def = WEAPONS[this.player.weaponId];
    if (this.player.reloading) return;
    if (this.player.magAmmo[this.player.weaponId] >= def.magSize) return;
    if (this.player.reserveAmmo[this.player.weaponId] <= 0) return;
    this.player.reloading = true;
    this.player.reloadTimer = def.reloadTime;
    this.player.reloadStage = 1;
    audio.reloadMagOut();
  }

  public useMedkit(): void {
    if (this.player.medkits <= 0 || this.player.hp >= this.player.maxHp) return;
    this.player.medkits--;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
    audio.pickup();
    this.showBanner('MEDKIT APPLIED', '+45 Health', 'gold', 1.4);
  }

  public plantMine(): void {
    if (this.mode !== 'SIDE_SCROLL' || this.player.mines <= 0 || !this.player.onGround) return;
    this.player.mines--;
    this.mines.push({
      id: `mine_${Date.now()}`,
      x: this.player.x + this.player.w / 2,
      y: this.player.y + this.player.h,
      armed: false,
      armTimer: 1.0,
      exploded: false,
    });
    audio.mineArm();
    this.showBanner('LANDMINE PLANTED', 'Arms in 1.0s — retreat to cover', 'warning', 1.8);
  }

  public throwGrenade(): void {
    if (this.mode !== 'SIDE_SCROLL' || this.player.grenades <= 0 || this.player.hiding) return;
    const p = this.player;
    p.grenades--;
    let vx = p.facing * 410;
    let vy = -335;
    if (this.input.useMouseAim) {
      const rect = this.canvas.getBoundingClientRect();
      const baseScale = Math.max(0.76, Math.min(1.24, rect.height / 720)) * this.camZoom;
      const worldAimX = (this.input.mouseScreenX - rect.width / 2) / baseScale + this.camX;
      const worldAimY = (this.input.mouseScreenY - rect.height / 2) / baseScale + this.camY;
      const dx = worldAimX - (p.x + p.w / 2);
      const dy = worldAimY - (p.y + 18);
      const dist = Math.max(120, Math.min(540, Math.hypot(dx, dy)));
      p.facing = dx >= 0 ? 1 : -1;
      const ang = Math.atan2(dy - dist * 0.24, dx);
      vx = Math.cos(ang) * Math.max(260, Math.min(520, dist * 1.15));
      vy = Math.sin(ang) * Math.max(260, Math.min(520, dist * 1.15)) - 95;
    }
    this.grenades.push({
      x: p.x + p.w / 2 + p.facing * 14,
      y: p.y + 20,
      vx,
      vy,
      fuse: 1.85,
      maxFuse: 1.85,
      bounces: 0,
      owner: 'player',
      radius: 170,
    });
    audio.whooshLight();
    this.showBanner('GRENADE THROWN', undefined, 'warning', 0.9);
  }

  public submitKeypadCode(doorId: string, code: string): boolean {
    const door = this.interactables.find((it) => it.id === doorId && it.kind === 'keypad_door');
    if (!door) return false;
    if (code === (door.keypadCode || '')) {
      door.locked = false;
      door.used = true;
      audio.doorOpen();
      this.player.reserveAmmo[this.player.weaponId] += 36;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 30);
      this.player.grenades += 1;
      this.showBanner('DOOR UNLOCKED', 'Cache acquired: +36 Ammo, +30 Armor, +1 Grenade', 'gold', 3.0);
      this.emitSnapshot();
      return true;
    }
    audio.alarmBeep();
    this.emitSound(door.x + door.w / 2, door.y + door.h / 2, 760);
    return false;
  }

  public skipReunion(): void {
    if (this.mode !== 'REUNION') return;
    this.reunionTimer = this.reunionDuration;
  }

  private updateGrenades(dt: number): void {
    const active: GrenadeEntity[] = [];
    for (const g of this.grenades) {
      g.fuse -= dt;
      g.vy += 760 * dt;
      let nx = g.x + g.vx * dt;
      let ny = g.y + g.vy * dt;

      // Wall/cover horizontal bounce
      for (const c of this.covers) {
        if (!c.solid) continue;
        if (nx > c.x - 4 && nx < c.x + c.w + 4 && ny > c.y && ny < c.y + c.h) {
          if (g.x <= c.x - 3 || g.x >= c.x + c.w + 3) {
            g.vx *= -0.45;
            nx = g.x;
            g.bounces++;
          } else {
            g.vy = -Math.abs(g.vy) * 0.42;
            g.vx *= 0.65;
            ny = c.y - 4;
            g.bounces++;
          }
          audio.shellPing();
        }
      }

      // Platform bounce
      for (const plat of this.platforms) {
        if (nx >= plat.x && nx <= plat.x + plat.w && g.y <= plat.y && ny >= plat.y - 4) {
          ny = plat.y - 4;
          g.vy = -Math.abs(g.vy) * 0.44;
          g.vx *= 0.68;
          g.bounces++;
          if (Math.abs(g.vy) > 40) audio.shellPing();
        }
      }

      g.x = Math.max(12, Math.min(this.worldW - 12, nx));
      g.y = ny;

      if (Math.random() < dt * 20) {
        this.particles.push({
          x: g.x,
          y: g.y - 3,
          vx: (Math.random() - 0.5) * 30,
          vy: -30 - Math.random() * 25,
          size: 2.2,
          color: g.fuse < 0.55 ? '#ef4444' : '#fbbf24',
          alpha: 0.9,
          life: 0.18,
          maxLife: 0.18,
        });
      }

      if (g.fuse <= 0) {
        this.triggerExplosion(g.x, g.y, g.radius, false, 'debris');
        this.emitSound(g.x, g.y, 920);
        if (Math.hypot(this.player.x + this.player.w / 2 - g.x, this.player.y + this.player.h / 2 - g.y) <= g.radius * 0.65) {
          this.damagePlayer(22);
        }
      } else {
        active.push(g);
      }
    }
    this.grenades = active;
  }

  private update(rawDt: number): void {
    if (this.screen !== 'PLAYING') {
      this.time += rawDt * 0.4;
      return;
    }

    let dt = rawDt;
    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      return;
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      dt *= 0.35;
    }

    this.time += dt;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      if (this.shakeTimer === 0) this.shakeMag = 0;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= rawDt;
      if (this.bannerTimer <= 0) this.centerBanner = null;
    }

    if (this.mode === 'VEHICLE_CHASE') {
      this.updateVehicleChase(dt);
    } else if (this.mode === 'TURRET_POV') {
      this.updateTurretPOV(dt);
    } else if (this.mode === 'HAND_TO_HAND') {
      this.updateHandToHand(dt);
    } else if (this.mode === 'REUNION') {
      this.reunionTimer += dt;
      this.updateParticles(dt);
      if (this.reunionTimer >= this.reunionDuration) {
        this.reunionTimer = 0;
        this.screen = 'CUTSCENE';
        this.cb.onEvent({ type: 'MISSION_06_COMPLETE' });
      }
    } else {
      this.updateSideScroll(dt);
    }

    this.prevJump = this.input.jump;
    this.prevInteract = this.input.interact;
    this.prevTakedown = this.input.takedown;
    this.prevMine = this.input.mine;
    this.prevMedkit = this.input.medkit;
    this.prevGrenade = this.input.grenade;
    this.prevProne = this.input.prone;
    this.prevReload = this.input.reload;
    this.prevShoot = this.input.shoot;

    this.snapTimer += rawDt;
    if (this.snapTimer >= 0.065) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }
  }

  // =====================================================================
  // SIDE-SCROLLING PHYSICS WITH REAL SOLID CRATE & CONTAINER COLLISION
  // =====================================================================
  private updateSideScroll(dt: number): void {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.recoil = Math.max(0, p.recoil - dt * 7);
    p.shootFlashTimer = Math.max(0, p.shootFlashTimer - dt);
    p.landSquash = Math.max(0, p.landSquash - dt * 7.5);
    p.takedownTimer = Math.max(0, p.takedownTimer - dt);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);

    // Tick active pickup collection visual decay on all pickups
    for (const pk of this.pickups) {
      if (pk.pickupAnim && pk.pickupAnim > 0) pk.pickupAnim = Math.max(0, pk.pickupAnim - dt * 4);
      if (pk.collectFxTimer && pk.collectFxTimer > 0) pk.collectFxTimer = Math.max(0, pk.collectFxTimer - dt);
    }

    // Mission 02 EXACT 02:00 escape countdown
    if (this.countdownSeconds !== null && this.alarmActive) {
      this.countdownSeconds = Math.max(0, this.countdownSeconds - dt);
      this.alarmBeepTimer -= dt;
      if (this.alarmBeepTimer <= 0) {
        this.alarmBeepTimer = this.countdownSeconds < 20 ? 0.42 : 1.05;
        audio.alarmBeep();
      }
      if (this.countdownSeconds <= 0) {
        audio.majorBlastRumble(0.86);
        this.triggerExplosion(p.x, p.y, 180, true, 'primary');
        this.screen = 'MISSION_FAILED';
        this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'Facility self-destruct detonated before escape.' });
        return;
      }
    }

    // Mission-contextual ambience beds (distant battlefield, zombie horde, temple peacock call)
    this.ambienceTickTimer -= dt;
    if (this.missionId === 1 && this.ambienceTickTimer <= 0) {
      this.ambienceTickTimer = 7.5 + Math.random() * 6.5;
      if (Math.random() < 0.55) {
        audio.distantBlastAmbience(0.22);
      } else {
        audio.distantBattlefieldGunfire(0.18, (Math.random() - 0.5) * 1.2);
      }
    } else if (this.missionId === 5) {
      if (this.ambienceTickTimer <= 0) {
        this.ambienceTickTimer = 8.4 + Math.random() * 5.0;
        audio.zombieAmbienceTick(0.24);
      }
      this.zombieLayerTimer -= dt;
      if (this.zombieLayerTimer <= 0) {
        this.zombieLayerTimer = 6.5 + Math.random() * 5.5;
        audio.zombieCrowdLayer({ distance: 320 + Math.random() * 340, maxDistance: 1200, pan: (Math.random() - 0.2) * 0.9 });
      }
    } else if (this.missionId === 6) {
      this.peacockTimer -= dt;
      if (this.peacockTimer <= 0) {
        this.peacockTimer = 15.0 + Math.random() * 11.0;
        // Temple landmark sits around x=2180; peacock call grows gently clearer as Seyron approaches
        audio.peacockCall(this.getSpatialFromWorld(2180, WORLD_GROUND_Y - 120, 2500));
      }
    }

    if (this.input.reload && !this.prevReload) this.triggerReload();
    if (this.input.medkit && !this.prevMedkit) this.useMedkit();
    if (this.input.mine && !this.prevMine) this.plantMine();
    if (this.input.grenade && !this.prevGrenade) this.throwGrenade();
    if (this.input.prone && !this.prevProne && p.onGround && !p.onLadder && !p.parkour) {
      p.prone = !p.prone;
      if (p.prone) {
        p.crouching = true;
        audio.coverSlide();
      }
    }
    if (this.input.jump && p.prone) p.prone = false;
    this.updateGrenades(dt);

    // While hidden inside a shadow alcove/room, freeze movement until [E] exits
    if (p.hiding) {
      p.vx = 0;
      p.vy = 0;
      if (this.input.interact && !this.prevInteract) {
        p.hiding = false;
        audio.doorOpen();
        this.showBanner('EXITED COVER', undefined, 'neutral', 0.9);
      }
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateParticles(dt);
      return;
    }

    // Animation-event synchronized reload audio milestones (cancels safely on switch/pause)
    if (p.reloading) {
      const def = WEAPONS[p.weaponId];
      p.reloadTimer -= dt;
      const prog = 1 - Math.max(0, p.reloadTimer) / Math.max(0.1, def.reloadTime);
      if (p.reloadStage < 2 && prog >= 0.56) {
        p.reloadStage = 2;
        audio.reloadMagIn();
      } else if (p.reloadStage < 3 && prog >= 0.86) {
        p.reloadStage = 3;
        audio.reloadBoltRack();
      }
      if (p.reloadTimer <= 0) {
        const needed = def.magSize - p.magAmmo[p.weaponId];
        const loaded = Math.min(needed, p.reserveAmmo[p.weaponId]);
        p.magAmmo[p.weaponId] += loaded;
        p.reserveAmmo[p.weaponId] -= loaded;
        p.reloading = false;
        p.reloadStage = 0;
        this.emitSnapshot();
      }
    }

    const centerX = p.x + p.w / 2;
    const footY = p.y + p.h;
    const ladder = this.ladders.find(
      (l) => centerX >= l.x - 10 && centerX <= l.x + l.w + 10 && footY >= l.yTop - 6 && footY <= l.yBottom + 12
    );
    if (ladder && (this.input.up || (this.input.down && footY < ladder.yBottom - 6))) {
      p.onLadder = true;
      p.onGround = false;
      p.inCover = false;
      p.prone = false;
    } else if (!ladder) {
      p.onLadder = false;
    }

    // Living environmental animations (swaying cables, sparking panels, dust, light flashes)
    updateEnvFx(this.envFx, dt, this.time, this.worldW, WORLD_GROUND_Y, this.particles);

    p.parkourCooldown = Math.max(0, p.parkourCooldown - dt);
    p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    p.turnSkidTimer = Math.max(0, p.turnSkidTimer - dt);
    p.flinchTimer = Math.max(0, p.flinchTimer - dt);
    p.weaponCheckTimer = Math.max(0, p.weaponCheckTimer - dt);

    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (moveDir !== 0 && !p.parkour) {
      // Sharp turn skid when reversing direction at high speed
      if (p.onGround && p.prevFacing !== moveDir && Math.abs(p.prevSpeedX) > 210) {
        p.turnSkidTimer = 0.22;
        this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 6, 0.7);
        audio.coverSlide();
      }
      p.facing = moveDir as 1 | -1;
      p.prevFacing = p.facing;
    }

    // Active parkour state machine (vault_low, vault_med, ledge_hang, ledge_pullup, slide, roll)
    if (p.parkour && p.parkour.kind !== 'prone') {
      const pk = p.parkour;
      pk.timer += dt;
      const t = Math.min(1, pk.timer / Math.max(0.05, pk.duration));

      if (pk.kind === 'ledge_hang') {
        p.x = pk.contactX;
        p.y = pk.contactY;
        p.vx = 0;
        p.vy = 0;
        p.onGround = false;
        // Player can pull up (Up/Jump) or drop (Down/Crouch)
        if (this.input.up || (this.input.jump && !this.prevJump)) {
          p.parkour = {
            kind: 'ledge_pullup',
            timer: 0,
            duration: 0.34,
            startX: p.x,
            startY: p.y,
            targetX: pk.targetX,
            targetY: pk.targetY,
            contactX: pk.contactX,
            contactY: pk.contactY,
            facing: pk.facing,
            coverId: pk.coverId,
          };
          audio.parkourClimb();
        } else if (this.input.down || this.input.crouch) {
          p.parkour = null;
          p.parkourCooldown = 0.28;
          p.vy = 60;
        }
      } else if (pk.kind === 'ledge_pullup') {
        const ease = 1 - Math.pow(1 - t, 3);
        p.x = pk.startX + (pk.targetX - pk.startX) * Math.pow(t, 1.4);
        p.y = pk.startY + (pk.targetY - pk.startY) * ease;
        p.vx = 0;
        p.vy = 0;
        p.onGround = false;
        if (t >= 1) {
          p.x = pk.targetX;
          p.y = pk.targetY;
          p.onGround = true;
          p.parkour = null;
          p.parkourCooldown = 0.16;
          this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 5, 0.55);
        }
      } else if (pk.kind === 'vault_low' || pk.kind === 'vault_med') {
        const arcH = pk.kind === 'vault_low' ? 18 : 26;
        const easeX = t;
        const easeY = 1 - Math.pow(1 - t, 2);
        const linearY = pk.startY + (pk.targetY - pk.startY) * easeY;
        p.x = pk.startX + (pk.targetX - pk.startX) * easeX;
        p.y = linearY - Math.sin(t * Math.PI) * arcH;
        p.vx = pk.facing * (pk.kind === 'vault_low' ? 275 : 225);
        p.vy = 0;
        p.onGround = false;
        if (t >= 1) {
          p.x = pk.targetX;
          p.y = pk.targetY;
          p.onGround = true;
          p.parkour = null;
          p.parkourCooldown = 0.22;
          p.landSquash = pk.kind === 'vault_low' ? 0.24 : 0.42;
          this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 7, 0.65);
          audio.landing(pk.kind === 'vault_low' ? 0.45 : 0.65);
        }
      } else if (pk.kind === 'slide' || pk.kind === 'roll') {
        const slideDir = pk.facing;
        const speedDecay = pk.kind === 'slide' ? 355 * (1 - t * 0.68) : 295 * (1 - t * 0.35);
        const nextX = Math.max(16, Math.min(this.worldW - p.w - 16, p.x + slideDir * speedDecay * dt));
        let blockedX = false;
        for (const c of this.covers) {
          if (!c.solid) continue;
          const slideTop = p.y + p.h - 26;
          if (p.y + p.h - 4 > c.y && slideTop < c.y + c.h && nextX + p.w > c.x && nextX < c.x + c.w) {
            blockedX = true;
            break;
          }
        }
        if (!blockedX) p.x = nextX;
        p.vx = blockedX ? 0 : slideDir * speedDecay;
        p.crouching = true;
        if (pk.kind === 'slide' && Math.random() < dt * 24) {
          this.spawnDustBurst(p.x + p.w / 2 - slideDir * 10, p.y + p.h, 1, 0.42);
        }
        if (t >= 1) {
          p.parkour = null;
          p.slideCooldown = 0.35;
          p.crouching = this.input.crouch;
        }
      }
      p.prevSpeedX = p.vx;
      // Skip regular platform/input movement while locked into parkour arc
      this.wasOnGround = p.onGround;
      return;
    }

    // Cover adjacency check (side of solid crate/container blocks enemy vision!)
    const prevInCover = p.inCover;
    const nearCover = this.covers.find((c) => {
      const verticalAligned = footY >= c.y + 18 && footY <= c.y + c.h + 10;
      const touchingLeft = Math.abs(p.x + p.w - c.x) <= 22;
      const touchingRight = Math.abs(p.x - (c.x + c.w)) <= 22;
      return verticalAligned && (touchingLeft || touchingRight);
    });
    p.crouching = p.prone || (this.input.crouch && p.onGround);
    p.inCover = Boolean(nearCover && (this.input.crouch || moveDir === 0));
    p.coverId = p.inCover && nearCover ? nearCover.id : null;
    if (p.inCover && !prevInCover) audio.coverSlide();

    const wantsSprint = this.input.sprint && moveDir !== 0 && !p.crouching && !p.prone && !p.onLadder && p.stamina > 5;
    if (wantsSprint) p.stamina = Math.max(0, p.stamina - PHYSICS.STAMINA_DRAIN * dt);
    else p.stamina = Math.min(p.maxStamina, p.stamina + PHYSICS.STAMINA_REGEN * dt);

    // Tactical Vector slide (Sprint + Crouch/Down on ground)
    if (
      p.onGround &&
      !p.onLadder &&
      !p.prone &&
      this.input.sprint &&
      this.input.crouch &&
      moveDir !== 0 &&
      Math.abs(p.prevSpeedX) > 150 &&
      p.slideCooldown <= 0
    ) {
      p.parkour = {
        kind: 'slide',
        timer: 0,
        duration: 0.44,
        startX: p.x,
        startY: p.y,
        targetX: p.x + p.facing * 120,
        targetY: p.y,
        contactX: p.x,
        contactY: p.y + p.h,
        facing: p.facing,
      };
      audio.slideScrape();
      this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 8, 0.75);
      return;
    }

    let speed = PHYSICS.RUN_SPEED;
    if (p.prone) speed = PHYSICS.WALK_SPEED * 0.42;
    else if (wantsSprint) speed = PHYSICS.SPRINT_SPEED;
    else if (p.crouching) speed = PHYSICS.WALK_SPEED * 0.62;

    if (p.onLadder && ladder) {
      p.vx = moveDir * 120;
      p.vy = this.input.up ? -215 : this.input.down ? 215 : 0;
      p.x = Math.max(ladder.x - 4, Math.min(ladder.x + ladder.w - p.w + 4, p.x + p.vx * dt));
      p.y += p.vy * dt;
      if (p.y + p.h <= ladder.yTop) {
        p.y = ladder.yTop - p.h;
        p.onLadder = false;
        p.onGround = true;
      } else if (p.y + p.h >= ladder.yBottom) {
        p.y = ladder.yBottom - p.h;
        p.onLadder = false;
        p.onGround = true;
      }
    } else {
      // -------- HORIZONTAL MOVE + SOLID CRATE/CONTAINER COLLISION + VECTOR PARKOUR --------
      p.vx = moveDir * speed;
      const nextX = Math.max(16, Math.min(this.worldW - p.w - 16, p.x + p.vx * dt));
      const curTop = p.y + 4;
      const curBot = p.y + p.h - 4;
      let resolvedX = nextX;
      for (const c of this.covers) {
        if (!c.solid) continue;
        // Only collide horizontally if player vertically overlaps the obstacle body
        if (curBot > c.y && curTop < c.y + c.h) {
          const hitLeft = p.vx > 0 && p.x + p.w <= c.x + 8 && nextX + p.w > c.x;
          const hitRight = p.vx < 0 && p.x >= c.x + c.w - 8 && nextX < c.x + c.w;
          if (hitLeft || hitRight) {
            const obsDir: 1 | -1 = hitLeft ? 1 : -1;
            const obsHeight = p.y + p.h - c.y;
            const canParkour =
              c.jumpable !== false &&
              p.parkourCooldown <= 0 &&
              moveDir === obsDir &&
              (this.input.jump || wantsSprint || !p.onGround);

            if (canParkour && obsHeight > 12 && obsHeight <= 52) {
              // LOW OBSTACLE: One-hand speed vault maintaining forward momentum
              const targetX = obsDir === 1 ? c.x + c.w + 8 : c.x - p.w - 8;
              const groundAfter = this.findGroundBelow(targetX + p.w / 2, c.y + 2);
              p.parkour = {
                kind: 'vault_low',
                timer: 0,
                duration: 0.34,
                startX: p.x,
                startY: p.y,
                targetX: Math.max(16, Math.min(this.worldW - p.w - 16, targetX)),
                targetY: Math.min(groundAfter - p.h, c.y - p.h + 2),
                contactX: c.x + c.w * 0.5,
                contactY: c.y,
                facing: obsDir,
                coverId: c.id,
              };
              audio.parkourVault(false);
              this.spawnDustBurst(c.x + c.w * 0.5, c.y, 4, 0.5);
              return;
            }
            if (canParkour && obsHeight > 52 && obsHeight <= 76) {
              // MEDIUM OBSTACLE: Two-hand vault onto/over obstacle top
              const targetX = obsDir === 1 ? c.x + Math.min(c.w - p.w * 0.5, c.w * 0.5) : c.x + Math.max(-p.w * 0.5, c.w * 0.5 - p.w);
              p.parkour = {
                kind: 'vault_med',
                timer: 0,
                duration: 0.42,
                startX: p.x,
                startY: p.y,
                targetX: Math.max(16, Math.min(this.worldW - p.w - 16, targetX)),
                targetY: c.y - p.h,
                contactX: obsDir === 1 ? c.x : c.x + c.w,
                contactY: c.y,
                facing: obsDir,
                coverId: c.id,
              };
              audio.parkourVault(true);
              this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 5, 0.6);
              return;
            }
            if (canParkour && !p.onGround && obsHeight > 76 && obsHeight <= 148 && p.y <= c.y + 42) {
              // HIGH OBSTACLE / LEDGE: Grab edge -> hang -> pull up onto top
              const hangX = obsDir === 1 ? c.x - p.w + 4 : c.x + c.w - 4;
              const targetX = obsDir === 1 ? c.x + 8 : c.x + c.w - p.w - 8;
              p.parkour = {
                kind: 'ledge_hang',
                timer: 0,
                duration: 99,
                startX: p.x,
                startY: p.y,
                targetX: Math.max(16, Math.min(this.worldW - p.w - 16, targetX)),
                targetY: c.y - p.h,
                contactX: hangX,
                contactY: c.y - 12,
                facing: obsDir,
                coverId: c.id,
              };
              audio.parkourClimb();
              return;
            }

            if (hitLeft) {
              resolvedX = Math.min(resolvedX, c.x - p.w);
              p.vx = 0;
            } else {
              resolvedX = Math.max(resolvedX, c.x + c.w);
              p.vx = 0;
            }
          }
        }
      }
      p.x = resolvedX;

      // -------- JUMP --------
      if (this.input.jump && !this.prevJump && p.onGround) {
        p.vy = PHYSICS.JUMP_VELOCITY;
        p.onGround = false;
        p.crouching = false;
        p.inCover = false;
        audio.jump();
        this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 6, 0.7);
      }

      // -------- VERTICAL MOVE + PLATFORM & CRATE TOP LANDING --------
      const prevHead = p.y;
      const prevFoot = p.y + p.h;
      const impactVy = Math.max(0, p.vy);
      p.vy = Math.min(940, p.vy + PHYSICS.GRAVITY * dt);
      p.y += p.vy * dt;
      const newFoot = p.y + p.h;
      p.onGround = false;
      const dropThrough = this.input.down && this.input.jump;

      // Airborne platform ledge grab (Vector climb onto upper steel floors)
      if (!dropThrough && p.parkourCooldown <= 0 && p.vy > -120 && moveDir !== 0 && this.input.up) {
        for (const plat of this.platforms) {
          if (!plat.floor || plat.floor <= 0) continue;
          const grabLeft = moveDir === 1 && Math.abs(p.x + p.w - plat.x) < 18;
          const grabRight = moveDir === -1 && Math.abs(p.x - (plat.x + plat.w)) < 18;
          if ((grabLeft || grabRight) && p.y >= plat.y - 18 && p.y <= plat.y + 38) {
            const hangX = grabLeft ? plat.x - p.w + 4 : plat.x + plat.w - 4;
            const targetX = grabLeft ? plat.x + 10 : plat.x + plat.w - p.w - 10;
            p.parkour = {
              kind: 'ledge_hang',
              timer: 0,
              duration: 99,
              startX: p.x,
              startY: p.y,
              targetX,
              targetY: plat.y - p.h,
              contactX: hangX,
              contactY: plat.y - 12,
              facing: grabLeft ? 1 : -1,
            };
            audio.parkourClimb();
            return;
          }
        }
      }

      // Upward ceiling/roof collision (uses prevHead captured before vertical integration)
      if (p.vy < 0 && !p.onLadder) {
        const nextHead = p.y;
        for (const plat of this.platforms) {
          if (!plat.floor || plat.floor <= 0) continue;
          if (p.x + p.w > plat.x + 6 && p.x < plat.x + plat.w - 6) {
            const slabBot = plat.y + plat.h;
            if (prevHead >= slabBot - 8 && nextHead < slabBot) {
              p.y = slabBot;
              p.vy = 20;
              break;
            }
          }
        }
      }

      // Land on top of platforms
      for (const plat of this.platforms) {
        if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
          if (p.vy >= 0 && prevFoot <= plat.y + 12 && newFoot >= plat.y) {
            if (dropThrough && plat.floor && plat.floor > 0) continue;
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            break;
          }
        }
      }

      // Land on top of SOLID CRATES / CONTAINERS (jump-over mechanics!)
      if (!p.onGround && p.vy >= 0) {
        for (const c of this.covers) {
          if (!c.solid) continue;
          if (p.x + p.w > c.x + 2 && p.x < c.x + c.w - 2) {
            if (prevFoot <= c.y + 14 && newFoot >= c.y) {
              p.y = c.y - p.h;
              p.vy = 0;
              p.onGround = true;
              break;
            }
          }
        }
      }

      if (p.onGround && !this.wasOnGround) {
        const landIntensity = Math.min(1.15, Math.max(0.45, impactVy / 520));
        audio.landing(landIntensity);
        p.landSquash = Math.min(0.85, 0.42 + landIntensity * 0.35);
        this.spawnDustBurst(p.x + p.w / 2, p.y + p.h, 9, landIntensity);

        // High-fall forward parkour roll preserving momentum!
        if (impactVy > 515 && moveDir !== 0) {
          p.parkour = {
            kind: 'roll',
            timer: 0,
            duration: 0.42,
            startX: p.x,
            startY: p.y,
            targetX: p.x + p.facing * 95,
            targetY: p.y,
            contactX: p.x,
            contactY: p.y + p.h,
            facing: p.facing,
          };
          audio.parkourRoll();
        }
      }
      this.wasOnGround = p.onGround;
    }

    p.prevSpeedX = p.vx;

    // Footstep sound & dust strictly synchronized to foot-contact phase crossings!
    if (Math.abs(p.vx) > 20 && p.onGround) {
      p.prevAnimPhase = p.animPhase;
      const stepRate = wantsSprint ? 10.6 : p.crouching ? 5.2 : 7.8;
      p.animPhase += dt * stepRate;
      if (Math.floor(p.prevAnimPhase / Math.PI) !== Math.floor(p.animPhase / Math.PI)) {
        const stepMode: 'walk' | 'run' | 'sprint' = wantsSprint
          ? 'sprint'
          : p.crouching || Math.abs(p.vx) < 190
            ? 'walk'
            : 'run';
        audio.footstep(stepMode);
        this.spawnDustBurst(p.x + p.w / 2 - p.facing * 4, p.y + p.h, stepMode === 'sprint' ? 4 : 2, stepMode === 'sprint' ? 0.55 : 0.35);
      }
    }

    // Cover target lock
    p.coverTarget = null;
    if (p.inCover) {
      let best: Enemy | null = null;
      let bestDist = 520;
      for (const e of this.enemies) {
        if (!e.alive || e.knockedOut || e.kind === 'ally') continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestDist && Math.sign(e.x - p.x) === p.facing && Math.abs(e.y - p.y) < 120) {
          best = e;
          bestDist = d;
        }
      }
      if (best) p.coverTarget = { x: best.x + best.w / 2, y: best.y + 24 };
    }

    // Shooting
    if (this.input.shoot && p.fireCooldown <= 0 && !p.reloading) {
      this.firePlayerWeapon(!this.prevShoot);
    }

    if (this.input.takedown && !this.prevTakedown) this.tryTakedown();
    if (this.input.interact && !this.prevInteract) {
      if (!this.tryStartNearbyPickup(72)) {
        this.tryInteract();
      }
    }

    // Synchronized Single-Event Pickup Sequence:
    // 1. Approach within 44px while grounded (or press E within 72px) -> starts reach animation.
    // 2. Box highlights & rattles slightly during 0.00 -> 0.14s (NO sound/banner/ammo yet).
    // 3. At t = 0.14s, commitPickup() atomically sets collected=true, plays category SFX,
    //    spawns world-space collection burst, updates inventory, fires banner, AND emits HUD snapshot immediately.
    // 4. Seyron rises smoothly from 0.14 -> 0.28s while box shrink-fades out.
    if (p.pickupTimer > 0 && p.pickupTargetId) {
      const targetPk = this.pickups.find((x) => x.id === p.pickupTargetId);
      if (!targetPk) {
        p.pickupTimer = 0;
        p.pickupTargetId = null;
        p.pickupCommitted = false;
      } else {
        p.facing = targetPk.x >= p.x + p.w / 2 ? 1 : -1;
        p.pickupTimer = Math.max(0, p.pickupTimer - dt);
        if (!p.pickupCommitted && p.pickupTimer <= 0.14) {
          p.pickupCommitted = true;
          this.commitPickup(targetPk);
        }
        if (p.pickupTimer <= 0) {
          p.pickupTargetId = null;
          p.pickupCommitted = false;
        }
      }
    } else {
      if (p.pickupTimer > 0) p.pickupTimer = Math.max(0, p.pickupTimer - dt);
      if (p.onGround && p.pickupTimer <= 0) {
        this.tryStartNearbyPickup(44);
      }
    }

    // Landmines
    for (const m of this.mines) {
      if (m.exploded) continue;
      if (!m.armed) {
        m.armTimer -= dt;
        if (m.armTimer <= 0) m.armed = true;
      } else {
        const triggered = this.enemies.some(
          (e) => e.alive && !e.knockedOut && e.kind !== 'ally' && Math.hypot(e.x + e.w / 2 - m.x, e.y + e.h - m.y) < 38
        );
        if (triggered) {
          m.exploded = true;
          this.triggerExplosion(m.x, m.y - 12, 165, false, 'debris');
          this.emitSound(m.x, m.y, 820);
        }
      }
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateParticles(dt);

    // Mission 04 Commander walk-away outcome
    if (this.missionId === 4 && this.commanderPleadTriggered && !this.commanderResolved) {
      const cmd = this.enemies.find((e) => e.kind === 'commander');
      if (cmd && Math.hypot(p.x - cmd.x, p.y - cmd.y) > 480) {
        this.commanderResolved = true;
        this.alarmActive = true;
        audio.radioAlert();
        this.screen = 'MISSION_FAILED';
        this.cb.onEvent({
          type: 'MISSION_FAILED',
          reason: 'You left the wounded Commander unguarded. He triggered the alarm and reinforcements arrived.',
        });
      }
    }

    if (this.missionId === 4 && this.rescuedCount >= 12 && this.commanderResolved) {
      this.screen = 'CUTSCENE';
      this.cb.onEvent({ type: 'MISSION_04_COMPLETE' });
    }

    const lookX = p.x + p.w / 2 + p.facing * 120;
    const targetCamX = Math.max(460, Math.min(this.worldW - 460, lookX));
    const targetCamY = Math.max(240, Math.min(this.worldH - 280, p.y - 40));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 5);
  }

  private firePlayerWeapon(freshPress: boolean): void {
    const p = this.player;
    const def = WEAPONS[p.weaponId];
    if (p.magAmmo[p.weaponId] <= 0) {
      if (p.reserveAmmo[p.weaponId] > 0) {
        this.triggerReload();
      } else if (freshPress) {
        // NO gunshot sound when empty — dry-fire metallic click only!
        audio.dryFire();
        p.fireCooldown = 0.22;
      }
      return;
    }

    p.magAmmo[p.weaponId]--;
    p.fireCooldown = 1 / def.fireRate;
    p.recoil = Math.min(1, def.recoilKick / 10);
    p.shootFlashTimer = 0.14;

    const muzzleOffset = p.crouching || p.inCover ? SEYRON_MUZZLE_OFFSETS.crouch : SEYRON_MUZZLE_OFFSETS.shoot;
    const muzzleX = p.x + p.w / 2 + p.facing * muzzleOffset.dx;
    const muzzleY = p.y + p.h + muzzleOffset.dy;

    let baseAngle = p.facing === 1 ? 0 : Math.PI;
    if (p.inCover && p.coverTarget) {
      baseAngle = Math.atan2(p.coverTarget.y - muzzleY, p.coverTarget.x - muzzleX);
    } else if (this.input.useMouseAim) {
      const rect = this.canvas.getBoundingClientRect();
      const baseScale = Math.max(0.76, Math.min(1.24, rect.height / 720)) * this.camZoom;
      const worldAimX = (this.input.mouseScreenX - rect.width / 2) / baseScale + this.camX;
      const worldAimY = (this.input.mouseScreenY - rect.height / 2) / baseScale + this.camY;
      p.facing = worldAimX >= p.x + p.w / 2 ? 1 : -1;
      baseAngle = Math.atan2(worldAimY - muzzleY, worldAimX - muzzleX);
    }

    // Recompute muzzle tip with finalized facing direction right before firing SFX + flash!
    const finalMuzzleX = p.x + p.w / 2 + p.facing * muzzleOffset.dx;
    audio.shoot(p.weaponId);
    this.triggerShake(p.weaponId === 'shotgun' ? 6.5 : 2.6, 0.08);

    for (let i = 0; i < def.pellets; i++) {
      const spread = (Math.random() - 0.5) * def.spread;
      const ang = baseAngle + spread;
      this.bullets.push({
        x: finalMuzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * def.bulletSpeed,
        vy: Math.sin(ang) * def.bulletSpeed,
        owner: 'player',
        damage: def.damage,
        life: 1.25,
        fromCover: p.inCover,
      });
    }

    // Illustrated weapon-specific directional muzzle flash locked to EXACT rifle barrel tip
    this.particles.push({
      x: finalMuzzleX,
      y: muzzleY,
      vx: 0,
      vy: 0,
      size: p.weaponId === 'shotgun' ? 58 : p.weaponId === 'pistol' ? 26 : 42,
      color: '#fef08a',
      alpha: 0.98,
      life: p.weaponId === 'shotgun' ? 0.1 : 0.078,
      maxLife: p.weaponId === 'shotgun' ? 0.1 : 0.078,
      kind: p.weaponId === 'shotgun' ? 'muzzle_shotgun' : p.weaponId === 'pistol' ? 'muzzle_pistol' : 'muzzle_rifle',
      rot: baseAngle,
      facing: p.facing,
    });
    // Subtle dynamic world-lighting flash on gunfire
    emitEnvBlastImpulse(
      this.envFx,
      finalMuzzleX,
      muzzleY,
      p.weaponId === 'shotgun' ? 165 : p.weaponId === 'pistol' ? 75 : 115,
      'rgba(255, 214, 128, 1)',
      p.weaponId === 'shotgun' ? 0.58 : 0.32
    );

    // Brass shell casing ejection arc — shellPing() plays on ACTUAL ground bounce in updateParticles()!
    if (p.weaponId !== 'shotgun' || Math.random() > 0.2) {
      const groundFloor = this.findGroundBelow(p.x + p.w / 2, p.y + p.h);
      this.particles.push({
        x: p.x + p.w / 2 + p.facing * 8,
        y: muzzleY + 2,
        vx: -p.facing * (70 + Math.random() * 55),
        vy: -(110 + Math.random() * 65),
        size: 3,
        color: p.weaponId === 'shotgun' ? '#dc2626' : '#fbbf24',
        alpha: 1,
        life: 0.85,
        maxLife: 0.85,
        gravity: 620,
        rot: Math.random() * 6,
        vRot: (Math.random() - 0.5) * 18,
        kind: 'casing',
        floorY: groundFloor - 2,
        bounced: false,
      });
    }

    this.emitSound(finalMuzzleX, muzzleY, def.soundRadius);

    if (p.magAmmo[p.weaponId] === 0 && p.reserveAmmo[p.weaponId] > 0) {
      this.triggerReload();
    }
  }

  private emitSound(x: number, y: number, radius: number): void {
    for (const e of this.enemies) {
      if (!e.alive || e.knockedOut || e.kind === 'ally' || e.woundedPleading) continue;
      const d = Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y);
      if (d <= radius && e.state !== 'COMBAT') {
        e.state = 'SUSPICIOUS';
        e.detection = Math.max(e.detection, 48);
        e.searchTargetX = x;
        e.searchTargetY = y;
        e.searchTimer = 6.5;
      }
    }
  }

  private getValidKnockoutTarget(): Enemy | null {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    if (this.missionId === 4 && this.commanderPleadTriggered && !this.commanderResolved) {
      const cmd = this.enemies.find((e) => e.kind === 'commander');
      if (cmd && Math.hypot(cmd.x + cmd.w / 2 - pcx, cmd.y + cmd.h / 2 - pcy) < 92) {
        return cmd;
      }
    }

    for (const e of this.enemies) {
      if (!e.alive || e.knockedOut || e.kind === 'ally' || e.kind === 'sour' || e.kind === 'commander') continue;
      if (e.state === 'COMBAT' || e.state === 'ALERT') continue;
      const dist = Math.hypot(e.x + e.w / 2 - pcx, e.y + e.h / 2 - pcy);
      if (dist <= PHYSICS.TAKEDOWN_RANGE && Math.abs(e.y - p.y) < 38) {
        const playerIsBehind = (e.facing === 1 && pcx < e.x + e.w / 2) || (e.facing === -1 && pcx > e.x + e.w / 2);
        if (playerIsBehind) return e;
      }
    }
    return null;
  }

  private tryTakedown(): void {
    const target = this.getValidKnockoutTarget();
    if (!target) return;

    if (target.kind === 'commander' && this.missionId === 4 && this.commanderPleadTriggered && !this.commanderResolved) {
      target.knockedOut = true;
      target.alive = false;
      target.woundedPleading = false;
      this.commanderResolved = true;
      this.intelCount += 1;
      this.unlockWeapon('vortex');
      this.player.medkits += 2;
      this.player.reserveAmmo.vortex += 72;
      this.player.takedownTimer = 0.42;
      audio.takedown();
      this.showBanner('COMMANDER KNOCKED OUT', 'Acquired Intel, VORTEX-7, Ammo & Medkits', 'gold', 3.4);
      this.cb.onEvent({ type: 'MISSION_04_COMMANDER_KNOCKOUT' });
      return;
    }

    target.knockedOut = true;
    target.alive = false;
    this.player.takedownTimer = 0.36;
    this.hitStop = 0.065;
    audio.takedown();
  }

  private tryInteract(): void {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    if (this.missionId === 4 && this.commanderPleadTriggered && !this.commanderResolved) {
      const cmd = this.enemies.find((e) => e.kind === 'commander');
      if (cmd && Math.hypot(cmd.x + cmd.w / 2 - pcx, cmd.y + cmd.h / 2 - pcy) < 92) {
        this.tryTakedown();
        return;
      }
    }

    // Searchable fallen / knocked-out soldiers
    for (const e of this.enemies) {
      if ((e.alive && !e.knockedOut) || e.searched || e.kind === 'ally') continue;
      if (Math.hypot(e.x + e.w / 2 - pcx, e.y + e.h - pcy) <= PHYSICS.INTERACT_RANGE + 18) {
        e.searched = true;
        this.player.pickupTimer = 0.28;
        audio.ammoPickup();
        const found: string[] = [];
        if (e.carriedKey) {
          this.hasCarKey = true;
          found.push('Access Key');
        }
        if (e.carriedLoot === 'grenade') {
          this.player.grenades += 1;
          found.push('+1 Grenade');
        } else if (e.carriedLoot === 'shield') {
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 25);
          found.push('+25 Armor');
        } else if (e.carriedLoot === 'medkit') {
          this.player.medkits += 1;
          found.push('+1 Medkit');
        } else {
          this.player.reserveAmmo[this.player.weaponId] += 18;
          found.push('+18 Ammo');
        }
        this.showBanner('BODY SEARCHED', found.join(' · '), 'gold', 1.8);
        this.emitSnapshot();
        return;
      }
    }

    for (const it of this.interactables) {
      if (it.used || it.hidden) continue;
      if (Math.hypot(it.x + it.w / 2 - pcx, it.y + it.h / 2 - pcy) > PHYSICS.INTERACT_RANGE + 24) continue;

      if (it.kind === 'hide_room') {
        p.hiding = !p.hiding;
        p.inCover = p.hiding;
        if (p.hiding) {
          p.prone = false;
          p.crouching = true;
        }
        p.vx = 0;
        p.x = it.x + it.w / 2 - p.w / 2;
        audio.doorOpen();
        this.showBanner(p.hiding ? 'HIDDEN IN SHADOWS' : 'EXITED COVER', p.hiding ? 'Press [E] to exit alcove' : undefined, 'neutral', 1.6);
        this.emitSnapshot();
        return;
      }
      if (it.kind === 'keypad_door') {
        if (it.locked) {
          this.cb.onEvent({ type: 'OPEN_KEYPAD', doorId: it.id, label: it.label, clue: it.keypadClue });
          return;
        }
      }
      if (it.kind === 'exit_door') {
        it.used = true;
        this.screen = 'CUTSCENE';
        audio.doorOpen();
        this.cb.onEvent({ type: 'MISSION_01_EXIT' });
        return;
      }
      if (it.kind === 'terminal_download') {
        it.used = true;
        this.hasRouteMap = true;
        this.hasCarKey = true;
        this.alarmActive = true;
        this.countdownSeconds = PHYSICS.COUNTDOWN_SECONDS; // EXACT 02:00
        const car = this.interactables.find((x) => x.kind === 'escape_car');
        if (car) {
          car.locked = false;
          car.label = 'Escape Vehicle (Unlocked)';
        }
        this.objective = 'ESCAPE THE FACILITY';
        this.subObjective = 'Self-destruct armed! Reach the vehicle on the ground floor.';
        audio.radioAlert();
        this.showBanner('SELF-DESTRUCT ACTIVATED', '02:00 — Route map downloaded & car key acquired', 'danger', 3.8);
        this.cb.onEvent({ type: 'MISSION_02_ALARM' });
        return;
      }
      if (it.kind === 'escape_car') {
        if (it.locked || !this.hasCarKey) {
          this.showBanner('VEHICLE LOCKED', 'Download route map & take car key from Control Room', 'warning', 2.2);
          return;
        }
        it.used = true;
        this.screen = 'MISSION_COMPLETE';
        this.cb.onEvent({ type: 'MISSION_02_COMPLETE' });
        return;
      }
      if (it.kind === 'prison_cell') {
        it.used = true;
        const n = it.rescuedCount || 2;
        this.rescuedCount += n;
        audio.doorOpen();
        this.showBanner(`RESCUED +${n} BROTHERS`, `${this.rescuedCount} / 12 military brothers freed`, 'gold', 2.4);
        return;
      }
      if (it.kind === 'hack_console') {
        it.used = true;
        audio.hackClick();
        this.cb.onEvent({ type: 'MISSION_05_OPEN_HACK' });
        return;
      }
    }
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    for (const c of this.covers) {
      if (!c.solid) continue;
      if (segmentIntersectsRect(x1, y1, x2, y2, c.x, c.y, c.w, c.h)) return false;
    }
    for (const plat of this.platforms) {
      if (!plat.floor || plat.floor <= 0) continue;
      if (segmentIntersectsRect(x1, y1, x2, y2, plat.x, plat.y, plat.w, plat.h)) return false;
    }
    return true;
  }

  private updateEnemies(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + (p.prone ? p.h * 0.85 : p.crouching ? p.h * 0.76 : p.h * 0.42);

    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.recoil = Math.max(0, e.recoil - dt * 6);
      e.staggerTimer = Math.max(0, e.staggerTimer - dt);
      if (!e.alive || e.knockedOut) {
        e.deadTimer += dt;
        continue;
      }
      if (e.woundedPleading) {
        e.vx = 0;
        continue;
      }

      if (e.reloading) {
        e.reloadTimer -= dt;
        if (e.reloadTimer <= 0) {
          e.ammo = e.magSize;
          e.reloading = false;
        }
      }

      const ecx = e.x + e.w / 2;
      const ecy = e.y + 22;

      if (e.kind === 'ally') {
        const target = this.enemies.find((en) => en.alive && en.kind !== 'ally');
        if (target) {
          e.facing = target.x >= e.x ? 1 : -1;
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && Math.abs(target.x - e.x) < 950) {
            e.fireCooldown = 1.05 + Math.random() * 0.55;
            e.recoil = 0.7;
            audio.enemyShoot('repeated', this.getSpatialFromWorld(ecx, ecy, 1100));
            this.bullets.push({
              x: ecx + e.facing * 22,
              y: ecy,
              vx: e.facing * 820,
              vy: (Math.random() - 0.5) * 40,
              owner: 'ally',
              damage: 10,
              life: 1.2,
            });
          }
        }
        continue;
      }

      const dx = pcx - ecx;
      const dy = pcy - ecy;
      const dist = Math.hypot(dx, dy);
      const sameHeight = Math.abs(dy) < 96;
      const facingPlayer = (dx >= 0 && e.facing === 1) || (dx < 0 && e.facing === -1);
      const baseRange = e.state === 'COMBAT' ? 470 : e.kind === 'sour' ? 540 : 300;
      const visionRange = baseRange * cfg.visionRangeMult;
      const losClear = this.hasLineOfSight(ecx, ecy, pcx, pcy);
      const canSee = !p.hiding && dist < visionRange && sameHeight && (facingPlayer || dist < (p.prone ? 42 : 64)) && losClear;

      if (e.kind === 'sour' && dist < 580 && losClear) {
        e.state = 'COMBAT';
        e.detection = 100;
      }

      if (canSee) {
        const baseRate = dist < 130 ? 115 : dist < 250 ? 64 : 32;
        const postureMult = p.prone ? 0.55 : p.crouching ? 0.78 : 1;
        e.detection = Math.min(100, e.detection + baseRate * postureMult * cfg.detectionRateMult * dt);
        e.searchTargetX = pcx;
        e.searchTargetY = pcy;
        if (e.detection >= 100 && e.state !== 'COMBAT') {
          e.state = 'COMBAT';
          e.alertTimer = 1;
          audio.radioAlert();
          for (const other of this.enemies) {
            if (other.id !== e.id && other.alive && other.kind !== 'ally' && Math.hypot(other.x - e.x, other.y - e.y) < 460) {
              other.state = 'ALERT';
              other.searchTargetX = pcx;
              other.searchTargetY = pcy;
              other.detection = Math.max(other.detection, 80);
            }
          }
        } else if (e.detection >= 35 && e.state === 'PATROL') {
          e.state = 'SUSPICIOUS';
        }
      } else {
        e.detection = Math.max(0, e.detection - 16 * dt);
      }

      // Alarm Operator telegraph: calls sector alarm unless neutralized in time!
      if (e.alarmOperator && !e.alarmTriggered && (e.state === 'COMBAT' || e.state === 'ALERT')) {
        e.alarmCharge = (e.alarmCharge ?? 0) + dt * 0.28;
        if (e.alarmCharge >= 1) {
          e.alarmTriggered = true;
          this.alarmActive = true;
          audio.radioAlert();
          this.showBanner('SECTOR ALARM TRIGGERED', 'Alarm operator alerted nearby guards', 'danger', 2.8);
          for (const other of this.enemies) {
            if (other.alive && other.kind !== 'ally') {
              other.state = 'ALERT';
              other.searchTargetX = pcx;
              other.searchTargetY = pcy;
              other.detection = Math.max(other.detection, 90);
            }
          }
        }
      } else if (e.alarmOperator && !e.alarmTriggered) {
        e.alarmCharge = Math.max(0, (e.alarmCharge ?? 0) - dt * 0.2);
      }

      const enemyFootY = e.y + e.h;
      const getSupportingPlatform = (xCenter: number, footY: number) =>
        this.platforms.find(
          (pl) => xCenter >= pl.x - 10 && xCenter <= pl.x + pl.w + 10 && Math.abs(footY - pl.y) < 18
        );

      // Active enemy crate vaulting animation
      if (e.vaultTimer && e.vaultTimer > 0) {
        e.vaultTimer = Math.max(0, e.vaultTimer - dt);
        const vt = 1 - e.vaultTimer / 0.38;
        const sx = e.vaultStartX ?? e.x;
        const sy = e.vaultStartY ?? e.y;
        const tx = e.vaultTargetX ?? e.x;
        const ty = e.vaultTargetY ?? e.y;
        const peak = e.vaultPeakY ?? sy - 38;
        e.x = sx + (tx - sx) * vt;
        e.y = sy + (ty - sy) * vt - Math.sin(vt * Math.PI) * Math.max(16, sy - peak);
        e.animPhase += dt * 11;
        continue;
      }

      const tryMoveEnemy = (speedX: number): boolean => {
        const nextX = e.x + speedX * dt;
        const curPlat = getSupportingPlatform(ecx, enemyFootY);
        const minBound = curPlat ? Math.max(24, curPlat.x + 8) : 24;
        const maxBound = curPlat ? Math.min(this.worldW - 50, curPlat.x + curPlat.w - e.w - 8) : this.worldW - 50;
        const blockingCover = this.covers.find(
          (c) => c.solid && e.y + e.h - 4 > c.y && e.y + 4 < c.y + c.h && nextX + e.w > c.x && nextX < c.x + c.w
        );
        if (blockingCover && blockingCover.jumpable !== false && e.y + e.h - blockingCover.y <= 64 && Math.abs(speedX) > 45) {
          // Enemy vaults over low crate/cover when patrolling or pursuing!
          const dir = speedX >= 0 ? 1 : -1;
          const targetX = dir === 1 ? blockingCover.x + blockingCover.w + 8 : blockingCover.x - e.w - 8;
          if (targetX >= minBound && targetX <= maxBound) {
            e.vaultTimer = 0.38;
            e.vaultStartX = e.x;
            e.vaultStartY = e.y;
            e.vaultTargetX = targetX;
            e.vaultTargetY = e.y;
            e.vaultPeakY = blockingCover.y - e.h - 8;
            audio.parkourVault(false);
            return true;
          }
        }
        if (blockingCover || nextX < minBound || nextX > maxBound) {
          if (e.state === 'PATROL') e.facing = (e.facing * -1) as 1 | -1;
          e.vx = 0;
          return false;
        } else {
          e.vx = speedX;
          e.x = nextX;
          e.animPhase += dt * (Math.abs(speedX) > 70 ? 9.5 : 7);
          return true;
        }
      };

      // Cross-floor ladder/stairwell investigation when sound originates on another floor
      const tryInvestigateAcrossFloors = (targetX: number, targetY: number): boolean => {
        const vertDiff = targetY - enemyFootY;
        const midClimbLadder = this.ladders.find(
          (ld) =>
            Math.abs(ld.x + ld.w / 2 - ecx) < 24 &&
            enemyFootY > ld.yTop + 4 &&
            enemyFootY < ld.yBottom - 4
        );
        if (!midClimbLadder && Math.abs(vertDiff) < 92) return false;
        const goingUp = vertDiff < 0;
        // Stay committed to a mid-climb ladder until reaching its floor slab
        const candidate =
          midClimbLadder ||
          this.ladders
            .filter((ld) =>
              goingUp
                ? Math.abs(ld.yBottom - enemyFootY) < 28 && ld.yTop < enemyFootY - 40
                : Math.abs(ld.yTop - enemyFootY) < 28 && ld.yBottom > enemyFootY + 40
            )
            .sort((a, b) => Math.abs(a.x + a.w / 2 - ecx) - Math.abs(b.x + b.w / 2 - ecx))[0];

        if (!candidate) return false;
        const ladderCenterX = candidate.x + candidate.w / 2;
        if (!midClimbLadder && Math.abs(ladderCenterX - ecx) > 760) return false;

        if (!midClimbLadder && Math.abs(ladderCenterX - ecx) > 16) {
          e.facing = ladderCenterX >= ecx ? 1 : -1;
          tryMoveEnemy(e.facing * 92);
          return true;
        }
        // Climb vertically to the connected floor slab (always finish reaching target slab)
        e.vx = 0;
        const climbSpeed = 104;
        const climbUp = midClimbLadder
          ? targetY < (midClimbLadder.yTop + midClimbLadder.yBottom) / 2
          : goingUp;
        if (climbUp) {
          e.y -= climbSpeed * dt;
          if (e.y + e.h <= candidate.yTop + 2) {
            e.y = candidate.yTop - e.h;
          }
        } else {
          e.y += climbSpeed * dt;
          if (e.y + e.h >= candidate.yBottom - 2) {
            e.y = candidate.yBottom - e.h;
          }
        }
        e.animPhase += dt * 7;
        return true;
      };

      switch (e.state) {
        case 'IDLE':
          e.vx = 0;
          break;
        case 'PATROL':
          tryMoveEnemy(e.facing * 58);
          if (e.x <= e.patrolMinX) {
            e.x = e.patrolMinX;
            e.facing = 1;
          } else if (e.x >= e.patrolMaxX) {
            e.x = e.patrolMaxX;
            e.facing = -1;
          }
          break;
        case 'SUSPICIOUS':
        case 'SEARCH':
          if (e.searchTargetX !== null && e.searchTargetY !== null && e.kind === 'soldier') {
            if (tryInvestigateAcrossFloors(e.searchTargetX, e.searchTargetY)) {
              e.searchTimer -= dt * 0.6;
              if (e.searchTimer <= 0 && !canSee) e.state = 'RETURN';
              break;
            }
          }
          if (e.searchTargetX !== null) {
            const sdx = e.searchTargetX - ecx;
            e.facing = sdx >= 0 ? 1 : -1;
            if (Math.abs(sdx) > 38 && Math.abs(e.searchTargetX - ecx) < 760) {
              tryMoveEnemy(e.facing * 88);
            } else {
              e.vx = 0;
            }
          }
          e.searchTimer -= dt;
          if (e.searchTimer <= 0 && !canSee) e.state = 'RETURN';
          break;
        case 'ALERT':
          if (e.searchTargetX !== null) e.facing = e.searchTargetX >= ecx ? 1 : -1;
          if (e.searchTargetX !== null && e.searchTargetY !== null && e.kind === 'soldier') {
            tryInvestigateAcrossFloors(e.searchTargetX, e.searchTargetY);
          }
          e.alertTimer += dt;
          if (canSee) e.state = 'COMBAT';
          else if (e.alertTimer > 3.5) {
            e.state = 'SEARCH';
            e.searchTimer = 4.6;
          }
          break;
        case 'COMBAT':
          if (canSee) {
            e.facing = dx >= 0 ? 1 : -1;
          } else if (e.searchTargetX !== null) {
            e.facing = e.searchTargetX >= ecx ? 1 : -1;
          }
          e.vx = 0;
          if (canSee && !e.reloading) {
            e.fireCooldown -= dt;
            if (e.fireCooldown <= 0) {
              if (e.ammo <= 0) {
                e.reloading = true;
                e.reloadTimer = 1.6;
              } else {
                e.ammo--;
                e.recoil = 0.85;
                const baseCd = e.kind === 'commander' ? 0.6 : e.kind === 'sour' ? 0.48 : 0.92 + Math.random() * 0.35;
                e.fireCooldown = baseCd * cfg.enemyFireCdMult;
                const fireProfile = e.kind === 'commander' || e.kind === 'sour' ? 'sustained' : 'repeated';
                audio.enemyShoot(fireProfile, this.getSpatialFromWorld(ecx, ecy, 1180));
                const spread = this.difficulty === 'elite' ? 0.045 : this.difficulty === 'hard' ? 0.065 : 0.09;
                const ang = Math.atan2(pcy - ecy, pcx - ecx) + (Math.random() - 0.5) * spread;
                const baseDmg = e.kind === 'commander' ? 14 : e.kind === 'sour' ? 15 : 10;
                this.bullets.push({
                  x: ecx + e.facing * 24,
                  y: ecy,
                  vx: Math.cos(ang) * 720,
                  vy: Math.sin(ang) * 720,
                  owner: 'enemy',
                  damage: Math.round(baseDmg * cfg.enemyDmgMult),
                  life: 1.4,
                });
              }
            }
          } else if (e.detection < 20) {
            e.state = 'SEARCH';
            e.searchTimer = 5;
          }
          break;
        case 'RETURN': {
          const mid = (e.patrolMinX + e.patrolMaxX) / 2;
          const rdx = mid - e.x;
          if (Math.abs(rdx) < 18) {
            e.state = 'PATROL';
            e.searchTargetX = null;
            e.searchTargetY = null;
          } else {
            e.facing = rdx >= 0 ? 1 : -1;
            const moved = tryMoveEnemy(e.facing * 68);
            if (!moved) {
              e.state = 'PATROL';
              e.searchTargetX = null;
              e.searchTargetY = null;
            }
          }
          break;
        }
      }

      // Horizontal enemy-to-enemy separation so soldiers never overlap on the same pixel
      for (const other of this.enemies) {
        if (other.id === e.id || !other.alive || other.knockedOut || other.kind === 'ally') continue;
        if (Math.abs(other.y - e.y) > 40) continue;
        const sepX = e.x - other.x;
        if (Math.abs(sepX) < 34) {
          const push = (sepX >= 0 ? 1 : -1) * (34 - Math.abs(sepX)) * dt * 3.8;
          e.x = Math.max(24, Math.min(this.worldW - 50, e.x + push));
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    const p = this.player;
    const survivors: Bullet[] = [];
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) continue;

      let blocked = false;
      for (const c of this.covers) {
        if (!c.solid) continue;
        if (b.x >= c.x && b.x <= c.x + c.w && b.y >= c.y && b.y <= c.y + c.h) {
          if (b.owner === 'player' && b.fromCover && c.id === p.coverId) continue;
          blocked = true;
          const isMetal = c.kind.startsWith('container');
          audio.bulletImpact(isMetal);
          this.particles.push({
            x: b.x,
            y: b.y,
            vx: 0,
            vy: 0,
            size: isMetal ? 34 : 38,
            color: '#fff',
            alpha: 0.95,
            life: 0.22,
            maxLife: 0.22,
            kind: isMetal ? 'spark_metal' : 'impact_concrete',
            rot: Math.atan2(-b.vy, -b.vx),
          });
          this.spawnSparks(b.x, b.y, isMetal ? '#fbbf24' : '#cbd5e1', 4);
          break;
        }
      }
      if (blocked) continue;

      // Solid concrete floor slabs also block bullets between building storeys
      for (const plat of this.platforms) {
        if (!plat.floor || plat.floor <= 0) continue;
        if (b.x >= plat.x && b.x <= plat.x + plat.w && b.y >= plat.y && b.y <= plat.y + plat.h) {
          blocked = true;
          audio.bulletImpact(false);
          this.particles.push({
            x: b.x,
            y: b.y,
            vx: 0,
            vy: 0,
            size: 32,
            color: '#fff',
            alpha: 0.9,
            life: 0.2,
            maxLife: 0.2,
            kind: 'impact_concrete',
            rot: Math.atan2(-b.vy, -b.vx),
          });
          this.spawnSparks(b.x, b.y, '#cbd5e1', 3);
          break;
        }
      }
      if (blocked) continue;

      // Destructible small environment props (wooden crates, hanging bulbs, lab glass jars)
      let hitProp = false;
      for (const prop of this.envFx.props) {
        if (prop.destroyed) continue;
        if (aabbOverlap(b.x - 4, b.y - 4, 8, 8, prop.x, prop.y, prop.w, prop.h)) {
          prop.hp -= b.damage;
          hitProp = true;
          if (prop.hp <= 0) {
            prop.destroyed = true;
            const isGlass = prop.kind === 'flood_bulb' || prop.kind === 'glass_jar';
            if (isGlass) audio.glassBreak();
            else audio.bulletImpact(false);
            // Broken objects alert nearby enemies!
            this.emitSound(prop.x + prop.w / 2, prop.y + prop.h / 2, isGlass ? 520 : 380);
            this.spawnSparks(
              prop.x + prop.w / 2,
              prop.y + prop.h / 2,
              prop.kind === 'glass_jar' ? '#4ade80' : prop.kind === 'flood_bulb' ? '#fef08a' : '#85583a',
              isGlass ? 9 : 7
            );
          } else {
            this.spawnSparks(b.x, b.y, '#cbd5e1', 3);
          }
          break;
        }
      }
      if (hitProp) continue;

      if (b.owner === 'player' || b.owner === 'ally') {
        let hit = false;
        for (const e of this.enemies) {
          if (!e.alive || e.knockedOut || e.kind === 'ally') continue;
          if (aabbOverlap(b.x - 4, b.y - 4, 8, 8, e.x, e.y, e.w, e.h)) {
            hit = true;
            e.hitFlash = 0.09;
            e.staggerTimer = 0.14;

            if (e.kind === 'commander' && e.woundedPleading && !this.commanderResolved) {
              e.alive = false;
              e.woundedPleading = false;
              this.commanderResolved = true;
              audio.bulletImpact(false);
              this.spawnSparks(b.x, b.y, '#dc2626', 10);
              this.showBanner('YOU ARE MERCILESS AND INHUMAN.', undefined, 'danger', 4);
              this.cb.onEvent({ type: 'MISSION_04_COMMANDER_SHOT' });
              break;
            }

            if (e.kind === 'sour' && (e.shield || 0) > 0) {
              e.shield = Math.max(0, (e.shield || 0) - b.damage);
              audio.bulletImpact(true);
              this.particles.push({
                x: b.x,
                y: b.y,
                vx: 0,
                vy: 0,
                size: 40,
                color: '#ef4444',
                alpha: 0.96,
                life: 0.2,
                maxLife: 0.2,
                kind: 'spark_metal',
                rot: Math.atan2(-b.vy, -b.vx),
              });
              this.spawnSparks(b.x, b.y, '#ef4444', 5);
              if (e.shield <= 0 && !this.sourGunDropTriggered) {
                this.sourGunDropTriggered = true;
                this.slowMoTimer = 0.5;
                this.triggerShake(9, 0.35);
                this.screen = 'CUTSCENE';
                audio.explosion(1.0, this.getSpatialFromWorld(e.x + e.w / 2, e.y + e.h / 2, 1400));
                this.cb.onEvent({ type: 'MISSION_06_GUN_DROP' });
              }
              break;
            }

            let dmg = b.damage;
            if (e.kind === 'commander' && e.weakPointActive && b.y < e.y + 26) {
              dmg *= 1.85;
              this.spawnSparks(b.x, b.y, '#fbbf24', 9);
            } else {
              this.spawnSparks(b.x, b.y, '#dc2626', 5);
            }
            audio.bulletImpact(false);
            e.hp -= dmg;
            if (b.owner === 'player') {
              e.state = 'COMBAT';
              e.detection = 100;
            }
            if (e.hp <= 0) {
              if (e.kind === 'commander' && !this.commanderPleadTriggered) {
                e.hp = 1;
                e.woundedPleading = true;
                this.commanderPleadTriggered = true;
                const ko = this.interactables.find((it) => it.kind === 'commander_knockout');
                if (ko) ko.hidden = false;
                this.cb.onEvent({ type: 'MISSION_04_COMMANDER_PLEAD' });
              } else {
                e.alive = false;
              }
            }
            break;
          }
        }
        if (hit) continue;
      }

      if (b.owner === 'enemy' && !p.hiding) {
        const ph = p.prone ? 26 : p.crouching ? PHYSICS.CROUCH_H : p.h;
        const py = p.y + (p.h - ph);
        if (aabbOverlap(b.x - 3, b.y - 3, 6, 6, p.x, py, p.w, ph)) {
          audio.bulletImpact(false);
          this.damagePlayer(b.damage);
          this.spawnSparks(b.x, b.y, '#ef4444', 5);
          continue;
        }
      }

      survivors.push(b);
    }
    this.bullets = survivors;
  }

  private damagePlayer(dmg: number): void {
    let remaining = dmg;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, remaining);
      this.player.shield = Math.max(0, this.player.shield - absorbed);
      remaining -= absorbed;
      this.spawnSparks(this.player.x + this.player.w / 2, this.player.y + 24, '#38bdf8', 5);
    }
    if (remaining > 0) {
      this.player.hp = Math.max(0, this.player.hp - remaining);
    }
    this.player.hitFlash = 0.14;
    this.triggerShake(remaining > 0 ? 5.5 : 3.2, 0.15);
    if (this.player.hp <= 0) {
      this.screen = 'MISSION_FAILED';
      this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'Seyron was eliminated in combat.' });
    }
  }

  private triggerExplosion(
    x: number,
    y: number,
    radius: number,
    visualOnly: boolean,
    variant: 'primary' | 'debris' = 'primary'
  ): void {
    const spatial =
      this.mode === 'VEHICLE_CHASE'
        ? (() => {
            const pCar = this.vehicles.find((v) => v.kind === 'player');
            const lx = pCar ? pCar.x : 640;
            const dx = x - lx;
            return {
              distance: Math.abs(dx) * 0.72,
              maxDistance: 1450,
              pan: Math.max(-0.8, Math.min(0.8, dx / 620)),
            };
          })()
        : this.getSpatialFromWorld(x, y, 1480);

    if (variant === 'debris') {
      audio.explosionWithDebris(Math.min(1.05, Math.max(0.55, radius / 155)), spatial);
    } else {
      audio.explosion(Math.min(1.05, Math.max(0.55, radius / 155)), spatial);
    }
    this.triggerShake(12, 0.42);
    // Dynamic world-space blast lighting + cable impulse
    emitEnvBlastImpulse(this.envFx, x, y, Math.max(240, radius * 2.1), 'rgba(255, 168, 72, 1)', 1.15);
    // Nearby explosion flinch reaction for Seyron
    if (this.mode === 'SIDE_SCROLL' && Math.hypot(this.player.x + this.player.w / 2 - x, this.player.y + this.player.h / 2 - y) < radius * 2.4) {
      this.player.flinchTimer = 0.45;
    }
    // Destroy nearby small props in blast wave
    for (const prop of this.envFx.props) {
      if (prop.destroyed) continue;
      if (Math.hypot(prop.x + prop.w / 2 - x, prop.y + prop.h / 2 - y) <= radius * 1.1) {
        prop.destroyed = true;
        this.spawnSparks(prop.x + prop.w / 2, prop.y + prop.h / 2, '#f59e0b', 6);
      }
    }
    // 8-frame illustrated explosion flipbook
    this.particles.push({
      x,
      y: y - radius * 0.22,
      vx: 0,
      vy: 0,
      size: Math.max(120, radius * 1.45),
      color: '#ffffff',
      alpha: 1,
      life: 0.68,
      maxLife: 0.68,
      kind: 'explosion_fx',
    });
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius * 0.68,
      color: '#f59e0b',
      alpha: 0.75,
      life: 0.36,
      maxLife: 0.36,
      kind: 'ring',
    });
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 290;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 70,
        size: 3 + Math.random() * 7,
        color: i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#fef08a' : '#475569',
        alpha: 1,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        gravity: i % 3 === 2 ? -30 : 340,
      });
    }
    if (!visualOnly) {
      for (const e of this.enemies) {
        if (!e.alive || e.kind === 'ally') continue;
        if (Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) <= radius) {
          e.hp -= 125;
          if (e.hp <= 0) e.alive = false;
        }
      }
    }
  }

  private tryStartNearbyPickup(range: number): boolean {
    const p = this.player;
    if (p.pickupTimer > 0) return false;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h;
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      const surfaceY = pk.y + 28;
      const dx = Math.abs(pcx - pk.x);
      const dy = Math.abs(pcy - surfaceY);
      if (dx <= range && dy <= 34) {
        p.pickupTargetId = pk.id;
        p.pickupTimer = 0.28;
        p.pickupCommitted = false;
        p.facing = pk.x >= pcx ? 1 : -1;
        pk.pickupAnim = 1.0;
        return true;
      }
    }
    return false;
  }

  /**
   * SINGLE ATOMIC PICKUP EVENT:
   * Updates collected flag (prevents double-collection), plays category audio,
   * spawns world-space collection burst at exact crate position, updates inventory,
   * displays notification banner, AND pushes immediate HUD snapshot.
   */
  private commitPickup(pk: Pickup): void {
    if (pk.collected) return;
    pk.collected = true;
    pk.collectFxTimer = 0.32;
    const worldY = pk.y + 18;
    const burstColor = pk.kind === 'medkit' ? '#4ade80' : pk.kind === 'ammo' ? '#fbbf24' : pk.kind === 'key' ? '#38bdf8' : '#f97316';

    this.particles.push({
      x: pk.x,
      y: worldY,
      vx: 0,
      vy: 0,
      size: 24,
      color: burstColor,
      alpha: 0.95,
      life: 0.32,
      maxLife: 0.32,
      kind: 'ring',
    });
    this.spawnSparks(pk.x, worldY, burstColor, 8);

    if (pk.kind === 'ammo') {
      const amount = pk.amount || 36;
      this.player.reserveAmmo[this.player.weaponId] += amount;
      audio.ammoPickup();
      this.showBanner('AMMO COLLECTED', pk.label, 'gold', 1.35);
    } else if (pk.kind === 'medkit') {
      this.player.medkits += pk.amount || 1;
      audio.medkitPickup();
      this.showBanner('MEDKIT COLLECTED', 'Press H to heal', 'gold', 1.35);
    } else if (pk.kind === 'mine') {
      this.player.mines += pk.amount || 1;
      audio.ammoPickup();
      this.showBanner('LANDMINE COLLECTED', 'Press G to plant', 'gold', 1.35);
    } else if (pk.kind === 'grenade') {
      this.player.grenades += pk.amount || 1;
      audio.ammoPickup();
      this.showBanner('GRENADE COLLECTED', 'Press V to throw', 'gold', 1.35);
    } else if (pk.kind === 'shield') {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + (pk.amount || 35));
      audio.keyPickup();
      this.showBanner('ARMOR EQUIPPED', `+${pk.amount || 35} Ballistic Shield`, 'gold', 1.45);
    } else if (pk.kind === 'weapon' && pk.weaponId) {
      this.unlockWeapon(pk.weaponId);
      audio.weaponPickup();
      this.showBanner('WEAPON ACQUIRED', pk.label, 'gold', 1.8);
    } else if (pk.kind === 'key') {
      this.hasCarKey = true;
      audio.keyPickup();
      this.showBanner('KEY ACQUIRED', pk.label, 'gold', 1.6);
    } else if (pk.kind === 'intel') {
      this.intelCount += 1;
      audio.keyPickup();
      this.showBanner('INTEL COLLECTED', pk.label, 'gold', 1.6);
    }
    this.emitSnapshot();
  }

  private spawnDustBurst(x: number, footY: number, count: number, intensity = 0.6): void {
    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * 90 * intensity;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: footY - 2,
        vx: spreadX,
        vy: -(16 + Math.random() * 44) * intensity,
        size: 2.2 + Math.random() * 3.8 * intensity,
        color: this.missionId === 6 ? '#a08c75' : '#64748b',
        alpha: 0.42 * intensity,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        gravity: 35,
        kind: 'smoke',
      });
    }
  }

  private findGroundBelow(cx: number, footY: number): number {
    let best = WORLD_GROUND_Y;
    let found = false;
    for (const plat of this.platforms) {
      if (cx >= plat.x && cx <= plat.x + plat.w && plat.y >= footY - 8) {
        if (!found || plat.y < best) {
          best = plat.y;
          found = true;
        }
      }
    }
    for (const c of this.covers) {
      if (!c.solid) continue;
      if (cx >= c.x && cx <= c.x + c.w && c.y >= footY - 8) {
        if (!found || c.y < best) {
          best = c.y;
          found = true;
        }
      }
    }
    return best;
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 150;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 2 + Math.random() * 2.2,
        color,
        alpha: 1,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
      });
    }
  }

  private updateParticles(dt: number): void {
    const alive: Particle[] = [];
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.rot !== undefined && pt.vRot !== undefined) pt.rot += pt.vRot * dt;
      if (pt.gravity) pt.vy += pt.gravity * dt;
      if (pt.kind === 'casing' && pt.floorY !== undefined && pt.y >= pt.floorY) {
        pt.y = pt.floorY;
        pt.vy = -Math.abs(pt.vy) * 0.36;
        pt.vx *= 0.55;
        if (pt.vRot !== undefined) pt.vRot *= 0.4;
        if (!pt.bounced) {
          pt.bounced = true;
          audio.shellPing();
        }
      }
      alive.push(pt);
    }
    this.particles = alive;
  }

  // =====================================================================
  // MISSION 03: SUSTAINED VEHICLE CHASE
  // =====================================================================
  private updateVehicleChase(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const playerCar = this.vehicles.find((v) => v.kind === 'player');
    if (!playerCar || !playerCar.alive) return;

    // Canonical 1280x720 lane Y matching renderer roadTop = 0.52*720, roadH = 0.42*720
    const laneY720 = (lane: number) => 374.4 + (lane + 0.52) * 100.8;
    const tickTracers = () => {
      const activeBullets: Bullet[] = [];
      for (const b of this.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life > 0 && b.x > -80 && b.x < 1360) activeBullets.push(b);
      }
      this.bullets = activeBullets;
    };

    if (this.chasePausedForCall) {
      tickTracers();
      this.updateParticles(dt);
      return;
    }

    const accel = this.input.right ? 140 : this.input.left ? -180 : 0;
    const baseSpeed = 490 + accel;
    this.roadScroll += baseSpeed * dt;

    if ((this.input.up && !this.prevUp) || (this.input.down && !this.prevDown)) {
      if (this.input.up) playerCar.lane = Math.max(0, playerCar.lane - 1);
      if (this.input.down) playerCar.lane = Math.min(2, playerCar.lane + 1);
      audio.tireScreech();
    }
    this.prevUp = this.input.up;
    this.prevDown = this.input.down;

    playerCar.x = Math.max(460, Math.min(920, playerCar.x + accel * dt * 0.7));
    playerCar.hitFlash = Math.max(0, playerCar.hitFlash - dt);

    if (!this.chaseMidcallTriggered && this.roadScroll >= this.chaseGoal * 0.45) {
      this.chaseMidcallTriggered = true;
      this.chasePausedForCall = true;
      this.player.earpieceActive = true;
      this.cb.onEvent({ type: 'MISSION_03_MIDCALL' });
      tickTracers();
      this.updateParticles(dt);
      return;
    }

    if (this.roadScroll >= this.chaseGoal) {
      this.screen = 'MISSION_COMPLETE';
      this.cb.onEvent({ type: 'MISSION_03_COMPLETE' });
      return;
    }

    if (this.hazards.filter((h) => h.active && h.x > this.roadScroll).length < 4) {
      this.hazards.push({
        id: `hz_${Math.random()}`,
        x: this.roadScroll + 1350 + Math.random() * 480,
        lane: Math.floor(Math.random() * 3),
        w: 58,
        h: 48,
        kind: Math.random() > 0.42 ? 'gas_drum' : Math.random() > 0.5 ? 'crate' : 'barricade',
        hp: 20,
        active: true,
      });
    }

    for (const hz of this.hazards) {
      if (!hz.active) continue;
      const hx = hz.x - this.roadScroll;
      if (hz.lane === playerCar.lane && Math.abs(hx - playerCar.x) < 72) {
        hz.active = false;
        playerCar.hp = Math.max(0, playerCar.hp - Math.round((hz.kind === 'gas_drum' ? 28 : 16) * cfg.enemyDmgMult));
        playerCar.hitFlash = 0.2;
        this.triggerExplosion(playerCar.x, laneY720(playerCar.lane), 120, true, hz.kind === 'gas_drum' ? 'primary' : 'debris');
        if (playerCar.hp <= 0) {
          this.screen = 'MISSION_FAILED';
          this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'Your escape vehicle was destroyed.' });
          return;
        }
      }
    }

    for (const v of this.vehicles) {
      if (v.kind === 'player' || !v.alive) continue;
      v.hitFlash = Math.max(0, v.hitFlash - dt);
      v.x += (260 - v.x + (v.kind === 'erase_truck' ? -80 : 30)) * dt * 0.9;
      v.fireCooldown -= dt;
      if (v.fireCooldown <= 0) {
        v.fireCooldown = (1.55 + Math.random() * 1.0) * cfg.enemyFireCdMult;
        if (v.lane === playerCar.lane) {
          audio.enemyShoot(v.kind === 'erase_truck' ? 'sustained' : 'repeated', {
            distance: Math.abs(v.x - playerCar.x) * 0.65,
            maxDistance: 1150,
            pan: Math.max(-0.75, Math.min(0.75, (v.x - playerCar.x) / 600)),
          });
          const ey = laneY720(v.lane);
          const py = laneY720(playerCar.lane);
          // Visible tracer + muzzle flash from enemy open window toward Seyron's vehicle
          this.bullets.push({
            x: v.x + v.w * 0.25,
            y: ey - 28,
            vx: 1120,
            vy: (py - ey) * 0.5,
            owner: 'enemy',
            damage: 0,
            life: 0.35,
          });
          this.particles.push({
            x: v.x + v.w * 0.24,
            y: ey - 28,
            vx: 0,
            vy: 0,
            size: 30,
            color: '#fef08a',
            alpha: 0.95,
            life: 0.08,
            maxLife: 0.08,
            kind: 'muzzle_rifle',
            rot: 0,
            facing: 1,
          });
          playerCar.hp = Math.max(0, playerCar.hp - Math.round(12 * cfg.enemyDmgMult));
          playerCar.hitFlash = 0.14;
          this.triggerShake(4, 0.12);
          if (playerCar.hp <= 0) {
            this.screen = 'MISSION_FAILED';
            this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'Your escape vehicle was destroyed.' });
            return;
          }
        } else {
          v.lane += Math.sign(playerCar.lane - v.lane);
        }
      }
    }

    if (this.vehicles.filter((v) => v.kind !== 'player' && v.alive).length === 0 && this.roadScroll < this.chaseGoal - 900) {
      this.vehicles.push({
        id: `chaser_${Date.now()}`,
        x: -100,
        y: 0,
        vx: 0,
        w: 134,
        h: 54,
        hp: Math.round(115 * cfg.enemyHpMult),
        maxHp: Math.round(115 * cfg.enemyHpMult),
        kind: Math.random() > 0.4 ? 'erase_suv' : 'erase_truck',
        fireCooldown: 1.7,
        alive: true,
        hitFlash: 0,
        lane: Math.floor(Math.random() * 3),
      });
    }

    this.player.fireCooldown = Math.max(0, this.player.fireCooldown - dt);
    if (this.input.shoot && this.player.fireCooldown <= 0) {
      this.player.fireCooldown = 0.15;
      audio.shoot('rifle');
      const alignedEnemy = this.vehicles.find((v) => v.kind !== 'player' && v.alive && v.lane === playerCar.lane);
      const aheadDrum = this.hazards.find((h) => h.active && h.lane === playerCar.lane && h.x - this.roadScroll > playerCar.x && h.x - this.roadScroll < 1180);

      // Visible muzzle flash & tracer directly from Seyron's side window!
      const pWinY = laneY720(playerCar.lane) - 32;
      const fireDir = alignedEnemy ? -1 : 1;
      const pWinX = playerCar.x + (fireDir === -1 ? -18 : 22);
      this.particles.push({
        x: pWinX,
        y: pWinY,
        vx: 0,
        vy: 0,
        size: 30,
        color: '#fef08a',
        alpha: 0.96,
        life: 0.08,
        maxLife: 0.08,
        kind: 'muzzle_rifle',
        rot: fireDir === -1 ? Math.PI : 0,
        facing: fireDir,
      });
      this.bullets.push({
        x: pWinX,
        y: pWinY,
        vx: fireDir * 1240,
        vy: 0,
        owner: 'player',
        damage: 0,
        life: 0.32,
      });

      if (alignedEnemy) {
        alignedEnemy.hp -= 16;
        alignedEnemy.hitFlash = 0.12;
        audio.bulletImpact(true);
        this.spawnSparks(alignedEnemy.x + 30, laneY720(alignedEnemy.lane) - 18, '#fbbf24', 5);
        if (alignedEnemy.hp <= 0) {
          alignedEnemy.alive = false;
          this.chaseEnemiesDestroyed++;
          this.triggerExplosion(alignedEnemy.x, laneY720(alignedEnemy.lane) - 14, 140, true, 'debris');
        }
      } else if (aheadDrum) {
        aheadDrum.active = false;
        this.triggerExplosion(aheadDrum.x - this.roadScroll, laneY720(aheadDrum.lane) - 14, 130, true, aheadDrum.kind === 'gas_drum' ? 'primary' : 'debris');
        if (aheadDrum.kind === 'gas_drum') {
          for (const ev of this.vehicles) {
            if (ev.kind !== 'player' && ev.alive) {
              ev.hp -= 38;
              if (ev.hp <= 0) {
                ev.alive = false;
                this.chaseEnemiesDestroyed++;
              }
            }
          }
        }
      }
    }

    tickTracers();
    this.updateParticles(dt);
  }

  // =====================================================================
  // MISSION 05: DEFENSE MACHINE TURRET POV
  // =====================================================================
  private updateTurretPOV(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.turretFireCd = Math.max(0, this.turretFireCd - dt);
    const rect = this.canvas.getBoundingClientRect();
    const aimNormX = (this.input.mouseScreenX / Math.max(1, rect.width)) * 1280;
    const aimNormY = (this.input.mouseScreenY / Math.max(1, rect.height)) * 720;

    if (this.input.shoot && this.turretFireCd <= 0) {
      this.turretFireCd = 0.1;
      audio.shoot('turret');
      this.triggerShake(2.2, 0.06);
      const ang = Math.atan2(aimNormY - 450, aimNormX - 60);
      this.bullets.push({
        x: 90,
        y: 450,
        vx: Math.cos(ang) * 1450,
        vy: Math.sin(ang) * 1450,
        owner: 'turret',
        damage: 24,
        life: 1.0,
      });
    }

    const remBullets: Bullet[] = [];
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) continue;
      let hit = false;
      for (const z of this.zombies) {
        if (!z.alive) continue;
        if (Math.abs(b.x - z.x) < 34 && Math.abs(b.y - (z.laneY - 22)) < 46) {
          hit = true;
          z.hp -= b.damage;
          z.hitFlash = 0.1;
          z.hurtTimer = 0.24;
          audio.bulletImpact(false);
          this.spawnSparks(z.x, z.laneY - 28, '#84cc16', 5);
          if (z.hp <= 0) {
            z.alive = false;
            z.deadTimer = 0;
          }
          break;
        }
      }
      if (!hit) remBullets.push(b);
    }
    this.bullets = remBullets;

    let attackers = 0;
    let aliveCount = 0;
    for (const z of this.zombies) {
      if (!z.alive) {
        z.deadTimer += dt;
        continue;
      }
      aliveCount++;
      z.hitFlash = Math.max(0, z.hitFlash - dt);
      z.hurtTimer = Math.max(0, z.hurtTimer - dt);
      const speedFactor = Math.max(0.8, Math.abs(z.vx) / 52);
      z.animPhase += dt * (5.2 * speedFactor);
      if (z.x > 165) {
        z.x += z.vx * dt;
        z.attacking = false;
      } else {
        z.attacking = true;
        attackers++;
      }
    }

    // Mission 05 Zombie Horde Audio: distant crowd bed + occasional low groan layer + close growls/attacks
    this.ambienceTickTimer -= dt;
    if (this.ambienceTickTimer <= 0) {
      this.ambienceTickTimer = 8.0 + Math.random() * 4.5;
      audio.zombieAmbienceTick(0.32);
    }
    this.zombieLayerTimer -= dt;
    if (this.zombieLayerTimer <= 0 && aliveCount > 0) {
      this.zombieLayerTimer = 5.4 + Math.random() * 3.8;
      const sampleZ = this.zombies.find((z) => z.alive);
      if (sampleZ) {
        audio.zombieCrowdLayer({
          distance: Math.max(0, sampleZ.x - 160),
          maxDistance: 1300,
          pan: Math.max(-0.7, Math.min(0.8, (sampleZ.x - 640) / 640)),
        });
      }
    }

    if (attackers > 0) {
      this.turretHp = Math.max(0, this.turretHp - 3.6 * cfg.enemyDmgMult * attackers * dt);
      this.triggerShake(3.5, 0.08);
      audio.zombieAttack({ distance: 110, maxDistance: 900, pan: -0.45 });
    } else if (aliveCount > 0) {
      const closest = this.zombies
        .filter((z) => z.alive)
        .sort((a, b) => a.x - b.x)[0];
      if (closest && closest.x < 980 && Math.random() < dt * 0.48) {
        audio.zombieGrowl({
          distance: Math.max(0, closest.x - 140),
          maxDistance: 1180,
          pan: Math.max(-0.75, Math.min(0.82, (closest.x - 640) / 640)),
        });
      }
    }

    if (this.turretHp <= 25 && this.turretHp > 0) {
      this.turretWarningBeep -= dt;
      if (this.turretWarningBeep <= 0) {
        this.turretWarningBeep = 0.55;
        audio.alarmBeep();
        this.spawnSparks(130, 440, '#f59e0b', 6);
      }
    }

    if (this.turretHp <= 0) {
      this.screen = 'MISSION_FAILED';
      this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'The automated defense machine shut down from critical damage.' });
      return;
    }

    if (aliveCount === 0) {
      audio.hackSuccess();
      this.screen = 'CUTSCENE';
      this.cb.onEvent({ type: 'MISSION_05_COMPLETE' });
    }
    this.updateParticles(dt);
  }

  // =====================================================================
  // MISSION 06 PHASE 2: STREET FIGHTER / SHADOW FIGHT HAND-TO-HAND DUEL
  // =====================================================================
  private updateHandToHand(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const pf = this.playerFighter;
    const sf = this.sourFighter;
    if (!pf || !sf) return;

    this.peacockTimer -= dt;
    if (this.peacockTimer <= 0) {
      this.peacockTimer = 18.0 + Math.random() * 10.0;
      audio.peacockCall({ distance: 680, maxDistance: 1850, pan: 0.42, gain: 0.85 });
    }

    pf.invulnTimer = Math.max(0, pf.invulnTimer - dt);
    sf.invulnTimer = Math.max(0, sf.invulnTimer - dt);
    pf.parryWindow = Math.max(0, (pf.parryWindow ?? 0) - dt);
    pf.comboWindow = Math.max(0, (pf.comboWindow ?? 0) - dt);
    pf.hitFlash = Math.max(0, (pf.hitFlash ?? 0) - dt * 5);
    sf.hitFlash = Math.max(0, (sf.hitFlash ?? 0) - dt * 5);
    if (pf.comboWindow <= 0) pf.comboStep = 0;

    // Knockback momentum glide
    pf.vx = (pf.vx ?? 0) * Math.pow(0.06, dt);
    sf.vx = (sf.vx ?? 0) * Math.pow(0.06, dt);
    pf.x = Math.max(110, Math.min(890, pf.x + pf.vx * dt));
    sf.x = Math.max(110, Math.min(890, sf.x + sf.vx * dt));

    if (pf.timer > 0) {
      pf.timer -= dt;
      if (pf.timer <= 0) {
        if (pf.state === 'knockdown') {
          pf.state = 'recovery';
          pf.timer = 0.42;
          pf.duration = 0.42;
          pf.invulnTimer = 0.52;
        } else {
          pf.state = 'idle';
        }
      }
    }
    if (sf.timer > 0) {
      sf.timer -= dt;
      if (sf.timer <= 0) {
        if (sf.state === 'knockdown') {
          sf.state = 'recovery';
          sf.timer = 0.48;
          sf.duration = 0.48;
          sf.invulnTimer = 0.5;
        } else {
          sf.state = 'idle';
        }
      }
    }

    pf.vy += 1320 * dt;
    pf.y += pf.vy * dt;
    if (pf.y > 0) {
      if (pf.vy > 220) this.spawnDustBurst(pf.x, 588, 5, 0.5);
      pf.y = 0;
      pf.vy = 0;
    }

    if (pf.state !== 'block') pf.guard = Math.min(100, pf.guard + 18 * dt);
    if (sf.state !== 'block' && sf.state !== 'stagger') sf.guard = Math.min(100, sf.guard + 13 * dt);

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    if (pf.state === 'idle' || pf.state === 'move') {
      pf.x = Math.max(110, Math.min(890, pf.x + dir * 265 * dt));
      pf.facing = sf.x >= pf.x ? 1 : -1;
      pf.state = dir !== 0 ? 'move' : 'idle';
    }

    const startMove = (f: FighterState, move: FighterState['state'], dur: number, lunge = 0) => {
      f.state = move;
      f.timer = dur;
      f.duration = dur;
      f.hitApplied = false;
      if (lunge) f.vx = f.facing * lunge;
    };

    const canAct =
      pf.state === 'idle' ||
      pf.state === 'move' ||
      ((pf.state === 'jab' || pf.state === 'cross' || pf.state === 'hook' || pf.state === 'light') && pf.timer < 0.14);

    // 4-hit punch combo chain: JAB -> CROSS -> HOOK -> UPPERCUT
    if (this.input.h2hLight) {
      if (canAct) {
        const chain: FighterState['state'][] = ['jab', 'cross', 'hook', 'uppercut'];
        const step = pf.comboWindow && pf.comboWindow > 0 ? Math.min(3, pf.comboStep) : 0;
        const move = chain[step];
        const dur = move === 'jab' ? 0.23 : move === 'cross' ? 0.28 : move === 'hook' ? 0.36 : 0.44;
        startMove(pf, move, dur, move === 'uppercut' ? 240 : move === 'hook' ? 190 : 140);
        pf.comboStep = (step + 1) % 4;
        pf.comboWindow = 0.65;
        if (step >= 2) audio.whooshHeavy();
        else audio.whooshLight();
      }
      this.input.h2hLight = false;
    }
    if (this.input.h2hHeavy) {
      if (canAct) {
        startMove(pf, sf.hp <= 26 ? 'finisher' : 'uppercut', sf.hp <= 26 ? 0.56 : 0.44, 240);
        audio.whooshHeavy();
      }
      this.input.h2hHeavy = false;
    }
    if (this.input.h2hKick) {
      if (canAct) {
        const kickMove: FighterState['state'] =
          pf.y < -25 ? 'jump_kick' : dir !== 0 ? 'side_kick' : 'front_kick';
        startMove(pf, kickMove, kickMove === 'side_kick' ? 0.42 : 0.36, kickMove === 'side_kick' ? 230 : 165);
        audio.whooshHeavy();
      }
      this.input.h2hKick = false;
    }
    if (this.input.h2hDodge) {
      if (pf.state === 'idle' || pf.state === 'move' || pf.state === 'block') {
        startMove(pf, 'dodge', 0.32, -260);
        pf.invulnTimer = 0.3;
        this.spawnDustBurst(pf.x, 588, 6, 0.55);
      }
      this.input.h2hDodge = false;
    }
    if (this.input.h2hBlock) {
      if (pf.state !== 'block' && pf.state !== 'parry') {
        // Opening a block grants a crisp 190ms perfect-parry window!
        pf.parryWindow = 0.19;
      }
      if (pf.state === 'idle' || pf.state === 'move' || pf.state === 'block') {
        pf.state = 'block';
        pf.timer = 0.22;
        pf.duration = 0.22;
      }
    }
    if (this.input.h2hCounter) {
      if (pf.state === 'idle' || pf.state === 'move' || pf.state === 'block' || pf.state === 'parry') {
        startMove(pf, 'counter', 0.34, 220);
        audio.whooshHeavy();
      }
      this.input.h2hCounter = false;
    }
    if (this.input.h2hBreak) {
      if (canAct) {
        startMove(pf, 'break', 0.48, 290);
        audio.whooshHeavy();
      }
      this.input.h2hBreak = false;
    }
    if (this.input.h2hJump && pf.y === 0) {
      pf.vy = -510;
      audio.jump();
      this.spawnDustBurst(pf.x, 588, 5, 0.5);
      this.input.h2hJump = false;
    }

    const dist = Math.abs(sf.x - pf.x);
    const atkMoves: FighterState['state'][] = [
      'light', 'jab', 'cross', 'hook', 'uppercut', 'heavy',
      'kick', 'front_kick', 'side_kick', 'jump_kick', 'counter', 'break', 'finisher',
    ];
    const pfDur = pf.duration || 0.32;
    const pfProg = 1 - Math.max(0, pf.timer) / pfDur;

    // Player hit detection during ACTIVE phase (0.28..0.72 of animation!)
    if (!pf.hitApplied && dist < 136 && atkMoves.includes(pf.state) && pfProg >= 0.26 && pfProg <= 0.74 && sf.invulnTimer <= 0) {
      pf.hitApplied = true;
      const impactX = (pf.x + sf.x) / 2;
      const impactY = pf.state === 'uppercut' || pf.state === 'finisher' ? 492 : 514;
      if (pf.state === 'break' && sf.state === 'block') {
        sf.state = 'stagger';
        sf.timer = 1.5;
        sf.duration = 1.5;
        sf.guard = 0;
        sf.vx = pf.facing * 260;
        audio.guardBreak();
        this.particles.push({
          x: impactX,
          y: impactY,
          vx: 0,
          vy: 0,
          size: 86,
          color: '#fbbf24',
          alpha: 0.98,
          life: 0.28,
          maxLife: 0.28,
          kind: 'hit_kinetic',
          rot: (Math.random() - 0.5) * 0.6,
        });
        this.particles.push({ x: impactX, y: impactY, vx: 0, vy: 0, size: 78, color: '#f59e0b', alpha: 0.9, life: 0.34, maxLife: 0.34, kind: 'ring' });
        this.spawnSparks(impactX, impactY, '#fbbf24', 18);
        this.triggerShake(10, 0.24);
        this.hitStop = 0.085;
      } else if (sf.state === 'block' && pf.state !== 'counter' && pf.state !== 'finisher') {
        const blockDmg = pf.state === 'uppercut' || pf.state === 'hook' || pf.state === 'side_kick' ? 28 : 16;
        sf.guard = Math.max(0, sf.guard - blockDmg);
        sf.vx = pf.facing * 110;
        audio.blockHit();
        this.spawnSparks(impactX, impactY, '#38bdf8', 7);
        this.triggerShake(3.5, 0.1);
        if (sf.guard <= 0) {
          sf.state = 'stagger';
          sf.timer = 1.3;
          sf.duration = 1.3;
          audio.guardBreak();
        }
      } else {
        const dmgMap: Partial<Record<FighterState['state'], number>> = {
          jab: 8, light: 9, cross: 12, hook: 17, uppercut: 24, heavy: 22,
          kick: 15, front_kick: 15, side_kick: 20, jump_kick: 21,
          counter: 27, break: 16, finisher: 36,
        };
        const dmg = dmgMap[pf.state] ?? 12;
        sf.hp = Math.max(0, sf.hp - dmg);
        sf.hitFlash = 1;
        const heavyHit =
          pf.state === 'heavy' ||
          pf.state === 'hook' ||
          pf.state === 'uppercut' ||
          pf.state === 'side_kick' ||
          pf.state === 'counter' ||
          pf.state === 'jump_kick' ||
          pf.state === 'finisher';
        sf.state = heavyHit && sf.hp > 0 ? 'knockdown' : 'hurt';
        sf.timer = heavyHit ? 0.92 : 0.26;
        sf.duration = sf.timer;
        sf.vx = pf.facing * (heavyHit ? 310 : 145);
        this.hitStop = pf.state === 'finisher' ? 0.14 : heavyHit ? 0.075 : 0.04;
        if (pf.state === 'finisher') this.slowMoTimer = 0.65;
        if (heavyHit) audio.heavyPunch();
        else audio.hitPunch();
        this.particles.push({
          x: impactX,
          y: impactY,
          vx: 0,
          vy: 0,
          size: heavyHit ? 82 : 56,
          color: pf.state === 'finisher' ? '#f59e0b' : '#ffffff',
          alpha: 0.98,
          life: 0.26,
          maxLife: 0.26,
          kind: 'hit_kinetic',
          rot: (Math.random() - 0.5) * 0.8,
        });
        if (heavyHit) {
          this.particles.push({ x: impactX, y: impactY, vx: 0, vy: 0, size: 70, color: '#ef4444', alpha: 0.82, life: 0.3, maxLife: 0.3, kind: 'ring' });
        }
        this.spawnSparks(impactX, impactY, pf.state === 'finisher' ? '#fef08a' : '#ef4444', heavyHit ? 14 : 8);
        this.triggerShake(heavyHit ? 8.5 : 4.2, heavyHit ? 0.18 : 0.11);
      }
    }

    if (sf.hp <= 0) {
      sf.state = 'knockdown';
      this.slowMoTimer = 0.45;
      this.mode = 'REUNION';
      this.reunionTimer = 0;
      this.objective = 'REUNION';
      this.subObjective = 'Lord Murugan Temple · Dawn Breaks';
      this.particles = [];
      this.bullets = [];
      audio.peacockCall({ distance: 120, maxDistance: 1200, pan: 0 });
      this.emitSnapshot();
      return;
    }

    // S.O.U.R multi-pattern tactical AI
    sf.facing = pf.x >= sf.x ? 1 : -1;
    this.sourAiCd -= dt;
    if (sf.state === 'idle' || sf.state === 'move') {
      if (dist > 114) {
        sf.x += sf.facing * (190 * (this.difficulty === 'elite' ? 1.22 : 1)) * dt;
        sf.state = 'move';
      } else if (this.sourAiCd <= 0) {
        const roll = Math.random();
        if (atkMoves.includes(pf.state) && roll < (this.difficulty === 'elite' ? 0.65 : 0.48)) {
          if (Math.random() < 0.38) {
            startMove(sf, 'dodge', 0.32, -240);
            sf.invulnTimer = 0.28;
          } else {
            startMove(sf, 'block', 0.45);
          }
          this.sourAiCd = 0.48 * cfg.enemyFireCdMult;
        } else if (roll < 0.34) {
          startMove(sf, 'light', 0.26, 110);
          audio.whooshLight();
          this.sourAiCd = 0.42 * cfg.enemyFireCdMult;
        } else if (roll < 0.64) {
          startMove(sf, 'kick', 0.38, 140);
          audio.whooshHeavy();
          this.sourAiCd = 0.72 * cfg.enemyFireCdMult;
        } else if (roll < 0.86) {
          startMove(sf, 'heavy', 0.46, 180);
          audio.whooshHeavy();
          this.sourAiCd = 0.9 * cfg.enemyFireCdMult;
        } else {
          startMove(sf, 'counter', 0.36, 160);
          audio.whooshHeavy();
          this.sourAiCd = 0.92 * cfg.enemyFireCdMult;
        }
      }
    }

    const sfDur = sf.duration || 0.36;
    const sfProg = 1 - Math.max(0, sf.timer) / sfDur;
    if (!sf.hitApplied && dist < 126 && atkMoves.includes(sf.state) && sfProg >= 0.3 && sfProg <= 0.72 && pf.invulnTimer <= 0) {
      sf.hitApplied = true;
      if (pf.y < -44) return;
      const impactX = (pf.x + sf.x) / 2;
      // Perfect-timing PARRY! Deflects attack & staggers S.O.U.R wide open!
      if ((pf.parryWindow ?? 0) > 0) {
        pf.state = 'parry';
        pf.timer = 0.26;
        pf.duration = 0.26;
        pf.parryWindow = 0;
        pf.guard = Math.min(100, pf.guard + 22);
        sf.state = 'stagger';
        sf.timer = 1.15;
        sf.duration = 1.15;
        sf.vx = pf.facing * 240;
        audio.parryClang();
        this.hitStop = 0.095;
        this.particles.push({ x: impactX, y: 512, vx: 0, vy: 0, size: 84, color: '#fef08a', alpha: 0.95, life: 0.32, maxLife: 0.32, kind: 'ring' });
        this.spawnSparks(impactX, 514, '#fef08a', 16);
        this.triggerShake(7, 0.16);
      } else if (pf.state === 'block') {
        pf.guard = Math.max(0, pf.guard - (sf.state === 'heavy' ? 24 : 14));
        pf.vx = sf.facing * 120;
        audio.blockHit();
        this.spawnSparks(impactX, 520, '#38bdf8', 6);
        if (pf.guard <= 0) {
          pf.state = 'stagger';
          pf.timer = 0.88;
          pf.duration = 0.88;
          audio.guardBreak();
        }
      } else {
        const baseDmg = sf.state === 'heavy' || sf.state === 'counter' ? 16 : sf.state === 'kick' ? 12 : 9;
        const heavyHit = sf.state === 'heavy' || sf.state === 'counter';
        pf.hp = Math.max(0, pf.hp - Math.round(baseDmg * cfg.enemyDmgMult));
        pf.hitFlash = 1;
        pf.state = heavyHit ? 'knockdown' : 'hurt';
        pf.timer = heavyHit ? 0.68 : 0.24;
        pf.duration = pf.timer;
        pf.vx = sf.facing * (heavyHit ? 260 : 120);
        this.hitStop = heavyHit ? 0.065 : 0.035;
        if (heavyHit) audio.heavyPunch();
        else audio.hitPunch();
        this.particles.push({
          x: impactX,
          y: 512,
          vx: 0,
          vy: 0,
          size: heavyHit ? 68 : 54,
          color: '#fff',
          alpha: 0.95,
          life: 0.24,
          maxLife: 0.24,
          kind: 'hit_kinetic',
          rot: (Math.random() - 0.5) * 0.8,
        });
        this.triggerShake(6.5, 0.15);
        if (pf.hp <= 0) {
          this.screen = 'MISSION_FAILED';
          this.cb.onEvent({ type: 'MISSION_FAILED', reason: 'S.O.U.R defeated you in hand-to-hand combat.' });
        }
      }
    }

    this.updateParticles(dt);
  }

  private render(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    const tw = Math.max(1, Math.floor(rect.width * dpr));
    const th = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== tw || this.canvas.height !== th) {
      this.canvas.width = tw;
      this.canvas.height = th;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sx = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const koTarget = this.mode === 'SIDE_SCROLL' ? this.getValidKnockoutTarget() : null;

    renderGameFrame(this.ctx, rect.width, rect.height, {
      missionId: this.missionId,
      mode: this.mode,
      time: this.time,
      camX: this.camX,
      camY: this.camY,
      camZoom: this.camZoom,
      shakeX: sx,
      shakeY: sy,
      worldW: this.worldW,
      worldH: this.worldH,
      platforms: this.platforms,
      ladders: this.ladders,
      covers: this.covers,
      pickups: this.pickups,
      interactables: this.interactables,
      buildings: this.buildings,
      rooms: this.rooms,
      mines: this.mines,
      grenades: this.grenades,
      enemies: this.enemies,
      bullets: this.bullets,
      particles: this.particles,
      envFx: this.envFx,
      reunionProgress: this.mode === 'REUNION' ? Math.min(1, this.reunionTimer / this.reunionDuration) : 0,
      knockoutTargetId: koTarget ? koTarget.id : null,
      player: {
        x: this.player.x,
        y: this.player.y,
        w: this.player.w,
        h: this.player.h,
        facing: this.player.facing,
        vx: this.player.vx,
        vy: this.player.vy,
        crouching: this.player.crouching,
        hiding: this.player.hiding,
        prone: this.player.prone,
        inCover: this.player.inCover,
        onGround: this.player.onGround,
        onLadder: this.player.onLadder,
        weaponId: this.player.weaponId,
        animPhase: this.player.animPhase,
        hitFlash: this.player.hitFlash,
        earpieceActive: this.player.earpieceActive,
        reloading: this.player.reloading,
        recoil: this.player.recoil,
        shootFlashTimer: this.player.shootFlashTimer,
        landSquash: this.player.landSquash,
        takedownTimer: this.player.takedownTimer,
        pickupTimer: this.player.pickupTimer,
        groundYBelow: this.findGroundBelow(this.player.x + this.player.w / 2, this.player.y + this.player.h),
        aimAngle: 0,
        coverTarget: this.player.coverTarget,
        parkour: this.player.parkour,
        turnSkidTimer: this.player.turnSkidTimer,
        flinchTimer: this.player.flinchTimer,
        weaponCheckTimer: this.player.weaponCheckTimer,
      },
      alarmActive: this.alarmActive,
      countdownSeconds: this.countdownSeconds,
      vehicles: this.vehicles,
      hazards: this.hazards,
      roadScroll: this.roadScroll,
      zombies: this.zombies,
      turretAimX: this.input.mouseScreenX,
      turretAimY: this.input.mouseScreenY,
      turretHp: this.turretHp,
      turretMaxHp: this.turretMaxHp,
      playerFighter: this.playerFighter,
      sourFighter: this.sourFighter,
      quality: this.settings.quality,
    });
  }

  private getCurrentPrompt(): GameSnapshot['prompt'] {
    if (this.mode !== 'SIDE_SCROLL') return null;
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    if (p.hiding) {
      return { key: 'E', label: 'Exit Shadow Cover', kind: 'hide_room' };
    }

    for (const e of this.enemies) {
      if ((e.alive && !e.knockedOut) || e.searched || e.kind === 'ally') continue;
      if (Math.hypot(e.x + e.w / 2 - pcx, e.y + e.h - pcy) <= PHYSICS.INTERACT_RANGE + 18) {
        return { key: 'E', label: e.carriedKey ? 'Search Body (Key)' : 'Search Body', kind: 'search_body' };
      }
    }

    // Note: Do NOT show a permanent KNOCKOUT text banner — the small contextual stealth icon renders right on the enemy!
    for (const it of this.interactables) {
      if (it.used || it.hidden) continue;
      if (Math.hypot(it.x + it.w / 2 - pcx, it.y + it.h / 2 - pcy) <= PHYSICS.INTERACT_RANGE + 24) {
        return { key: it.promptKey, label: it.label, kind: it.kind };
      }
    }
    return null;
  }

  private emitSnapshot(): void {
    let maxDet = 0;
    let alertState: GameSnapshot['alertState'] = 'CLEAR';
    for (const e of this.enemies) {
      if (!e.alive || e.knockedOut || e.kind === 'ally') continue;
      maxDet = Math.max(maxDet, e.detection);
      if (e.state === 'COMBAT' || e.state === 'ALERT') alertState = 'ALERT';
      else if (alertState !== 'ALERT' && (e.state === 'SUSPICIOUS' || e.state === 'SEARCH')) alertState = 'SUSPICIOUS';
    }

    const cmd = this.enemies.find((e) => e.kind === 'commander');
    const sour = this.enemies.find((e) => e.kind === 'sour');
    const pCar = this.vehicles.find((v) => v.kind === 'player');
    const alignedEnemy = pCar ? this.vehicles.some((v) => v.kind !== 'player' && v.alive && v.lane === pCar.lane) : false;
    const def = WEAPONS[this.player.weaponId];

    this.cb.onSnapshot({
      screen: this.screen,
      missionId: this.missionId,
      difficulty: this.difficulty,
      mode: this.mode,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.round(this.player.shield),
      maxShield: this.player.maxShield,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      weaponId: this.player.weaponId,
      unlockedWeapons: [...this.player.unlockedWeapons],
      magAmmo: this.player.magAmmo[this.player.weaponId],
      reserveAmmo: this.player.reserveAmmo[this.player.weaponId],
      reloading: this.player.reloading,
      reloadProgress: this.player.reloading ? 1 - this.player.reloadTimer / def.reloadTime : 0,
      medkits: this.player.medkits,
      mines: this.player.mines,
      grenades: this.player.grenades,
      objective: this.objective,
      subObjective: this.subObjective,
      prompt: this.getCurrentPrompt(),
      detectionMax: Math.round(maxDet),
      alertState,
      inCover: this.player.inCover,
      hiding: this.player.hiding,
      prone: this.player.prone,
      crouching: this.player.crouching,
      coverTargetLocked: Boolean(this.player.inCover && this.player.coverTarget),
      countdownSeconds: this.countdownSeconds,
      alarmActive: this.alarmActive,
      rescuedCount: this.rescuedCount,
      rescuedTotal: 12,
      commanderHp: cmd && cmd.alive ? Math.round(cmd.hp) : null,
      commanderMaxHp: cmd ? cmd.maxHp : null,
      commanderPleading: Boolean(cmd?.woundedPleading),
      vehicleHp: pCar ? Math.round(pCar.hp) : 260,
      vehicleMaxHp: pCar ? pCar.maxHp : 260,
      chaseDistance: Math.round(this.roadScroll),
      chaseGoal: this.chaseGoal,
      chaseEnemiesDestroyed: this.chaseEnemiesDestroyed,
      canShootBack: alignedEnemy,
      vehicleSpeed: Math.round(92 + (this.input.right ? 26 : this.input.left ? -22 : 0)),
      turretHp: Math.round(this.turretHp),
      turretMaxHp: this.turretMaxHp,
      zombiesRemaining: this.zombies.filter((z) => z.alive).length,
      zombiesTotal: this.turretTotalZombies,
      turretWarning: this.turretHp <= 25,
      sourHp: sour && sour.alive ? Math.round(sour.hp) : null,
      sourMaxHp: sour ? sour.maxHp : null,
      sourShield: sour && sour.shield !== undefined ? Math.round(sour.shield) : null,
      sourMaxShield: sour && sour.maxShield !== undefined ? sour.maxShield : null,
      sourPhase: this.sourPhase,
      playerFighter: this.playerFighter ? { ...this.playerFighter } : null,
      sourFighter: this.sourFighter ? { ...this.sourFighter } : null,
      centerBanner: this.centerBanner,
      minimap: {
        worldW: this.worldW,
        worldH: this.worldH,
        playerX: this.player.x,
        playerY: this.player.y,
        enemies: this.enemies
          .filter((e) => e.alive && !e.knockedOut)
          .map((e) => ({ x: e.x, y: e.y, alert: e.state === 'COMBAT' || e.state === 'ALERT', ally: e.kind === 'ally' })),
        objectives: this.interactables
          .filter((it) => !it.used && !it.hidden)
          .map((it) => ({ x: it.x, y: it.y, kind: it.kind })),
        platforms: this.platforms.map((p) => ({ x: p.x, y: p.y, w: p.w })),
        covers: this.covers.map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })),
      },
      earpieceActive: this.player.earpieceActive,
      hasCarKey: this.hasCarKey,
      hasRouteMap: this.hasRouteMap,
      intelCount: this.intelCount,
      knockoutAvailable: Boolean(this.getValidKnockoutTarget()),
    });
  }
}
