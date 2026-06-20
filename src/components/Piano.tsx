import React, { useState, useEffect, useCallback } from 'react';
import { PIANO_KEYS, WHITE_KEYS, BLACK_KEYS, PianoKey } from '@/utils/pianoKeys';
import { useAudio } from '@/hooks/useAudio';
import { useRecordingStore } from '@/store/recordingStore';

interface PianoProps {
  onNotePlay?: (note: PianoKey) => void;
}

const Piano: React.FC<PianoProps> = ({ onNotePlay }) => {
  const { playNote, stopNote } = useAudio();
  const { isRecording, noteOn, noteOff } = useRecordingStore();
  const [activeKeys, setActiveKeys] = useState<Set<string>>(new Set());

  const handleKeyDown = useCallback((pianoKey: PianoKey) => {
    if (activeKeys.has(pianoKey.note)) return;
    setActiveKeys(prev => new Set(prev).add(pianoKey.note));
    playNote(pianoKey);
    if (isRecording) {
      noteOn(pianoKey.note, 0);
    }
    onNotePlay?.(pianoKey);
  }, [activeKeys, playNote, isRecording, noteOn, onNotePlay]);

  const handleKeyUp = useCallback((pianoKey: PianoKey) => {
    if (!activeKeys.has(pianoKey.note)) return;
    setActiveKeys(prev => {
      const next = new Set(prev);
      next.delete(pianoKey.note);
      return next;
    });
    const endTime = stopNote(pianoKey);
    if (isRecording) {
      noteOff(pianoKey.note, pianoKey.key, pianoKey.frequency, endTime);
    }
  }, [activeKeys, stopNote, isRecording, noteOff]);

  useEffect(() => {
    const handleKeyboardDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const pianoKey = PIANO_KEYS.find(k => k.key === key);
      if (pianoKey) handleKeyDown(pianoKey);
    };
    const handleKeyboardUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const pianoKey = PIANO_KEYS.find(k => k.key === key);
      if (pianoKey) handleKeyUp(pianoKey);
    };

    window.addEventListener('keydown', handleKeyboardDown);
    window.addEventListener('keyup', handleKeyboardUp);
    return () => {
      window.removeEventListener('keydown', handleKeyboardDown);
      window.removeEventListener('keyup', handleKeyboardUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  const whiteKeyWidth = 'w-9 sm:w-11 md:w-12 lg:w-14';
  const whiteKeyHeight = 'h-40 sm:h-48 md:h-56 lg:h-64';
  const blackKeyWidth = 'w-5 sm:w-6 md:w-7 lg:w-9';
  const blackKeyHeight = 'h-24 sm:h-28 md:h-32 lg:h-40';

  const blackKeyOffsets: Record<string, string> = {
    'C#3': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'D#3': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'F#3': 'ml-5 sm:ml-6 md:ml-6 lg:ml-8',
    'G#3': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'A#3': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'C#4': 'ml-5 sm:ml-6 md:ml-7 lg:ml-8',
    'D#4': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'F#4': 'ml-5 sm:ml-6 md:ml-7 lg:ml-8',
    'G#4': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
    'A#4': 'ml-4 sm:ml-5 md:ml-5 lg:ml-6',
  };

  const touchMoveHandler = useCallback((e: React.TouchEvent, keys: PianoKey[], type: 'white' | 'black') => {
    e.preventDefault();
    const touches = e.touches;
    const currentlyActive = new Set<string>();

    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i];
      const element = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
      if (!element) continue;
      const btn = element.closest('button[data-note]') as HTMLButtonElement | null;
      if (!btn) continue;
      const note = btn.getAttribute('data-note');
      const key = type === 'white'
        ? WHITE_KEYS.find(k => k.note === note)
        : BLACK_KEYS.find(k => k.note === note);
      if (note) currentlyActive.add(note);
      if (key && !activeKeys.has(note!)) {
        handleKeyDown(key);
      }
    }

    const keyList = type === 'white' ? WHITE_KEYS : BLACK_KEYS;
    keyList.forEach(key => {
      if (activeKeys.has(key.note) && !currentlyActive.has(key.note)) {
        handleKeyUp(key);
      }
    });
  }, [activeKeys, handleKeyDown, handleKeyUp]);

  return (
    <div className="relative select-none touch-none">
      <div className="relative flex">
        {WHITE_KEYS.map((pianoKey) => {
          const isActive = activeKeys.has(pianoKey.note);
          const octaveLabel = pianoKey.note === 'C3' || pianoKey.note === 'C4' || pianoKey.note === 'C5';
          return (
            <button
              key={pianoKey.note}
              data-note={pianoKey.note}
              className={`relative ${whiteKeyWidth} ${whiteKeyHeight} mx-0.5 rounded-b-2xl transition-all duration-75 flex flex-col items-center justify-end pb-2 group
                ${isActive
                  ? 'transform translate-y-1'
                  : 'hover:-translate-y-0.5 active:translate-y-0.5'
                }
              `}
              style={{
                background: isActive
                  ? `linear-gradient(180deg, ${pianoKey.color}33 0%, ${pianoKey.color}66 50%, ${pianoKey.color}88 100%)`
                  : 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 80%, #cbd5e1 100%)',
                boxShadow: isActive
                  ? `0 0 20px ${pianoKey.color}, 0 0 40px ${pianoKey.color}66, inset 0 -2px 4px rgba(0,0,0,0.2)`
                  : '0 4px 8px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255,255,255,0.8)',
                border: `1px solid ${isActive ? pianoKey.color : '#94a3b8'}`,
                minWidth: octaveLabel ? undefined : undefined,
              }}
              onMouseDown={() => handleKeyDown(pianoKey)}
              onMouseUp={() => handleKeyUp(pianoKey)}
              onMouseLeave={() => { if (activeKeys.has(pianoKey.note)) handleKeyUp(pianoKey); }}
              onTouchStart={(e) => { e.preventDefault(); handleKeyDown(pianoKey); }}
              onTouchEnd={(e) => { e.preventDefault(); handleKeyUp(pianoKey); }}
              onTouchMove={(e) => touchMoveHandler(e, WHITE_KEYS, 'white')}
            >
              <span className="text-[9px] sm:text-[10px] md:text-xs font-bold uppercase" style={{ color: isActive ? pianoKey.color : '#64748b' }}>
                {pianoKey.key}
              </span>
              <span className="text-[8px] sm:text-[9px] md:text-[10px] mt-0.5" style={{ color: isActive ? pianoKey.color : '#94a3b8' }}>
                {pianoKey.note}
              </span>
            </button>
          );
        })}
      </div>

      <div className="absolute top-0 left-0 flex pointer-events-none">
        {BLACK_KEYS.map((pianoKey) => {
          const isActive = activeKeys.has(pianoKey.note);
          return (
            <React.Fragment key={pianoKey.note}>
              {(pianoKey.note === 'F#3' || pianoKey.note === 'F#4') && <div className={`${whiteKeyWidth} mx-0.5`} />}
              <button
                data-note={pianoKey.note}
                className={`relative z-10 pointer-events-auto ${blackKeyWidth} ${blackKeyHeight} rounded-b-xl transition-all duration-75 flex flex-col items-center justify-end pb-1
                  ${isActive ? 'transform translate-y-1' : 'hover:-translate-y-0.5 active:translate-y-0.5'}
                  ${blackKeyOffsets[pianoKey.note] || ''}
                `}
                style={{
                  background: isActive
                    ? `linear-gradient(180deg, ${pianoKey.color} 0%, ${pianoKey.color}cc 100%)`
                    : 'linear-gradient(180deg, #475569 0%, #1e293b 80%, #0f172a 100%)',
                  boxShadow: isActive
                    ? `0 0 15px ${pianoKey.color}, 0 0 30px ${pianoKey.color}80, inset 0 -2px 4px rgba(0,0,0,0.3)`
                    : '0 4px 8px rgba(0,0,0,0.5), inset 0 -2px 4px rgba(0,0,0,0.3), inset 0 1px 2px rgba(255,255,255,0.1)',
                  border: `1px solid ${isActive ? pianoKey.color : '#334155'}`,
                }}
                onMouseDown={() => handleKeyDown(pianoKey)}
                onMouseUp={() => handleKeyUp(pianoKey)}
                onMouseLeave={() => { if (activeKeys.has(pianoKey.note)) handleKeyUp(pianoKey); }}
                onTouchStart={(e) => { e.preventDefault(); handleKeyDown(pianoKey); }}
                onTouchEnd={(e) => { e.preventDefault(); handleKeyUp(pianoKey); }}
                onTouchMove={(e) => touchMoveHandler(e, BLACK_KEYS, 'black')}
              >
                <span className="text-[8px] sm:text-[9px] md:text-[10px] font-bold uppercase text-white/90">
                  {pianoKey.key}
                </span>
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default Piano;
