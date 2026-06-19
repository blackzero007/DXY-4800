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

  const whiteKeyWidth = 'w-14 sm:w-16 md:w-18 lg:w-20';
  const whiteKeyHeight = 'h-56 sm:h-64 md:h-72 lg:h-80';
  const blackKeyWidth = 'w-8 sm:w-10 md:w-12';
  const blackKeyHeight = 'h-36 sm:h-40 md:h-44 lg:h-48';

  const blackKeyOffsets: Record<string, string> = {
    'C#4': 'ml-7 sm:ml-8 md:ml-9 lg:ml-10',
    'D#4': 'ml-7 sm:ml-8 md:ml-9 lg:ml-10',
    'F#4': 'ml-14 sm:ml-16 md:ml-18 lg:ml-20',
    'G#4': 'ml-7 sm:ml-8 md:ml-9 lg:ml-10',
    'A#4': 'ml-7 sm:ml-8 md:ml-9 lg:ml-10',
  };

  return (
    <div className="relative select-none">
      <div className="relative flex">
        {WHITE_KEYS.map((pianoKey) => {
          const isActive = activeKeys.has(pianoKey.note);
          return (
            <button
              key={pianoKey.note}
              className={`relative ${whiteKeyWidth} ${whiteKeyHeight} mx-0.5 rounded-b-2xl transition-all duration-75 flex flex-col items-center justify-end pb-4 group
                ${isActive
                  ? 'transform translate-y-1'
                  : 'hover:-translate-y-0.5'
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
              }}
              onMouseDown={() => handleKeyDown(pianoKey)}
              onMouseUp={() => handleKeyUp(pianoKey)}
              onMouseLeave={() => { if (activeKeys.has(pianoKey.note)) handleKeyUp(pianoKey); }}
              onTouchStart={(e) => { e.preventDefault(); handleKeyDown(pianoKey); }}
              onTouchEnd={(e) => { e.preventDefault(); handleKeyUp(pianoKey); }}
            >
              <span className="text-xs md:text-sm font-bold uppercase" style={{ color: isActive ? pianoKey.color : '#64748b' }}>
                {pianoKey.key}
              </span>
              <span className="text-[10px] md:text-xs mt-1" style={{ color: isActive ? pianoKey.color : '#94a3b8' }}>
                {pianoKey.note.replace('4', '').replace('5', '')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="absolute top-0 left-0 flex">
        {BLACK_KEYS.map((pianoKey) => {
          const isActive = activeKeys.has(pianoKey.note);
          return (
            <React.Fragment key={pianoKey.note}>
              {pianoKey.note === 'F#4' && <div className={`${whiteKeyWidth} mx-0.5`} />}
              <button
                className={`relative z-10 ${blackKeyWidth} ${blackKeyHeight} rounded-b-xl transition-all duration-75 flex flex-col items-center justify-end pb-2
                  ${isActive ? 'transform translate-y-1' : 'hover:-translate-y-0.5'}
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
              >
                <span className="text-[10px] md:text-xs font-bold uppercase text-white/90">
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
