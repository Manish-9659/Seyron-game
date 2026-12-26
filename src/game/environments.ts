export type EnvTheme = 'battlefield' | 'facility' | 'highway' | 'prison' | 'lab' | 'temple';

export const ENV_IMAGE_URLS: Record<EnvTheme, string> = {
  battlefield: '/src/assets/images/bg_battlefield_ruins_1798006961188.jpg',
  facility: '/src/assets/images/bg_warehouse_facility_1798006960439.jpg',
  highway: '/src/assets/images/bg_highway_chase_1798006961397.jpg',
  prison: '/src/assets/images/bg_prison_block_1798006960168.jpg',
  lab: '/src/assets/images/bg_underground_lab_1798006962840.jpg',
  temple: '/src/assets/images/bg_temple_camp_1798006960895.jpg',
};

export type RoomAssetKey =
  | 'storage_armory'
  | 'control_office'
  | 'prison_cells'
  | 'biolab'
  | 'corridor';

export const ROOM_IMAGE_URLS: Record<RoomAssetKey, string> = {
  storage_armory: '/src/assets/images/room_storage_armory_1798179815178.jpg',
  control_office: '/src/assets/images/room_control_office_1798179814476.jpg',
  prison_cells: '/src/assets/images/room_prison_cells_1798179816588.jpg',
  biolab: '/src/assets/images/room_biolab_containment_1798179816806.jpg',
  corridor: '/src/assets/images/room_security_corridor_1798179816720.jpg',
};

const imageCache = new Map<EnvTheme, HTMLImageElement>();
const loadingSet = new Set<EnvTheme>();
const roomCache = new Map<RoomAssetKey, HTMLImageElement>();
const roomLoadingSet = new Set<RoomAssetKey>();

export function getEnvImage(theme: EnvTheme): HTMLImageElement | null {
  const existing = imageCache.get(theme);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (!loadingSet.has(theme)) {
    loadingSet.add(theme);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(theme, img);
    };
    img.onerror = () => {
      loadingSet.delete(theme);
    };
    img.src = ENV_IMAGE_URLS[theme];
  }
  return null;
}

export function getRoomImage(key: RoomAssetKey): HTMLImageElement | null {
  const existing = roomCache.get(key);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (!roomLoadingSet.has(key)) {
    roomLoadingSet.add(key);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      roomCache.set(key, img);
    };
    img.onerror = () => {
      roomLoadingSet.delete(key);
    };
    img.src = ROOM_IMAGE_URLS[key];
  }
  return null;
}

export function preloadAllEnvImages(): void {
  (Object.keys(ENV_IMAGE_URLS) as EnvTheme[]).forEach((theme) => {
    void getEnvImage(theme);
  });
  (Object.keys(ROOM_IMAGE_URLS) as RoomAssetKey[]).forEach((key) => {
    void getRoomImage(key);
  });
}

/**
 * Draws a painted 16:9 environment image covering the viewport with optional horizontal parallax
 * and seamless mirroring across wide side-scrolling worlds.
 */
export function drawParallaxEnvImage(
  ctx: CanvasRenderingContext2D,
  theme: EnvTheme,
  w: number,
  h: number,
  scrollPx: number,
  alpha = 1,
  zoom = 1.04
): boolean {
  const img = getEnvImage(theme);
  if (!img) return false;

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const coverScale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * coverScale;
  const dh = ih * coverScale;
  const dy = (h - dh) * 0.52;

  ctx.save();
  ctx.globalAlpha = alpha;

  const offset = ((scrollPx % (dw * 2)) + dw * 2) % (dw * 2);
  const startX = -offset;

  for (let i = -1; i <= 2; i++) {
    const x = startX + i * dw;
    if (x + dw < -10 || x > w + 10) continue;
    const mirror = Math.abs(i) % 2 === 1;
    if (mirror) {
      ctx.save();
      ctx.translate(x + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, dw + 1, dh);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, dy, dw + 1, dh);
    }
  }

  ctx.restore();
  return true;
}
