import React, { useState, useEffect, useCallback } from 'react';
import {
  DUET_LEFT_KEYS,
  DUET_RIGHT_KEYS,
  DUET_LEFT_WHITE_KEYS,
  DUET_LEFT_BLACK_KEYS,
  DUET_RIGHT_WHITE_KEYS,
  DUET_RIGHT_BLACK_KEYS,
  DUET_KEY_TO_NOTE,
  PianoKey,
} from '@/utils/pianoKeys';
import { useAudio } from '@/hooks/useAudio';
import { useDuetRecordingStore } from '@/store/duetRecordingStore';

interface DuetPianoProps {
  onNotePlay?: (note: PianoKey, channel: 'left' | 'right') => void;
}

const DuetPiano: React.FC<DuetPianoProps> = ({ onNotePlay }) => {
  const { playNote, stopNote } = useAudio();
  const { isRecording, noteOn, noteOff } = useDuetRecordingStore();
  const [activeLeftKeys, setActiveLeftKeys] = useState<Set<string>>(new Set());
  const [activeRightKeys, setActiveRightKeys] = useState<Set<string>>(new Set());

  const handleLeftKeyDown = useCallback((pianoKey: PianoKey) => {
    if (activeLeftKeys.has(pianoKey.note)) return;
    setActiveLeftKeys(prev => new Set(prev).add(pianoKey.note));
    playNote(pianoKey, 'left');
    if (isRecording) {
      noteOn(pianoKey.note, 'left');
    }
    onNotePlay?.(pianoKey, 'left');
  }, [activeLeftKeys, playNote, isRecording, noteOn, onNotePlay]);

  const handleLeftKeyUp = useCallback((pianoKey: PianoKey) => {
    if (!activeLeftKeys.has(pianoKey.note)) return;
    setActiveLeftKeys(prev => {
      const next = new Set(prev);
      next.delete(pianoKey.note);
      return next;
    });
    stopNote(pianoKey, 'left');
    if (isRecording) {
      noteOff(pianoKey.note, pianoKey.key, pianoKey.frequency, 'left');
    }
  }, [activeLeftKeys, stopNote, isRecording, noteOff]);

  const handleRightKeyDown = useCallback((pianoKey: PianoKey) => {
    if (activeRightKeys.has(pianoKey.note)) return;
    setActiveRightKeys(prev => new Set(prev).add(pianoKey.note));
    playNote(pianoKey, 'right');
    if (isRecording) {
      noteOn(pianoKey.note, 'right');
    }
    onNotePlay?.(pianoKey, 'right');
  }, [activeRightKeys, playNote, isRecording, noteOn, onNotePlay]);

  const handleRightKeyUp = useCallback((pianoKey: PianoKey) => {
    if (!activeRightKeys.has(pianoKey.note)) return;
    setActiveRightKeys(prev => {
      const next = new Set(prev);
      next.delete(pianoKey.note);
      return next;
    });
    stopNote(pianoKey, 'right');
    if (isRecording) {
      noteOff(pianoKey.note, pianoKey.key, pianoKey.frequency, 'right');
    }
  }, [activeRightKeys, stopNote, isRecording, noteOff]);

  useEffect(() => {
    const handleKeyboardDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const pianoKey = DUET_KEY_TO_NOTE[key];
      if (!pianoKey) return;
      if (pianoKey.channel === 'left') {
        handleLeftKeyDown(pianoKey);
      } else if (pianoKey.channel === 'right') {
        handleRightKeyDown(pianoKey);
      }
    };
    const handleKeyboardUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const pianoKey = DUET_KEY_TO_NOTE[key];
      if (!pianoKey) return;
      if (pianoKey.channel === 'left') {
        handleLeftKeyUp(pianoKey);
      } else if (pianoKey.channel === 'right') {
        handleRightKeyUp(pianoKey);
      }
    };

    window.addEventListener('keydown', handleKeyboardDown);
    window.addEventListener('keyup', handleKeyboardUp);
    return () => {
      window.removeEventListener('keydown', handleKeyboardDown);
      window.removeEventListener('keyup', handleKeyboardUp);
    };
  }, [handleLeftKeyDown, handleLeftKeyUp, handleRightKeyDown, handleRightKeyUp]);

  const whiteKeyWidth = 'w-12 sm:w-14 md:w-16 lg:w-18';
  const whiteKeyHeight = 'h-48 sm:h-56 md:h-64 lg:h-72';
  const blackKeyWidth = 'w-6 sm:w-8 md:w-10';
  const blackKeyHeight = 'h-28 sm:h-36 md:h-40 lg:h-44';

  const leftBlackKeyOffsets: Record<string, string> = {
    'C#4': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'D#4': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'F#4': 'ml-12 sm:ml-14 md:ml-16 lg:ml-18',
    'G#4': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'A#4': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
  };

  const rightBlackKeyOffsets: Record<string, string> = {
    'C#5': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'D#5': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'F#5': 'ml-12 sm:ml-14 md:ml-16 lg:ml-18',
    'G#5': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
    'A#5': 'ml-6 sm:ml-7 md:ml-8 lg:ml-9',
  };

  const renderPianoHalf = (
    whiteKeys: PianoKey[],
    blackKeys: PianoKey[],
    activeKeys: Set<string>,
    handleKeyDown: (k: PianoKey) => void,
    handleKeyUp: (k: PianoKey) => void,
    blackKeyOffsets: Record<string, string>,
    side: 'left' | 'right',
    label: string,
    labelColor: string
  ) => (
    <div className="relative">
      <div className={`text-center mb-3 text-sm font-bold ${labelColor}`}>
        {label}
      </div>
      <div className="relative select-none">
        <div className="relative flex">
          {whiteKeys.map((pianoKey) => {
            const isActive = activeKeys.has(pianoKey.note);
            return (
              <button
                key={pianoKey.note}
                className={`relative ${whiteKeyWidth} ${whiteKeyHeight} mx-0.5 rounded-b-2xl transition-all duration-75 flex flex-col items-center justify-end pb-3 group
                  ${isActive
                    ? 'transform translate-y-1'
                    : 'hover:-translate-y-0.5'
                  }
                `}
                style={{
                  background: isActive
                    ? `linear-gradient(180deg, ${pianoKey.color}33 0%, ${pianoKey.color}66 50%, ${pianoKey.color}88 100%)`
                    : side === 'left'
                      ? 'linear-gradient(180deg, #fef2f2 0%, #fecaca 80%, #fca5a5 100%)'
                      : 'linear-gradient(180deg, #eff6ff 0%, #bfdbfe 80%, #93c5fd 100%)',
                  boxShadow: isActive
                    ? `0 0 20px ${pianoKey.color}, 0 0 40px ${pianoKey.color}66, inset 0 -2px 4px rgba(0,0,0,0.2)`
                    : '0 4px 8px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255,255,255,0.8)',
                  border: `1px solid ${isActive ? pianoKey.color : side === 'left' ? '#f87171' : '#60a5fa'}`,
                }}
                onMouseDown={() => handleKeyDown(pianoKey)}
                onMouseUp={() => handleKeyUp(pianoKey)}
                onMouseLeave={() => { if (activeKeys.has(pianoKey.note)) handleKeyUp(pianoKey); }}
                onTouchStart={(e) => { e.preventDefault(); handleKeyDown(pianoKey); }}
                onTouchEnd={(e) => { e.preventDefault(); handleKeyUp(pianoKey); }}
              >
                <span className="text-[10px] md:text-xs font-bold uppercase" style={{ color: isActive ? pianoKey.color : '#64748b' }}>
                  {pianoKey.key.toUpperCase()}
                </span>
                <span className="text-[10px] mt-1" style={{ color: isActive ? pianoKey.color : '#94a3b8' }}>
                  {pianoKey.note}
                </span>
              </button>
            );
          })}
        </div>

        <div className="absolute top-0 left-0 flex">
          {blackKeys.map((pianoKey) => {
            const isActive = activeKeys.has(pianoKey.note);
            return (
              <React.Fragment key={pianoKey.note}>
                {(pianoKey.note === 'F#4' || pianoKey.note === 'F#5') && <div className={`${whiteKeyWidth} mx-0.5`} />}
                <button
                  className={`relative z-10 ${blackKeyWidth} ${blackKeyHeight} rounded-b-xl transition-all duration-75 flex flex-col items-center justify-end pb-2
                    ${isActive ? 'transform translate-y-1' : 'hover:-translate-y-0.5'}
                    ${blackKeyOffsets[pianoKey.note] || ''}
                  `}
                  style={{
                    background: isActive
                      ? `linear-gradient(180deg, ${pianoKey.color} 0%, ${pianoKey.color}cc 100%)`
                      : side === 'left'
                        ? 'linear-gradient(180deg, #991b1b 0%, #7f1d1d 80%, #450a0a 100%)'
                        : 'linear-gradient(180deg, #1e40af 0%, #1e3a8a 80%, #172554 100%)',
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
                  <span className="text-[10px] font-bold uppercase text-white/90">
                    {pianoKey.key.toUpperCase()}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16">
      {renderPianoHalf(
        DUET_LEFT_WHITE_KEYS,
        DUET_LEFT_BLACK_KEYS,
        activeLeftKeys,
        handleLeftKeyDown,
        handleLeftKeyUp,
        leftBlackKeyOffsets,
        'left',
        '🎵 左声道 · 低音区 (C4-B4)',
        'text-red-400'
      )}
      <div className="hidden lg:flex items-center justify-center">
        <div className="text-4xl">🎹</div>
      </div>
      {renderPianoHalf(
        DUET_RIGHT_WHITE_KEYS,
        DUET_RIGHT_BLACK_KEYS,
        activeRightKeys,
        handleRightKeyDown,
        handleRightKeyUp,
        rightBlackKeyOffsets,
        'right',
        '🎶 右声道 · 高音区 (C5-B5)',
        'text-blue-400'
      )}
    </div>
  );
};

export default DuetPiano;
