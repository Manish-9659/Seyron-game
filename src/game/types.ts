export type MissionId = 1 | 2 | 3 | 4 | 5 | 6;

export type Difficulty = 'normal' | 'hard' | 'elite';

export type GameScreen =
  | 'LOADING'
  | 'MENU'
  | 'MISSION_INTRO'
  | 'CUTSCENE'
  | 'PLAYING'
  | 'PAUSED'
  | 'HACKING'
  | 'MISSION_COMPLETE'
  | 'MISSION_FAILED'
  | 'WORLD_MAP'
  | 'ENDING'
  | 'SEQUEL_TEASER';

export type WeaponId = 'rifle' | 'pistol' | 'shotgun' | 'vortex';

export type EnemyState =
  | 'IDLE'
  | 'PATROL'
  | 'SUSPICIOUS'
  | 'ALERT'
  | 'COMBAT'
  | 'SEARCH'
  | 'RETURN';

export type MissionMode = 'SIDE_SCROLL' | 'VEHICLE_CHASE' | 'TURRET_POV' | 'HAND_TO_HAND' | 'REUNION';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  description: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  detectionRateMult: number;
  visionRangeMult: number;
  enemyFireCdMult: number;
  ammoMult: number;
  medkitBonus: number;
  zombieCountMult: number;
  sourHpMult: number;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  magSize: number;
  damage: number;
  fireRate: number;
  reloadTime: number;
  soundRadius: number;
  bulletSpeed: number;
  pellets: number;
  spread: number;
  recoilKick: number;
  silenced?: boolean;
  unlockedByDefault?: boolean;
}

export interface MissionMeta {
  id: MissionId;
  code: string;
  title: string;
  subtitle: string;
  location: string;
  objective: string;
  mapX: number;
  mapY: number;
  theme: 'battlefield' | 'facility' | 'highway' | 'prison' | 'lab' | 'temple';
  briefing: string;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  floor?: number;
  kind?: 'ground' | 'catwalk' | 'concrete' | 'roof' | 'ramp';
}

export interface Ladder {
  x: number;
  yTop: number;
  yBottom: number;
  w: number;
}

export type RoomKind =
  | 'storage'
  | 'armory'
  | 'control'
  | 'office'
  | 'prison'
  | 'lab'
  | 'corridor'
  | 'stairwell';

export interface BuildingRoom {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floor: number;
  kind: RoomKind;
  label?: string;
  hasWindow?: boolean;
  doorLeft?: boolean;
  doorRight?: boolean;
  lightTone?: 'amber' | 'cold' | 'red' | 'dim';
  variant?: number; // subtle crop/flip variation so adjacent rooms look unique
}

export interface BuildingShell {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  roofProps?: boolean;
  underground?: boolean;
}

export interface CoverBlock {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'crate' | 'container_red' | 'container_blue' | 'concrete' | 'wall' | 'desk' | 'pillar' | 'sandbag';
  solid: boolean; // blocks bullets, vision, AND player/enemy movement!
  jumpable?: boolean; // player can stand on top / jump over; false = must find another route
  destructible?: boolean;
  hp?: number;
}

export interface Pickup {
  id: string;
  x: number;
  y: number;
  kind: 'ammo' | 'medkit' | 'mine' | 'key' | 'weapon' | 'intel' | 'grenade' | 'shield';
  amount?: number;
  weaponId?: WeaponId;
  label: string;
  collected: boolean;
  pickupAnim?: number;
  collectFxTimer?: number;
}

export interface Interactable {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'exit_door'
    | 'terminal_download'
    | 'escape_car'
    | 'prison_cell'
    | 'hack_console'
    | 'commander_knockout'
    | 'hide_room'
    | 'keypad_door';
  label: string;
  promptKey: string;
  floor?: number;
  rescuedCount?: number;
  used: boolean;
  locked?: boolean;
  hidden?: boolean;
  keypadCode?: string;
  keypadClue?: string;
}

export interface GrenadeEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
  maxFuse: number;
  bounces: number;
  owner: 'player' | 'enemy';
  radius: number;
}

export interface Landmine {
  id: string;
  x: number;
  y: number;
  armed: boolean;
  armTimer: number;
  exploded: boolean;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: EnemyState;
  patrolMinX: number;
  patrolMaxX: number;
  detection: number;
  alertTimer: number;
  searchTargetX: number | null;
  searchTargetY: number | null;
  searchTimer: number;
  fireCooldown: number;
  radioCooldown: number;
  ammo: number;
  magSize: number;
  reloading: boolean;
  reloadTimer: number;
  floor: number;
  alive: boolean;
  knockedOut: boolean;
  kind: 'soldier' | 'commander' | 'sour' | 'ally';
  inCover?: boolean;
  weakPointActive?: boolean;
  shield?: number;
  maxShield?: number;
  woundedPleading?: boolean;
  pleadTimer?: number;
  animPhase: number;
  recoil: number;
  hitFlash: number;
  deadTimer: number;
  turnTimer: number;
  staggerTimer: number;
  vaultTimer?: number;
  vaultStartX?: number;
  vaultStartY?: number;
  vaultTargetX?: number;
  vaultTargetY?: number;
  vaultPeakY?: number;
  alarmOperator?: boolean;
  alarmCharge?: number;
  alarmTriggered?: boolean;
  searched?: boolean;
  carriedLoot?: 'ammo' | 'grenade' | 'shield' | 'medkit';
  carriedKey?: boolean;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 'player' | 'enemy' | 'ally' | 'turret';
  damage: number;
  life: number;
  fromCover?: boolean;
  isExplosion?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
  rot?: number;
  vRot?: number;
  kind?:
    | 'spark'
    | 'smoke'
    | 'blood'
    | 'casing'
    | 'debris'
    | 'ring'
    | 'flash'
    | 'explosion_fx'
    | 'muzzle_rifle'
    | 'muzzle_shotgun'
    | 'muzzle_pistol'
    | 'spark_metal'
    | 'impact_concrete'
    | 'hit_kinetic'
    | 'slash_arc'
    | 'dust_puff'
    | 'shockwave'
    | 'ember';
  facing?: 1 | -1;
  floorY?: number;
  bounced?: boolean;
}

export interface VehicleEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  kind: 'player' | 'erase_suv' | 'erase_truck';
  fireCooldown: number;
  alive: boolean;
  hitFlash: number;
  lane: number;
}

export interface RoadHazard {
  id: string;
  x: number;
  lane: number;
  w: number;
  h: number;
  kind: 'crate' | 'gas_drum' | 'debris' | 'barricade';
  hp: number;
  active: boolean;
}

export type ZombieVariant = 'hazmat' | 'runner' | 'brute' | 'scientist';

export interface ZombieEntity {
  id: string;
  variant: ZombieVariant;
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  attacking: boolean;
  alive: boolean;
  animPhase: number;
  hitFlash: number;
  hurtTimer: number;
  deadTimer: number;
  scale: number;
  laneY: number;
}

export type ParkourKind =
  | 'vault_low'
  | 'vault_med'
  | 'ledge_hang'
  | 'ledge_pullup'
  | 'slide'
  | 'roll'
  | 'prone';

export interface ParkourState {
  kind: ParkourKind;
  timer: number;
  duration: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  contactX: number;
  contactY: number;
  facing: 1 | -1;
  coverId?: string;
}

export type FighterMoveState =
  | 'idle'
  | 'move'
  | 'light'
  | 'jab'
  | 'cross'
  | 'hook'
  | 'uppercut'
  | 'heavy'
  | 'kick'
  | 'front_kick'
  | 'side_kick'
  | 'jump_kick'
  | 'block'
  | 'parry'
  | 'dodge'
  | 'counter'
  | 'break'
  | 'hurt'
  | 'stagger'
  | 'knockdown'
  | 'recovery'
  | 'finisher';

export interface FighterState {
  x: number;
  hp: number;
  maxHp: number;
  guard: number;
  maxGuard: number;
  state: FighterMoveState;
  timer: number;
  duration?: number;
  y: number;
  vy: number;
  vx?: number;
  facing: 1 | -1;
  hitApplied: boolean;
  comboStep: number;
  comboWindow?: number;
  invulnTimer: number;
  parryWindow?: number;
  hitFlash?: number;
  smearColor?: string;
}

export interface HangingCable {
  x: number;
  y: number;
  length: number;
  angle: number;
  angVel: number;
  segments: number;
  broken?: boolean;
}

export interface SparkPanel {
  x: number;
  y: number;
  timer: number;
  cooldown: number;
  active: boolean;
  flicker: number;
}

export interface DestructibleProp {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'small_crate' | 'flood_bulb' | 'glass_jar';
  hp: number;
  destroyed: boolean;
  floorY: number;
}

export interface WorldLightFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface DialogueLine {
  speaker: string;
  text: string;
  distorted?: boolean;
  duration?: number;
}

export interface PhoneCallState {
  active: boolean;
  incoming: boolean;
  answered: boolean;
  callerName: string;
  callerSubtitle: string;
  signalStrength: number;
  distorted: boolean;
  signalLost: boolean;
  lines: DialogueLine[];
  lineIndex: number;
  pauseCombat: boolean;
  isVehicleCall?: boolean;
  onCompleteKey?: string;
}

export interface MinimapData {
  worldW: number;
  worldH: number;
  playerX: number;
  playerY: number;
  enemies: Array<{ x: number; y: number; alert: boolean; ally?: boolean }>;
  objectives: Array<{ x: number; y: number; kind: string }>;
  platforms: Array<{ x: number; y: number; w: number }>;
  covers: Array<{ x: number; y: number; w: number; h: number }>;
}

export interface GameSnapshot {
  screen: GameScreen;
  missionId: MissionId;
  difficulty: Difficulty;
  mode: MissionMode;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  stamina: number;
  maxStamina: number;
  weaponId: WeaponId;
  unlockedWeapons: WeaponId[];
  magAmmo: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  medkits: number;
  mines: number;
  grenades: number;
  objective: string;
  subObjective: string;
  prompt: { key: string; label: string; kind: string } | null;
  detectionMax: number;
  alertState: 'CLEAR' | 'SUSPICIOUS' | 'ALERT';
  inCover: boolean;
  hiding: boolean;
  prone: boolean;
  crouching: boolean;
  coverTargetLocked: boolean;
  countdownSeconds: number | null;
  alarmActive: boolean;
  rescuedCount: number;
  rescuedTotal: number;
  commanderHp: number | null;
  commanderMaxHp: number | null;
  commanderPleading: boolean;
  vehicleHp: number;
  vehicleMaxHp: number;
  chaseDistance: number;
  chaseGoal: number;
  chaseEnemiesDestroyed: number;
  canShootBack: boolean;
  vehicleSpeed: number;
  turretHp: number;
  turretMaxHp: number;
  zombiesRemaining: number;
  zombiesTotal: number;
  turretWarning: boolean;
  sourHp: number | null;
  sourMaxHp: number | null;
  sourShield: number | null;
  sourMaxShield: number | null;
  sourPhase: 1 | 2;
  playerFighter: FighterState | null;
  sourFighter: FighterState | null;
  centerBanner: { title: string; subtitle?: string; tone?: 'neutral' | 'warning' | 'danger' | 'gold' } | null;
  minimap: MinimapData;
  earpieceActive: boolean;
  hasCarKey: boolean;
  hasRouteMap: boolean;
  intelCount: number;
  knockoutAvailable: boolean;
}

export interface SaveData {
  unlockedMission: MissionId;
  completedMissions: MissionId[];
  worldMapUnlocked: boolean;
  lastMission: MissionId;
  unlockedWeapons: WeaponId[];
  intelFound: boolean;
  gameCompleted: boolean;
  difficulty: Difficulty;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  sensitivity: number;
  difficulty: Difficulty;
  quality: 'high' | 'medium' | 'low';
  showTouchControls: 'auto' | 'always' | 'off';
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  sprint: boolean;
  jump: boolean;
  crouch: boolean;
  shoot: boolean;
  reload: boolean;
  interact: boolean;
  takedown: boolean;
  mine: boolean;
  medkit: boolean;
  grenade: boolean;
  prone: boolean;
  aimX: number;
  aimY: number;
  mouseScreenX: number;
  mouseScreenY: number;
  useMouseAim: boolean;
  // Expanded Hand-to-hand triggers
  h2hLight: boolean;
  h2hHeavy: boolean;
  h2hKick: boolean;
  h2hBlock: boolean;
  h2hDodge: boolean;
  h2hCounter: boolean;
  h2hBreak: boolean;
  h2hJump: boolean;
}
