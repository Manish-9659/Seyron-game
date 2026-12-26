import { FighterMoveState, ParkourKind, WeaponId } from './types';

/**
 * High-craft articulated 2D tactical character rig used seamlessly for:
 *  - Vector-inspired parkour (low one-hand speed vault, medium two-hand vault,
 *    high ledge hang & pull-up, tactical crouch slide, parkour drop roll, prone)
 *  - Street Fighter / Shadow Fight hand-to-hand combat (jab, cross, hook, uppercut,
 *    front kick, side kick, jump kick, block, parry, dodge, counter, guard break,
 *    stagger, knockdown, recovery, finisher) WITH directional smear arcs!
 *  - Expressive cinematic character gestures (weapon check, explosion flinch,
 *    look over shoulder, door reach, kneel/search)
 *
 * Palette, proportions, dark armored plate carrier, short military haircut,
 * beard/stubble, gloves, boots & rim lighting are matched directly to Seyron's
 * illustrated sprite artwork so transitions read continuously at 60 FPS.
 */

export interface ArticulatedPose {
  // Torso base relative to ground-center origin (0, 0) in local facing=+1 space
  hipX: number;
  hipY: number;
  torsoAngle: number; // radians, + leans forward
  headAngle: number;
  // Arm joint angles in radians relative to torso (0 = straight down, -PI/2 = forward)
  lShoulder: number;
  lElbow: number;
  rShoulder: number;
  rElbow: number;
  // Leg joint angles relative to world down (0 = down, -PI/2 = forward)
  lHip: number;
  lKnee: number;
  rHip: number;
  rKnee: number;
  // Optional secondary weapon or smear trail
  showRifle?: boolean;
  rifleAngle?: number;
  smear?: {
    x: number;
    y: number;
    r: number;
    startAng: number;
    endAng: number;
    color: string;
    alpha: number;
    width?: number;
  };
  /** Optional hand pin visual target in local coords for vault/ledge feedback. */
  pinGlow?: { x: number; y: number };
  /** 0..1 squash/stretch & shield/parry flash. */
  blockShield?: number;
  parryFlash?: number;
  hitFlash?: number;
  scaleX?: number;
  scaleY?: number;
  bodyAlpha?: number;
}

const DEFAULT_STANDING: ArticulatedPose = {
  hipX: 0,
  hipY: -36,
  torsoAngle: 0.08,
  headAngle: 0.02,
  lShoulder: -0.5,
  lElbow: -1.1,
  rShoulder: -0.25,
  rElbow: -1.2,
  lHip: 0.14,
  lKnee: 0.18,
  rHip: -0.18,
  rKnee: 0.14,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function drawCapsuleLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w: number,
  fill: string,
  rim?: string
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1.2, w * 0.22);
    ctx.beginPath();
    ctx.moveTo(x1, y1 - w * 0.16);
    ctx.lineTo(x2, y2 - w * 0.16);
    ctx.stroke();
  }
}

/**
 * Renders the full dark-gritty shaded military figure in local coords
 * where (0, 0) is foot-ground center and +X is facing direction.
 */
export function drawArticulatedMilitaryFigure(
  ctx: CanvasRenderingContext2D,
  worldX: number,
  worldY: number,
  facing: 1 | -1,
  pose: ArticulatedPose,
  scale = 1,
  opts?: {
    weaponId?: WeaponId;
    rimColor?: string;
    isAlly?: boolean;
    scarfSway?: number;
  }
): void {
  const rim = opts?.rimColor ?? 'rgba(186, 210, 238, 0.35)';
  const uniformDark = opts?.isAlly ? '#283427' : '#181e28';
  const uniformMid = opts?.isAlly ? '#3a4a35' : '#26303d';
  const vestColor = opts?.isAlly ? '#303b2c' : '#11161e';
  const strapColor = '#0c1016';
  const skinColor = '#c39778';
  const skinShade = '#8d644b';
  const bootColor = '#0c0e13';

  ctx.save();
  ctx.translate(worldX, worldY);
  ctx.scale(facing * scale * (pose.scaleX ?? 1), scale * (pose.scaleY ?? 1));
  if (pose.bodyAlpha !== undefined) ctx.globalAlpha *= pose.bodyAlpha;

  // Dynamic motion smear arc (Hollow Knight / Shadow Fight punch/kick crescent)
  if (pose.smear && pose.smear.alpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = pose.smear.alpha;
    ctx.strokeStyle = pose.smear.color;
    ctx.lineWidth = pose.smear.width ?? 11;
    ctx.lineCap = 'round';
    ctx.shadowColor = pose.smear.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(pose.smear.x, pose.smear.y, pose.smear.r, pose.smear.startAng, pose.smear.endAng);
    ctx.stroke();

    // Crisp hot inner white edge
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(2, (pose.smear.width ?? 11) * 0.28);
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(pose.smear.x, pose.smear.y, pose.smear.r + 1.5, pose.smear.startAng + 0.08, pose.smear.endAng - 0.05);
    ctx.stroke();
    ctx.restore();
  }

  const hipX = pose.hipX;
  const hipY = pose.hipY;
  const torsoLen = 25;
  const shoulderX = hipX + Math.sin(pose.torsoAngle) * torsoLen;
  const shoulderY = hipY - Math.cos(pose.torsoAngle) * torsoLen;
  const upperLeg = 19;
  const lowerLeg = 18;
  const upperArm = 13.5;
  const lowerArm = 13;

  const drawLeg = (hipAng: number, kneeAng: number, shadeDark: boolean) => {
    const col = shadeDark ? '#121720' : uniformDark;
    const kx = hipX + Math.sin(hipAng) * upperLeg;
    const ky = hipY + Math.cos(hipAng) * upperLeg;
    const fx = kx + Math.sin(hipAng - kneeAng) * lowerLeg;
    const fy = ky + Math.cos(hipAng - kneeAng) * lowerLeg;

    // Thigh + tactical knee pad + shin
    drawCapsuleLimb(ctx, hipX, hipY, kx, ky, 9.5, col, shadeDark ? undefined : rim);
    drawCapsuleLimb(ctx, kx, ky, fx, fy, 7.8, col, shadeDark ? undefined : rim);

    // Knee pad
    ctx.fillStyle = '#0c1016';
    ctx.beginPath();
    ctx.arc(kx + 1.5, ky, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Combat boot
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-(hipAng - kneeAng) * 0.25);
    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(8.5, 0);
    ctx.lineTo(9, 4.5);
    ctx.lineTo(-4.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#252c36';
    ctx.fillRect(-3.5, 2.2, 11.5, 1.8);
    ctx.restore();
  };

  const drawArm = (shAng: number, elAng: number, shadeDark: boolean) => {
    const col = shadeDark ? '#141a24' : uniformMid;
    const ex = shoulderX + Math.sin(pose.torsoAngle - shAng) * upperArm;
    const ey = shoulderY + Math.cos(pose.torsoAngle - shAng) * upperArm;
    const hx = ex + Math.sin(pose.torsoAngle - shAng - elAng) * lowerArm;
    const hy = ey + Math.cos(pose.torsoAngle - shAng - elAng) * lowerArm;
    drawCapsuleLimb(ctx, shoulderX, shoulderY, ex, ey, 7.4, col, shadeDark ? undefined : rim);
    drawCapsuleLimb(ctx, ex, ey, hx, hy, 6.2, col, shadeDark ? undefined : rim);
    // Tactical glove / fist
    ctx.fillStyle = '#0e1218';
    ctx.beginPath();
    ctx.arc(hx, hy, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#364152';
    ctx.beginPath();
    ctx.arc(hx + 1, hy - 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    return { ex, ey, hx, hy };
  };

  // Back leg & back arm
  drawLeg(pose.rHip, pose.rKnee, true);
  drawArm(pose.rShoulder, pose.rElbow, true);

  // Secondary tactical sling / scarf tail swaying with motion
  const sway = opts?.scarfSway ?? 0;
  ctx.strokeStyle = opts?.isAlly ? '#4d5d46' : '#331e21';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 3, shoulderY + 3);
  ctx.quadraticCurveTo(
    shoulderX - 11 + sway * 0.45,
    shoulderY + 10 + Math.abs(sway) * 0.12,
    shoulderX - 16 + sway,
    shoulderY + 19
  );
  ctx.stroke();

  // Tactical pack on back
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoAngle);
  ctx.fillStyle = '#121821';
  ctx.strokeStyle = '#090d12';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-13.5, -24, 7.5, 19);
  ctx.strokeRect(-13.5, -24, 7.5, 19);
  // Pouch accent
  ctx.fillStyle = '#253040';
  ctx.fillRect(-13, -13, 6.5, 5.5);

  // Torso & armored plate carrier
  ctx.fillStyle = uniformMid;
  ctx.beginPath();
  ctx.moveTo(-7.5, 1);
  ctx.lineTo(7.5, 1);
  ctx.lineTo(9.2, -26);
  ctx.lineTo(-9, -26);
  ctx.closePath();
  ctx.fill();

  // Bulletproof vest
  ctx.fillStyle = vestColor;
  ctx.fillRect(-8.2, -23.5, 16.4, 18.5);
  // MOLLE ribs
  ctx.strokeStyle = '#2e3a4c';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6.5, -18);
  ctx.lineTo(6.5, -18);
  ctx.moveTo(-6.5, -13.5);
  ctx.lineTo(6.5, -13.5);
  ctx.moveTo(-6.5, -9);
  ctx.lineTo(6.5, -9);
  ctx.stroke();
  // Tactical belt + holster buckle
  ctx.fillStyle = strapColor;
  ctx.fillRect(-8.5, -3.5, 17, 4.5);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-1, -3, 4, 3.2);
  // Rim light along back shoulder/chest
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8.5, -24.5);
  ctx.lineTo(7.2, -4);
  ctx.stroke();

  // Neck & Head (Seyron: athletic, short dark military haircut, beard/stubble)
  ctx.fillStyle = skinShade;
  ctx.fillRect(-3.2, -30, 6.4, 5.5);

  ctx.save();
  ctx.translate(0.5, -30);
  ctx.rotate(pose.headAngle);
  // Skull & jaw
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.moveTo(-5.5, -11);
  ctx.lineTo(5.8, -10.5);
  ctx.lineTo(6.5, -3);
  ctx.lineTo(4.2, 1.5);
  ctx.lineTo(-4.8, 1.2);
  ctx.closePath();
  ctx.fill();
  // Beard / stubble shadow along jaw
  ctx.fillStyle = 'rgba(20, 22, 26, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-4.8, -2.5);
  ctx.lineTo(6.2, -2.5);
  ctx.lineTo(4.2, 1.6);
  ctx.lineTo(-4.8, 1.2);
  ctx.closePath();
  ctx.fill();
  // Short military haircut
  ctx.fillStyle = '#14171d';
  ctx.beginPath();
  ctx.moveTo(-6.2, -6.5);
  ctx.lineTo(-5.8, -12.6);
  ctx.lineTo(2.8, -13.6);
  ctx.lineTo(6.4, -10.2);
  ctx.lineTo(5.4, -8.2);
  ctx.lineTo(-1.2, -8.6);
  ctx.lineTo(-4.8, -5.2);
  ctx.closePath();
  ctx.fill();
  // Brow & intense eye glint
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(1.2, -6.8, 3.8, 1.4);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(3, -5.3, 1.6, 1.1);
  // Rim highlight on forehead/nose
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(5.4, -10.4);
  ctx.lineTo(6.4, -3.5);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Optional slung rifle during parkour/vault/slide
  if (pose.showRifle) {
    ctx.save();
    ctx.translate(shoulderX - 2, shoulderY + 6);
    ctx.rotate(pose.rifleAngle ?? 0.72);
    ctx.fillStyle = '#0e131a';
    ctx.fillRect(-16, -2.5, 36, 5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(4, -1.6, 16, 2.2);
    ctx.fillRect(-4, 2, 4, 7); // magazine
    ctx.restore();
  }

  // Front leg & front arm
  drawLeg(pose.lHip, pose.lKnee, false);
  drawArm(pose.lShoulder, pose.lElbow, false);

  // Hand-contact highlight ring on parkour vaults / ledge grabs
  if (pose.pinGlow) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(pose.pinGlow.x, pose.pinGlow.y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Defensive guard barrier sheen
  if (pose.blockShield && pose.blockShield > 0.05) {
    ctx.save();
    ctx.globalAlpha = pose.blockShield;
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -40, 26, -0.95, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // Perfect-timing parry flash burst
  if (pose.parryFlash && pose.parryFlash > 0.05) {
    ctx.save();
    ctx.globalAlpha = pose.parryFlash;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(14, -42, 22 + (1 - pose.parryFlash) * 28, -1.2, 1.2);
    ctx.stroke();
    ctx.restore();
  }

  // Hit flash overlay
  if (pose.hitFlash && pose.hitFlash > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255, 255, 255, ${pose.hitFlash * 0.72})`;
    ctx.fillRect(-50, -90, 100, 110);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Computes continuous multi-phase poses for Vector-inspired parkour moves.
 * progress ∈ [0..1]
 */
export function getParkourPose(kind: ParkourKind, progress: number, time: number): ArticulatedPose {
  const p = Math.max(0, Math.min(1, progress));
  const e = easeInOut(p);

  switch (kind) {
    case 'vault_low': {
      // One-hand speed vault: approach -> plant front hand -> whip legs horizontally -> land stride
      const kick = Math.sin(p * Math.PI);
      return {
        hipX: lerp(-4, 6, e),
        hipY: lerp(-34, -36, p) - kick * 10,
        torsoAngle: lerp(0.42, 1.25, kick) * (p < 0.75 ? 1 : 0.45),
        headAngle: -0.25 * kick,
        lShoulder: lerp(-1.1, -0.35, kick), // planted speed-vault hand
        lElbow: lerp(-0.6, -0.15, kick),
        rShoulder: lerp(0.3, 1.15, kick), // trailing balance arm
        rElbow: -0.45,
        lHip: lerp(-0.75, 1.18, kick), // swept legs parallel over crate
        lKnee: lerp(0.45, 0.92, kick),
        rHip: lerp(0.65, 1.38, kick),
        rKnee: lerp(0.35, 0.72, kick),
        showRifle: true,
        rifleAngle: 0.92,
        pinGlow: p > 0.16 && p < 0.72 ? { x: 10, y: -6 } : undefined,
        smear:
          p > 0.2 && p < 0.72
            ? {
                x: 0,
                y: -28,
                r: 28,
                startAng: Math.PI * 0.65,
                endAng: Math.PI * 1.4,
                color: 'rgba(203,213,225,0.55)',
                alpha: kick * 0.42,
                width: 6,
              }
            : undefined,
      };
    }

    case 'vault_med': {
      // Two-hand kong / step-over vault: hands plant on top -> tuck knees between arms -> land crouch
      const peak = Math.sin(p * Math.PI);
      return {
        hipX: 0,
        hipY: -28 - peak * 18,
        torsoAngle: lerp(0.28, 1.42, peak),
        headAngle: -0.42 * peak,
        lShoulder: -1.35 * peak - 0.35,
        lElbow: -0.28,
        rShoulder: -1.28 * peak - 0.3,
        rElbow: -0.28,
        lHip: -1.45 * peak,
        lKnee: 1.55 * peak + 0.2,
        rHip: -1.32 * peak,
        rKnee: 1.45 * peak + 0.25,
        showRifle: true,
        rifleAngle: 1.05,
        pinGlow: p > 0.15 && p < 0.72 ? { x: 13, y: -4 } : undefined,
      };
    }

    case 'ledge_hang': {
      // Hanging idle grip with breathing sway
      const sway = Math.sin(time * 2.6) * 0.06;
      return {
        hipX: -4,
        hipY: -24,
        torsoAngle: 0.08 + sway,
        headAngle: -0.35,
        lShoulder: -2.92,
        lElbow: -0.18,
        rShoulder: -2.85,
        rElbow: -0.24,
        lHip: 0.12 + sway,
        lKnee: 0.36,
        rHip: -0.16 + sway,
        rKnee: 0.48,
        showRifle: true,
        rifleAngle: 1.15,
        pinGlow: { x: 1, y: -74 },
      };
    }

    case 'ledge_pullup': {
      // Pull chin over edge -> drive knee up onto ledge -> rise to athletic crouch/stand
      const lift = easeOut(p);
      return {
        hipX: lerp(-4, 4, lift),
        hipY: lerp(-22, -36, lift),
        torsoAngle: lerp(0.18, 0.72, Math.sin(p * Math.PI)),
        headAngle: lerp(-0.35, 0.12, lift),
        lShoulder: lerp(-2.85, -0.75, lift),
        lElbow: lerp(-0.2, -1.25, Math.sin(p * Math.PI)),
        rShoulder: lerp(-2.75, -0.65, lift),
        rElbow: lerp(-0.2, -1.15, Math.sin(p * Math.PI)),
        lHip: lerp(0.25, -1.25, Math.sin(p * Math.PI)),
        lKnee: lerp(0.42, 1.4, Math.sin(p * Math.PI)),
        rHip: lerp(-0.18, 0.28, lift),
        rKnee: lerp(0.5, 0.35, lift),
        showRifle: true,
        rifleAngle: 1.0,
      };
    }

    case 'slide': {
      // Low tactical baseball / Vector slide with front leg extended & sparks off trailing boot
      const enter = Math.min(1, p * 4);
      const exit = p > 0.78 ? (1 - p) / 0.22 : 1;
      const amt = enter * exit;
      return {
        hipX: -6 * amt,
        hipY: lerp(-34, -14, amt),
        torsoAngle: lerp(0.15, -0.82, amt),
        headAngle: 0.46 * amt,
        lShoulder: 0.75 * amt,
        lElbow: -0.35,
        rShoulder: -0.95 * amt,
        rElbow: -0.45,
        lHip: -1.48 * amt,
        lKnee: 0.18,
        rHip: -0.95 * amt,
        rKnee: 1.55 * amt,
        showRifle: true,
        rifleAngle: -0.2,
        smear: {
          x: -22,
          y: -4,
          r: 16,
          startAng: 0.1,
          endAng: 0.72,
          color: 'rgba(203,213,225,0.4)',
          alpha: amt * 0.45,
          width: 4,
        },
      };
    }

    case 'roll': {
      // Forward parkour drop roll — continuous tuck somersault preserving landing momentum
      const ang = p * Math.PI * 2;
      const cos = Math.cos(ang);
      return {
        hipX: Math.sin(ang) * 4,
        hipY: -22 - Math.sin(p * Math.PI) * 6,
        torsoAngle: ang + 0.55,
        headAngle: 0.38,
        lShoulder: -1.2,
        lElbow: -1.4,
        rShoulder: -1.1,
        rElbow: -1.45,
        lHip: -1.45,
        lKnee: 1.65,
        rHip: -1.35,
        rKnee: 1.55,
        showRifle: true,
        rifleAngle: ang + 1.1,
        smear: {
          x: 0,
          y: -22,
          r: 22,
          startAng: ang - 1.2,
          endAng: ang + 0.2,
          color: 'rgba(226,232,240,0.52)',
          alpha: 0.36 * (1 - Math.abs(cos) * 0.2),
          width: 6,
        },
      };
    }

    case 'prone': {
      const breathe = Math.sin(time * 2.2) * 0.03;
      return {
        hipX: -12,
        hipY: -9,
        torsoAngle: 1.46 + breathe,
        headAngle: -1.28,
        lShoulder: -1.25,
        lElbow: -1.15,
        rShoulder: -0.95,
        rElbow: -1.3,
        lHip: 1.55,
        lKnee: 0.14,
        rHip: 1.48,
        rKnee: 0.22,
        showRifle: true,
        rifleAngle: 0.04,
      };
    }
  }
}

/**
 * Computes Street Fighter / Shadow Fight inspired multi-phase combat poses
 * (Anticipation → Active Execution + Smear → Recovery).
 */
export function getFighterPose(
  state: FighterMoveState,
  progress: number,
  time: number,
  facingSpeed = 0
): ArticulatedPose {
  const p = Math.max(0, Math.min(1, progress));
  const hitPeak = Math.sin(p * Math.PI);

  switch (state) {
    case 'idle': {
      const b = Math.sin(time * 3.8);
      return {
        hipX: 0,
        hipY: -35 + b * 1.4,
        torsoAngle: 0.14 + b * 0.02,
        headAngle: -0.08,
        lShoulder: -0.95 + b * 0.05,
        lElbow: -1.75,
        rShoulder: -0.62 - b * 0.04,
        rElbow: -1.65,
        lHip: -0.34,
        lKnee: 0.28,
        rHip: 0.32,
        rKnee: 0.22,
      };
    }

    case 'move': {
      const stride = Math.sin(time * 12) * Math.min(1, Math.abs(facingSpeed) + 0.55);
      return {
        hipX: 0,
        hipY: -34 + Math.abs(stride) * 2.5,
        torsoAngle: 0.24,
        headAngle: -0.14,
        lShoulder: -1.05 + stride * 0.28,
        lElbow: -1.55,
        rShoulder: -0.55 - stride * 0.28,
        rElbow: -1.55,
        lHip: -0.35 + stride * 0.52,
        lKnee: Math.max(0.15, stride * 0.6 + 0.25),
        rHip: 0.35 - stride * 0.52,
        rKnee: Math.max(0.15, -stride * 0.6 + 0.25),
      };
    }

    case 'jab':
    case 'light': {
      // Fast snap anticipation -> explosive extension -> recoil
      const ext = p < 0.22 ? lerp(0, -0.3, p / 0.22) : p < 0.52 ? easeOut((p - 0.22) / 0.3) : lerp(1, 0, (p - 0.52) / 0.48);
      return {
        hipX: ext * 5,
        hipY: -34,
        torsoAngle: 0.14 + ext * 0.34,
        headAngle: -0.12 - ext * 0.12,
        lShoulder: lerp(-0.95, -1.58, ext),
        lElbow: lerp(-1.75, -0.05, ext),
        rShoulder: -0.35 + ext * 0.42,
        rElbow: -1.75,
        lHip: -0.45 - ext * 0.2,
        lKnee: 0.32,
        rHip: 0.42 + ext * 0.14,
        rKnee: 0.22,
        smear:
          p > 0.2 && p < 0.62
            ? {
                x: 20,
                y: -52,
                r: 22,
                startAng: -0.45,
                endAng: 0.28,
                color: '#f8fafc',
                alpha: Math.max(0, 1 - Math.abs(p - 0.38) * 4.2) * 0.78,
                width: 8,
              }
            : undefined,
      };
    }

    case 'cross': {
      // Rear-hand straight power cross with hip rotation
      const ext = p < 0.26 ? -0.38 * (p / 0.26) : p < 0.58 ? easeOut((p - 0.26) / 0.32) : lerp(1, 0, (p - 0.58) / 0.42);
      return {
        hipX: ext * 8,
        hipY: -33,
        torsoAngle: 0.16 + ext * 0.46,
        headAngle: -0.22,
        lShoulder: -0.25 + ext * 0.65,
        lElbow: -1.8,
        rShoulder: lerp(-0.62, -1.56, ext),
        rElbow: lerp(-1.65, -0.02, ext),
        lHip: -0.58,
        lKnee: 0.42,
        rHip: 0.52,
        rKnee: 0.14,
        smear:
          p > 0.25 && p < 0.66
            ? {
                x: 24,
                y: -52,
                r: 28,
                startAng: -0.38,
                endAng: 0.32,
                color: '#fbbf24',
                alpha: Math.max(0, 1 - Math.abs(p - 0.44) * 3.8) * 0.88,
                width: 11,
              }
            : undefined,
      };
    }

    case 'hook':
    case 'heavy': {
      // Wide windup arc -> devastating crimson/amber hook slash
      const ext = p < 0.32 ? -0.55 * (p / 0.32) : p < 0.62 ? easeOut((p - 0.32) / 0.3) : lerp(1, 0, (p - 0.62) / 0.38);
      return {
        hipX: ext * 9,
        hipY: -32,
        torsoAngle: 0.18 + ext * 0.54,
        headAngle: -0.18,
        lShoulder: lerp(-0.85, -1.65, ext),
        lElbow: lerp(-1.4, -0.82, ext),
        rShoulder: -0.1 + ext * 0.52,
        rElbow: -1.7,
        lHip: -0.62,
        lKnee: 0.48,
        rHip: 0.56,
        rKnee: 0.2,
        smear:
          p > 0.28 && p < 0.7
            ? {
                x: 16,
                y: -54,
                r: 36,
                startAng: -1.05,
                endAng: 0.48,
                color: '#ef4444',
                alpha: Math.max(0, 1 - Math.abs(p - 0.48) * 3.4) * 0.92,
                width: 14,
              }
            : undefined,
      };
    }

    case 'uppercut':
    case 'finisher': {
      // Deep drop anticipation -> skyrocketing uppercut rising smear crescent!
      const rise = p < 0.28 ? -p / 0.28 : p < 0.65 ? easeOut((p - 0.28) / 0.37) : lerp(1, 0.2, (p - 0.65) / 0.35);
      return {
        hipX: rise * 6,
        hipY: rise < 0 ? -24 : -34 - rise * 14,
        torsoAngle: rise < 0 ? 0.48 : -0.22 * rise,
        headAngle: -0.25,
        lShoulder: rise < 0 ? 0.35 : lerp(-0.35, -2.65, rise),
        lElbow: rise < 0 ? -1.4 : lerp(-1.3, -0.22, rise),
        rShoulder: 0.4,
        rElbow: -1.5,
        lHip: -0.45,
        lKnee: rise < 0 ? 0.95 : 0.22,
        rHip: 0.4,
        rKnee: rise < 0 ? 0.8 : 0.16,
        smear:
          p > 0.26 && p < 0.76
            ? {
                x: 18,
                y: -56,
                r: 42,
                startAng: 0.75,
                endAng: -1.45,
                color: state === 'finisher' ? '#f97316' : '#ef4444',
                alpha: Math.max(0, 1 - Math.abs(p - 0.48) * 3.2) * 0.96,
                width: state === 'finisher' ? 18 : 13,
              }
            : undefined,
      };
    }

    case 'kick':
    case 'front_kick': {
      // Chamber knee -> explosive straight snap kick -> settle
      const k = p < 0.28 ? p / 0.28 : p < 0.58 ? 1 : lerp(1, 0, (p - 0.58) / 0.42);
      return {
        hipX: -k * 3,
        hipY: -36,
        torsoAngle: -0.28 * k,
        headAngle: 0.2 * k,
        lShoulder: -0.45,
        lElbow: -1.5,
        rShoulder: 0.65 * k,
        rElbow: -1.2,
        lHip: lerp(-0.25, -1.68, k),
        lKnee: p < 0.25 ? 1.55 : lerp(1.55, 0.05, Math.min(1, (p - 0.25) / 0.18)),
        rHip: 0.16,
        rKnee: 0.1,
        smear:
          p > 0.24 && p < 0.66
            ? {
                x: 22,
                y: -36,
                r: 34,
                startAng: -0.58,
                endAng: 0.35,
                color: '#f59e0b',
                alpha: Math.max(0, 1 - Math.abs(p - 0.44) * 3.8) * 0.85,
                width: 11,
              }
            : undefined,
      };
    }

    case 'side_kick': {
      const k = p < 0.3 ? p / 0.3 : p < 0.62 ? 1 : lerp(1, 0, (p - 0.62) / 0.38);
      return {
        hipX: -k * 5,
        hipY: -35,
        torsoAngle: -0.52 * k,
        headAngle: 0.35 * k,
        lShoulder: -0.8,
        lElbow: -1.3,
        rShoulder: 0.85 * k,
        rElbow: -0.9,
        lHip: lerp(-0.2, -1.85, k),
        lKnee: p < 0.26 ? 1.45 : 0.04,
        rHip: 0.25,
        rKnee: 0.18,
        smear:
          p > 0.26 && p < 0.68
            ? {
                x: 26,
                y: -44,
                r: 40,
                startAng: -0.35,
                endAng: 0.32,
                color: '#ef4444',
                alpha: Math.max(0, 1 - Math.abs(p - 0.46) * 3.6) * 0.9,
                width: 13,
              }
            : undefined,
      };
    }

    case 'jump_kick': {
      return {
        hipX: 4,
        hipY: -40,
        torsoAngle: -0.45,
        headAngle: 0.28,
        lShoulder: -0.4,
        lElbow: -1.2,
        rShoulder: 0.95,
        rElbow: -0.8,
        lHip: -1.78,
        lKnee: 0.08,
        rHip: 0.45,
        rKnee: 1.55,
        smear: {
          x: 20,
          y: -36,
          r: 36,
          startAng: -0.65,
          endAng: 0.42,
          color: '#fb923c',
          alpha: 0.78 * hitPeak,
          width: 12,
        },
      };
    }

    case 'block': {
      return {
        hipX: -2,
        hipY: -33,
        torsoAngle: -0.06,
        headAngle: 0.14,
        lShoulder: -1.35,
        lElbow: -1.95,
        rShoulder: -1.22,
        rElbow: -1.85,
        lHip: -0.42,
        lKnee: 0.36,
        rHip: 0.36,
        rKnee: 0.28,
        blockShield: 0.52,
      };
    }

    case 'parry': {
      // Crisp outward deflection + glowing gold shock arc
      return {
        hipX: 3,
        hipY: -35,
        torsoAngle: 0.22,
        headAngle: -0.1,
        lShoulder: -1.72,
        lElbow: -0.55,
        rShoulder: -0.3,
        rElbow: -1.45,
        lHip: -0.5,
        lKnee: 0.3,
        rHip: 0.42,
        rKnee: 0.18,
        parryFlash: 1 - p * 0.75,
      };
    }

    case 'dodge': {
      // Low slip/lean back with ghosted motion blur feel
      return {
        hipX: -12 * hitPeak,
        hipY: -29 + 4 * hitPeak,
        torsoAngle: -0.58 * hitPeak,
        headAngle: 0.38 * hitPeak,
        lShoulder: -0.35,
        lElbow: -1.2,
        rShoulder: 0.4,
        rElbow: -1.1,
        lHip: -0.68,
        lKnee: 0.65,
        rHip: 0.42,
        rKnee: 0.55,
        bodyAlpha: 0.78,
      };
    }

    case 'counter': {
      // Spinning elbow / counter strike
      const c = easeOut(Math.min(1, p * 1.4));
      return {
        hipX: 8 * c,
        hipY: -34,
        torsoAngle: 0.44 * c,
        headAngle: -0.18,
        lShoulder: -1.85 * c,
        lElbow: -1.15,
        rShoulder: -0.95,
        rElbow: -1.65,
        lHip: -0.62,
        lKnee: 0.38,
        rHip: 0.5,
        rKnee: 0.16,
        parryFlash: Math.max(0, 0.9 - p * 1.8),
        smear: {
          x: 16,
          y: -52,
          r: 38,
          startAng: -1.2,
          endAng: 0.45,
          color: '#fde047',
          alpha: Math.max(0, 1 - p * 1.25) * 0.95,
          width: 15,
        },
      };
    }

    case 'break': {
      // Two-hand heavy shoulder-ram / guard breaker
      const b = p < 0.35 ? -0.45 * (p / 0.35) : easeOut((p - 0.35) / 0.4);
      return {
        hipX: b * 12,
        hipY: -32,
        torsoAngle: 0.25 + b * 0.48,
        headAngle: -0.22,
        lShoulder: lerp(-0.5, -1.68, b),
        lElbow: lerp(-1.5, -0.12, b),
        rShoulder: lerp(-0.4, -1.52, b),
        rElbow: lerp(-1.4, -0.18, b),
        lHip: -0.72,
        lKnee: 0.46,
        rHip: 0.65,
        rKnee: 0.12,
        smear:
          p > 0.3 && p < 0.8
            ? {
                x: 24,
                y: -46,
                r: 42,
                startAng: -0.9,
                endAng: 0.65,
                color: '#f59e0b',
                alpha: Math.max(0, 1 - Math.abs(p - 0.52) * 3.1) * 0.94,
                width: 17,
              }
            : undefined,
      };
    }

    case 'hurt':
    case 'stagger': {
      const snap = state === 'stagger' ? 0.62 : 0.44;
      return {
        hipX: -6 * hitPeak,
        hipY: -34,
        torsoAngle: -snap * hitPeak - 0.12,
        headAngle: -0.35 * hitPeak,
        lShoulder: 0.35,
        lElbow: -0.65,
        rShoulder: 0.62,
        rElbow: -0.5,
        lHip: -0.25,
        lKnee: 0.42,
        rHip: 0.35,
        rKnee: 0.3,
        hitFlash: Math.max(0, 1 - p * 3),
      };
    }

    case 'knockdown': {
      const d = easeOut(Math.min(1, p * 1.5));
      return {
        hipX: -12 * d,
        hipY: lerp(-34, -8, d),
        torsoAngle: lerp(-0.35, -1.52, d),
        headAngle: 0.25,
        lShoulder: 0.4,
        lElbow: -0.35,
        rShoulder: -0.3,
        rElbow: -0.45,
        lHip: 1.4 * d,
        lKnee: 0.3,
        rHip: 1.1 * d,
        rKnee: 0.5,
      };
    }

    case 'recovery': {
      const r = easeOut(p);
      return {
        hipX: lerp(-8, 0, r),
        hipY: lerp(-12, -35, r),
        torsoAngle: lerp(-0.95, 0.12, r),
        headAngle: lerp(0.35, -0.05, r),
        lShoulder: lerp(0.3, -0.95, r),
        lElbow: lerp(-0.4, -1.75, r),
        rShoulder: lerp(-0.2, -0.62, r),
        rElbow: -1.6,
        lHip: lerp(0.95, -0.34, r),
        lKnee: lerp(1.1, 0.28, r),
        rHip: lerp(0.55, 0.32, r),
        rKnee: lerp(0.9, 0.22, r),
      };
    }
  }
}

/** Expressive non-combat cinematic character gesture poses (weapon check, flinch, look back, kneel search). */
export function getCinematicPose(
  kind: 'weapon_check' | 'flinch' | 'look_back' | 'kneel_search' | 'reach_door' | 'kneel' | 'salute',
  time: number
): ArticulatedPose {
  const b = Math.sin(time * 2.4);
  if (kind === 'kneel') {
    return {
      hipX: 0,
      hipY: -22 + b * 0.8,
      torsoAngle: 0.24,
      headAngle: 0.14,
      lShoulder: -0.95,
      lElbow: -0.6,
      rShoulder: -0.78,
      rElbow: -0.72,
      lHip: -1.18,
      lKnee: 1.52,
      rHip: 0.42,
      rKnee: 1.38,
      showRifle: false,
      rifleAngle: 0,
    };
  }
  if (kind === 'salute') {
    return {
      ...DEFAULT_STANDING,
      hipY: -36 + b * 0.5,
      torsoAngle: -0.02,
      headAngle: 0,
      lShoulder: 0.18,
      lElbow: 0.15,
      rShoulder: -1.65,
      rElbow: -2.05,
      showRifle: false,
      rifleAngle: 0,
    };
  }
  if (kind === 'weapon_check') {
    return {
      ...DEFAULT_STANDING,
      hipY: -35 + b * 1,
      torsoAngle: 0.16,
      headAngle: 0.28,
      lShoulder: -0.82,
      lElbow: -1.45,
      rShoulder: -0.58,
      rElbow: -1.68 + Math.sin(time * 4) * 0.18,
      showRifle: true,
      rifleAngle: 0.18,
    };
  }
  if (kind === 'flinch') {
    return {
      ...DEFAULT_STANDING,
      hipY: -28,
      torsoAngle: -0.32,
      headAngle: -0.25,
      lShoulder: -1.75,
      lElbow: -1.55,
      rShoulder: -1.62,
      rElbow: -1.62,
      lHip: -0.42,
      lKnee: 0.72,
      rHip: 0.45,
      rKnee: 0.6,
      showRifle: true,
      rifleAngle: 0.72,
    };
  }
  if (kind === 'kneel_search') {
    return {
      hipX: 0,
      hipY: -22,
      torsoAngle: 0.48 + b * 0.03,
      headAngle: 0.35,
      lShoulder: -0.85,
      lElbow: -0.45 + Math.sin(time * 4.5) * 0.15,
      rShoulder: -0.62,
      rElbow: -0.65,
      lHip: -1.25,
      lKnee: 1.55,
      rHip: 0.38,
      rKnee: 1.38,
      showRifle: true,
      rifleAngle: 0.92,
    };
  }
  if (kind === 'reach_door') {
    return {
      ...DEFAULT_STANDING,
      torsoAngle: 0.22,
      lShoulder: -1.48,
      lElbow: -0.18,
      showRifle: true,
      rifleAngle: 0.68,
    };
  }
  // look_back
  return {
    ...DEFAULT_STANDING,
    torsoAngle: -0.08,
    headAngle: -0.62,
    showRifle: true,
    rifleAngle: 0.55,
  };
}
