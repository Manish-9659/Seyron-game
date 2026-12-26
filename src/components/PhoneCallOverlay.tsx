import React, { useEffect, useState } from 'react';
import { Phone, PhoneOff, Radio, Signal, SignalLow, SignalZero, Volume2 } from 'lucide-react';
import { audio } from '../game/audio';
import { PhoneCallState } from '../game/types';
import { voiceManager } from '../game/voice';

interface PhoneCallOverlayProps {
  call: PhoneCallState;
  onAnswer: () => void;
  onAdvance: () => void;
  onEnd: () => void;
}

export const PhoneCallOverlay: React.FC<PhoneCallOverlayProps> = ({
  call,
  onAnswer,
  onAdvance,
  onEnd,
}) => {
  const [typed, setTyped] = useState('');
  const [doneTyping, setDoneTyping] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ready, setReady] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);

  const currentLine = call.lines[call.lineIndex];

  // Preload upcoming dialogue lines immediately when call becomes active
  useEffect(() => {
    if (!call.active || !call.lines.length) return;
    void voiceManager.loadIndex().then(() => {
      call.lines.forEach((l) => {
        void voiceManager.preload(l.speaker, l.text);
      });
    });
  }, [call.active, call.lines]);

  useEffect(() => {
    if (!call.active || !call.answered || !currentLine) {
      voiceManager.stop();
      setSpeaking(false);
      setReady(false);
      setVoiceUnavailable(false);
      return;
    }

    setTyped('');
    setDoneTyping(false);
    setSpeaking(false);
    setReady(false);
    setVoiceUnavailable(false);

    let timer: number | null = null;
    let cancelled = false;

    const startTyping = (durationSec?: number) => {
      if (cancelled) return;
      setReady(true);
      const text = currentLine.text;
      const totalMs = durationSec
        ? Math.max(800, durationSec * 920)
        : Math.max(650, text.length * (currentLine.distorted ? 32 : 24));
      const charDelay = Math.max(14, Math.floor(totalMs / Math.max(1, text.length)));
      let idx = 0;
      timer = window.setInterval(() => {
        idx++;
        setTyped(text.slice(0, idx));
        if (idx >= text.length) {
          if (timer !== null) window.clearInterval(timer);
          setDoneTyping(true);
        }
      }, charDelay);
      if (currentLine.distorted) audio.signalStatic();
    };

    void voiceManager.speak(currentLine.speaker, currentLine.text, {
      onStart: (dur) => {
        if (cancelled) return;
        setSpeaking(true);
        startTyping(dur);
      },
      onEnd: () => {
        if (cancelled) return;
        setSpeaking(false);
        setTyped(currentLine.text);
        setDoneTyping(true);
      },
      onUnavailable: () => {
        if (cancelled) return;
        setSpeaking(false);
        setVoiceUnavailable(true);
        startTyping();
      },
    });

    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [call.active, call.answered, call.lineIndex, currentLine]);

  useEffect(() => {
    if (!call.active) voiceManager.stop();
  }, [call.active]);

  if (!call.active) return null;

  const isDeiva = call.callerName.toUpperCase().includes('DEIVA');
  const isUnknown = call.callerName.toUpperCase().includes('UNKNOWN');
  const isSeyronSpeaking = currentLine?.speaker?.toUpperCase() === 'SEYRON';

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end pointer-events-none">
      {!call.answered ? (
        <div className="pointer-events-auto self-center my-auto w-[90vw] max-w-sm bg-[#090d14]/95 border border-slate-700/90 p-5 shadow-2xl">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
            <span>Incoming Call</span>
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              {call.signalStrength >= 3 ? (
                <Signal className="w-4 h-4 text-slate-200" />
              ) : call.signalStrength > 0 ? (
                <SignalLow className="w-4 h-4 text-amber-400" />
              ) : (
                <SignalZero className="w-4 h-4 text-red-500" />
              )}
              {call.signalLost ? 'NO SIGNAL' : 'ENCRYPTED'}
            </span>
          </div>

          <div className="flex flex-col items-center text-center py-2">
            {/* Explicitly NO face/photograph for Deiva or Unknown caller */}
            {!isDeiva && !isUnknown && (
              <div className="w-12 h-12 rounded-full border border-slate-600 bg-slate-900 flex items-center justify-center mb-2.5">
                <Radio className="w-5 h-5 text-slate-300" />
              </div>
            )}
            <h2 className="font-display text-2xl font-bold tracking-wider text-slate-100">
              {call.callerName}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{call.callerSubtitle}</p>
          </div>

          <div className="flex items-center justify-center gap-3 mt-5">
            <button
              onClick={onAnswer}
              className="flex items-center gap-2 px-5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              Answer
            </button>
            <button
              onClick={onEnd}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-red-900 text-slate-200 text-xs font-semibold tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              Ignore
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto w-full max-w-2xl mx-auto mb-4 px-3">
          <div className={`bg-[#070b12]/94 border ${call.signalLost ? 'border-red-600/80' : 'border-slate-700/85'} px-4 py-3 shadow-2xl`}>
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <Volume2 className={`w-3.5 h-3.5 shrink-0 ${speaking ? 'text-amber-400' : 'text-slate-500'}`} />
                <span className="font-display text-xs font-bold tracking-[0.18em] text-amber-400 truncate">
                  {currentLine?.speaker}
                </span>
                <span className="text-[10px] text-slate-500">·</span>
                <span className="text-[10px] text-slate-400 truncate">
                  {voiceUnavailable ? 'No voice recording · captions' : call.callerName}
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="flex items-end gap-0.5 h-3" aria-label="Signal Strength">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className={`w-1 ${
                        bar <= call.signalStrength && !call.signalLost
                          ? bar === 1
                            ? 'bg-red-500'
                            : 'bg-slate-200'
                          : 'bg-slate-800'
                      }`}
                      style={{ height: `${bar * 25}%` }}
                    />
                  ))}
                </div>
                {call.signalLost ? (
                  <span className="text-[10px] font-mono-num font-bold text-red-500">SIGNAL LOST</span>
                ) : (
                  <button
                    onClick={() => {
                      voiceManager.stop();
                      onEnd();
                    }}
                    className="text-[10px] text-slate-400 hover:text-red-400 cursor-pointer"
                  >
                    Skip
                  </button>
                )}
              </div>
            </div>

            <div className={`flex items-center justify-between gap-3 ${currentLine?.distorted || call.signalLost ? 'animate-signal-glitch' : ''}`}>
              {isSeyronSpeaking && (
                <img
                  src="/assets/characters/seyron/portrait_closeup.jpg"
                  alt="Seyron"
                  className="w-11 h-11 object-cover border border-slate-600/80 shrink-0"
                />
              )}
              <p className="text-sm sm:text-base text-slate-100 leading-snug flex-1 min-w-0">
                {ready ? (
                  <>
                    {typed}
                    {!doneTyping && <span className="inline-block w-1.5 h-3.5 bg-slate-200 ml-1 align-middle" />}
                  </>
                ) : (
                  <span className="text-xs text-slate-400">Loading dialogue…</span>
                )}
              </p>
              <button
                disabled={!ready}
                onClick={() => {
                  if (!ready) return;
                  if (!doneTyping && currentLine) {
                    setTyped(currentLine.text);
                    setDoneTyping(true);
                  } else {
                    voiceManager.stop();
                    onAdvance();
                  }
                }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-white disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 text-[11px] font-bold tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {call.lineIndex + 1 >= call.lines.length ? 'Done' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
