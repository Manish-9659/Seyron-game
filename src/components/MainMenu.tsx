import React, { useState } from 'react';
import { Lock, Map, Play, Settings, Shield } from 'lucide-react';
import { DIFFICULTY_CONFIGS, MISSIONS } from '../game/constants';
import { Difficulty, MissionId, SaveData } from '../game/types';
import { EraseInsignia } from './EraseInsignia';
import { SeyronTitleCard } from './SeyronTitleCard';

interface MainMenuProps {
  save: SaveData;
  difficulty: Difficulty;
  onChangeDifficulty: (d: Difficulty) => void;
  onNewGame: () => void;
  onContinue: () => void;
  onSelectMission: (id: MissionId) => void;
  onOpenWorldMap: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  onWatchIntro: () => void;
  onReplayTitle: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  difficulty,
  onChangeDifficulty,
  onNewGame,
  onContinue,
  onSelectMission,
  onOpenWorldMap,
  onOpenSettings,
  onOpenCredits,
  onWatchIntro,
  onReplayTitle,
}) => {
  const [showMissions, setShowMissions] = useState(false);
  const hasProgress = save.completedMissions.length > 0 || save.unlockedMission > 1;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#06090f]">
      <img
        src="/assets/aistudio/Rainy_Moonlit_Industrial_Stealth_Mission_b66a176e.png"
        alt="SEYRON Moonlit Industrial Facility"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-55 scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#05080d]/96 via-[#05080d]/72 to-[#05080d]/42" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#05080d] via-transparent to-[#05080d]/60" />

      <div className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-6">
        <div className="flex items-center gap-3">
          <EraseInsignia size={36} glowIntensity="low" />
          <span className="font-display text-sm font-semibold tracking-[0.28em] text-slate-300">
            ERASE ARCHIVE
          </span>
        </div>
        <button
          onClick={onOpenWorldMap}
          disabled={!save.worldMapUnlocked}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
            save.worldMapUnlocked
              ? 'border-slate-500 bg-slate-950/75 text-slate-100 hover:bg-slate-800 cursor-pointer'
              : 'border-slate-800 bg-slate-950/50 text-slate-500 cursor-not-allowed'
          }`}
          title={save.worldMapUnlocked ? 'Open World Map' : 'Complete Mission 02 to unlock World Map'}
        >
          {save.worldMapUnlocked ? <Map className="w-3.5 h-3.5 text-amber-400" /> : <Lock className="w-3.5 h-3.5" />}
          World Map
        </button>
      </div>

      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 py-6">
        {!showMissions ? (
          <div className="max-w-xl">
            <SeyronTitleCard stage={8} lettersLocked={6} variant="menu" showTagline />

            {/* Difficulty Selector */}
            <div className="mt-6">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-950/80 border border-slate-800">
                {(['normal', 'hard', 'elite'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => onChangeDifficulty(d)}
                    className={`px-3.5 py-1.5 font-display text-xs font-bold tracking-[0.16em] transition-colors cursor-pointer ${
                      difficulty === d
                        ? d === 'elite'
                          ? 'bg-red-700 text-white'
                          : d === 'hard'
                            ? 'bg-amber-600 text-slate-950'
                            : 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {DIFFICULTY_CONFIGS[d].label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                {DIFFICULTY_CONFIGS[difficulty].description}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 mt-6">
              <button
                onClick={onNewGame}
                className="inline-flex items-center justify-between w-64 px-5 py-3 bg-red-700 hover:bg-red-600 text-white font-display text-lg font-bold tracking-wider transition-colors cursor-pointer"
              >
                <span>New Game</span>
                <Play className="w-4 h-4 fill-current" />
              </button>

              {hasProgress && (
                <button
                  onClick={onContinue}
                  className="inline-flex items-center justify-between w-64 px-5 py-2.5 bg-slate-900/90 hover:bg-slate-800 border border-slate-600 text-slate-100 font-display text-base font-semibold tracking-wider transition-colors cursor-pointer"
                >
                  <span>Continue · Mission 0{save.lastMission}</span>
                </button>
              )}

              <button
                onClick={() => setShowMissions(true)}
                className="inline-flex items-center justify-between w-64 px-5 py-2.5 bg-slate-950/70 hover:bg-slate-800/90 border border-slate-700/80 text-slate-200 font-display text-base font-semibold tracking-wider transition-colors cursor-pointer"
              >
                <span>Mission Select</span>
                <Shield className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={onOpenSettings}
                className="inline-flex items-center justify-between w-64 px-5 py-2.5 bg-slate-950/70 hover:bg-slate-800/90 border border-slate-700/80 text-slate-200 font-display text-base font-semibold tracking-wider transition-colors cursor-pointer"
              >
                <span>Settings</span>
                <Settings className="w-4 h-4 text-slate-400" />
              </button>

              <div className="flex items-center gap-4 pl-1 pt-1">
                <button
                  onClick={onWatchIntro}
                  className="text-sm text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  Watch Intro
                </button>
                <span className="text-slate-700">|</span>
                <button
                  onClick={onReplayTitle}
                  className="text-sm text-slate-300 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Replay Title
                </button>
                <span className="text-slate-700">|</span>
                <button
                  onClick={onOpenCredits}
                  className="text-sm text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
                >
                  Credits
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-4xl bg-[#070b12]/90 border border-slate-700/80 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-wider text-slate-100">
                  Mission Select
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Unlocked missions: {save.unlockedMission} / 6 · {DIFFICULTY_CONFIGS[difficulty].label}
                </p>
              </div>
              <button
                onClick={() => setShowMissions(false)}
                className="px-4 py-2 text-xs font-medium border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Back
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MISSIONS.map((m) => {
                const unlocked = m.id <= save.unlockedMission;
                const completed = save.completedMissions.includes(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={() => unlocked && onSelectMission(m.id)}
                    disabled={!unlocked}
                    className={`text-left p-4 border transition-colors ${
                      unlocked
                        ? 'bg-slate-900/80 border-slate-700 hover:border-red-500 cursor-pointer'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-num mb-1.5">
                      <span className={completed ? 'text-emerald-400' : unlocked ? 'text-amber-400' : 'text-slate-500'}>
                        {m.code}
                      </span>
                      {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
                      {completed && <span className="text-emerald-400">DONE</span>}
                    </div>
                    <h3 className="font-display text-lg font-bold tracking-wide text-slate-100">
                      {m.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{m.location}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between px-6 sm:px-12 pb-5 text-xs text-slate-400">
        <span>Pure 2D Side-Scrolling Tactical Survival-Action</span>
        <span className="hidden sm:inline">Desktop &amp; Mobile Touch Controls · Five-Voice Audio</span>
      </div>
    </div>
  );
};
