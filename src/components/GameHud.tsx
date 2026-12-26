import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Heart,
  Pause,
  Plus,
  RotateCcw,
  Shield,
  Volume2,
  Zap,
} from 'lucide-react';
import { WEAPONS } from '../game/constants';
import { GameSettings, GameSnapshot, InputState, WeaponId } from '../game/types';

interface GameHudProps {
  snap: GameSnapshot;
  settings: GameSettings;
  onPause: () => void;
  onSwitchWeapon: (id: WeaponId) => void;
  onCycleWeapon: () => void;
  onInput: (partial: Partial<InputState>) => void;
  onUseMedkit: () => void;
  onPlantMine: () => void;
  onThrowGrenade: () => void;
  onReload: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  snap,
  settings,
  onPause,
  onSwitchWeapon,
  onCycleWeapon,
  onInput,
  onUseMedkit,
  onPlantMine,
  onThrowGrenade,
  onReload,
}) => {
  const weapon = WEAPONS[snap.weaponId];
  const showTouch =
    settings.showTouchControls === 'always' ||
    (settings.showTouchControls === 'auto' &&
      typeof window !== 'undefined' &&
      (window.innerWidth <= 980 || 'ontouchstart' in window));

  const bindHold = (key: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onInput({ [key]: true });
    },
    onPointerUp: () => onInput({ [key]: false }),
    onPointerCancel: () => onInput({ [key]: false }),
    onPointerLeave: () => onInput({ [key]: false }),
  });

  if (snap.mode === 'REUNION') {
    return null;
  }

  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (snap.shield / Math.max(1, snap.maxShield)) * 100));
  const stamPct = Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* ================= TOP ROW ================= */}
      <div className="flex items-start justify-between gap-3">
        {/* TOP-LEFT: Portrait + HP/Stamina + Weapon */}
        <div className="flex flex-col gap-2 max-w-[270px] sm:max-w-[300px]">
          <div className="flex items-center gap-3 bg-[#090d14]/84 border border-slate-700/75 p-2 backdrop-blur-[2px]">
            <img
              src="/assets/characters/seyron/portrait_closeup.jpg"
              alt="Seyron"
              className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 object-cover border border-slate-600 bg-slate-950"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-display text-base font-bold tracking-wider text-slate-100 leading-none">
                  SEYRON
                </span>
                <span
                  className={`text-[10px] font-mono-num font-bold tracking-wider ${
                    snap.alertState === 'ALERT'
                      ? 'text-red-400'
                      : snap.alertState === 'SUSPICIOUS'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                  }`}
                >
                  {snap.hiding
                    ? 'HIDDEN'
                    : snap.alertState === 'ALERT'
                      ? 'DETECTED'
                      : snap.alertState === 'SUSPICIOUS'
                        ? 'CAUTION'
                        : snap.prone
                          ? 'PRONE'
                          : snap.inCover
                            ? 'COVER'
                            : snap.difficulty.toUpperCase()}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mb-1">
                <Heart className="w-3 h-3 text-red-500 shrink-0" />
                <div className="flex-1 h-2 bg-slate-900 border border-slate-700/60 overflow-hidden">
                  <div className="h-full bg-red-600 transition-[width] duration-100" style={{ width: `${hpPct}%` }} />
                </div>
                <span className="text-[10px] font-mono-num text-slate-200 w-9 text-right">{snap.hp}</span>
              </div>

              <div className="flex items-center gap-1.5 mb-1">
                <Shield className="w-3 h-3 text-sky-400 shrink-0" />
                <div className="flex-1 h-1.5 bg-slate-900 border border-slate-700/60 overflow-hidden">
                  <div className="h-full bg-sky-400 transition-[width] duration-100" style={{ width: `${shieldPct}%` }} />
                </div>
                <span className="text-[10px] font-mono-num text-sky-300 w-9 text-right">{snap.shield}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <Zap className="w-3 h-3 text-emerald-400 shrink-0" />
                <div className="flex-1 h-1.5 bg-slate-900 border border-slate-700/60 overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-[width] duration-100" style={{ width: `${stamPct}%` }} />
                </div>
                <span className="text-[10px] font-mono-num text-slate-300 w-9 text-right">{snap.stamina}</span>
              </div>
            </div>
          </div>

          {snap.mode === 'SIDE_SCROLL' && (
            <div className="pointer-events-auto flex items-center justify-between gap-3 bg-[#090d14]/84 border border-slate-700/75 px-3 py-2">
              <button onClick={onCycleWeapon} className="flex flex-col items-start text-left cursor-pointer hover:opacity-90">
                <span className="font-display text-sm font-bold tracking-wider text-slate-100 leading-none">
                  {weapon.shortName}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {snap.reloading ? 'Reloading...' : weapon.silenced ? 'Suppressed' : 'Switch [Q]'}
                </span>
              </button>
              <div className="font-mono-num text-base font-bold text-slate-100">
                <span className={snap.magAmmo === 0 ? 'text-red-400' : 'text-white'}>{snap.magAmmo}</span>
                <span className="text-slate-500 mx-1">/</span>
                <span className="text-slate-300 text-sm">{snap.reserveAmmo}</span>
              </div>
            </div>
          )}

          {snap.mode === 'SIDE_SCROLL' && (
            <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
              {snap.unlockedWeapons.map((wId, idx) => (
                <button
                  key={wId}
                  onClick={() => onSwitchWeapon(wId)}
                  className={`px-2 py-1 text-[10px] font-mono-num border transition-colors cursor-pointer ${
                    snap.weaponId === wId
                      ? 'bg-slate-200 text-slate-950 border-white font-bold'
                      : 'bg-[#090d14]/75 text-slate-400 border-slate-700/70 hover:text-white'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                onClick={onUseMedkit}
                disabled={snap.medkits <= 0}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono-num border border-slate-700/70 bg-[#090d14]/75 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-red-400" />
                {snap.medkits} [H]
              </button>
              <button
                onClick={onPlantMine}
                disabled={snap.mines <= 0}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono-num border border-slate-700/70 bg-[#090d14]/75 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                MINE {snap.mines} [G]
              </button>
              <button
                onClick={onThrowGrenade}
                disabled={snap.grenades <= 0}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono-num border border-amber-700/70 bg-[#090d14]/75 text-amber-200 disabled:opacity-40 cursor-pointer"
              >
                FRG {snap.grenades} [V]
              </button>
            </div>
          )}
        </div>

        {/* TOP-CENTER: Countdown / Boss / Vehicle / Turret */}
        <div className="flex flex-col items-center gap-2">
          {snap.countdownSeconds !== null && (
            <div className="bg-red-950/90 border border-red-500 px-5 py-1.5 text-center shadow-lg">
              <p className="text-[10px] tracking-[0.2em] text-red-200 font-medium">SELF-DESTRUCT</p>
              <p className="font-mono-num text-2xl sm:text-3xl font-bold text-white leading-tight">
                {formatClock(snap.countdownSeconds)}
              </p>
            </div>
          )}

          {snap.commanderHp !== null && snap.commanderMaxHp !== null && (
            <div className="w-56 sm:w-72 bg-[#090d14]/90 border border-amber-600/80 px-3 py-2">
              <div className="flex justify-between text-[11px] font-display font-bold tracking-wider mb-1">
                <span className="text-amber-400">
                  {snap.commanderPleading ? 'COMMANDER · WOUNDED' : 'ERASE COMMANDER'}
                </span>
                <span className="font-mono-num text-slate-200">{snap.commanderHp}/{snap.commanderMaxHp}</span>
              </div>
              <div className="h-2 bg-slate-900 overflow-hidden">
                <div className="h-full bg-amber-500 transition-[width] duration-100" style={{ width: `${(snap.commanderHp / snap.commanderMaxHp) * 100}%` }} />
              </div>
            </div>
          )}

          {snap.mode === 'SIDE_SCROLL' && snap.missionId === 6 && snap.sourHp !== null && snap.sourMaxHp !== null && (
            <div className="w-60 sm:w-80 bg-[#090d14]/90 border border-red-600/80 px-3 py-2">
              <div className="flex justify-between text-[11px] font-display font-bold tracking-wider mb-1">
                <span className="text-red-400">S.O.U.R · DEFENSE SHIELD</span>
                <span className="font-mono-num text-slate-200">{snap.sourShield ?? 0}/{snap.sourMaxShield ?? 0}</span>
              </div>
              <div className="h-2 bg-slate-900 overflow-hidden">
                <div className="h-full bg-red-500 transition-[width] duration-100" style={{ width: `${((snap.sourShield || 0) / (snap.sourMaxShield || 1)) * 100}%` }} />
              </div>
            </div>
          )}

          {snap.mode === 'VEHICLE_CHASE' && (
            <div className="w-64 sm:w-80 bg-[#090d14]/90 border border-slate-700 px-3 py-2">
              <div className="flex justify-between text-[11px] font-mono-num text-slate-200 mb-1">
                <span>VEHICLE INTEGRITY</span>
                <span>{Math.round((snap.vehicleHp / snap.vehicleMaxHp) * 100)}%</span>
              </div>
              <div className="h-2 bg-slate-900 mb-2 overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-100 ${snap.vehicleHp / snap.vehicleMaxHp < 0.3 ? 'bg-red-500' : 'bg-amber-500'}`}
                  style={{ width: `${(snap.vehicleHp / snap.vehicleMaxHp) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-400">
                <span>{snap.vehicleSpeed} KM/H</span>
                <span>{Math.min(100, Math.round((snap.chaseDistance / snap.chaseGoal) * 100))}% TO EXIT</span>
              </div>
            </div>
          )}

          {snap.mode === 'TURRET_POV' && (
            <div className={`w-64 sm:w-80 bg-[#090d14]/92 border px-3 py-2 ${snap.turretWarning ? 'border-red-500 animate-pulse' : 'border-slate-700'}`}>
              <div className="flex justify-between text-[11px] font-mono-num mb-1">
                <span className={snap.turretWarning ? 'text-red-400 font-bold' : 'text-slate-200'}>
                  {snap.turretWarning ? 'WARNING: CRITICAL' : 'TURRET DURABILITY'}
                </span>
                <span className="text-slate-100">{snap.turretHp}%</span>
              </div>
              <div className="h-2 bg-slate-900 mb-2 overflow-hidden">
                <div className={`h-full ${snap.turretWarning ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${(snap.turretHp / snap.turretMaxHp) * 100}%` }} />
              </div>
              <div className="text-[11px] font-mono-num text-slate-300 text-center">
                SUBJECTS REMAINING: {snap.zombiesRemaining} / {snap.zombiesTotal}
              </div>
            </div>
          )}

          {snap.mode === 'HAND_TO_HAND' && snap.playerFighter && snap.sourFighter && (
            <div className="w-[88vw] max-w-xl flex items-center gap-4 bg-[#090d14]/88 border border-slate-700 px-4 py-2.5">
              <div className="flex-1">
                <div className="flex justify-between text-xs font-display font-bold text-slate-100 mb-1">
                  <span>SEYRON</span>
                  <span className="font-mono-num">{snap.playerFighter.hp}</span>
                </div>
                <div className="h-2.5 bg-slate-900 overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-[width] duration-100" style={{ width: `${(snap.playerFighter.hp / snap.playerFighter.maxHp) * 100}%` }} />
                </div>
              </div>
              <span className="font-display text-sm font-bold text-amber-400">VS</span>
              <div className="flex-1">
                <div className="flex justify-between text-xs font-display font-bold text-red-400 mb-1">
                  <span className="font-mono-num">{snap.sourFighter.hp}</span>
                  <span>S.O.U.R</span>
                </div>
                <div className="h-2.5 bg-slate-900 overflow-hidden">
                  <div className="h-full bg-red-600 transition-[width] duration-100 ml-auto" style={{ width: `${(snap.sourFighter.hp / snap.sourFighter.maxHp) * 100}%` }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Objective + Steel-truss Tactical Minimap + Pause */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-start gap-2">
            <div className="bg-[#090d14]/84 border border-slate-700/75 px-3 py-1.5 text-right max-w-[200px] sm:max-w-[240px]">
              <p className="font-display text-xs font-bold tracking-wider text-amber-400">
                MISSION 0{snap.missionId} · {snap.objective}
              </p>
              <p className="text-[11px] text-slate-300 leading-tight mt-0.5 truncate">
                {snap.missionId === 4 ? `Brothers Rescued: ${snap.rescuedCount} / ${snap.rescuedTotal}` : snap.subObjective}
              </p>
            </div>
            <button
              onClick={onPause}
              className="pointer-events-auto p-2 bg-[#090d14]/85 border border-slate-700/80 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              aria-label="Pause Game"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {snap.mode === 'SIDE_SCROLL' && (
            <div className="hidden sm:block w-48 h-24 bg-[#060a10]/90 border border-slate-600/80 p-1.5 relative overflow-hidden">
              <svg viewBox={`0 0 ${snap.minimap.worldW} ${snap.minimap.worldH}`} className="w-full h-full">
                {snap.minimap.platforms.map((p, i) => (
                  <rect key={i} x={p.x} y={p.y} width={p.w} height={22} fill="#64748b" />
                ))}
                {snap.minimap.covers.map((c, i) => (
                  <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} fill="#334155" />
                ))}
                {snap.minimap.objectives.map((o, i) => (
                  <circle key={i} cx={o.x} cy={o.y} r={42} fill="#fbbf24" />
                ))}
                {snap.minimap.enemies.map((e, i) => (
                  <circle
                    key={i}
                    cx={e.x}
                    cy={e.y}
                    r={32}
                    fill={e.ally ? '#84cc16' : e.alert ? '#ef4444' : '#f87171'}
                    opacity={e.alert ? 1 : 0.72}
                  />
                ))}
                <circle cx={snap.minimap.playerX} cy={snap.minimap.playerY} r={46} fill="#facc15" stroke="#060a10" strokeWidth={14} />
              </svg>
            </div>
          )}

          {snap.mode === 'SIDE_SCROLL' && snap.detectionMax > 4 && (
            <div className="w-36 bg-[#090d14]/85 border border-slate-700/70 px-2 py-1">
              <div className="flex justify-between text-[9px] font-mono-num text-slate-300 mb-0.5">
                <span>DETECTION</span>
                <span>{snap.detectionMax}%</span>
              </div>
              <div className="h-1 bg-slate-900 overflow-hidden">
                <div className={`h-full ${snap.detectionMax > 70 ? 'bg-red-500' : 'bg-amber-400'}`} style={{ width: `${snap.detectionMax}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= CENTER BANNER & PROMPTS ================= */}
      <div className="flex flex-col items-center gap-2 my-auto pointer-events-none">
        {snap.centerBanner && (
          <div
            className={`px-6 py-2.5 border text-center shadow-2xl ${
              snap.centerBanner.tone === 'danger'
                ? 'bg-red-950/92 border-red-500 text-red-50'
                : snap.centerBanner.tone === 'warning'
                  ? 'bg-amber-950/90 border-amber-500 text-amber-50'
                  : snap.centerBanner.tone === 'gold'
                    ? 'bg-slate-950/92 border-amber-400 text-amber-200'
                    : 'bg-slate-950/90 border-slate-600 text-slate-100'
            }`}
          >
            <p className="font-display text-xl sm:text-2xl font-bold tracking-wider">{snap.centerBanner.title}</p>
            {snap.centerBanner.subtitle && <p className="text-xs text-slate-300 mt-0.5">{snap.centerBanner.subtitle}</p>}
          </div>
        )}

        {snap.prompt && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#090d14]/92 border border-amber-400/90 text-slate-100 shadow-lg">
            <span className="px-1.5 py-0.5 bg-amber-400 text-slate-950 font-mono-num text-xs font-bold">
              {snap.prompt.key}
            </span>
            <span className="font-display text-sm font-bold tracking-wider">{snap.prompt.label}</span>
          </div>
        )}

        {snap.mode === 'VEHICLE_CHASE' && snap.canShootBack && (
          <div className="px-3 py-1 bg-red-950/85 border border-red-500 text-[11px] font-display font-bold tracking-wider text-red-100">
            TARGET ALIGNED · HOLD SPACE / CLICK TO SHOOT BACK
          </div>
        )}
      </div>

      {/* ================= BOTTOM CONTROLS ================= */}
      {snap.mode === 'HAND_TO_HAND' ? (
        <div className="pointer-events-auto flex flex-col items-center gap-2 pb-1">
          <div className="flex items-center gap-1.5 flex-wrap justify-center bg-[#090d14]/90 border border-slate-700 p-2">
            <button {...bindHold('left')} className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer">
              Left [A]
            </button>
            <button {...bindHold('right')} className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer">
              Right [D]
            </button>
            <button onClick={() => onInput({ h2hLight: true })} className="px-3 py-2 bg-red-800 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
              Light [J]
            </button>
            <button onClick={() => onInput({ h2hHeavy: true })} className="px-3 py-2 bg-red-700 hover:bg-red-600 text-white text-xs font-bold cursor-pointer">
              Heavy [H]
            </button>
            <button onClick={() => onInput({ h2hKick: true })} className="px-3 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer">
              Kick [K]
            </button>
            <button {...bindHold('h2hBlock')} className="inline-flex items-center gap-1 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer">
              <Shield className="w-3.5 h-3.5" />
              Block [L]
            </button>
            <button onClick={() => onInput({ h2hDodge: true })} className="px-3 py-2 bg-sky-800 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer">
              Dodge [Shift]
            </button>
            <button onClick={() => onInput({ h2hCounter: true })} className="px-3 py-2 bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">
              Counter [U]
            </button>
            <button onClick={() => onInput({ h2hBreak: true })} className="px-3 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer">
              Break [I]
            </button>
            <button onClick={() => onInput({ h2hJump: true })} className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer">
              Jump [Space]
            </button>
          </div>
        </div>
      ) : showTouch ? (
        <div className="pointer-events-auto flex items-end justify-between gap-2 pb-1">
          <div className="flex items-center gap-2">
            <button {...bindHold('left')} className="w-14 h-14 rounded-full bg-slate-950/65 border-2 border-slate-300/60 flex items-center justify-center text-white active:bg-slate-700 cursor-pointer" aria-label="Move Left">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button {...bindHold('right')} className="w-14 h-14 rounded-full bg-slate-950/65 border-2 border-slate-300/60 flex items-center justify-center text-white active:bg-slate-700 cursor-pointer" aria-label="Move Right">
              <ArrowRight className="w-6 h-6" />
            </button>
            {snap.mode === 'VEHICLE_CHASE' && (
              <>
                <button {...bindHold('up')} className="px-3 h-12 rounded-full bg-slate-950/65 border border-slate-400/60 text-xs font-bold text-white cursor-pointer">Up</button>
                <button {...bindHold('down')} className="px-3 h-12 rounded-full bg-slate-950/65 border border-slate-400/60 text-xs font-bold text-white cursor-pointer">Down</button>
              </>
            )}
          </div>

          <div className="flex items-end gap-2">
            {snap.mode === 'SIDE_SCROLL' && (
              <>
                {snap.knockoutAvailable && (
                  <button {...bindHold('takedown')} className="w-12 h-12 rounded-full bg-amber-950/85 border border-amber-400 flex items-center justify-center text-[10px] font-bold text-amber-200 cursor-pointer">
                    KO
                  </button>
                )}
                <button {...bindHold('interact')} className="w-12 h-12 rounded-full bg-slate-950/65 border border-slate-300/60 flex items-center justify-center text-[10px] font-bold text-white cursor-pointer">USE</button>
                <button {...bindHold('jump')} className="w-12 h-12 rounded-full bg-slate-950/65 border border-slate-300/60 flex items-center justify-center text-[10px] font-bold text-white cursor-pointer">JMP</button>
                <button {...bindHold('crouch')} className="w-12 h-12 rounded-full bg-slate-950/65 border border-slate-300/60 flex items-center justify-center text-[10px] font-bold text-white cursor-pointer">CRH</button>
                <button onClick={onReload} className="w-11 h-11 rounded-full bg-slate-950/65 border border-slate-400/60 flex items-center justify-center text-white cursor-pointer" aria-label="Reload">
                  <RotateCcw className="w-4 h-4" />
                </button>
              </>
            )}
            <button {...bindHold('shoot')} className="w-16 h-16 rounded-full bg-red-900/70 border-2 border-red-300/80 flex items-center justify-center text-white active:bg-red-700 cursor-pointer" aria-label="Shoot">
              <Crosshair className="w-8 h-8" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-[11px] text-slate-400/90 px-1">
          <span className="truncate">
            {snap.mode === 'VEHICLE_CHASE'
              ? 'W/S Steer Lanes · A/D Brake & Accelerate · Space / Click Shoot'
              : snap.mode === 'TURRET_POV'
                ? 'Move Mouse to Aim · Hold Left Click to Fire Defense Turret'
                : 'A/D Move · Shift Sprint · Shift+S Slide · Z Prone · V Grenade · G Mine · H Medkit · R Reload · E Use/Search/Hide · F Stealth KO'}
          </span>
          <span className="hidden md:inline-flex items-center gap-1 shrink-0">
            <Volume2 className="w-3.5 h-3.5" /> {snap.difficulty.toUpperCase()}
          </span>
        </div>
      )}
    </div>
  );
};
