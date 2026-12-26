/**
 * Illustrated 2D sprite animation, foreground prop, and VFX flipbook asset system.
 *
 * CRITICAL PHASE 5.1 NORMALIZATION:
 * Every sprite frame stores its measured `pivotX` (horizontal fraction aligning
 * torso/boot ground contact) and `srcScale` (multiplier reconciling mixed source
 * sheet resolutions, e.g. original ~350px S.O.U.R frames vs new 2x ~680px frames).
 *
 * Drawing uses `drawNormalizedSprite` with ONE constant world-space
 * `worldPxPerSrc` factor per character instead of stretching every cropped pose
 * to fit `hitbox.h * heightScale`. That keeps head, torso, rifle, and boot
 * proportions 100% locked across idle/walk/run/sprint/crouch/shoot/reload/jump.
 */

export interface SpriteFrameMeta {
  url: string;
  /** Horizontal anchor fraction (0..1) aligning body/boot center to world anchorX */
  pivotX: number;
  /** Source resolution multiplier (1.0 = base sheet, 0.5 = 2x hi-res sheet) */
  srcScale?: number;
}

export interface SpriteAnimDef {
  frames: string[];
  frameMeta?: SpriteFrameMeta[];
  fps: number;
  loop: boolean;
  /** Fraction from top of image to baseline (boots = 1.0) */
  pivotY: number;
  /** Reference world pixels per source pixel for anatomical scale consistency */
  worldPxPerSrc: number;
  /** Legacy field kept for fallback modes (zombies/props) */
  heightScale: number;
}

/**
 * Exact constant world-space pixel-per-source-pixel factor for Seyron:
 * idle.png is 328px tall -> rendered at 78.0 world px (matching 66px hitbox + boots/hair).
 * ALL other Seyron poses (run=307, sprint=296, crouch=229, jump=311, shoot=324, reload=325)
 * use THIS EXACT SAME SCALE so his head, vest, rifle, and boots NEVER enlarge or shrink!
 */
export const SEYRON_PX_PER_SRC = 78 / 328; // 0.237805

export const SEYRON_ANIMS: Record<string, SpriteAnimDef> = {
  idle: {
    frames: ['/assets/characters/seyron/idle.png'],
    frameMeta: [{ url: '/assets/characters/seyron/idle.png', pivotX: 0.388, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.18,
  },
  // NOTE: walk.png on disk has NO rifle, which caused the rifle to vanish every other frame.
  // Using idle.png <-> reload.png (low-ready rifle stance) keeps Seyron's rifle and exact
  // anatomy consistent during slow tactical walking until a rifle-bearing walk frame exists.
  walk: {
    frames: [
      '/assets/characters/seyron/idle.png',
      '/assets/characters/seyron/reload.png',
    ],
    frameMeta: [
      { url: '/assets/characters/seyron/idle.png', pivotX: 0.388, srcScale: 1.0 },
      { url: '/assets/characters/seyron/reload.png', pivotX: 0.356, srcScale: 1.0 },
    ],
    fps: 4.5,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.18,
  },
  run: {
    frames: [
      '/assets/characters/seyron/run.png',
      '/assets/characters/seyron/reload.png',
    ],
    frameMeta: [
      { url: '/assets/characters/seyron/run.png', pivotX: 0.48, srcScale: 1.0 },
      { url: '/assets/characters/seyron/reload.png', pivotX: 0.356, srcScale: 1.0 },
    ],
    fps: 7.5,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.18,
  },
  sprint: {
    frames: [
      '/assets/characters/seyron/sprint.png',
      '/assets/characters/seyron/run.png',
    ],
    frameMeta: [
      { url: '/assets/characters/seyron/sprint.png', pivotX: 0.48, srcScale: 1.0 },
      { url: '/assets/characters/seyron/run.png', pivotX: 0.48, srcScale: 1.0 },
    ],
    fps: 9.8,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.18,
  },
  crouch: {
    frames: ['/assets/characters/seyron/crouch.png'],
    // Natural kneeling posture: 229 * 0.237805 = 54.5 world px tall (100% same head/rifle size!)
    frameMeta: [{ url: '/assets/characters/seyron/crouch.png', pivotX: 0.333, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 0.825,
  },
  jump: {
    frames: ['/assets/characters/seyron/jump.png'],
    frameMeta: [{ url: '/assets/characters/seyron/jump.png', pivotX: 0.46, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.12,
  },
  shoot: {
    frames: ['/assets/characters/seyron/shoot.png'],
    frameMeta: [{ url: '/assets/characters/seyron/shoot.png', pivotX: 0.317, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.17,
  },
  reload: {
    frames: ['/assets/characters/seyron/reload.png'],
    frameMeta: [{ url: '/assets/characters/seyron/reload.png', pivotX: 0.356, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SEYRON_PX_PER_SRC,
    heightScale: 1.17,
  },
};

/**
 * Pixel-exact rifle barrel muzzle offsets relative to Seyron's (cx, footY)
 * facing RIGHT (+1). Derived directly from alpha-bounding tip measurements
 * multiplied by SEYRON_PX_PER_SRC (0.237805).
 */
export const SEYRON_MUZZLE_OFFSETS: Record<'shoot' | 'crouch' | 'standing', { dx: number; dy: number }> = {
  // shoot.png (230x324, pivotX=73px, tip=(229, 50)) -> dx=+37.1, dy=-65.2
  shoot: { dx: 37.5, dy: -65.2 },
  // crouch.png (255x229, pivotX=85px, tip=(254, 52)) -> dx=+40.2, dy=-42.1
  crouch: { dx: 40.2, dy: -42.1 },
  // low-ready idle/reload/run fallback
  standing: { dx: 34.0, dy: -58.0 },
};

/** Ear indicator offsets relative to (cx, footY) facing RIGHT (+1). */
export const SEYRON_EAR_OFFSETS: Record<string, { dx: number; dy: number }> = {
  idle: { dx: -3.5, dy: -67.5 },
  walk: { dx: -3.5, dy: -67.5 },
  run: { dx: 5.5, dy: -63.0 },
  sprint: { dx: 9.0, dy: -60.5 },
  crouch: { dx: 2.0, dy: -45.5 },
  jump: { dx: -1.5, dy: -64.5 },
  shoot: { dx: -2.0, dy: -66.5 },
  reload: { dx: -2.5, dy: -66.5 },
};

/** ERASE soldier uniform scale (idle.png is 337px -> 78.5 world px). */
export const ERASE_PX_PER_SRC = 78.5 / 337;

export const ERASE_SOLDIER_ANIMS: Record<string, SpriteAnimDef> = {
  idle: {
    frames: ['/assets/enemies/erase_soldier/idle.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/idle.png', pivotX: 0.437, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  patrol: {
    frames: [
      '/assets/enemies/erase_soldier/walk1.png',
      '/assets/enemies/erase_soldier/walk2.png',
    ],
    frameMeta: [
      { url: '/assets/enemies/erase_soldier/walk1.png', pivotX: 0.416, srcScale: 1.0 },
      { url: '/assets/enemies/erase_soldier/walk2.png', pivotX: 0.449, srcScale: 1.0 },
    ],
    fps: 5.5,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  aim: {
    frames: ['/assets/enemies/erase_soldier/aim.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/aim.png', pivotX: 0.302, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  shoot: {
    frames: ['/assets/enemies/erase_soldier/shoot.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/shoot.png', pivotX: 0.306, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  reload: {
    frames: ['/assets/enemies/erase_soldier/reload.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/reload.png', pivotX: 0.355, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  hurt: {
    frames: ['/assets/enemies/erase_soldier/hurt.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/hurt.png', pivotX: 0.453, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 1.2,
  },
  dead: {
    frames: ['/assets/enemies/erase_soldier/dead.png'],
    frameMeta: [{ url: '/assets/enemies/erase_soldier/dead.png', pivotX: 0.5, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: ERASE_PX_PER_SRC,
    heightScale: 0.44,
  },
};

/**
 * S.O.U.R uniform scale:
 * Original 8 poses are ~330–360px tall (srcScale: 1.0).
 * Phase 5 H2H 8 poses are ~660–700px tall (EXACTLY 2x -> srcScale: 0.5).
 * Side-scroll base = 84 / 360; H2H duel base = 158 / 360.
 */
export const SOUR_SIDE_PX_PER_SRC = 84 / 360;
export const SOUR_H2H_PX_PER_SRC = 158 / 360;

export const SOUR_ANIMS: Record<string, SpriteAnimDef> = {
  idle: {
    frames: ['/assets/enemies/sour/idle.png'],
    frameMeta: [{ url: '/assets/enemies/sour/idle.png', pivotX: 0.52, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_SIDE_PX_PER_SRC,
    heightScale: 1.24,
  },
  walk: {
    frames: [
      '/assets/enemies/sour/walk.png',
      '/assets/enemies/sour/walk2.png',
    ],
    frameMeta: [
      { url: '/assets/enemies/sour/walk.png', pivotX: 0.514, srcScale: 1.0 },
      { url: '/assets/enemies/sour/walk2.png', pivotX: 0.51, srcScale: 0.52 },
    ],
    fps: 6.2,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_SIDE_PX_PER_SRC,
    heightScale: 1.24,
  },
  aim: {
    frames: ['/assets/enemies/sour/aim.png'],
    frameMeta: [{ url: '/assets/enemies/sour/aim.png', pivotX: 0.337, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_SIDE_PX_PER_SRC,
    heightScale: 1.24,
  },
  guard: {
    frames: ['/assets/enemies/sour/guard.png'],
    frameMeta: [{ url: '/assets/enemies/sour/guard.png', pivotX: 0.497, srcScale: 1.0 }],
    fps: 1,
    loop: true,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_SIDE_PX_PER_SRC,
    heightScale: 1.24,
  },
  light: {
    frames: ['/assets/enemies/sour/jab_light.png'],
    frameMeta: [{ url: '/assets/enemies/sour/jab_light.png', pivotX: 0.374, srcScale: 0.52 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.22,
  },
  punch: {
    frames: ['/assets/enemies/sour/punch.png'],
    frameMeta: [{ url: '/assets/enemies/sour/punch.png', pivotX: 0.389, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.22,
  },
  heavy: {
    frames: ['/assets/enemies/sour/heavy_uppercut.png'],
    frameMeta: [{ url: '/assets/enemies/sour/heavy_uppercut.png', pivotX: 0.503, srcScale: 0.51 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.24,
  },
  kick: {
    frames: ['/assets/enemies/sour/kick.png'],
    frameMeta: [{ url: '/assets/enemies/sour/kick.png', pivotX: 0.318, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.22,
  },
  jump_kick: {
    frames: ['/assets/enemies/sour/jump_kick.png'],
    frameMeta: [{ url: '/assets/enemies/sour/jump_kick.png', pivotX: 0.52, srcScale: 0.52 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 0.96,
  },
  dodge: {
    frames: ['/assets/enemies/sour/dodge_slip.png'],
    frameMeta: [{ url: '/assets/enemies/sour/dodge_slip.png', pivotX: 0.481, srcScale: 0.51 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.24,
  },
  counter: {
    frames: ['/assets/enemies/sour/counter_strike.png'],
    frameMeta: [{ url: '/assets/enemies/sour/counter_strike.png', pivotX: 0.42, srcScale: 0.51 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.24,
  },
  stagger: {
    frames: ['/assets/enemies/sour/stagger_break.png'],
    frameMeta: [{ url: '/assets/enemies/sour/stagger_break.png', pivotX: 0.365, srcScale: 0.51 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.24,
  },
  hurt: {
    frames: ['/assets/enemies/sour/hurt.png'],
    frameMeta: [{ url: '/assets/enemies/sour/hurt.png', pivotX: 0.562, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 1.22,
  },
  knockdown: {
    frames: ['/assets/enemies/sour/knockdown.png'],
    frameMeta: [{ url: '/assets/enemies/sour/knockdown.png', pivotX: 0.5, srcScale: 1.0 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 0.48,
  },
  recovery: {
    frames: ['/assets/enemies/sour/recovery_rise.png'],
    frameMeta: [{ url: '/assets/enemies/sour/recovery_rise.png', pivotX: 0.508, srcScale: 0.51 }],
    fps: 1,
    loop: false,
    pivotY: 1.0,
    worldPxPerSrc: SOUR_H2H_PX_PER_SRC,
    heightScale: 0.88,
  },
};

export const ZOMBIE_ANIMS: Record<
  'hazmat' | 'runner' | 'brute' | 'scientist',
  Record<'walk' | 'attack' | 'hurt' | 'dead', SpriteAnimDef>
> = {
  hazmat: {
    walk: {
      frames: [
        '/assets/enemies/zombies/hazmat/walk1.png',
        '/assets/enemies/zombies/hazmat/walk2.png',
      ],
      fps: 4.4,
      loop: true,
      pivotY: 1.0,
      worldPxPerSrc: 98 / 525,
      heightScale: 1.0,
    },
    attack: {
      frames: ['/assets/enemies/zombies/hazmat/attack.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 98 / 525,
      heightScale: 1.0,
    },
    hurt: {
      frames: ['/assets/enemies/zombies/hazmat/hurt.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 98 / 525,
      heightScale: 1.0,
    },
    dead: {
      frames: ['/assets/enemies/zombies/hazmat/dead.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 98 / 525,
      heightScale: 0.3,
    },
  },
  runner: {
    walk: {
      frames: [
        '/assets/enemies/zombies/runner/walk1.png',
        '/assets/enemies/zombies/runner/walk2.png',
      ],
      fps: 7.5,
      loop: true,
      pivotY: 1.0,
      worldPxPerSrc: 96 / 385,
      heightScale: 0.96,
    },
    attack: {
      frames: ['/assets/enemies/zombies/runner/attack.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 96 / 385,
      heightScale: 1.0,
    },
    hurt: {
      frames: ['/assets/enemies/zombies/runner/hurt.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 96 / 385,
      heightScale: 1.0,
    },
    dead: {
      frames: ['/assets/enemies/zombies/runner/dead.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 96 / 385,
      heightScale: 0.3,
    },
  },
  brute: {
    walk: {
      frames: [
        '/assets/enemies/zombies/brute/walk1.png',
        '/assets/enemies/zombies/brute/walk2.png',
      ],
      fps: 3.4,
      loop: true,
      pivotY: 1.0,
      worldPxPerSrc: 108 / 420,
      heightScale: 1.06,
    },
    attack: {
      frames: ['/assets/enemies/zombies/brute/attack.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 108 / 420,
      heightScale: 1.04,
    },
    hurt: {
      frames: ['/assets/enemies/zombies/brute/hurt.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 108 / 420,
      heightScale: 1.06,
    },
    dead: {
      frames: ['/assets/enemies/zombies/brute/dead.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 108 / 420,
      heightScale: 0.44,
    },
  },
  scientist: {
    walk: {
      frames: [
        '/assets/enemies/zombies/scientist/walk1.png',
        '/assets/enemies/zombies/scientist/walk2.png',
      ],
      fps: 5.2,
      loop: true,
      pivotY: 1.0,
      worldPxPerSrc: 102 / 490,
      heightScale: 1.04,
    },
    attack: {
      frames: ['/assets/enemies/zombies/scientist/attack.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 102 / 490,
      heightScale: 1.02,
    },
    hurt: {
      frames: ['/assets/enemies/zombies/scientist/hurt.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 102 / 490,
      heightScale: 1.04,
    },
    dead: {
      frames: ['/assets/enemies/zombies/scientist/dead.png'],
      fps: 1,
      loop: false,
      pivotY: 1.0,
      worldPxPerSrc: 102 / 490,
      heightScale: 0.28,
    },
  },
};

export const PROP_URLS = {
  container_red: '/assets/environments/props/container_red.png',
  container_blue: '/assets/environments/props/container_blue.png',
  crate: '/assets/environments/props/crate.png',
  barrier: '/assets/environments/props/barrier.png',
  catwalk: '/assets/environments/props/catwalk.png',
};

export const EXPLOSION_FRAMES = Array.from(
  { length: 8 },
  (_, i) => `/assets/vfx/explosion/frame_${i}.png`
);

export const VFX_URLS = {
  muzzle_rifle: '/assets/vfx/weapons/muzzle_rifle.png',
  muzzle_shotgun: '/assets/vfx/weapons/muzzle_shotgun.png',
  muzzle_pistol: '/assets/vfx/weapons/muzzle_pistol.png',
  spark_metal: '/assets/vfx/weapons/spark_metal.png',
  impact_concrete: '/assets/vfx/weapons/impact_concrete.png',
  hit_kinetic: '/assets/vfx/weapons/hit_kinetic.png',
};

const cache = new Map<string, HTMLImageElement>();
const loading = new Set<string>();

export function getSprite(url: string): HTMLImageElement | null {
  const existing = cache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (!loading.has(url)) {
    loading.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cache.set(url, img);
    };
    img.onerror = () => {
      loading.delete(url);
    };
    img.src = url;
  }
  return null;
}

export function pickAnimFrameWithMeta(
  anim: SpriteAnimDef,
  phaseTime: number
): { img: HTMLImageElement; meta: SpriteFrameMeta } | null {
  if (anim.frames.length === 0) return null;
  let idx = 0;
  if (anim.frames.length > 1) {
    const rawIdx = Math.floor(phaseTime * anim.fps);
    idx = anim.loop
      ? ((rawIdx % anim.frames.length) + anim.frames.length) % anim.frames.length
      : Math.min(anim.frames.length - 1, Math.max(0, rawIdx));
  }
  const url = anim.frames[idx];
  const img = getSprite(url);
  if (!img) return null;
  const meta = anim.frameMeta?.[idx] ?? { url, pivotX: 0.45, srcScale: 1.0 };
  return { img, meta };
}

export function pickAnimFrame(anim: SpriteAnimDef, phaseTime: number): HTMLImageElement | null {
  return pickAnimFrameWithMeta(anim, phaseTime)?.img ?? null;
}

/**
 * Draws a transparent side-view sprite using uniform anatomical scale
 * (`img.naturalHeight * worldPxPerSrc * meta.srcScale`) anchored so boots align
 * strictly to (anchorX, footY) with per-frame measured horizontal pivot.
 */
export function drawNormalizedSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  anchorX: number,
  footY: number,
  worldPxPerSrc: number,
  facing: 1 | -1,
  pivotX: number,
  srcScale = 1,
  squashX = 1,
  squashY = 1
): { x: number; y: number; w: number; h: number } {
  const effectiveScale = worldPxPerSrc * srcScale;
  const dh = img.naturalHeight * effectiveScale * squashY;
  const dw = img.naturalWidth * effectiveScale * squashX;
  const drawX = -dw * pivotX;
  const drawY = -dh;
  ctx.save();
  ctx.translate(anchorX, footY);
  ctx.scale(facing, 1);
  ctx.drawImage(img, drawX, drawY, dw, dh);
  ctx.restore();
  return { x: drawX, y: drawY, w: dw, h: dh };
}

/**
 * Legacy helper kept for turret/unnormalized flipbooks.
 */
export function drawAnchoredSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  anchorX: number,
  footY: number,
  targetHeight: number,
  facing: 1 | -1,
  scaleX = 1,
  scaleY = 1,
  anchorBiasX = 0.44
): void {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dh = targetHeight * scaleY;
  const dw = targetHeight * aspect * scaleX;
  ctx.save();
  ctx.translate(anchorX, footY);
  ctx.scale(facing, 1);
  ctx.drawImage(img, -dw * anchorBiasX, -dh, dw, dh);
  ctx.restore();
}

export const SEYRON_CINEMATIC_URLS = {
  wounded: '/assets/characters/seyron/cinematic_wounded.png',
  pushup: '/assets/characters/seyron/cinematic_pushup.png',
  pickup: '/assets/characters/seyron/cinematic_pickup.png',
  check: '/assets/characters/seyron/cinematic_check.png',
  portrait: '/assets/characters/seyron/portrait_closeup.jpg',
};

export function preloadAllSprites(): void {
  const all = new Set<string>();
  Object.values(SEYRON_ANIMS).forEach((a) => a.frames.forEach((f) => all.add(f)));
  Object.values(ERASE_SOLDIER_ANIMS).forEach((a) => a.frames.forEach((f) => all.add(f)));
  Object.values(SOUR_ANIMS).forEach((a) => a.frames.forEach((f) => all.add(f)));
  Object.values(ZOMBIE_ANIMS).forEach((zBank) =>
    Object.values(zBank).forEach((a) => a.frames.forEach((f) => all.add(f)))
  );
  Object.values(SEYRON_CINEMATIC_URLS).forEach((u) => all.add(u));
  Object.values(PROP_URLS).forEach((u) => all.add(u));
  EXPLOSION_FRAMES.forEach((u) => all.add(u));
  Object.values(VFX_URLS).forEach((u) => all.add(u));
  all.forEach((u) => void getSprite(u));
}
