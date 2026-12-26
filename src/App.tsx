/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EraseLoadingScreen } from './components/EraseLoadingScreen';
import { GameHud } from './components/GameHud';
import { HackingMinigame } from './components/HackingMinigame';
import { KeypadModal } from './components/KeypadModal';
import { MainMenu } from './components/MainMenu';
import {
  CinematicOverlay,
  CreditsModal,
  CutsceneSlide,
  PauseMenu,
  SettingsModal,
} from './components/Overlays';
import { StoryIntro } from './components/StoryIntro';
import { PhoneCallOverlay } from './components/PhoneCallOverlay';
import { SeyronTitleCard } from './components/SeyronTitleCard';
import { WorldMapModal } from './components/WorldMapModal';
import { audio } from './game/audio';
import { MISSIONS } from './game/constants';
import { GameEngine } from './game/engine';
import { preloadAllEnvImages } from './game/environments';
import { preloadAllSprites } from './game/sprites';
import { loadSave, loadSettings, resetSave, writeSave, writeSettings } from './game/storage';
import { voiceManager } from './game/voice';
import {
  GameScreen,
  GameSettings,
  GameSnapshot,
  InputState,
  MissionId,
  PhoneCallState,
  SaveData,
  WeaponId,
} from './game/types';

const IDLE_CALL: PhoneCallState = {
  active: false,
  incoming: false,
  answered: false,
  callerName: '',
  callerSubtitle: '',
  signalStrength: 4,
  distorted: false,
  signalLost: false,
  lines: [],
  lineIndex: 0,
  pauseCombat: false,
};

const M4_INTRO_SLIDES: CutsceneSlide[] = [
  {
    text: 'A watchtower sniper shatters the front wheel of Seyron’s escape vehicle.',
  },
  {
    speaker: 'SEYRON',
    text: 'That’s a detention block. Twelve of our military brothers are trapped inside across five floors.',
  },
];

const M4_BROTHERHOOD_SLIDES: CutsceneSlide[] = [
  {
    speaker: 'BROTHERHOOD SOLDIER',
    text: 'You have done a great job. We are proud of it, Seyron. We are going east. We heard our people had been arrested there. We should retrieve them. Are you joining?',
  },
  {
    speaker: 'SEYRON',
    text: 'No, sir. I want to save my daughter first. I heard there is a military force safe in the south, so I’ll go there, pick up the forces and come back to your team as backup.',
  },
];

const M6_GUN_DROP_SLIDES: CutsceneSlide[] = [
  {
    text: 'S.O.U.R’s defense shield shatters beneath the temple lamps.',
  },
  {
    speaker: 'S.O.U.R',
    text: '“It’s over, you insect. Let’s end this.”',
  },
  {
    text: 'S.O.U.R throws his weapon to the ground. Seyron drops his rifle to face him hand-to-hand before the Lord Murugan statue.',
  },
];

const M6_AFTER_FIGHT_SLIDES: CutsceneSlide[] = [
  {
    speaker: 'S.O.U.R',
    text: '“Do you think this will end with me?”',
  },
  {
    speaker: 'SEYRON',
    text: '“I don’t know, but I have the strength to fight against ERASE.”',
  },
  {
    text: 'Seyron retrieves a nearby rifle and finishes S.O.U.R. The camp soldiers salute him as Deiva runs into her father’s arms.',
  },
];

const SEQUEL_TEASER_SLIDES: CutsceneSlide[] = [
  {
    text: 'High above a rain-swept metropolis, Seyron stands at the edge of a massive rooftop in an advanced tactical suit.',
  },
  {
    speaker: 'SEYRON',
    text: '“I have reached the destination. Let me take care of this, Brotherhood. Signing off.”',
  },
  {
    text: 'He disconnects his earpiece, sprints across the ledge, and leaps into the night.',
    title: 'SEYRON 2',
    emphasis: 'THE REVOLUTION',
  },
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('LOADING');
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [call, setCall] = useState<PhoneCallState>(IDLE_CALL);
  const [failReason, setFailReason] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showWorldMap, setShowWorldMap] = useState(false);

  const [showOpeningCinematic, setShowOpeningCinematic] = useState(false);
  const [introStandalone, setIntroStandalone] = useState(false);
  const [titleReplay, setTitleReplay] = useState(false);
  const [keypadDoor, setKeypadDoor] = useState<{ doorId: string; label: string; clue?: string } | null>(null);

  const [cutscene, setCutscene] = useState<{
    kicker?: string;
    slides: CutsceneSlide[];
    bg: 'battlefield' | 'temple' | 'rooftop' | 'dark' | 'prison';
    finishLabel: string;
    onDone: () => void;
  } | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;
  const difficultyRef = useRef(settings.difficulty);
  difficultyRef.current = settings.difficulty;
  const snapModeRef = useRef<GameSnapshot['mode'] | undefined>(undefined);
  snapModeRef.current = snap?.mode;
  const keypadOpenRef = useRef(false);
  keypadOpenRef.current = Boolean(keypadDoor);
  const introTimerRef = useRef<number | null>(null);
  const callFinishTimerRef = useRef<number | null>(null);
  const handleCallFinishRef = useRef<() => void>(() => {});

  const clearPendingTimers = useCallback(() => {
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (callFinishTimerRef.current !== null) {
      window.clearTimeout(callFinishTimerRef.current);
      callFinishTimerRef.current = null;
    }
  }, []);

  const markMissionComplete = useCallback((id: MissionId, extra?: Partial<SaveData>) => {
    setSave((prev) => {
      const completed = prev.completedMissions.includes(id)
        ? prev.completedMissions
        : ([...prev.completedMissions, id] as MissionId[]);
      const nextUnlocked = Math.min(6, Math.max(prev.unlockedMission, id + 1)) as MissionId;
      const updated: SaveData = {
        ...prev,
        completedMissions: completed,
        unlockedMission: nextUnlocked,
        lastMission: nextUnlocked,
        worldMapUnlocked: completed.includes(2),
        ...extra,
      };
      writeSave(updated);
      return updated;
    });
  }, []);

  const triggerCall = useCallback((config: Omit<PhoneCallState, 'active' | 'answered' | 'lineIndex'>) => {
    if (callFinishTimerRef.current !== null) {
      window.clearTimeout(callFinishTimerRef.current);
      callFinishTimerRef.current = null;
    }
    if (config.incoming) {
      audio.phoneRingStart();
    } else {
      audio.phoneRingStop();
    }
    setCall({
      ...config,
      active: true,
      answered: !config.incoming,
      lineIndex: 0,
    });
  }, []);

  // Initialize decoupled Canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, {
      onSnapshot: (s) => setSnap(s),
      onEvent: (ev) => {
        switch (ev.type) {
          case 'MISSION_01_EXIT':
            engine.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
            triggerCall({
              incoming: true,
              callerName: 'DEIVA CALLING...',
              callerSubtitle: 'Unsecured Line',
              signalStrength: 2,
              distorted: false,
              signalLost: false,
              pauseCombat: true,
              onCompleteKey: 'm1_done',
              lines: [
                { speaker: 'DEIVA', text: 'Dad...?' },
                { speaker: 'DEIVA', text: 'Some people came to our house... They broke everything... and took me away.' },
                { speaker: 'DEIVA', text: 'There were so many other children here, Dad... They said this was a safe house. They said they were good people... They said they wouldn’t hurt us...' },
                { speaker: 'DEIVA', text: 'But Dad... I’m scared. Dad... please come and get me...' },
                { speaker: 'DEIVA', text: 'DAD...?', distorted: true },
                { speaker: 'SEYRON', text: 'DEIVA?! DEIVA!!', distorted: true },
              ],
            });
            break;

          case 'MISSION_02_ALARM':
            break;

          case 'MISSION_02_COMPLETE':
            markMissionComplete(2);
            engine.setScreen('MISSION_COMPLETE');
            setScreen('MISSION_COMPLETE');
            break;

          case 'MISSION_03_MIDCALL':
            triggerCall({
              incoming: true,
              callerName: 'DEIVA',
              callerSubtitle: 'Incoming Mobile Signal',
              signalStrength: 3,
              distorted: false,
              signalLost: false,
              pauseCombat: false,
              isVehicleCall: true,
              onCompleteKey: 'm3_resume',
              lines: [
                { speaker: 'SOLDIER', text: 'Hello, is this Seyron?' },
                { speaker: 'SOLDIER', text: 'We have Deiva. She’s safe here. We are the remaining military forces of our nation.' },
                { speaker: 'SOLDIER', text: 'We escaped and reached a safe area, far away from ERASE’s control. Travel south. Use this phone’s location to track us.' },
                { speaker: 'SEYRON', text: 'I have your location. I’ll be there in a few hours.' },
              ],
            });
            break;

          case 'MISSION_03_COMPLETE':
            markMissionComplete(3);
            engine.setScreen('MISSION_COMPLETE');
            setScreen('MISSION_COMPLETE');
            break;

          case 'MISSION_04_COMMANDER_PLEAD':
            triggerCall({
              incoming: false,
              callerName: 'ERASE COMMANDER',
              callerSubtitle: 'Wounded · Approach [F] Knockout or Shoot',
              signalStrength: 4,
              distorted: false,
              signalLost: false,
              pauseCombat: false,
              isVehicleCall: true,
              onCompleteKey: 'm4_plead_done',
              lines: [
                {
                  speaker: 'COMMANDER',
                  text: 'Please... I have a daughter. She was just 6 months old. I just had to see her once, please leave me.',
                },
              ],
            });
            break;

          case 'MISSION_04_COMMANDER_SHOT':
            break;

          case 'MISSION_04_COMMANDER_KNOCKOUT':
            markMissionComplete(4, {
              intelFound: true,
              unlockedWeapons: saveRef.current.unlockedWeapons.includes('vortex')
                ? saveRef.current.unlockedWeapons
                : [...saveRef.current.unlockedWeapons, 'vortex'],
            });
            break;

          case 'MISSION_04_COMPLETE':
            markMissionComplete(4);
            engine.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
            setCutscene({
              kicker: 'MISSION 04 · THE BROTHERHOOD',
              bg: 'dark',
              finishLabel: 'Complete Mission',
              slides: M4_BROTHERHOOD_SLIDES,
              onDone: () => {
                setCutscene(null);
                engine.setScreen('MISSION_COMPLETE');
                setScreen('MISSION_COMPLETE');
              },
            });
            break;

          case 'MISSION_05_OPEN_HACK':
            engine.setScreen('HACKING');
            setScreen('HACKING');
            break;

          case 'MISSION_05_COMPLETE':
            markMissionComplete(5);
            engine.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
            triggerCall({
              incoming: true,
              callerName: 'CAMP SOLDIER',
              callerSubtitle: 'Southern Frequency',
              signalStrength: 3,
              distorted: false,
              signalLost: false,
              pauseCombat: true,
              onCompleteKey: 'm5_done',
              lines: [
                { speaker: 'SOLDIER', text: 'Where are you? Have you reached?' },
                { speaker: 'SEYRON', text: 'I have your location. I’ll be there in a few hours.' },
              ],
            });
            break;

          case 'MISSION_06_GUN_DROP':
            engine.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
            setCutscene({
              kicker: 'LORD MURUGAN TEMPLE · FINAL SHOWDOWN',
              bg: 'temple',
              finishLabel: 'Engage Hand-to-Hand',
              slides: M6_GUN_DROP_SLIDES,
              onDone: () => {
                setCutscene(null);
                engine.startHandToHandPhase();
                setScreen('PLAYING');
              },
            });
            break;

          case 'MISSION_06_COMPLETE':
            markMissionComplete(6, { gameCompleted: true });
            engine.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
            setCutscene({
              kicker: 'MISSION 06 · THE SAVIOUR',
              bg: 'temple',
              finishLabel: 'Continue',
              slides: M6_AFTER_FIGHT_SLIDES,
              onDone: () => {
                setCutscene(null);
                triggerCall({
                  incoming: true,
                  callerName: 'UNKNOWN',
                  callerSubtitle: 'Blocked Origin',
                  signalStrength: 1,
                  distorted: true,
                  signalLost: false,
                  pauseCombat: true,
                  onCompleteKey: 'game_ending',
                  lines: [
                    { speaker: 'UNKNOWN', text: 'Hello, Seyron. Sorry... Lieutenant Seyron.' },
                    { speaker: 'UNKNOWN', text: 'You have done many things to defeat us. Unfortunately, no use. Do you think destroying WEAPON-Z will stop us?' },
                    { speaker: 'UNKNOWN', text: 'It was just a sample experiment. We have countless weapons to destroy humanity. You will understand this... And you will help me take the world under my control, Seyron.', distorted: true },
                    { speaker: 'SEYRON', text: 'BRING IT ON.' },
                  ],
                });
              },
            });
            break;

          case 'OPEN_KEYPAD':
            engine.setScreen('PAUSED');
            setKeypadDoor({ doorId: ev.doorId, label: ev.label, clue: ev.clue });
            break;

          case 'MISSION_FAILED':
            setFailReason(ev.reason);
            engine.setScreen('MISSION_FAILED');
            setScreen('MISSION_FAILED');
            break;
        }
      },
    });
    preloadAllEnvImages();
    preloadAllSprites();
    engineRef.current = engine;
    engine.setSettings(settings);
    engine.start();

    return () => {
      clearPendingTimers();
      engine.destroy();
      engineRef.current = null;
      audio.phoneRingStop();
      voiceManager.stop();
    };
  }, [clearPendingTimers, markMissionComplete, triggerCall]);

  // Sync settings to engine, voice manager & storage
  useEffect(() => {
    engineRef.current?.setSettings(settings);
    voiceManager.setVolume(settings.voiceVolume);
    writeSettings(settings);
  }, [settings]);

  // Global keyboard & mouse input bindings (mounted once using refs so mode transitions never drop keys)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const resetAllKeys = () => {
      engine.setInput({
        left: false,
        right: false,
        up: false,
        down: false,
        sprint: false,
        jump: false,
        crouch: false,
        shoot: false,
        reload: false,
        interact: false,
        takedown: false,
        mine: false,
        medkit: false,
        grenade: false,
        prone: false,
        h2hBlock: false,
      });
    };

    const mapKey = (code: string, down: boolean) => {
      const mode = snapModeRef.current;
      if (down) audio.unlock();
      if (code === 'Escape' && down) {
        if (keypadOpenRef.current) {
          setKeypadDoor(null);
          engine.setScreen('PLAYING');
          return;
        }
        setScreen((prev) => {
          if (prev === 'PLAYING') {
            engine.setScreen('PAUSED');
            return 'PAUSED';
          }
          if (prev === 'PAUSED') {
            engine.setScreen('PLAYING');
            return 'PLAYING';
          }
          return prev;
        });
        return;
      }

      if (keypadOpenRef.current) return;

      const partial: Partial<InputState> = {};
      if (code === 'KeyA' || code === 'ArrowLeft') partial.left = down;
      if (code === 'KeyD' || code === 'ArrowRight') partial.right = down;
      if (code === 'KeyW' || code === 'ArrowUp') partial.up = down;
      if (code === 'KeyS' || code === 'ArrowDown') {
        partial.down = down;
        partial.crouch = down;
      }
      if (code === 'KeyC') partial.crouch = down;
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        if (mode === 'HAND_TO_HAND' && down) partial.h2hDodge = true;
        else partial.sprint = down;
      }
      if (code === 'Space') {
        partial.jump = down;
        if (mode === 'VEHICLE_CHASE') partial.shoot = down;
        if (mode === 'HAND_TO_HAND' && down) partial.h2hJump = true;
      }
      if (code === 'KeyR') partial.reload = down;
      if (code === 'KeyE') partial.interact = down;
      if (code === 'KeyF') partial.takedown = down;
      if (code === 'KeyG') partial.mine = down;
      if (code === 'KeyV') partial.grenade = down;
      if (code === 'KeyZ') partial.prone = down;
      if (code === 'Enter' && down && mode === 'REUNION') engine.skipReunion();
      if (code === 'KeyH') {
        if (mode === 'HAND_TO_HAND' && down) partial.h2hHeavy = true;
        else partial.medkit = down;
      }
      if (code === 'KeyQ' && down) engine.cycleWeapon();
      if (code === 'Digit1' && down) engine.switchWeapon('rifle');
      if (code === 'Digit2' && down) engine.switchWeapon('pistol');
      if (code === 'Digit3' && down) engine.switchWeapon('shotgun');
      if (code === 'Digit4' && down) engine.switchWeapon('vortex');

      // Hand-to-hand keys
      if (code === 'KeyJ' && down) partial.h2hLight = true;
      if (code === 'KeyK' && down) partial.h2hKick = true;
      if (code === 'KeyL') partial.h2hBlock = down;
      if (code === 'KeyU' && down) partial.h2hCounter = true;
      if (code === 'KeyI' && down) partial.h2hBreak = true;

      if (Object.keys(partial).length > 0) {
        engine.setInput(partial);
      }
    };

    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      mapKey(e.code, true);
    };
    const onUp = (e: KeyboardEvent) => mapKey(e.code, false);

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', resetAllKeys);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', resetAllKeys);
    };
  }, []);

  const startMission = useCallback((id: MissionId) => {
    clearPendingTimers();
    audio.unlock();
    voiceManager.unlock();
    audio.uiClick();
    audio.phoneRingStop();
    voiceManager.stop();
    setShowWorldMap(false);
    setShowOpeningCinematic(false);
    setIntroStandalone(false);
    setKeypadDoor(null);
    setCutscene(null);
    setCall(IDLE_CALL);
    const engine = engineRef.current;
    if (!engine) return;
    engine.loadMission(id, saveRef.current.unlockedWeapons as WeaponId[], difficultyRef.current);

    if (id === 1) {
      // Launch full-screen animated Mission 01 opening cinematic directly (no text slide deck)
      engine.setScreen('CUTSCENE');
      setScreen('CUTSCENE');
      setShowOpeningCinematic(true);
      return;
    }

    engine.setScreen('MISSION_INTRO');
    setScreen('MISSION_INTRO');
    introTimerRef.current = window.setTimeout(() => {
      introTimerRef.current = null;
      if (id === 4) {
        setCutscene({
          kicker: 'MISSION 04 · CRASH SITE',
          bg: 'prison',
          finishLabel: 'Enter Prison',
          slides: M4_INTRO_SLIDES,
          onDone: () => {
            setCutscene(null);
            engine.setScreen('PLAYING');
            setScreen('PLAYING');
          },
        });
        setScreen('CUTSCENE');
      } else {
        engine.setScreen('PLAYING');
        setScreen('PLAYING');
      }
    }, 1800);
  }, [clearPendingTimers]);

  const handleNewGame = () => {
    const fresh = resetSave(settings.difficulty);
    setSave(fresh);
    startMission(1);
  };

  const handleCallFinish = () => {
    if (callFinishTimerRef.current !== null) {
      window.clearTimeout(callFinishTimerRef.current);
      callFinishTimerRef.current = null;
    }
    audio.phoneRingStop();
    voiceManager.stop();
    const key = call.onCompleteKey;
    setCall(IDLE_CALL);
    const engine = engineRef.current;
    if (!engine) return;

    if (key === 'm1_done') {
      markMissionComplete(1);
      engine.setScreen('MISSION_COMPLETE');
      setScreen('MISSION_COMPLETE');
    } else if (key === 'm3_resume') {
      engine.setChasePausedForCall(false);
    } else if (key === 'm5_done') {
      engine.setScreen('MISSION_COMPLETE');
      setScreen('MISSION_COMPLETE');
    } else if (key === 'game_ending') {
      engine.setScreen('ENDING');
      setScreen('ENDING');
    }
  };
  handleCallFinishRef.current = handleCallFinish;

  const handleCallAdvance = () => {
    if (call.lineIndex + 1 >= call.lines.length) {
      if (call.onCompleteKey === 'm1_done' && !call.signalLost) {
        audio.signalStatic();
        setCall((prev) => ({ ...prev, signalLost: true, signalStrength: 0 }));
        if (callFinishTimerRef.current !== null) window.clearTimeout(callFinishTimerRef.current);
        callFinishTimerRef.current = window.setTimeout(() => {
          callFinishTimerRef.current = null;
          handleCallFinishRef.current();
        }, 1200);
        return;
      }
      handleCallFinish();
    } else {
      const nextIdx = call.lineIndex + 1;
      setCall((prev) => ({
        ...prev,
        lineIndex: nextIdx,
        signalStrength: prev.onCompleteKey === 'm1_done' && nextIdx >= 4 ? 1 : prev.signalStrength,
      }));
    }
  };

  const activeMissionMeta = MISSIONS[(snap?.missionId || 1) - 1];

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#05080d]"
      onPointerMove={(e) => {
        if (screen === 'PLAYING') {
          engineRef.current?.setInput({
            mouseScreenX: e.clientX,
            mouseScreenY: e.clientY,
            useMouseAim: true,
          });
        }
      }}
      onPointerDown={(e) => {
        if (screen === 'PLAYING' && e.target === canvasRef.current) {
          audio.unlock();
          engineRef.current?.setInput({
            shoot: true,
            mouseScreenX: e.clientX,
            mouseScreenY: e.clientY,
            useMouseAim: true,
          });
        }
      }}
      onPointerUp={() => {
        engineRef.current?.setInput({ shoot: false });
      }}
      onPointerCancel={() => {
        engineRef.current?.setInput({ shoot: false });
      }}
    >
      {/* Always-mounted full-viewport 2D Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full touch-none" />

      {/* ERASE Cinematic 8-Stage Title Reveal */}
      {screen === 'LOADING' && (
        <EraseLoadingScreen
          isReplay={titleReplay}
          onComplete={() => {
            setTitleReplay(false);
            setScreen('MENU');
            engineRef.current?.setScreen('MENU');
          }}
        />
      )}

      {/* Main Menu */}
      {screen === 'MENU' && (
        <MainMenu
          save={save}
          difficulty={settings.difficulty}
          onChangeDifficulty={(d) => {
            setSettings((prev) => ({ ...prev, difficulty: d }));
            setSave((prev) => {
              const updated = { ...prev, difficulty: d };
              writeSave(updated);
              return updated;
            });
          }}
          onNewGame={handleNewGame}
          onContinue={() => startMission(save.lastMission)}
          onSelectMission={(id) => startMission(id)}
          onOpenWorldMap={() => setShowWorldMap(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenCredits={() => setShowCredits(true)}
          onWatchIntro={() => {
            audio.unlock();
            voiceManager.unlock();
            audio.uiClick();
            setIntroStandalone(true);
            setShowOpeningCinematic(true);
            engineRef.current?.setScreen('CUTSCENE');
            setScreen('CUTSCENE');
          }}
          onReplayTitle={() => {
            audio.unlock();
            audio.uiClick();
            setTitleReplay(true);
            engineRef.current?.setScreen('LOADING');
            setScreen('LOADING');
          }}
        />
      )}

      {/* Mission Introduction Banner */}
      {screen === 'MISSION_INTRO' && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/92 p-6 text-center">
          <p className="font-mono-num text-xs tracking-[0.35em] text-red-500">
            {activeMissionMeta.code}
          </p>
          <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-wider text-slate-50 mt-2">
            {activeMissionMeta.title}
          </h1>
          <p className="text-sm text-slate-400 mt-4 max-w-md">{activeMissionMeta.objective}</p>
        </div>
      )}

      {/* Active HUD */}
      {screen === 'PLAYING' && snap && (
        <GameHud
          snap={snap}
          settings={settings}
          onPause={() => {
            engineRef.current?.setScreen('PAUSED');
            setScreen('PAUSED');
          }}
          onSwitchWeapon={(id) => engineRef.current?.switchWeapon(id)}
          onCycleWeapon={() => engineRef.current?.cycleWeapon()}
          onInput={(partial) => engineRef.current?.setInput(partial)}
          onUseMedkit={() => engineRef.current?.useMedkit()}
          onPlantMine={() => engineRef.current?.plantMine()}
          onThrowGrenade={() => engineRef.current?.throwGrenade()}
          onReload={() => engineRef.current?.triggerReload()}
        />
      )}

      {/* Click anywhere during Mission 06 live reunion to advance */}
      {screen === 'PLAYING' && snap?.mode === 'REUNION' && (
        <div
          className="fixed inset-0 z-30 cursor-pointer"
          onClick={() => engineRef.current?.skipReunion()}
        />
      )}

      {/* Tactical Numeric Keypad Modal for Locked Doors */}
      {keypadDoor && (
        <KeypadModal
          label={keypadDoor.label}
          clue={keypadDoor.clue}
          onUnlock={(code) => engineRef.current?.submitKeypadCode(keypadDoor.doorId, code) ?? false}
          onClose={() => {
            setKeypadDoor(null);
            engineRef.current?.setScreen('PLAYING');
          }}
        />
      )}

      {/* Mission 05 Interactive 3-Stage Hacking Console */}
      {screen === 'HACKING' && (
        <HackingMinigame
          onSuccess={() => {
            engineRef.current?.startTurretPOV();
            setScreen('PLAYING');
          }}
          onCancel={() => {
            engineRef.current?.setScreen('PLAYING');
            setScreen('PLAYING');
          }}
        />
      )}

      {/* Full-Screen Animated Mission 01 Opening Cinematic */}
      {screen === 'CUTSCENE' && showOpeningCinematic && (
        <StoryIntro
          onComplete={() => {
            setShowOpeningCinematic(false);
            if (introStandalone) {
              setIntroStandalone(false);
              engineRef.current?.setScreen('MENU');
              setScreen('MENU');
            } else {
              engineRef.current?.setScreen('PLAYING');
              setScreen('PLAYING');
            }
          }}
        />
      )}

      {/* Other Mission Cutscene Overlays */}
      {screen === 'CUTSCENE' && !showOpeningCinematic && cutscene && (
        <CinematicOverlay
          kicker={cutscene.kicker}
          slides={cutscene.slides}
          backgroundVariant={cutscene.bg}
          finishLabel={cutscene.finishLabel}
          onFinish={cutscene.onDone}
        />
      )}

      {/* Pause Menu */}
      {screen === 'PAUSED' && (
        <PauseMenu
          onResume={() => {
            engineRef.current?.setScreen('PLAYING');
            setScreen('PLAYING');
          }}
          onRestart={() => startMission(snap?.missionId || 1)}
          onSettings={() => setShowSettings(true)}
          onMainMenu={() => {
            clearPendingTimers();
            setKeypadDoor(null);
            setCutscene(null);
            setCall(IDLE_CALL);
            audio.phoneRingStop();
            voiceManager.stop();
            engineRef.current?.setScreen('MENU');
            setScreen('MENU');
          }}
        />
      )}

      {/* Mission Complete Screen */}
      {screen === 'MISSION_COMPLETE' && snap && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/88 p-6 text-center">
          <p className="font-mono-num text-xs tracking-[0.3em] text-emerald-400">
            {activeMissionMeta.code} COMPLETE
          </p>
          <h2 className="font-display text-5xl sm:text-6xl font-bold tracking-wider text-slate-50 mt-2">
            {activeMissionMeta.subtitle}
          </h2>
          {snap.missionId === 2 && (
            <p className="text-sm text-amber-300 mt-3">World Map Unlocked · Route to South Tracked</p>
          )}
          <div className="flex items-center gap-3 mt-8 flex-wrap justify-center">
            {snap.missionId < 6 && (
              <button
                onClick={() => startMission((snap.missionId + 1) as MissionId)}
                className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-display text-lg font-bold tracking-wider cursor-pointer"
              >
                Next Mission
              </button>
            )}
            {save.worldMapUnlocked && (
              <button
                onClick={() => setShowWorldMap(true)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium border border-slate-600 cursor-pointer"
              >
                World Map
              </button>
            )}
            <button
              onClick={() => {
                engineRef.current?.setScreen('MENU');
                setScreen('MENU');
              }}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm border border-slate-700 cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Mission Failed Screen */}
      {screen === 'MISSION_FAILED' && snap && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/90 p-6 text-center">
          <p className="font-mono-num text-xs tracking-[0.3em] text-red-500">MISSION FAILED</p>
          <h2 className="font-display text-5xl font-bold tracking-wider text-slate-100 mt-2">
            {activeMissionMeta.title}
          </h2>
          <p className="text-sm text-slate-400 mt-3 max-w-md">{failReason}</p>
          <div className="flex items-center gap-3 mt-8">
            <button
              onClick={() => startMission(snap.missionId)}
              className="px-6 py-2.5 bg-red-700 hover:bg-red-600 text-white font-display text-lg font-bold tracking-wider cursor-pointer"
            >
              Retry Mission
            </button>
            <button
              onClick={() => {
                engineRef.current?.setScreen('MENU');
                setScreen('MENU');
              }}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm border border-slate-700 cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Final Game Ending Screen */}
      {screen === 'ENDING' && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#040508] p-6 text-center">
          <SeyronTitleCard stage={8} lettersLocked={6} variant="ending" />
          <p className="font-mono-num text-sm tracking-[0.3em] text-slate-300 mt-8">
            GAME COMPLETED
          </p>
          <button
            onClick={() => {
              engineRef.current?.setScreen('CUTSCENE');
              setScreen('CUTSCENE');
              setCutscene({
                kicker: 'POST-CREDIT SCENE',
                bg: 'rooftop',
                finishLabel: 'Return to Menu',
                slides: SEQUEL_TEASER_SLIDES,
                onDone: () => {
                  setCutscene(null);
                  engineRef.current?.setScreen('MENU');
                  setScreen('MENU');
                },
              });
            }}
            className="mt-10 px-6 py-3 bg-red-700 hover:bg-red-600 text-white font-display text-lg font-bold tracking-wider cursor-pointer"
          >
            Watch Post-Credit Scene
          </button>
        </div>
      )}

      {/* Reusable Phone & Dialogue Overlay */}
      <PhoneCallOverlay
        call={call}
        onAnswer={() => {
          audio.phoneRingStop();
          setCall((prev) => ({ ...prev, answered: true }));
        }}
        onAdvance={handleCallAdvance}
        onEnd={handleCallFinish}
      />

      {/* World Map Modal */}
      {showWorldMap && (
        <WorldMapModal
          save={save}
          onSelectMission={(id) => startMission(id)}
          onClose={() => setShowWorldMap(false)}
        />
      )}

      {/* Settings & Credits Modals */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
    </div>
  );
}
