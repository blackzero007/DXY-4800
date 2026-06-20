import React, { useEffect, useRef } from 'react';
import { Users, Sparkles, Volume2 } from 'lucide-react';
import DuetPiano from '@/components/DuetPiano';
import DuetRecordingControls from '@/components/DuetRecordingControls';
import TimbreSelector from '@/components/TimbreSelector';
import Metronome from '@/components/Metronome';
import SoundSettings from '@/components/SoundSettings';
import { useAudio } from '@/hooks/useAudio';
import { useDuetRecordingStore } from '@/store/duetRecordingStore';

const Duet: React.FC = () => {
  const { timbreName } = useAudio();
  const { setRecordingCallbacks } = useDuetRecordingStore();
  const metronomeRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    setRecordingCallbacks(
      () => metronomeRef.current?.start?.(),
      () => metronomeRef.current?.stop?.()
    );
  }, [setRecordingCallbacks]);

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <SoundSettings />
      <div className="max-w-7xl mx-auto px-6 pt-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-5">
            <Users className="w-4 h-4 text-neon-purple" />
            <span className="text-sm text-white/60">双人合奏模式</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4 leading-tight">
            <span className="gradient-text">🎹 双人合奏</span>
          </h1>
          <p className="text-white/50 max-w-2xl mx-auto text-base">
            两人共享一个键盘！左边演奏低音区，右边演奏高音区，共同创作美妙的二重奏
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <span className="text-red-400 font-semibold">左声道 · 玩家 1 · 低音区 (C4-B4)</span>
            </div>
            <div className="text-white/60 text-sm space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span>白键:</span>
                {['Q', 'W', 'E', 'R', 'T', 'A', 'S'].map(k => (
                  <kbd key={k} className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-xs border border-red-500/30">{k}</kbd>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span>黑键:</span>
                {['1', '2', '4', '5', '6'].map(k => (
                  <kbd key={k} className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-mono text-xs border border-red-500/30">{k}</kbd>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-3 h-3 rounded-full bg-blue-400" />
              <span className="text-blue-400 font-semibold">右声道 · 玩家 2 · 高音区 (C5-B5)</span>
            </div>
            <div className="text-white/60 text-sm space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span>白键:</span>
                {['Y', 'U', 'I', 'O', 'P', 'H', 'J'].map(k => (
                  <kbd key={k} className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-xs border border-blue-500/30">{k}</kbd>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span>黑键:</span>
                {['8', '9', '0', '-', '='].map(k => (
                  <kbd key={k} className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono text-xs border border-blue-500/30">{k}</kbd>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center mb-8 overflow-x-auto pb-4">
          <div className="px-4">
            <DuetPiano />
          </div>
        </div>

        <div className="mb-6">
          <Metronome autoStartRef={metronomeRef} />
        </div>

        <div className="mb-6">
          <TimbreSelector />
        </div>

        <div className="mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Volume2 className="w-4 h-4 text-neon-purple" />
            <span className="text-white/50 text-sm">当前音色：</span>
            <span className="gradient-text font-semibold text-base">{timbreName}</span>
          </div>
          <DuetRecordingControls />
        </div>

        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10">
            <Sparkles className="w-4 h-4 text-neon-cyan" />
            <span className="text-sm text-white/60">提示：佩戴立体声耳机可获得最佳双声道体验</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Duet;
