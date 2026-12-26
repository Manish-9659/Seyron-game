import {
  DestructibleProp,
  HangingCable,
  MissionId,
  Particle,
  SparkPanel,
  WorldLightFlash,
} from './types';

export interface EnvDustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface EnvFxState {
  cables: HangingCable[];
  panels: SparkPanel[];
  props: DestructibleProp[];
  dust: EnvDustMote[];
  flashes: WorldLightFlash[];
}

export function createEmptyEnvFx(): EnvFxState {
  return {
    cables: [],
    panels: [],
    props: [],
    dust: [],
    flashes: [],
  };
}

/**
 * Generates atmospheric environmental details (swaying ceiling cables,
 * sparking electrical junction boxes, destructible small crates/bulbs/jars,
 * and drifting dust motes) tailored to each mission layout.
 */
export function buildEnvFxForMission(
  missionId: MissionId,
  worldW: number,
  worldH: number,
  groundY: number,
  buildings: Array<{ x: number; y: number; w: number; h: number }>,
  platforms: Array<{ x: number; y: number; w: number; h: number; floor?: number }>
): EnvFxState {
  const cables: HangingCable[] = [];
  const panels: SparkPanel[] = [];
  const props: DestructibleProp[] = [];
  const dust: EnvDustMote[] = [];

  // Deterministic pseudo-random helper so layouts feel handcrafted and repeatable
  let seed = missionId * 1337 + 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Hanging cables along ceiling spans of buildings & platforms
  for (const b of buildings) {
    const count = Math.max(2, Math.floor(b.w / 240));
    for (let i = 0; i < count; i++) {
      const cx = b.x + 70 + rand() * Math.max(40, b.w - 140);
      cables.push({
        x: cx,
        y: b.y + 8,
        length: 44 + rand() * 58,
        angle: (rand() - 0.5) * 0.14,
        angVel: 0,
        segments: 5,
        broken: rand() > 0.55,
      });
    }
    // Electrical junction panels mounted inside buildings
    const pCount = Math.max(1, Math.floor(b.w / 420));
    for (let i = 0; i < pCount; i++) {
      panels.push({
        x: b.x + 120 + i * 380 + rand() * 80,
        y: groundY - 125 - Math.floor(rand() * 2) * 145,
        timer: 0,
        cooldown: 1.5 + rand() * 3.8,
        active: false,
        flicker: 0,
      });
    }
  }

  // Hanging cables under multi-floor platforms inside cutaway buildings
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.w < 160) continue;
    if (i % 2 === 0) {
      cables.push({
        x: p.x + 48 + rand() * Math.max(24, p.w - 96),
        y: p.y + p.h,
        length: 30 + rand() * 38,
        angle: (rand() - 0.5) * 0.1,
        angVel: 0,
        segments: 4,
        broken: true,
      });
    }
    // Hanging flood bulbs beneath interior slabs
    if (p.w >= 200) {
      const bx = p.x + p.w * (0.28 + rand() * 0.44);
      props.push({
        id: `bulb_${missionId}_${i}`,
        x: bx - 8,
        y: p.y + p.h,
        w: 16,
        h: 22,
        kind: 'flood_bulb',
        hp: 10,
        destroyed: false,
        floorY: p.y + p.h,
      });
    }
    // Small destructible wooden crates / lab glass jars seated on floors
    if (rand() > 0.35 && p.w >= 180) {
      const kind = missionId === 5 && rand() > 0.4 ? 'glass_jar' : 'small_crate';
      const w = kind === 'glass_jar' ? 14 : 26;
      const h = kind === 'glass_jar' ? 22 : 20;
      props.push({
        id: `prop_${missionId}_${i}`,
        x: p.x + 35 + rand() * Math.max(20, p.w - 70),
        y: p.y - h,
        w,
        h,
        kind,
        hp: kind === 'glass_jar' ? 8 : 22,
        destroyed: false,
        floorY: p.y,
      });
    }
  }

  // Scattered ground-level small crates
  for (let gx = 240; gx < worldW - 220; gx += 320) {
    if (rand() > 0.45) {
      const w = 28;
      const h = 22;
      props.push({
        id: `gprop_${missionId}_${gx}`,
        x: gx + rand() * 80,
        y: groundY - h,
        w,
        h,
        kind: 'small_crate',
        hp: 24,
        destroyed: false,
        floorY: groundY,
      });
    }
  }

  // Floating atmospheric dust / ash motes across viewport world
  const dustCount = Math.min(90, Math.floor(worldW / 42));
  for (let i = 0; i < dustCount; i++) {
    dust.push({
      x: rand() * worldW,
      y: Math.max(40, groundY - rand() * Math.min(540, worldH)),
      vx: (missionId === 1 || missionId === 6 ? 12 : 6) + (rand() - 0.5) * 14,
      vy: (missionId === 1 ? -8 : 4) + (rand() - 0.5) * 10,
      size: 1.2 + rand() * 2.2,
      alpha: 0.14 + rand() * 0.28,
      phase: rand() * Math.PI * 2,
    });
  }

  return { cables, panels, props, dust, flashes: [] };
}

/** Pushes nearby cables & adds a dynamic world-space light flash on explosions or heavy gunfire. */
export function emitEnvBlastImpulse(
  env: EnvFxState,
  x: number,
  y: number,
  radius: number,
  color = 'rgba(255, 168, 72, 1)',
  intensity = 1
): void {
  env.flashes.push({
    x,
    y,
    radius,
    color,
    alpha: Math.min(0.65, 0.48 * intensity),
    life: 0.26 + 0.12 * intensity,
    maxLife: 0.26 + 0.12 * intensity,
  });

  // Swing cables based on blast proximity & direction
  for (const c of env.cables) {
    const dx = c.x - x;
    const dy = c.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius * 1.9) {
      const falloff = 1 - dist / (radius * 1.9);
      const dir = dx >= 0 ? 1 : -1;
      c.angVel += dir * falloff * (3.8 + 2.8 * intensity);
    }
  }
}

export function updateEnvFx(
  env: EnvFxState,
  dt: number,
  time: number,
  worldW: number,
  groundY: number,
  particles: Particle[]
): void {
  // Cable pendulum physics + gentle ambient draft
  for (let i = 0; i < env.cables.length; i++) {
    const c = env.cables[i];
    const wind = Math.sin(time * 0.9 + i * 1.7) * 0.14;
    const gravityPull = -11.5 * Math.sin(c.angle);
    c.angVel += (gravityPull + wind) * dt;
    c.angVel *= Math.pow(0.28, dt);
    c.angle += c.angVel * dt;
    if (Math.abs(c.angle) > 1.15) {
      c.angle = Math.sign(c.angle) * 1.15;
      c.angVel *= -0.4;
    }
  }

  // Electrical junction panels sparking on intervals
  for (const p of env.panels) {
    p.cooldown -= dt;
    if (p.active) {
      p.timer -= dt;
      p.flicker = Math.random();
      if (Math.random() < dt * 16) {
        particles.push({
          x: p.x + (Math.random() - 0.5) * 10,
          y: p.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 210,
          vy: -40 - Math.random() * 140,
          size: 1.8 + Math.random() * 2,
          color: Math.random() > 0.3 ? '#93c5fd' : '#fef08a',
          alpha: 1,
          life: 0.25 + Math.random() * 0.22,
          maxLife: 0.45,
          gravity: 540,
          kind: 'spark_metal',
        });
      }
      if (p.timer <= 0) {
        p.active = false;
        p.cooldown = 2.6 + Math.random() * 4.5;
      }
    } else if (p.cooldown <= 0) {
      p.active = true;
      p.timer = 0.28 + Math.random() * 0.36;
    }
  }

  // Floating atmospheric dust / ember motes
  for (const m of env.dust) {
    m.x += (m.vx + Math.sin(time * 0.6 + m.phase) * 9) * dt;
    m.y += (m.vy + Math.cos(time * 0.5 + m.phase) * 6) * dt;
    if (m.x > worldW + 20) m.x = -20;
    if (m.x < -20) m.x = worldW + 20;
    if (m.y > groundY + 12) m.y = Math.max(40, groundY - 460);
    if (m.y < 20) m.y = groundY - 40;
  }

  // Dynamic explosion / muzzle light flashes
  for (let i = env.flashes.length - 1; i >= 0; i--) {
    const f = env.flashes[i];
    f.life -= dt;
    if (f.life <= 0) {
      env.flashes.splice(i, 1);
    }
  }
}

export function drawEnvFxBack(
  ctx: CanvasRenderingContext2D,
  env: EnvFxState,
  camX: number,
  viewW: number,
  time: number,
  missionId: MissionId
): void {
  // Electrical junction panels mounted on interior walls
  for (const p of env.panels) {
    if (p.x < camX - 120 || p.x > camX + viewW + 120) continue;
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.fillRect(p.x - 11, p.y - 16, 22, 32);
    ctx.strokeRect(p.x - 11, p.y - 16, 22, 32);
    // Indicator LED
    ctx.fillStyle = p.active ? '#60a5fa' : '#ef4444';
    ctx.fillRect(p.x - 6, p.y - 10, 4, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x - 7, p.y - 2, 14, 12);
    if (p.active) {
      const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 58);
      grad.addColorStop(0, `rgba(147, 197, 253, ${0.38 * p.flicker})`);
      grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hanging ceiling cables swaying with physics
  for (const c of env.cables) {
    if (c.x < camX - 100 || c.x > camX + viewW + 100) continue;
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let px = c.x;
    let py = c.y;
    ctx.moveTo(px, py);
    const segLen = c.length / c.segments;
    for (let s = 1; s <= c.segments; s++) {
      const lag = c.angle * (1 + s * 0.12) + Math.sin(time * 2.1 + s * 0.6) * 0.025;
      px += Math.sin(lag) * segLen;
      py += Math.cos(lag) * segLen;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Subtle bare copper glint on snapped cables
    if (c.broken) {
      ctx.fillStyle = Math.sin(time * 9 + c.x) > 0.72 ? '#93c5fd' : '#d97706';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Destructible small crates, hanging flood bulbs & lab glass jars
  for (const prop of env.props) {
    if (prop.destroyed) continue;
    if (prop.x < camX - 80 || prop.x > camX + viewW + 80) continue;
    ctx.save();
    if (prop.kind === 'flood_bulb') {
      const sway = Math.sin(time * 1.4 + prop.x * 0.05) * 0.08;
      ctx.translate(prop.x + prop.w * 0.5, prop.y);
      ctx.rotate(sway);
      // Fixture mount & wire
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 12);
      ctx.stroke();
      // Shade
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-9, 14);
      ctx.lineTo(9, 14);
      ctx.lineTo(5, 9);
      ctx.lineTo(-5, 9);
      ctx.closePath();
      ctx.fill();
      // Warm or sickly bulb cone
      const bulbColor = missionId === 5 ? 'rgba(74, 222, 128, 0.22)' : 'rgba(253, 224, 71, 0.16)';
      const glow = ctx.createRadialGradient(0, 16, 1, 0, 26, 76);
      glow.addColorStop(0, missionId === 5 ? 'rgba(134, 239, 172, 0.6)' : 'rgba(254, 240, 138, 0.58)');
      glow.addColorStop(0.45, bulbColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 26, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = missionId === 5 ? '#bbf7d0' : '#fef9c3';
      ctx.beginPath();
      ctx.arc(0, 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'glass_jar') {
      // Containment jar with faint bioluminescent green fluid
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.42)';
      ctx.fillRect(prop.x + 2, prop.y + 6, prop.w - 4, prop.h - 8);
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      ctx.fillStyle = '#475569';
      ctx.fillRect(prop.x - 1, prop.y - 3, prop.w + 2, 4);
    } else {
      // Small wooden tactical supply crate
      ctx.fillStyle = '#090c12';
      ctx.fillRect(prop.x + 2, prop.y + prop.h - 2, prop.w, 4);
      ctx.fillStyle = '#4b3b2a';
      ctx.strokeStyle = '#251c14';
      ctx.lineWidth = 1.2;
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      // Cross slats
      ctx.strokeStyle = 'rgba(255, 235, 200, 0.14)';
      ctx.beginPath();
      ctx.moveTo(prop.x + 2, prop.y + 2);
      ctx.lineTo(prop.x + prop.w - 2, prop.y + prop.h - 2);
      ctx.moveTo(prop.x, prop.y + prop.h * 0.5);
      ctx.lineTo(prop.x + prop.w, prop.y + prop.h * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawEnvFxFront(
  ctx: CanvasRenderingContext2D,
  env: EnvFxState,
  camX: number,
  viewW: number,
  missionId: MissionId
): void {
  // Floating atmospheric dust / ash embers
  ctx.save();
  for (const m of env.dust) {
    if (m.x < camX - 20 || m.x > camX + viewW + 20) continue;
    ctx.globalAlpha = m.alpha;
    ctx.fillStyle = missionId === 1 || missionId === 6 ? '#fca5a5' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Dynamic explosion & heavy gunfire radial world-lighting wash
  if (env.flashes.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of env.flashes) {
      const t = Math.max(0, f.life / f.maxLife);
      const grad = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius * (0.8 + (1 - t) * 0.35));
      grad.addColorStop(0, f.color.replace(', 1)', `, ${f.alpha * t})`));
      grad.addColorStop(0.5, f.color.replace(', 1)', `, ${f.alpha * t * 0.32})`));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
