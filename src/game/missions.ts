import { DIFFICULTY_CONFIGS, WORLD_GROUND_Y } from './constants';
import {
  BuildingRoom,
  BuildingShell,
  CoverBlock,
  Difficulty,
  Enemy,
  Interactable,
  Ladder,
  MissionId,
  Pickup,
  Platform,
  RoadHazard,
  RoomKind,
  VehicleEntity,
  ZombieEntity,
} from './types';

export interface LevelBlueprint {
  worldW: number;
  worldH: number;
  spawnX: number;
  spawnY: number;
  platforms: Platform[];
  ladders: Ladder[];
  covers: CoverBlock[];
  enemies: Enemy[];
  pickups: Pickup[];
  interactables: Interactable[];
  buildings?: BuildingShell[];
  rooms?: BuildingRoom[];
  vehicles?: VehicleEntity[];
  hazards?: RoadHazard[];
  zombies?: ZombieEntity[];
  objective: string;
  subObjective: string;
  chaseGoal?: number;
}

function makeFloorRooms(
  prefix: string,
  floor: number,
  yTop: number,
  floorHeight: number,
  startX: number,
  specs: Array<{
    w: number;
    kind: RoomKind;
    label?: string;
    hasWindow?: boolean;
    lightTone?: BuildingRoom['lightTone'];
  }>
): BuildingRoom[] {
  const out: BuildingRoom[] = [];
  let cursor = startX;
  specs.forEach((s, idx) => {
    out.push({
      id: `${prefix}_f${floor}_r${idx}`,
      x: cursor,
      y: yTop,
      w: s.w,
      h: floorHeight,
      floor,
      kind: s.kind,
      label: s.label,
      hasWindow: s.hasWindow,
      doorLeft: idx > 0,
      doorRight: idx < specs.length - 1,
      lightTone: s.lightTone,
      variant: idx + floor * 2,
    });
    cursor += s.w;
  });
  return out;
}

function makeEnemy(
  id: string,
  x: number,
  floorY: number,
  floor: number,
  patrolMinX: number,
  patrolMaxX: number,
  facing: 1 | -1,
  kind: Enemy['kind'],
  baseHp: number,
  diff: Difficulty
): Enemy {
  const cfg = DIFFICULTY_CONFIGS[diff];
  const h = kind === 'commander' ? 76 : kind === 'sour' ? 72 : 66;
  const w = kind === 'commander' ? 34 : 28;
  const scaledHp = Math.round(
    baseHp * (kind === 'ally' ? 1 : kind === 'sour' ? cfg.sourHpMult : cfg.enemyHpMult)
  );
  const magSize = kind === 'commander' ? 16 : kind === 'sour' ? 20 : 12;
  return {
    id,
    x,
    y: floorY - h,
    vx: 0,
    vy: 0,
    w,
    h,
    facing,
    hp: scaledHp,
    maxHp: scaledHp,
    state: 'PATROL',
    patrolMinX,
    patrolMaxX,
    detection: 0,
    alertTimer: 0,
    searchTargetX: null,
    searchTargetY: null,
    searchTimer: 0,
    fireCooldown: 0.4 + Math.random() * 0.6,
    radioCooldown: 0,
    ammo: magSize,
    magSize,
    reloading: false,
    reloadTimer: 0,
    floor,
    alive: true,
    knockedOut: false,
    kind,
    weakPointActive: kind === 'commander',
    shield: kind === 'sour' ? Math.round(280 * cfg.sourHpMult) : undefined,
    maxShield: kind === 'sour' ? Math.round(280 * cfg.sourHpMult) : undefined,
    animPhase: Math.random() * Math.PI * 2,
    recoil: 0,
    hitFlash: 0,
    deadTimer: 0,
    turnTimer: 0,
    staggerTimer: 0,
  };
}

export function buildMissionLevel(missionId: MissionId, diff: Difficulty = 'normal'): LevelBlueprint {
  const cfg = DIFFICULTY_CONFIGS[diff];
  const g = WORLD_GROUND_Y;
  const fH = 155;
  const ammoScale = (n: number) => Math.max(12, Math.round(n * cfg.ammoMult));

  switch (missionId) {
    // ------------------------------------------------------------------
    // MISSION 01: SURVIVE THE FALL (Expanded Battlefield + Multi-floor Warehouse)
    // ------------------------------------------------------------------
    case 1: {
      const f1 = g - fH;
      const f2 = g - fH * 2;
      return {
        worldW: 4100,
        worldH: 760,
        spawnX: 90,
        spawnY: g - 66,
        objective: 'THE ESCAPE',
        subObjective: 'Cross the ruined battlefield and breach the upper ERASE warehouse room.',
        platforms: [
          { x: 0, y: g, w: 4100, h: 170, floor: 0, kind: 'ground' },
          // First warehouse wing catwalk
          { x: 1320, y: f1, w: 1200, h: 20, floor: 1, kind: 'catwalk' },
          // Second warehouse main catwalk
          { x: 2640, y: f1, w: 1320, h: 20, floor: 1, kind: 'catwalk' },
          // High command loft
          { x: 2980, y: f2, w: 980, h: 20, floor: 2, kind: 'concrete' },
        ],
        ladders: [
          { x: 1410, yTop: f1, yBottom: g, w: 46 },
          { x: 2340, yTop: f1, yBottom: g, w: 46 },
          { x: 2740, yTop: f1, yBottom: g, w: 46 },
          { x: 3560, yTop: f1, yBottom: g, w: 46 },
          { x: 3060, yTop: f2, yBottom: f1, w: 46 },
          { x: 3680, yTop: f2, yBottom: f1, w: 46 },
        ],
        covers: [
          // Battlefield ruins (jumpable crates/sandbags + tall unjumpable wall/container)
          { id: 'c1', x: 210, y: g - 52, w: 66, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c2', x: 470, y: g - 48, w: 78, h: 48, kind: 'sandbag', solid: true, jumpable: true },
          { id: 'c3', x: 760, y: g - 56, w: 64, h: 56, kind: 'crate', solid: true, jumpable: true },
          { id: 'c3b', x: 960, y: g - 92, w: 136, h: 92, kind: 'container_red', solid: true, jumpable: false }, // Tall! Jump via nearby crate or climb after
          { id: 'c3c', x: 890, y: g - 48, w: 66, h: 48, kind: 'crate', solid: true, jumpable: true }, // Stepping crate over red container!
          // Warehouse wing 1
          { id: 'c4', x: 1520, y: g - 54, w: 64, h: 54, kind: 'crate', solid: true, jumpable: true },
          { id: 'c5', x: 1790, y: g - 96, w: 142, h: 96, kind: 'container_blue', solid: true, jumpable: false },
          { id: 'c5b', x: 1720, y: g - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c6', x: 2080, y: g - 52, w: 68, h: 52, kind: 'crate', solid: true, jumpable: true },
          { id: 'c7', x: 2470, y: g - 96, w: 132, h: 96, kind: 'container_red', solid: true, jumpable: false }, // forces going via upper catwalk!
          // Wing 2 ground
          { id: 'c8', x: 2890, y: g - 54, w: 66, h: 54, kind: 'crate', solid: true, jumpable: true },
          { id: 'c9', x: 3180, y: g - 94, w: 136, h: 94, kind: 'container_blue', solid: true, jumpable: false },
          { id: 'c9b', x: 3112, y: g - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c10', x: 3420, y: g - 52, w: 62, h: 52, kind: 'crate', solid: true, jumpable: true },
          // Catwalk cover
          { id: 'c11', x: 1640, y: f1 - 48, w: 60, h: 48, kind: 'crate', solid: true, jumpable: true },
          { id: 'c12', x: 2040, y: f1 - 50, w: 70, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c13', x: 2940, y: f1 - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c14', x: 3320, y: f1 - 52, w: 70, h: 52, kind: 'concrete', solid: true, jumpable: true },
          // Upper loft cover
          { id: 'c15', x: 3250, y: f2 - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c16', x: 3560, y: f2 - 52, w: 70, h: 52, kind: 'concrete', solid: true, jumpable: true },
        ],
        enemies: [
          makeEnemy('m1_e1', 640, g, 0, 565, 740, -1, 'soldier', 90, diff),
          makeEnemy('m1_e2', 1200, g, 0, 1110, 1340, -1, 'soldier', 95, diff),
          makeEnemy('m1_e3', 1650, g, 0, 1595, 1705, 1, 'soldier', 95, diff),
          makeEnemy('m1_e4', 1980, g, 0, 1945, 2065, -1, 'soldier', 100, diff),
          makeEnemy('m1_e5', 2260, g, 0, 2160, 2410, -1, 'soldier', 100, diff),
          makeEnemy('m1_e6', 3020, g, 0, 2965, 3100, -1, 'soldier', 105, diff),
          makeEnemy('m1_e7', 3710, g, 0, 3510, 3890, -1, 'soldier', 110, diff),
          // Wing 1 catwalk
          { ...makeEnemy('m1_e8', 1840, f1, 1, 1715, 2020, -1, 'soldier', 95, diff), carriedLoot: 'grenade' },
          makeEnemy('m1_e9', 2240, f1, 1, 2120, 2440, 1, 'soldier', 100, diff),
          // Wing 2 catwalk
          { ...makeEnemy('m1_e10', 3130, f1, 1, 3020, 3300, -1, 'soldier', 105, diff), carriedLoot: 'shield' },
          makeEnemy('m1_e11', 3510, f1, 1, 3400, 3780, 1, 'soldier', 105, diff),
          // Upper loft guards
          makeEnemy('m1_e12', 3410, f2, 2, 3325, 3545, -1, 'soldier', 115, diff),
          makeEnemy('m1_e13', 3760, f2, 2, 3640, 3830, -1, 'soldier', 120, diff),
        ],
        pickups: [
          { id: 'p1', x: 350, y: g - 28, kind: 'ammo', amount: ammoScale(36), label: `Ammo +${ammoScale(36)}`, collected: false },
          { id: 'p1_sh', x: 640, y: g - 28, kind: 'shield', amount: 35, label: 'Ballistic Armor +35', collected: false },
          { id: 'p2', x: 1020, y: g - 120, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p3', x: 1614, y: g - 28, kind: 'mine', amount: 2, label: 'Landmine x2', collected: false },
          { id: 'p3_gr', x: 1720, y: g - 28, kind: 'grenade', amount: 2, label: 'Frag Grenade x2', collected: false },
          { id: 'p4', x: 1920, y: f1 - 28, kind: 'ammo', amount: ammoScale(45), label: `Ammo +${ammoScale(45)}`, collected: false },
          { id: 'p5', x: 2810, y: g - 28, kind: 'ammo', amount: ammoScale(45), label: `Ammo +${ammoScale(45)}`, collected: false },
          { id: 'p5_sh', x: 2920, y: g - 28, kind: 'shield', amount: 40, label: 'Ballistic Armor +40', collected: false },
          { id: 'p6', x: 3240, y: g - 122, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p7', x: 3340, y: f2 - 28, kind: 'ammo', amount: ammoScale(30), label: `Ammo +${ammoScale(30)}`, collected: false },
        ],
        buildings: [
          {
            id: 'm1_wing1',
            x: 1320,
            y: f1 - fH,
            w: 1200,
            h: fH * 2,
            title: 'ERASE DEPOT · WING A',
            roofProps: true,
          },
          {
            id: 'm1_wing2',
            x: 2640,
            y: f2 - fH,
            w: 1320,
            h: fH * 3,
            title: 'ERASE COMMAND · WING B',
            roofProps: true,
          },
        ],
        rooms: [
          // Wing 1 · Floor 0
          ...makeFloorRooms('m1w1', 0, f1, fH, 1320, [
            { w: 320, kind: 'stairwell', label: 'ENTRY STAIR', lightTone: 'amber' },
            { w: 460, kind: 'storage', label: 'STORAGE BAY 01', lightTone: 'amber' },
            { w: 420, kind: 'armory', label: 'ARMORY LOCKUP', lightTone: 'dim' },
          ]),
          // Wing 1 · Floor 1
          ...makeFloorRooms('m1w1', 1, f1 - fH, fH, 1320, [
            { w: 380, kind: 'storage', label: 'MUNITIONS', hasWindow: true, lightTone: 'amber' },
            { w: 440, kind: 'office', label: 'SECURITY OFFICE', hasWindow: true, lightTone: 'cold' },
            { w: 380, kind: 'corridor', label: 'EAST ACCESS', hasWindow: true, lightTone: 'dim' },
          ]),
          // Wing 2 · Floor 0
          ...makeFloorRooms('m1w2', 0, f1, fH, 2640, [
            { w: 340, kind: 'stairwell', label: 'WEST SHAFT', lightTone: 'amber' },
            { w: 500, kind: 'storage', label: 'SUPPLY DEPOT', lightTone: 'amber' },
            { w: 480, kind: 'corridor', label: 'LOADING HALL', lightTone: 'dim' },
          ]),
          // Wing 2 · Floor 1
          ...makeFloorRooms('m1w2', 1, f2, fH, 2640, [
            { w: 420, kind: 'office', label: 'DISPATCH ROOM', hasWindow: true, lightTone: 'cold' },
            { w: 460, kind: 'control', label: 'SURVEILLANCE', lightTone: 'cold' },
            { w: 440, kind: 'stairwell', label: 'SERVICE SHAFT', hasWindow: true, lightTone: 'amber' },
          ]),
          // Wing 2 · Floor 2 (Command Loft)
          ...makeFloorRooms('m1w2', 2, f2 - fH, fH, 2980, [
            { w: 480, kind: 'office', label: 'OPS COMMAND', hasWindow: true, lightTone: 'cold' },
            { w: 500, kind: 'armory', label: 'SAFE ROOM', hasWindow: true, lightTone: 'amber' },
          ]),
        ],
        interactables: [
          {
            id: 'm1_hide_1',
            x: 1760,
            y: g - 86,
            w: 58,
            h: 86,
            kind: 'hide_room',
            label: 'Dark Locker Alcove',
            promptKey: 'E',
            floor: 0,
            used: false,
          },
          {
            id: 'm1_exit',
            x: 3860,
            y: f2 - 96,
            w: 62,
            h: 96,
            kind: 'exit_door',
            label: 'Safe Room Door',
            promptKey: 'E',
            floor: 2,
            used: false,
          },
        ],
      };
    }

    // ------------------------------------------------------------------
    // MISSION 02: REACH THE CONTROL ROOM (Expanded 3-floor Facility + EXACT 02:00 Countdown)
    // ------------------------------------------------------------------
    case 2: {
      const f1 = g - fH;
      const f2 = g - fH * 2;
      return {
        worldW: 3600,
        worldH: 760,
        spawnX: 110,
        spawnY: g - 66,
        objective: 'CONTROL ROOM',
        subObjective: 'Reach the top-floor Control Room and download the route map.',
        platforms: [
          { x: 0, y: g, w: 3600, h: 170, floor: 0, kind: 'ground' },
          { x: 420, y: f1, w: 2860, h: 20, floor: 1, kind: 'catwalk' },
          { x: 840, y: f2, w: 2260, h: 20, floor: 2, kind: 'concrete' },
        ],
        ladders: [
          { x: 520, yTop: f1, yBottom: g, w: 46 },
          { x: 1640, yTop: f1, yBottom: g, w: 46 },
          { x: 2880, yTop: f1, yBottom: g, w: 46 },
          { x: 960, yTop: f2, yBottom: f1, w: 46 },
          { x: 2020, yTop: f2, yBottom: f1, w: 46 },
          { x: 2920, yTop: f2, yBottom: f1, w: 46 },
        ],
        covers: [
          { id: 'c2_1', x: 310, y: g - 52, w: 68, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c2_2', x: 760, y: g - 92, w: 126, h: 92, kind: 'container_blue', solid: true, jumpable: false },
          { id: 'c2_2b', x: 690, y: g - 48, w: 64, h: 48, kind: 'crate', solid: true, jumpable: true },
          { id: 'c2_3', x: 1180, y: g - 50, w: 72, h: 50, kind: 'desk', solid: true, jumpable: true },
          { id: 'c2_4', x: 1840, y: g - 92, w: 132, h: 92, kind: 'container_red', solid: true, jumpable: false },
          { id: 'c2_4b', x: 1770, y: g - 48, w: 64, h: 48, kind: 'crate', solid: true, jumpable: true },
          { id: 'c2_5', x: 2360, y: g - 52, w: 68, h: 52, kind: 'crate', solid: true, jumpable: true },
          { id: 'c2_5b', x: 2680, y: g - 52, w: 72, h: 52, kind: 'concrete', solid: true, jumpable: true },
          // F1
          { id: 'c2_6', x: 720, y: f1 - 50, w: 72, h: 50, kind: 'desk', solid: true, jumpable: true },
          { id: 'c2_7', x: 1260, y: f1 - 52, w: 66, h: 52, kind: 'crate', solid: true, jumpable: true },
          { id: 'c2_8', x: 1780, y: f1 - 52, w: 74, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c2_9', x: 2290, y: f1 - 50, w: 68, h: 50, kind: 'desk', solid: true, jumpable: true },
          { id: 'c2_10', x: 2680, y: f1 - 50, w: 68, h: 50, kind: 'crate', solid: true, jumpable: true },
          // F2
          { id: 'c2_11', x: 1240, y: f2 - 50, w: 72, h: 50, kind: 'desk', solid: true, jumpable: true },
          { id: 'c2_12', x: 1760, y: f2 - 52, w: 72, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c2_13', x: 2360, y: f2 - 50, w: 68, h: 50, kind: 'desk', solid: true, jumpable: true },
        ],
        enemies: [
          makeEnemy('m2_e1', 590, g, 0, 440, 670, -1, 'soldier', 95, diff),
          makeEnemy('m2_e2', 1390, g, 0, 1265, 1610, -1, 'soldier', 100, diff),
          makeEnemy('m2_e3', 2140, g, 0, 1990, 2330, 1, 'soldier', 105, diff),
          makeEnemy('m2_e4', 2580, g, 0, 2440, 2660, -1, 'soldier', 105, diff),
          makeEnemy('m2_e5', 3060, g, 0, 2770, 3220, -1, 'soldier', 110, diff),
          // F1
          makeEnemy('m2_e6', 1010, f1, 1, 800, 1240, -1, 'soldier', 100, diff),
          makeEnemy('m2_e7', 1560, f1, 1, 1340, 1760, 1, 'soldier', 105, diff),
          { ...makeEnemy('m2_e8', 2120, f1, 1, 1870, 2260, -1, 'soldier', 105, diff), alarmOperator: true, carriedLoot: 'grenade' },
          { ...makeEnemy('m2_e9', 2550, f1, 1, 2370, 2660, 1, 'soldier', 105, diff), carriedLoot: 'shield' },
          // F2
          makeEnemy('m2_e10', 1480, f2, 2, 1330, 1740, -1, 'soldier', 110, diff),
          { ...makeEnemy('m2_e11', 2160, f2, 2, 1850, 2340, -1, 'soldier', 115, diff), carriedLoot: 'ammo', carriedKey: true },
          makeEnemy('m2_e12', 2680, f2, 2, 2450, 2860, -1, 'soldier', 120, diff),
        ],
        pickups: [
          { id: 'p2_1', x: 400, y: g - 28, kind: 'ammo', amount: ammoScale(45), label: `Ammo +${ammoScale(45)}`, collected: false },
          { id: 'p2_sh1', x: 960, y: g - 28, kind: 'shield', amount: 45, label: 'Ballistic Armor +45', collected: false },
          { id: 'p2_2', x: 1090, y: g - 28, kind: 'mine', amount: 2, label: 'Landmine x2', collected: false },
          { id: 'p2_gr1', x: 1520, y: f1 - 28, kind: 'grenade', amount: 2, label: 'Frag Grenade x2', collected: false },
          { id: 'p2_3', x: 1440, y: f1 - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p2_4', x: 2140, y: f2 - 28, kind: 'ammo', amount: ammoScale(45), label: `Ammo +${ammoScale(45)}`, collected: false },
          { id: 'p2_sh2', x: 2440, y: f2 - 28, kind: 'shield', amount: 40, label: 'Ballistic Armor +40', collected: false },
          { id: 'p2_5', x: 3160, y: g - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
        ],
        buildings: [
          {
            id: 'm2_hq',
            x: 420,
            y: f2 - fH,
            w: 2860,
            h: fH * 3,
            title: 'ERASE SECTOR 02 · INTELLIGENCE HQ',
            roofProps: true,
          },
        ],
        rooms: [
          // Floor 0 (Ground)
          ...makeFloorRooms('m2', 0, f1, fH, 420, [
            { w: 440, kind: 'stairwell', label: 'WEST ENTRY', lightTone: 'cold' },
            { w: 620, kind: 'storage', label: 'SUPPLY STORAGE', lightTone: 'amber' },
            { w: 560, kind: 'armory', label: 'WEAPON ROOM', lightTone: 'amber' },
            { w: 640, kind: 'corridor', label: 'MAINTENANCE HALL', lightTone: 'dim' },
            { w: 600, kind: 'storage', label: 'EXIT BAY', lightTone: 'amber' },
          ]),
          // Floor 1
          ...makeFloorRooms('m2', 1, f2, fH, 420, [
            { w: 580, kind: 'office', label: 'ANALYST OFFICE · CODE 4719', hasWindow: true, lightTone: 'cold' },
            { w: 580, kind: 'corridor', label: 'SECURITY HALL', lightTone: 'dim' },
            { w: 580, kind: 'control', label: 'COMMS RELAY', lightTone: 'cold' },
            { w: 560, kind: 'armory', label: 'TACTICAL ARMORY', lightTone: 'amber' },
            { w: 560, kind: 'stairwell', label: 'EAST STAIR', hasWindow: true, lightTone: 'dim' },
          ]),
          // Floor 2 (Control Room)
          ...makeFloorRooms('m2', 2, f2 - fH, fH, 840, [
            { w: 640, kind: 'office', label: 'BRIEFING SUITE', hasWindow: true, lightTone: 'cold' },
            { w: 740, kind: 'control', label: 'MONITOR BANK', hasWindow: true, lightTone: 'cold' },
            { w: 880, kind: 'control', label: 'CONTROL ROOM', hasWindow: true, lightTone: 'cold' },
          ]),
        ],
        interactables: [
          {
            id: 'm2_hide_1',
            x: 1320,
            y: g - 86,
            w: 58,
            h: 86,
            kind: 'hide_room',
            label: 'Shadow Closet',
            promptKey: 'E',
            floor: 0,
            used: false,
          },
          {
            id: 'm2_keypad_1',
            x: 2420,
            y: f1 - 92,
            w: 52,
            h: 92,
            kind: 'keypad_door',
            label: 'Security Door [4-Digit]',
            promptKey: 'E',
            floor: 1,
            used: false,
            locked: true,
            keypadCode: '4719',
            keypadClue: 'Check F1 Analyst Office wall plaque (4719)',
          },
          {
            id: 'm2_terminal',
            x: 2990,
            y: f2 - 86,
            w: 76,
            h: 86,
            kind: 'terminal_download',
            label: 'Control Terminal & Car Key',
            promptKey: 'E',
            floor: 2,
            used: false,
          },
          {
            id: 'm2_car',
            x: 3340,
            y: g - 68,
            w: 152,
            h: 68,
            kind: 'escape_car',
            label: 'Escape Vehicle (Key Required)',
            promptKey: 'E',
            floor: 0,
            used: false,
            locked: true,
          },
        ],
      };
    }

    // ------------------------------------------------------------------
    // MISSION 03: THE CHASE OF CHAOS (Much longer, intense highway chase!)
    // ------------------------------------------------------------------
    case 3: {
      const chaseGoal = diff === 'elite' ? 14500 : diff === 'hard' ? 12800 : 11200;
      const vehicles: VehicleEntity[] = [
        {
          id: 'player_car',
          x: 680,
          y: 0,
          vx: 0,
          w: 150,
          h: 58,
          hp: diff === 'elite' ? 220 : diff === 'hard' ? 250 : 280,
          maxHp: diff === 'elite' ? 220 : diff === 'hard' ? 250 : 280,
          kind: 'player',
          fireCooldown: 0,
          alive: true,
          hitFlash: 0,
          lane: 1,
        },
        {
          id: 'chaser_1',
          x: 220,
          y: 0,
          vx: 0,
          w: 134,
          h: 54,
          hp: Math.round(110 * cfg.enemyHpMult),
          maxHp: Math.round(110 * cfg.enemyHpMult),
          kind: 'erase_suv',
          fireCooldown: 1.4,
          alive: true,
          hitFlash: 0,
          lane: 1,
        },
        {
          id: 'chaser_2',
          x: 75,
          y: 0,
          vx: 0,
          w: 152,
          h: 60,
          hp: Math.round(145 * cfg.enemyHpMult),
          maxHp: Math.round(145 * cfg.enemyHpMult),
          kind: 'erase_truck',
          fireCooldown: 2.0,
          alive: true,
          hitFlash: 0,
          lane: 0,
        },
      ];
      const hazards: RoadHazard[] = [
        { id: 'h1', x: 1450, lane: 1, w: 54, h: 48, kind: 'gas_drum', hp: 20, active: true },
        { id: 'h2', x: 1920, lane: 2, w: 66, h: 44, kind: 'crate', hp: 25, active: true },
        { id: 'h3', x: 2480, lane: 0, w: 54, h: 48, kind: 'gas_drum', hp: 20, active: true },
        { id: 'h4', x: 2960, lane: 1, w: 96, h: 46, kind: 'barricade', hp: 40, active: true },
      ];
      return {
        worldW: 1280,
        worldH: 720,
        spawnX: 680,
        spawnY: 500,
        objective: 'HIGHWAY ESCAPE',
        subObjective: 'Eliminate chasing ERASE interceptors and reach the southern exit.',
        platforms: [],
        ladders: [],
        covers: [],
        enemies: [],
        pickups: [],
        interactables: [],
        vehicles,
        hazards,
        chaseGoal,
      };
    }

    // ------------------------------------------------------------------
    // MISSION 04: THE BROTHERHOOD (Expanded 5-Floor Prison, 12 brothers + Commander)
    // ------------------------------------------------------------------
    case 4: {
      const pFH = 132;
      const base = 780;
      const f0 = base;
      const f1 = base - pFH;
      const f2 = base - pFH * 2;
      const f3 = base - pFH * 3;
      const f4 = base - pFH * 4;

      return {
        worldW: 2500,
        worldH: 920,
        spawnX: 110,
        spawnY: f0 - 66,
        objective: 'THE BROTHERHOOD',
        subObjective: 'Rescue all 12 brothers (2/2/2/3/3) and confront the Commander.',
        platforms: [
          { x: 0, y: f0, w: 2500, h: 140, floor: 0, kind: 'ground' },
          { x: 180, y: f1, w: 2140, h: 18, floor: 1, kind: 'concrete' },
          { x: 180, y: f2, w: 2140, h: 18, floor: 2, kind: 'concrete' },
          { x: 180, y: f3, w: 2140, h: 18, floor: 3, kind: 'concrete' },
          { x: 180, y: f4, w: 2140, h: 18, floor: 4, kind: 'concrete' },
        ],
        ladders: [
          { x: 260, yTop: f1, yBottom: f0, w: 46 },
          { x: 1200, yTop: f1, yBottom: f0, w: 44 },
          { x: 2140, yTop: f2, yBottom: f1, w: 46 },
          { x: 1200, yTop: f2, yBottom: f1, w: 44 },
          { x: 260, yTop: f3, yBottom: f2, w: 46 },
          { x: 1200, yTop: f3, yBottom: f2, w: 44 },
          { x: 2140, yTop: f4, yBottom: f3, w: 46 },
          { x: 1200, yTop: f4, yBottom: f3, w: 44 },
        ],
        covers: [
          { id: 'c4_0', x: 210, y: f0 - 50, w: 68, h: 50, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_1', x: 640, y: f0 - 50, w: 66, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c4_2', x: 1460, y: f0 - 52, w: 70, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_3', x: 640, y: f1 - 50, w: 66, h: 50, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_4', x: 1520, y: f1 - 50, w: 68, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c4_5', x: 640, y: f2 - 50, w: 66, h: 50, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_6', x: 1520, y: f2 - 50, w: 68, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c4_7', x: 640, y: f3 - 50, w: 66, h: 50, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_8', x: 1540, y: f3 - 50, w: 68, h: 50, kind: 'crate', solid: true, jumpable: true },
          // Boss room cover
          { id: 'c4_9', x: 1420, y: f4 - 52, w: 72, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c4_10', x: 1740, y: f4 - 52, w: 72, h: 52, kind: 'concrete', solid: true, jumpable: true },
        ],
        enemies: [
          makeEnemy('m4_e1', 840, f0, 0, 725, 1180, -1, 'soldier', 100, diff),
          makeEnemy('m4_e2', 1680, f0, 0, 1550, 1940, -1, 'soldier', 105, diff),
          makeEnemy('m4_e3', 840, f1, 1, 725, 1180, 1, 'soldier', 105, diff),
          { ...makeEnemy('m4_e4', 1720, f1, 1, 1605, 2060, -1, 'soldier', 105, diff), alarmOperator: true, carriedLoot: 'grenade' },
          makeEnemy('m4_e5', 860, f2, 2, 725, 1180, -1, 'soldier', 110, diff),
          { ...makeEnemy('m4_e6', 1760, f2, 2, 1605, 2080, 1, 'soldier', 110, diff), carriedLoot: 'shield' },
          makeEnemy('m4_e7', 860, f3, 3, 725, 1180, -1, 'soldier', 115, diff),
          makeEnemy('m4_e8', 1780, f3, 3, 1625, 2090, -1, 'soldier', 115, diff),
          // Final floor elite guard + Commander Boss
          makeEnemy('m4_e9', 940, f4, 4, 720, 1180, -1, 'soldier', 115, diff),
          makeEnemy('m4_commander', 1940, f4, 4, 1825, 2080, -1, 'commander', 360, diff),
        ],
        pickups: [
          { id: 'p4_1', x: 420, y: f0 - 28, kind: 'ammo', amount: ammoScale(48), label: `Ammo +${ammoScale(48)}`, collected: false },
          { id: 'p4_sh1', x: 540, y: f0 - 28, kind: 'shield', amount: 40, label: 'Ballistic Armor +40', collected: false },
          { id: 'p4_2', x: 1320, y: f1 - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p4_gr1', x: 1420, y: f1 - 28, kind: 'grenade', amount: 2, label: 'Frag Grenade x2', collected: false },
          { id: 'p4_3', x: 520, y: f2 - 28, kind: 'ammo', amount: ammoScale(48), label: `Ammo +${ammoScale(48)}`, collected: false },
          { id: 'p4_4', x: 1340, y: f3 - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p4_sh2', x: 640, y: f4 - 28, kind: 'shield', amount: 50, label: 'Ballistic Armor +50', collected: false },
          { id: 'p4_5', x: 780, y: f4 - 28, kind: 'ammo', amount: ammoScale(54), label: `Ammo +${ammoScale(54)}`, collected: false },
        ],
        buildings: [
          {
            id: 'm4_prison',
            x: 180,
            y: f4 - pFH,
            w: 2140,
            h: pFH * 5,
            title: 'ERASE DETENTION BLOCK 04',
            roofProps: true,
          },
        ],
        rooms: [
          // Floor 0 · Cell Block A
          ...makeFloorRooms('m4', 0, f1, pFH, 180, [
            { w: 460, kind: 'stairwell', label: 'INTAKE HALL', lightTone: 'dim' },
            { w: 580, kind: 'storage', label: 'PROPERTY ROOM', lightTone: 'amber' },
            { w: 540, kind: 'corridor', label: 'GUARD CHECK', lightTone: 'cold' },
            { w: 560, kind: 'prison', label: 'CELL BLOCK A', lightTone: 'cold' },
          ]),
          // Floor 1 · Cell Block B
          ...makeFloorRooms('m4', 1, f2, pFH, 180, [
            { w: 520, kind: 'prison', label: 'CELL BLOCK B', hasWindow: true, lightTone: 'cold' },
            { w: 560, kind: 'corridor', label: 'WARD B HALL', lightTone: 'dim' },
            { w: 560, kind: 'armory', label: 'GUARD ARMORY', lightTone: 'amber' },
            { w: 500, kind: 'stairwell', label: 'EAST SHAFT', hasWindow: true, lightTone: 'dim' },
          ]),
          // Floor 2 · Cell Block C
          ...makeFloorRooms('m4', 2, f3, pFH, 180, [
            { w: 480, kind: 'stairwell', label: 'WEST SHAFT', hasWindow: true, lightTone: 'dim' },
            { w: 580, kind: 'office', label: 'RECORDS OFFICE', lightTone: 'cold' },
            { w: 540, kind: 'corridor', label: 'WARD C HALL', lightTone: 'dim' },
            { w: 540, kind: 'prison', label: 'CELL BLOCK C', hasWindow: true, lightTone: 'cold' },
          ]),
          // Floor 3 · Cell Block D
          ...makeFloorRooms('m4', 3, f4, pFH, 180, [
            { w: 540, kind: 'prison', label: 'CELL BLOCK D', hasWindow: true, lightTone: 'cold' },
            { w: 520, kind: 'corridor', label: 'INTERROGATION', lightTone: 'dim' },
            { w: 560, kind: 'lab', label: 'MED BAY', lightTone: 'cold' },
            { w: 520, kind: 'stairwell', label: 'EAST SHAFT', hasWindow: true, lightTone: 'dim' },
          ]),
          // Floor 4 · High-Sec Cell E & Commander Suite
          ...makeFloorRooms('m4', 4, f4 - pFH, pFH, 180, [
            { w: 520, kind: 'prison', label: 'CELL BLOCK E', hasWindow: true, lightTone: 'red' },
            { w: 560, kind: 'corridor', label: 'SECURITY WING', hasWindow: true, lightTone: 'dim' },
            { w: 520, kind: 'armory', label: 'OFFICER LOCKER', lightTone: 'amber' },
            { w: 540, kind: 'control', label: 'COMMAND OFFICE', hasWindow: true, lightTone: 'cold' },
          ]),
        ],
        interactables: [
          { id: 'm4_hide_1', x: 1120, y: f0 - 86, w: 58, h: 86, kind: 'hide_room', label: 'Maintenance Alcove', promptKey: 'E', floor: 0, used: false },
          { id: 'cell_1', x: 2020, y: f0 - 92, w: 92, h: 92, kind: 'prison_cell', label: 'Cell Block A (2)', promptKey: 'E', floor: 1, rescuedCount: 2, used: false },
          { id: 'cell_2', x: 420, y: f1 - 92, w: 92, h: 92, kind: 'prison_cell', label: 'Cell Block B (2)', promptKey: 'E', floor: 2, rescuedCount: 2, used: false },
          { id: 'cell_3', x: 2020, y: f2 - 92, w: 92, h: 92, kind: 'prison_cell', label: 'Cell Block C (2)', promptKey: 'E', floor: 3, rescuedCount: 2, used: false },
          { id: 'cell_4', x: 420, y: f3 - 92, w: 92, h: 92, kind: 'prison_cell', label: 'Cell Block D (3)', promptKey: 'E', floor: 4, rescuedCount: 3, used: false },
          { id: 'cell_5', x: 420, y: f4 - 92, w: 92, h: 92, kind: 'prison_cell', label: 'High-Sec Cell E (3)', promptKey: 'E', floor: 5, rescuedCount: 3, used: false },
          {
            id: 'cmd_ko',
            x: 1940,
            y: f4 - 74,
            w: 60,
            h: 74,
            kind: 'commander_knockout',
            label: 'KNOCKOUT',
            promptKey: 'F',
            floor: 5,
            used: false,
            hidden: true,
          },
        ],
      };
    }

    // ------------------------------------------------------------------
    // MISSION 05: WEAPON-Z (Longer underground tunnel + bigger zombie horde)
    // ------------------------------------------------------------------
    case 5: {
      const zTotal = Math.round(24 * cfg.zombieCountMult);
      const variants: Array<{
        variant: 'hazmat' | 'runner' | 'brute' | 'scientist';
        baseHp: number;
        baseSpd: number;
        scale: number;
      }> = [
        { variant: 'hazmat', baseHp: 85, baseSpd: 52, scale: 1.0 },
        { variant: 'runner', baseHp: 60, baseSpd: 84, scale: 0.96 },
        { variant: 'brute', baseHp: 130, baseSpd: 40, scale: 1.16 },
        { variant: 'scientist', baseHp: 72, baseSpd: 64, scale: 1.02 },
      ];
      const zombies: ZombieEntity[] = [];
      for (let i = 0; i < zTotal; i++) {
        const laneY = 395 + (i % 4) * 46;
        const spec = variants[i % variants.length];
        const diffSpd = diff === 'elite' ? 1.25 : diff === 'hard' ? 1.12 : 1;
        zombies.push({
          id: `z_${i}`,
          variant: spec.variant,
          x: 1080 + i * 105 + (i % 3) * 45,
          y: laneY,
          vx: -spec.baseSpd * diffSpd,
          hp: Math.round(spec.baseHp * cfg.enemyHpMult),
          maxHp: Math.round(spec.baseHp * cfg.enemyHpMult),
          attackCooldown: 0.65,
          attacking: false,
          alive: true,
          animPhase: Math.random() * Math.PI * 2,
          hitFlash: 0,
          hurtTimer: 0,
          deadTimer: 0,
          scale: spec.scale + (i % 2) * 0.04,
          laneY,
        });
      }
      return {
        worldW: 2950,
        worldH: 760,
        spawnX: 110,
        spawnY: g - 66,
        objective: 'WEAPON-Z',
        subObjective: 'Infiltrate the underground tunnel and reach the secret lab console.',
        platforms: [
          { x: 0, y: g, w: 2950, h: 170, floor: 0, kind: 'ground' },
          { x: 640, y: g - fH, w: 860, h: 18, floor: 1, kind: 'catwalk' },
          { x: 1720, y: g - fH, w: 740, h: 18, floor: 1, kind: 'catwalk' },
        ],
        ladders: [
          { x: 690, yTop: g - fH, yBottom: g, w: 46 },
          { x: 1410, yTop: g - fH, yBottom: g, w: 46 },
          { x: 1790, yTop: g - fH, yBottom: g, w: 46 },
          { x: 2360, yTop: g - fH, yBottom: g, w: 46 },
        ],
        covers: [
          { id: 'c5_1', x: 340, y: g - 52, w: 66, h: 52, kind: 'crate', solid: true, jumpable: true },
          { id: 'c5_2', x: 820, y: g - 56, w: 76, h: 56, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c5_3', x: 1240, y: g - 92, w: 126, h: 92, kind: 'container_blue', solid: true, jumpable: false },
          { id: 'c5_3b', x: 1170, y: g - 48, w: 64, h: 48, kind: 'crate', solid: true, jumpable: true },
          { id: 'c5_4', x: 1940, y: g - 52, w: 72, h: 52, kind: 'desk', solid: true, jumpable: true },
          { id: 'c5_5', x: 2290, y: g - 52, w: 68, h: 52, kind: 'concrete', solid: true, jumpable: true },
          { id: 'c5_6', x: 1020, y: g - fH - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
          { id: 'c5_7', x: 2060, y: g - fH - 50, w: 64, h: 50, kind: 'crate', solid: true, jumpable: true },
        ],
        enemies: [
          makeEnemy('m5_e1', 590, g, 0, 430, 790, -1, 'soldier', 105, diff),
          makeEnemy('m5_e2', 1060, g, 0, 910, 1150, -1, 'soldier', 110, diff),
          makeEnemy('m5_e3', 1180, g - fH, 1, 1090, 1380, 1, 'soldier', 110, diff),
          makeEnemy('m5_e4', 1620, g, 0, 1410, 1890, -1, 'soldier', 115, diff),
          makeEnemy('m5_e5', 2160, g - fH, 1, 2135, 2340, -1, 'soldier', 115, diff),
          makeEnemy('m5_e6', 2480, g, 0, 2375, 2610, -1, 'soldier', 120, diff),
        ],
        pickups: [
          { id: 'p5_1', x: 460, y: g - 28, kind: 'ammo', amount: ammoScale(48), label: `Ammo +${ammoScale(48)}`, collected: false },
          { id: 'p5_2', x: 920, y: g - fH - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p5_3', x: 1580, y: g - 28, kind: 'mine', amount: 2, label: 'Landmine x2', collected: false },
          { id: 'p5_4', x: 1890, y: g - fH - 28, kind: 'ammo', amount: ammoScale(48), label: `Ammo +${ammoScale(48)}`, collected: false },
        ],
        buildings: [
          {
            id: 'm5_bunker',
            x: 0,
            y: g - fH * 2,
            w: 2950,
            h: fH * 2,
            title: 'SUB-LEVEL B4 · WEAPON-Z FACILITY',
            underground: true,
          },
        ],
        rooms: [
          // Ground Lab Tunnel Level
          ...makeFloorRooms('m5', 0, g - fH, fH, 0, [
            { w: 540, kind: 'corridor', label: 'AIRLOCK ENTRY', lightTone: 'amber' },
            { w: 520, kind: 'lab', label: 'BIOLAB 01', lightTone: 'red' },
            { w: 520, kind: 'storage', label: 'HAZMAT STORAGE', lightTone: 'amber' },
            { w: 460, kind: 'lab', label: 'CONTAINMENT BAY', lightTone: 'red' },
            { w: 440, kind: 'office', label: 'RESEARCH LAB', lightTone: 'cold' },
            { w: 470, kind: 'control', label: 'WEAPON-Z CORE', lightTone: 'red' },
          ]),
          // Upper Catwalk Bays
          ...makeFloorRooms('m5', 1, g - fH * 2, fH, 640, [
            { w: 440, kind: 'office', label: 'OBSERVATION DECK', lightTone: 'cold' },
            { w: 420, kind: 'lab', label: 'BIO-ANALYSIS', lightTone: 'red' },
          ]),
          ...makeFloorRooms('m5', 1, g - fH * 2, fH, 1720, [
            { w: 380, kind: 'storage', label: 'SPECIMEN RACKS', lightTone: 'amber' },
            { w: 360, kind: 'control', label: 'SECURITY OVERWATCH', lightTone: 'cold' },
          ]),
        ],
        interactables: [
          {
            id: 'm5_console',
            x: 2690,
            y: g - 92,
            w: 84,
            h: 92,
            kind: 'hack_console',
            label: 'WEAPON-Z Defense Terminal',
            promptKey: 'E',
            floor: 0,
            used: false,
          },
        ],
        zombies,
      };
    }

    // ------------------------------------------------------------------
    // MISSION 06: THE SAVIOUR (Lord Murugan Temple Camp + S.O.U.R Squad & Boss)
    // ------------------------------------------------------------------
    case 6: {
      return {
        worldW: 2600,
        worldH: 760,
        spawnX: 150,
        spawnY: g - 66,
        objective: 'THE SAVIOUR',
        subObjective: 'Advance with camp forces and shatter S.O.U.R’s shield.',
        platforms: [
          { x: 0, y: g, w: 2600, h: 170, floor: 0, kind: 'ground' },
        ],
        ladders: [],
        covers: [
          { id: 'c6_1', x: 300, y: g - 50, w: 72, h: 50, kind: 'sandbag', solid: true, jumpable: true },
          { id: 'c6_2', x: 640, y: g - 58, w: 60, h: 58, kind: 'pillar', solid: true, jumpable: true },
          { id: 'c6_3', x: 1020, y: g - 50, w: 74, h: 50, kind: 'sandbag', solid: true, jumpable: true },
          { id: 'c6_4', x: 1420, y: g - 60, w: 62, h: 60, kind: 'pillar', solid: true, jumpable: true },
          { id: 'c6_5', x: 1840, y: g - 52, w: 74, h: 52, kind: 'sandbag', solid: true, jumpable: true },
        ],
        enemies: [
          { ...makeEnemy('ally_1', 210, g, 0, 180, 290, 1, 'ally', 200, diff), state: 'COMBAT' },
          { ...makeEnemy('ally_2', 540, g, 0, 480, 620, 1, 'ally', 200, diff), state: 'COMBAT' },
          makeEnemy('m6_e1', 880, g, 0, 720, 995, -1, 'soldier', 110, diff),
          makeEnemy('m6_e2', 1240, g, 0, 1110, 1395, -1, 'soldier', 115, diff),
          makeEnemy('m6_e3', 1640, g, 0, 1500, 1815, -1, 'soldier', 120, diff),
          makeEnemy('sour_boss', 2180, g, 0, 1950, 2380, -1, 'sour', 380, diff),
        ],
        pickups: [
          { id: 'p6_1', x: 460, y: g - 28, kind: 'ammo', amount: ammoScale(60), label: `Ammo +${ammoScale(60)}`, collected: false },
          { id: 'p6_sh1', x: 720, y: g - 28, kind: 'shield', amount: 50, label: 'Ballistic Armor +50', collected: false },
          { id: 'p6_2', x: 820, y: g - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
          { id: 'p6_gr1', x: 1180, y: g - 28, kind: 'grenade', amount: 2, label: 'Frag Grenade x2', collected: false },
          { id: 'p6_3', x: 1320, y: g - 28, kind: 'ammo', amount: ammoScale(60), label: `Ammo +${ammoScale(60)}`, collected: false },
          { id: 'p6_4', x: 1740, y: g - 28, kind: 'medkit', amount: 1, label: 'Medkit', collected: false },
        ],
        interactables: [],
      };
    }
  }
}
