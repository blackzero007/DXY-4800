import React, { useState } from 'react';
import { Settings, Volume2, Waves, Repeat, X } from 'lucide-react';
import { useAudio, SoundSettings as SoundSettingsType } from '@/hooks/useAudio';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  icon: React.ReactNode;
  accentColor: string;
  description?: string;
}

const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '%',
  onChange,
  icon,
  accentColor,
  description,
}) => {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${accentColor}`}>
            {icon}
          </div>
          <div>
            <span className="text-white/90 text-sm font-medium">{label}</span>
            {description && (
              <p className="text-white/40 text-xs">{description}</p>
            )}
          </div>
        </div>
        <span className="text-white/80 text-sm font-mono bg-white/5 px-2 py-0.5 rounded">
          {value}{unit}
        </span>
      </div>
      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-pink"
          style={{ width: `${percentage}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
};

const SoundSettings: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { soundSettings, setSoundSettings } = useAudio();

  const handleChange = (key: keyof SoundSettingsType, value: number) => {
    setSoundSettings({ [key]: value });
  };

  return (
    <div className="fixed top-4 right-4 z-40">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${
          isOpen
            ? 'bg-neon-purple/30 border border-neon-purple/50 text-neon-purple shadow-lg shadow-neon-purple/20'
            : 'bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white/90 hover:border-white/20'
        }`}
        title="音效设置"
      >
        <Settings className={`w-5 h-5 ${isOpen ? 'animate-spin' : ''}`} style={{ animationDuration: '2s' }} />
      </button>

      {isOpen && (
        <div className="absolute top-14 right-0 w-80 glass-card p-5 shadow-2xl border-white/10 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-purple to-neon-pink flex items-center justify-center">
                <Settings className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white">音效设置</h3>
                <p className="text-white/40 text-xs">实时调节输出效果</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-5">
            <Slider
              label="总音量"
              description="控制整体输出音量"
              value={soundSettings.volume}
              min={0}
              max={100}
              onChange={(v) => handleChange('volume', v)}
              icon={<Volume2 className="w-3.5 h-3.5 text-white" />}
              accentColor="bg-neon-purple/30 text-neon-purple"
            />

            <div className="h-px bg-white/10" />

            <Slider
              label="混响干湿比"
              description="混响效果强度"
              value={soundSettings.reverbWet}
              min={0}
              max={100}
              onChange={(v) => handleChange('reverbWet', v)}
              icon={<Waves className="w-3.5 h-3.5 text-white" />}
              accentColor="bg-neon-cyan/30 text-neon-cyan"
            />

            <div className="h-px bg-white/10" />

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-neon-pink/30 text-neon-pink flex items-center justify-center">
                  <Repeat className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-white/90 text-sm font-medium">延迟效果</span>
                  <p className="text-white/40 text-xs">回声与反馈控制</p>
                </div>
              </div>

              <div className="pl-9 space-y-4">
                <Slider
                  label="延迟时间"
                  value={soundSettings.delayTime}
                  min={50}
                  max={1000}
                  step={10}
                  unit="ms"
                  onChange={(v) => handleChange('delayTime', v)}
                  icon={<Repeat className="w-3 h-3 text-white" />}
                  accentColor="bg-neon-pink/20 text-neon-pink"
                />

                <Slider
                  label="延迟反馈"
                  value={soundSettings.delayFeedback}
                  min={0}
                  max={90}
                  onChange={(v) => handleChange('delayFeedback', v)}
                  icon={<Repeat className="w-3 h-3 text-white" />}
                  accentColor="bg-neon-pink/20 text-neon-pink"
                />

                <Slider
                  label="延迟干湿比"
                  value={soundSettings.delayWet}
                  min={0}
                  max={100}
                  onChange={(v) => handleChange('delayWet', v)}
                  icon={<Repeat className="w-3 h-3 text-white" />}
                  accentColor="bg-neon-pink/20 text-neon-pink"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SoundSettings;
