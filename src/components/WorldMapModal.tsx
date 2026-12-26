import React from 'react';
import { Lock, MapPin, X } from 'lucide-react';
import { MISSIONS } from '../game/constants';
import { MissionId, SaveData } from '../game/types';

interface WorldMapModalProps {
  save: SaveData;
  onSelectMission: (id: MissionId) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ save, onSelectMission, onClose }) => {
  if (!save.worldMapUnlocked) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
        <div className="w-full max-w-md bg-[#090d14] border border-slate-700 p-6 text-center">
          <Lock className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <h2 className="font-display text-2xl font-bold text-slate-100">World Map Locked</h2>
          <p className="text-sm text-slate-400 mt-2">
            Download the route map and complete Mission 02 to unlock regional tracking.
          </p>
          <button
            onClick={onClose}
            className="mt-5 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
      <div className="w-full max-w-4xl bg-[#080c13] border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-wider text-slate-100">
              Southern Route Map
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Downloaded from ERASE Control Facility · Tracking signal south
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close World Map"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive SVG Route Map */}
        <div className="relative h-80 sm:h-96 bg-[#0d1420] border border-slate-800 overflow-hidden">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            {/* Subtle topographic grid */}
            {[20, 40, 60, 80].map((v) => (
              <React.Fragment key={v}>
                <line x1={v} y1={0} x2={v} y2={100} stroke="rgba(148,163,184,0.08)" strokeWidth="0.3" />
                <line x1={0} y1={v} x2={100} y2={v} stroke="rgba(148,163,184,0.08)" strokeWidth="0.3" />
              </React.Fragment>
            ))}
            {/* Route line heading south */}
            <polyline
              points={MISSIONS.map((m) => `${m.mapX},${m.mapY}`).join(' ')}
              fill="none"
              stroke="rgba(239,68,68,0.65)"
              strokeWidth="0.6"
              strokeDasharray="1.8 1.4"
            />
          </svg>

          {/* Compass cue */}
          <div className="absolute top-3 right-4 text-[11px] font-mono-num text-slate-400">
            ↓ SOUTH
          </div>

          {MISSIONS.map((m) => {
            const unlocked = m.id <= save.unlockedMission;
            const completed = save.completedMissions.includes(m.id);
            const current = m.id === save.unlockedMission;
            return (
              <button
                key={m.id}
                onClick={() => unlocked && onSelectMission(m.id)}
                disabled={!unlocked}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer disabled:cursor-not-allowed"
                style={{ left: `${m.mapX}%`, top: `${m.mapY}%` }}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-transform group-hover:scale-110 ${
                    current
                      ? 'bg-red-600 border-amber-300 text-white'
                      : completed
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : unlocked
                          ? 'bg-slate-800 border-slate-400 text-slate-200'
                          : 'bg-slate-950 border-slate-700 text-slate-600'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <span className="mt-1 px-2 py-0.5 bg-[#06090f]/90 text-[10px] font-mono-num text-slate-200 whitespace-nowrap border border-slate-800">
                  0{m.id}. {m.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
