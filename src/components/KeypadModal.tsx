import React, { useEffect, useState } from 'react';
import { Lock, Unlock, X } from 'lucide-react';

interface KeypadModalProps {
  label: string;
  clue?: string;
  onUnlock: (code: string) => boolean;
  onClose: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];

export const KeypadModal: React.FC<KeypadModalProps> = ({ label, clue, onUnlock, onClose }) => {
  const [entry, setEntry] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [unlocked, setUnlocked] = useState(false);

  const submit = (code: string) => {
    if (!code) return;
    const ok = onUnlock(code);
    if (ok) {
      setUnlocked(true);
      setErrorMsg('');
      window.setTimeout(() => onClose(), 420);
    } else {
      setErrorMsg('ACCESS DENIED — ALERT TRIGGERED');
      setEntry('');
    }
  };

  const pressKey = (k: string) => {
    if (unlocked) return;
    if (k === 'CLR') {
      setEntry('');
      setErrorMsg('');
      return;
    }
    if (k === 'OK') {
      submit(entry);
      return;
    }
    if (entry.length < 6) {
      const next = entry + k;
      setEntry(next);
      setErrorMsg('');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'Backspace') setEntry((prev) => prev.slice(0, -1));
      else if (e.key === 'Enter') submit(entry);
      else if (/^[0-9]$/.test(e.key) && entry.length < 6) {
        setEntry((prev) => prev + e.key);
        setErrorMsg('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-[300px] bg-[#0b1017] border border-slate-600 shadow-2xl p-4">
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-2 mb-3">
          <div className="flex items-center gap-2">
            {unlocked ? (
              <Unlock className="w-4 h-4 text-emerald-400" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400" />
            )}
            <span className="font-display text-sm font-bold tracking-wider text-slate-100 uppercase">
              {label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close keypad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {clue && (
          <p className="text-[11px] font-mono-num text-amber-300/90 bg-amber-950/35 border border-amber-800/50 px-2.5 py-1.5 mb-3">
            CLUE: {clue}
          </p>
        )}

        <div
          className={`h-11 flex items-center justify-center font-mono-num text-2xl tracking-[0.42em] border mb-2 ${
            unlocked
              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
              : errorMsg
                ? 'bg-red-950/60 border-red-500 text-red-200'
                : 'bg-slate-950 border-slate-700 text-slate-100'
          }`}
        >
          {unlocked ? 'OPEN' : entry.padEnd(4, '·')}
        </div>

        {errorMsg ? (
          <p className="text-[10px] font-mono-num text-red-400 text-center mb-2 h-4">{errorMsg}</p>
        ) : (
          <div className="h-4 mb-2" />
        )}

        <div className="grid grid-cols-3 gap-1.5">
          {KEYS.map((k) => (
            <button
              key={k}
              onClick={() => pressKey(k)}
              className={`h-11 font-mono-num text-sm font-bold border transition-colors cursor-pointer ${
                k === 'OK'
                  ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 border-amber-400'
                  : k === 'CLR'
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-100 border-slate-700'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
