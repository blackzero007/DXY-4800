import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Play, Pause, Volume2, Music } from 'lucide-react';
import { useMetronome, TIME_SIGNATURES, TimeSignature } from '@/hooks/useMetronome';

interface MetronomeProps {
  autoStartRef?: React.MutableRefObject<{ start: () => void; stop: () => void } | null>;
}

const Metronome: React.FC<MetronomeProps> = ({ autoStartRef }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const {
    bpm,
    setBpm,
    timeSignature,
    setTimeSignature,
    volume,
    setVolume,
    isRunning,
    toggle,
    start,
    stop,
    currentBeat,
    getBeatsPerMeasure,
  } = useMetronome();

  useEffect(() => {
    if (autoStartRef) {
      autoStartRef.current = { start, stop };
    }
    return () => {
      if (autoStartRef) {
        autoStartRef.current = null;
      }
    };
  }, [autoStartRef, start, stop]);

  const beatsPerMeasure = getBeatsPerMeasure();

  const handleBpmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBpm(Number(e.target.value));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(e.target.value));
  };

  return (
    <div className="glass-card w-full max-w-2xl mx-auto overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Music className="w-5 h-5 text-neon-cyan" />
          <span className="font-semibold text-white">节拍器</span>
          {isRunning && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-neon-green/20 text-neon-green border border-neon-green/30">
              运行中
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/50 font-mono">{bpm} BPM · {timeSignature}</span>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-white/40" />
          ) : (
            <ChevronDown className="w-5 h-5 text-white/40" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-6 pb-6 space-y-6 border-t border-white/5 pt-5">
          <div className="flex items-center justify-center gap-2">
            {Array.from({ length: beatsPerMeasure }, (_, i) => {
              const isActive = isRunning && currentBeat === i;
              const isFirst = i === 0;
              return (
                <div
                  key={i}
                  className={`w-6 h-6 rounded-full transition-all duration-100 flex items-center justify-center text-xs font-bold ${
                    isActive
                      ? isFirst
                        ? 'bg-neon-pink shadow-[0_0_15px_rgba(255,107,157,0.8)] scale-125 text-white'
                        : 'bg-neon-cyan shadow-[0_0_15px_rgba(0,206,201,0.8)] scale-110 text-white'
                      : isFirst
                      ? 'bg-white/10 border border-neon-pink/30 text-neon-pink/50'
                      : 'bg-white/10 border border-white/10 text-white/30'
                  }`}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm text-white/60 flex items-center gap-2">
                <Music className="w-4 h-4 text-neon-purple" />
                BPM
              </label>
              <span className="text-lg font-mono gradient-text font-bold">{bpm}</span>
            </div>
            <input
              type="range"
              min="40"
              max="240"
              value={bpm}
              onChange={handleBpmChange}
              className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-neon-purple"
            />
            <div className="flex justify-between text-xs text-white/30">
              <span>40</span>
              <span>120</span>
              <span>240</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-white/60">拍号</label>
            <div className="grid grid-cols-4 gap-2">
              {TIME_SIGNATURES.map((sig) => (
                <button
                  key={sig.value}
                  onClick={() => setTimeSignature(sig.value as TimeSignature)}
                  className={`px-4 py-2 rounded-xl font-mono text-sm transition-all duration-200 ${
                    timeSignature === sig.value
                      ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/50 shadow-[0_0_10px_rgba(0,206,201,0.3)]'
                      : 'bg-white/5 text-white/50 border border-white/10 hover:bg-white/10 hover:text-white/70'
                  }`}
                >
                  {sig.value}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm text-white/60 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-neon-green" />
                音量
              </label>
              <span className="text-sm font-mono text-white/50">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={handleVolumeChange}
              className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-neon-green"
            />
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={toggle}
              className={`flex items-center gap-2 px-8 py-3 rounded-full font-semibold transition-all duration-300 ${
                isRunning
                  ? 'bg-white/10 text-white border border-white/20 hover:bg-white/15'
                  : 'bg-gradient-to-r from-neon-cyan to-neon-purple text-white hover:shadow-[0_0_20px_rgba(0,206,201,0.4)] hover:scale-105'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5" />
                  停止
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  启动
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Metronome;
