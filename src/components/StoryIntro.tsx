import React, { useEffect, useState } from 'react';
import { voiceManager } from '../game/voice';
import { OpeningCinematic } from './OpeningCinematic';

const STORY = [
  { title: 'THE WORLD HAS FALLEN', text: 'An organization called ERASE has taken control of the whole world.' },
  { title: 'ONE NATION REMAINS', text: 'Only one nation still stands. Ours.' },
  { title: 'THE LAST DAY', text: 'Today, even that last nation is falling.' },
  { title: 'LIEUTENANT SEYRON', text: 'Behind a broken wall lies one soldier, shot in the shoulder and the leg.' },
  { title: 'ONE PROMISE', text: 'He has lost everything. But his daughter is waiting. He must survive.' },
];

export const StoryIntro: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const scene = STORY[step];

  useEffect(() => {
    if (!scene) return;
    let live = true;
    let timer = 0;
    const startedAt = Date.now();
    // Keep each card on screen long enough to read, even if audio is off.
    const next = () => {
      const wait = Math.max(600, 3800 - (Date.now() - startedAt));
      timer = window.setTimeout(() => live && setStep((s) => s + 1), wait);
    };
    voiceManager.unlock();
    void voiceManager.speak('SOLDIER', scene.text, { onEnd: next, onUnavailable: next }, `STORY_0${step + 1}`);
    return () => {
      live = false;
      window.clearTimeout(timer);
      voiceManager.stop();
    };
  }, [step]);

  if (!scene) return <OpeningCinematic onComplete={onComplete} />;

  return (
    <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center px-6 text-center">
      <style>{`@keyframes storyIn{from{opacity:0;transform:translateY(18px) scale(.97)}to{opacity:1;transform:none}}`}</style>
      <div key={step} style={{ animation: 'storyIn 900ms ease-out both' }}>
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-widest text-red-500">{scene.title}</h2>
        <p className="mt-4 max-w-xl mx-auto text-lg sm:text-2xl text-slate-100">{scene.text}</p>
      </div>
      <button
        onClick={() => setStep(STORY.length)}
        className="absolute bottom-6 right-6 px-4 py-2 border border-slate-600 text-slate-300 text-sm cursor-pointer"
      >
        SKIP STORY
      </button>
    </div>
  );
};
