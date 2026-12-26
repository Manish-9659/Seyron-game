import React, { useState } from 'react';
import { Check, Cpu, RotateCw, X } from 'lucide-react';
import { audio } from '../game/audio';

interface HackingMinigameProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const TARGET_PATTERN = [0, 3, 4, 7, 8];

export const HackingMinigame: React.FC<HackingMinigameProps> = ({ onSuccess, onCancel }) => {
  const [stage, setStage] = useState<1 | 2 | 3>(1);

  // Stage 1: Pattern Matching (3x3 node grid)
  const [selected, setSelected] = useState<number[]>([]);
  const [p1Error, setP1Error] = useState(false);

  // Stage 2: Frequency Calibration
  const [freqA, setFreqA] = useState(28);
  const [freqB, setFreqB] = useState(74);
  const targetA = 62;
  const targetB = 41;

  // Stage 3: Circuit Connection (rotate 4 conduit tiles to align 0 deg)
  const [rotations, setRotations] = useState<number[]>([90, 180, 270, 90]);

  const toggleNode = (idx: number) => {
    audio.hackClick();
    setP1Error(false);
    setSelected((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const checkStage1 = () => {
    const match =
      selected.length === TARGET_PATTERN.length &&
      TARGET_PATTERN.every((id) => selected.includes(id));
    if (match) {
      audio.hackSuccess();
      setStage(2);
    } else {
      setP1Error(true);
      audio.alarmBeep();
    }
  };

  const checkStage2 = () => {
    if (Math.abs(freqA - targetA) <= 5 && Math.abs(freqB - targetB) <= 5) {
      audio.hackSuccess();
      setStage(3);
    } else {
      audio.alarmBeep();
    }
  };

  const rotateTile = (idx: number) => {
    audio.hackClick();
    setRotations((prev) => {
      const next = [...prev];
      next[idx] = (next[idx] + 90) % 360;
      return next;
    });
  };

  const checkStage3 = () => {
    if (rotations.every((r) => r === 0)) {
      audio.hackSuccess();
      onSuccess();
    } else {
      audio.alarmBeep();
    }
  };

  const freqAligned = Math.abs(freqA - targetA) <= 5 && Math.abs(freqB - targetB) <= 5;
  const circuitAligned = rotations.every((r) => r === 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-xl bg-[#0a0f16] border border-slate-700 p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <Cpu className="w-5 h-5 text-red-500" />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wider text-slate-100">
                Defense Machine Override
              </h2>
              <p className="text-xs text-slate-400">
                Stage {stage} of 3 · {stage === 1 ? 'Pattern Matching' : stage === 2 ? 'Frequency Calibration' : 'Circuit Connection'}
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-2 text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Cancel Hacking"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stage 1: Pattern Matching */}
        {stage === 1 && (
          <div className="space-y-5">
            <p className="text-sm text-slate-300">
              Replicate the highlighted authentication matrix shown on the left.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              {/* Target reference */}
              <div>
                <p className="text-xs text-slate-400 mb-2">Target Matrix</p>
                <div className="grid grid-cols-3 gap-2 w-36">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-10 border ${
                        TARGET_PATTERN.includes(i)
                          ? 'bg-red-600/80 border-red-400'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Player matrix */}
              <div>
                <p className="text-xs text-slate-400 mb-2">Input Matrix</p>
                <div className="grid grid-cols-3 gap-2 w-44">
                  {Array.from({ length: 9 }).map((_, i) => {
                    const active = selected.includes(i);
                    return (
                      <button
                        key={i}
                        onClick={() => toggleNode(i)}
                        className={`h-12 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500 border-amber-300'
                            : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                        }`}
                        aria-label={`Node ${i + 1}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
            {p1Error && <p className="text-xs text-red-400">Pattern mismatch. Match the exact red cells.</p>}
            <div className="flex justify-end">
              <button
                onClick={checkStage1}
                className="px-5 py-2 bg-red-700 hover:bg-red-600 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Verify Pattern
              </button>
            </div>
          </div>
        )}

        {/* Stage 2: Frequency Calibration */}
        {stage === 2 && (
          <div className="space-y-5">
            <p className="text-sm text-slate-300">
              Align both carrier frequencies within ±5 MHz of their lock targets.
            </p>
            <div className="space-y-4 bg-slate-950/70 border border-slate-800 p-4">
              <div>
                <div className="flex justify-between text-xs font-mono-num mb-1.5">
                  <span className="text-slate-300">Channel A (Target: {targetA} MHz)</span>
                  <span className={Math.abs(freqA - targetA) <= 5 ? 'text-emerald-400' : 'text-amber-400'}>
                    {freqA} MHz
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={freqA}
                  onChange={(e) => setFreqA(Number(e.target.value))}
                  className="w-full accent-red-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono-num mb-1.5">
                  <span className="text-slate-300">Channel B (Target: {targetB} MHz)</span>
                  <span className={Math.abs(freqB - targetB) <= 5 ? 'text-emerald-400' : 'text-amber-400'}>
                    {freqB} MHz
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={freqB}
                  onChange={(e) => setFreqB(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={checkStage2}
                className={`px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  freqAligned ? 'bg-emerald-700 hover:bg-emerald-600 text-white' : 'bg-red-700 hover:bg-red-600 text-white'
                }`}
              >
                {freqAligned ? 'Lock Frequencies' : 'Test Lock'}
              </button>
            </div>
          </div>
        )}

        {/* Stage 3: Circuit Connection */}
        {stage === 3 && (
          <div className="space-y-5">
            <p className="text-sm text-slate-300">
              Rotate all four power relays to align a continuous horizontal bridge.
            </p>
            <div className="flex items-center justify-center gap-3 py-6 bg-slate-950/70 border border-slate-800">
              <span className="text-xs font-mono-num text-emerald-400">IN</span>
              {rotations.map((deg, idx) => (
                <button
                  key={idx}
                  onClick={() => rotateTile(idx)}
                  className={`relative w-16 h-16 border flex items-center justify-center transition-colors cursor-pointer ${
                    deg === 0 ? 'border-emerald-500 bg-emerald-950/40' : 'border-slate-700 bg-slate-900 hover:border-slate-500'
                  }`}
                  aria-label={`Rotate relay ${idx + 1}`}
                >
                  <div
                    className={`w-12 h-2 transition-transform duration-150 ${deg === 0 ? 'bg-emerald-400' : 'bg-amber-500'}`}
                    style={{ transform: `rotate(${deg}deg)` }}
                  />
                  <RotateCw className="w-3 h-3 text-slate-500 absolute bottom-1 right-1" />
                </button>
              ))}
              <span className="text-xs font-mono-num text-emerald-400">OUT</span>
            </div>
            <div className="flex justify-end">
              <button
                onClick={checkStage3}
                className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  circuitAligned ? 'bg-emerald-700 hover:bg-emerald-600 text-white' : 'bg-red-700 hover:bg-red-600 text-white'
                }`}
              >
                <Check className="w-4 h-4" />
                Activate Turret
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
