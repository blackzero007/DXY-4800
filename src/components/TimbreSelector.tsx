import React from 'react';
import { Music, Sliders, Waves } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { PresetTimbre, WaveformType, PRESET_LABELS, WAVEFORM_LABELS } from '@/hooks/useAudio';

const TimbreSelector: React.FC = () => {
  const { setPreset, setWaveform, getTimbreConfig, getCurrentPreset, timbreName } = useAudio();
  const currentPreset = getCurrentPreset();
  const currentConfig = getTimbreConfig();

  const presets: { key: PresetTimbre; icon: React.ReactNode; desc: string }[] = [
    { key: 'piano', icon: <Music className="w-4 h-4" />, desc: '温暖饱满' },
    { key: 'organ', icon: <Sliders className="w-4 h-4" />, desc: '悠长绵延' },
    { key: 'musicbox', icon: <Music className="w-4 h-4" />, desc: '清脆空灵' },
  ];

  const waveforms: { key: WaveformType; color: string }[] = [
    { key: 'sine', color: 'from-pink-500 to-rose-500' },
    { key: 'square', color: 'from-cyan-500 to-blue-500' },
    { key: 'sawtooth', color: 'from-purple-500 to-violet-500' },
    { key: 'triangle', color: 'from-emerald-500 to-teal-500' },
  ];

  return (
    <div className="glass-card p-6 w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-pink to-neon-purple flex items-center justify-center">
            <Sliders className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-white">音色切换器</h3>
            <p className="text-white/40 text-sm">
              当前音色：<span className="text-neon-cyan font-semibold">{timbreName}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Music className="w-4 h-4 text-neon-pink" />
          <span className="text-white/70 text-sm font-medium">预设音色</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {presets.map(({ key, icon, desc }) => {
            const isActive = currentPreset === key;
            return (
              <button
                key={key}
                onClick={() => setPreset(key)}
                className={`relative p-4 rounded-xl border transition-all duration-300 text-left group ${
                  isActive
                    ? 'bg-neon-pink/20 border-neon-pink/50 shadow-lg shadow-neon-pink/20'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                {isActive && (
                  <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-neon-pink animate-pulse" />
                )}
                <div className={`mb-2 ${isActive ? 'text-neon-pink' : 'text-white/60 group-hover:text-white/80'}`}>
                  {icon}
                </div>
                <div className={`font-semibold ${isActive ? 'text-white' : 'text-white/80'}`}>
                  {PRESET_LABELS[key]}
                </div>
                <div className={`text-xs mt-1 ${isActive ? 'text-neon-pink/70' : 'text-white/40'}`}>
                  {desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Waves className="w-4 h-4 text-neon-cyan" />
          <span className="text-white/70 text-sm font-medium">波形选择</span>
          {currentPreset === null && (
            <span className="ml-auto text-xs text-neon-purple/80 px-2 py-0.5 rounded-full bg-neon-purple/10 border border-neon-purple/20">
              自定义模式
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-3">
          {waveforms.map(({ key, color }) => {
            const isActive = currentConfig.waveform === key;
            return (
              <button
                key={key}
                onClick={() => setWaveform(key)}
                className={`relative p-4 rounded-xl border transition-all duration-300 ${
                  isActive
                    ? 'bg-white/10 border-white/30 shadow-lg'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div className={`w-full h-8 mb-3 rounded-lg bg-gradient-to-r ${color} ${isActive ? 'opacity-100' : 'opacity-50 group-hover:opacity-70'}`}>
                  <svg viewBox="0 0 100 32" className="w-full h-full" preserveAspectRatio="none">
                    {key === 'sine' && (
                      <path
                        d="M0,16 Q25,0 50,16 T100,16"
                        stroke="white"
                        strokeWidth="2"
                        fill="none"
                        opacity="0.9"
                      />
                    )}
                    {key === 'square' && (
                      <path
                        d="M0,28 L0,4 L25,4 L25,28 L50,28 L50,4 L75,4 L75,28 L100,28 L100,4"
                        stroke="white"
                        strokeWidth="2"
                        fill="none"
                        opacity="0.9"
                      />
                    )}
                    {key === 'sawtooth' && (
                      <path
                        d="M0,4 L25,28 L25,4 L50,28 L50,4 L75,28 L75,4 L100,28"
                        stroke="white"
                        strokeWidth="2"
                        fill="none"
                        opacity="0.9"
                      />
                    )}
                    {key === 'triangle' && (
                      <path
                        d="M0,16 L12.5,4 L25,28 L37.5,4 L50,28 L62.5,4 L75,28 L87.5,4 L100,16"
                        stroke="white"
                        strokeWidth="2"
                        fill="none"
                        opacity="0.9"
                      />
                    )}
                  </svg>
                </div>
                <div className={`text-center font-semibold text-sm ${isActive ? 'text-white' : 'text-white/70'}`}>
                  {WAVEFORM_LABELS[key]}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TimbreSelector;
