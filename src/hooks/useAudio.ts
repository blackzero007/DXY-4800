import { useCallback, useEffect, useRef, useState } from 'react';
import { PianoKey } from '@/utils/pianoKeys';

export type WaveformType = 'sine' | 'square' | 'sawtooth' | 'triangle';

export type PresetTimbre = 'piano' | 'organ' | 'musicbox';

export interface TimbreConfig {
  waveform: WaveformType;
  filterType: BiquadFilterType;
  filterFreq: number;
  filterQ: number;
  attackTime: number;
  decayTime: number;
  sustainLevel: number;
  releaseTime: number;
  peakGain: number;
}

export interface SoundSettings {
  volume: number;
  reverbWet: number;
  delayFeedback: number;
  delayTime: number;
  delayWet: number;
}

export const WAVEFORM_LABELS: Record<WaveformType, string> = {
  sine: '正弦波',
  square: '方波',
  sawtooth: '锯齿波',
  triangle: '三角波',
};

export const PRESET_LABELS: Record<PresetTimbre, string> = {
  piano: '钢琴',
  organ: '风琴',
  musicbox: '八音盒',
};

export const PRESET_CONFIGS: Record<PresetTimbre, TimbreConfig> = {
  piano: {
    waveform: 'triangle',
    filterType: 'lowpass',
    filterFreq: 4000,
    filterQ: 0.8,
    attackTime: 0.005,
    decayTime: 0.25,
    sustainLevel: 0.25,
    releaseTime: 0.3,
    peakGain: 0.7,
  },
  organ: {
    waveform: 'sine',
    filterType: 'lowpass',
    filterFreq: 2500,
    filterQ: 1.5,
    attackTime: 0.02,
    decayTime: 0.1,
    sustainLevel: 0.6,
    releaseTime: 0.15,
    peakGain: 0.5,
  },
  musicbox: {
    waveform: 'sine',
    filterType: 'highpass',
    filterFreq: 800,
    filterQ: 2,
    attackTime: 0.003,
    decayTime: 0.15,
    sustainLevel: 0.1,
    releaseTime: 0.5,
    peakGain: 0.6,
  },
};

const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  volume: 70,
  reverbWet: 30,
  delayFeedback: 30,
  delayTime: 300,
  delayWet: 20,
};

const STORAGE_KEY = 'piano_sound_settings';

function loadSoundSettings(): SoundSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...DEFAULT_SOUND_SETTINGS, ...JSON.parse(stored) };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SOUND_SETTINGS };
}

function saveSoundSettings(settings: SoundSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function createImpulseResponse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = rate * duration;
  const impulse = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const channelData = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

class AudioEngine {
  private audioContext: AudioContext | null = null;
  private activeOscillators: Map<string, { oscillator: OscillatorNode; gainNode: GainNode; pannerNode?: StereoPannerNode }> = new Map();
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private timbreConfig: TimbreConfig = PRESET_CONFIGS.piano;
  private currentPreset: PresetTimbre | null = 'piano';
  private soundSettings: SoundSettings = loadSoundSettings();
  private onTimbreChangeCallbacks: Set<() => void> = new Set();
  private onSoundSettingsChangeCallbacks: Set<() => void> = new Set();

  getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

      this.masterGain = this.audioContext.createGain();
      this.dryGain = this.audioContext.createGain();
      this.reverbGain = this.audioContext.createGain();
      this.delayGain = this.audioContext.createGain();
      this.convolver = this.audioContext.createConvolver();
      this.delayNode = this.audioContext.createDelay(5.0);
      this.delayFeedback = this.audioContext.createGain();

      this.convolver.buffer = createImpulseResponse(this.audioContext, 2.5, 2.5);

      this.applySoundSettings();

      this.dryGain.connect(this.masterGain);
      this.convolver.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);
      this.delayNode.connect(this.delayGain);
      this.delayGain.connect(this.masterGain);
      this.delayNode.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.masterGain.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  private applySoundSettings(): void {
    if (!this.audioContext || !this.masterGain || !this.reverbGain || !this.delayGain || !this.delayNode || !this.delayFeedback) {
      return;
    }
    const { volume, reverbWet, delayFeedback, delayTime, delayWet } = this.soundSettings;
    const now = this.audioContext.currentTime;
    this.masterGain.gain.setTargetAtTime(volume / 100, now, 0.01);
    this.reverbGain.gain.setTargetAtTime(reverbWet / 100, now, 0.01);
    this.delayGain.gain.setTargetAtTime(delayWet / 100, now, 0.01);
    this.delayNode.delayTime.setTargetAtTime(delayTime / 1000, now, 0.01);
    this.delayFeedback.gain.setTargetAtTime(delayFeedback / 100, now, 0.01);
  }

  getSoundSettings(): SoundSettings {
    return { ...this.soundSettings };
  }

  setSoundSettings(settings: Partial<SoundSettings>): void {
    this.soundSettings = { ...this.soundSettings, ...settings };
    saveSoundSettings(this.soundSettings);
    if (this.audioContext) {
      this.applySoundSettings();
    }
    this.notifySoundSettingsChange();
  }

  setOnSoundSettingsChange(callback: () => void): () => void {
    this.onSoundSettingsChangeCallbacks.add(callback);
    return () => {
      this.onSoundSettingsChangeCallbacks.delete(callback);
    };
  }

  private notifySoundSettingsChange(): void {
    this.onSoundSettingsChangeCallbacks.forEach((cb) => cb());
  }

  getTimbreConfig(): TimbreConfig {
    return { ...this.timbreConfig };
  }

  setTimbreConfig(config: Partial<TimbreConfig>): void {
    this.timbreConfig = { ...this.timbreConfig, ...config };
    this.currentPreset = null;
    this.notifyChange();
  }

  getCurrentPreset(): PresetTimbre | null {
    return this.currentPreset;
  }

  setPreset(preset: PresetTimbre): void {
    this.timbreConfig = { ...PRESET_CONFIGS[preset] };
    this.currentPreset = preset;
    this.notifyChange();
  }

  setOnTimbreChange(callback: () => void): () => void {
    this.onTimbreChangeCallbacks.add(callback);
    return () => {
      this.onTimbreChangeCallbacks.delete(callback);
    };
  }

  private notifyChange(): void {
    this.onTimbreChangeCallbacks.forEach((cb) => cb());
  }

  getCurrentTimbreName(): string {
    if (this.currentPreset) {
      return PRESET_LABELS[this.currentPreset];
    }
    return `自定义 · ${WAVEFORM_LABELS[this.timbreConfig.waveform]}`;
  }

  private routeToEffects(source: AudioNode, channel?: 'left' | 'right'): void {
    let pannerNode: StereoPannerNode | undefined;
    if (channel) {
      const ctx = this.getContext();
      pannerNode = ctx.createStereoPanner();
      pannerNode.pan.value = channel === 'left' ? -1 : 1;
      source.connect(pannerNode);
      pannerNode.connect(this.dryGain!);
      pannerNode.connect(this.convolver!);
      pannerNode.connect(this.delayNode!);
    } else {
      source.connect(this.dryGain!);
      source.connect(this.convolver!);
      source.connect(this.delayNode!);
    }
  }

  private createSignalChain(ctx: AudioContext, pianoKey: PianoKey, channel?: 'left' | 'right'): { oscillator: OscillatorNode; gainNode: GainNode; pannerNode?: StereoPannerNode } {
    const { waveform, filterType, filterFreq, filterQ, attackTime, decayTime, sustainLevel, peakGain } = this.timbreConfig;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = waveform;
    oscillator.frequency.value = pianoKey.frequency;

    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(peakGain, now + attackTime);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(sustainLevel * peakGain, 0.001), now + attackTime + decayTime);

    oscillator.connect(filter);
    filter.connect(gainNode);
    this.routeToEffects(gainNode, channel);

    return { oscillator, gainNode, pannerNode: undefined };
  }

  playNote(pianoKey: PianoKey, channel?: 'left' | 'right'): void {
    const ctx = this.getContext();
    if (this.activeOscillators.has(pianoKey.note + (channel || ''))) {
      this.stopNote(pianoKey, channel);
    }

    const { oscillator, gainNode, pannerNode } = this.createSignalChain(ctx, pianoKey, channel);
    const now = ctx.currentTime;

    oscillator.start(now);
    this.activeOscillators.set(pianoKey.note + (channel || ''), { oscillator, gainNode, pannerNode });
  }

  stopNote(pianoKey: PianoKey, channel?: 'left' | 'right'): number {
    const active = this.activeOscillators.get(pianoKey.note + (channel || ''));
    if (!active) return 0;

    const ctx = this.getContext();
    const now = ctx.currentTime;
    const { releaseTime } = this.timbreConfig;
    active.gainNode.gain.cancelScheduledValues(now);
    active.gainNode.gain.setValueAtTime(active.gainNode.gain.value, now);
    active.gainNode.gain.exponentialRampToValueAtTime(0.001, now + releaseTime);
    active.oscillator.stop(now + releaseTime + 0.05);
    this.activeOscillators.delete(pianoKey.note + (channel || ''));
    return ctx.currentTime;
  }

  playNoteTimed(pianoKey: PianoKey, startTime: number, duration: number, channel?: 'left' | 'right'): void {
    const ctx = this.getContext();
    const { waveform, filterType, filterFreq, filterQ, attackTime, decayTime, sustainLevel, releaseTime, peakGain } = this.timbreConfig;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = waveform;
    oscillator.frequency.value = pianoKey.frequency;

    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    const start = ctx.currentTime + startTime;
    const effectiveDuration = Math.max(duration, attackTime + decayTime + 0.05);
    const sustainEnd = start + effectiveDuration;
    gainNode.gain.setValueAtTime(0, start);
    gainNode.gain.linearRampToValueAtTime(peakGain, start + attackTime);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(sustainLevel * peakGain, 0.001), start + attackTime + decayTime);
    gainNode.gain.setValueAtTime(Math.max(sustainLevel * peakGain, 0.001), sustainEnd);
    gainNode.gain.exponentialRampToValueAtTime(0.001, sustainEnd + releaseTime);

    oscillator.connect(filter);
    filter.connect(gainNode);
    this.routeToEffects(gainNode, channel);

    oscillator.start(start);
    oscillator.stop(sustainEnd + releaseTime + 0.05);
  }
}

const audioEngine = new AudioEngine();

export function useAudio() {
  const startTimeRef = useRef<number>(0);
  const [timbreName, setTimbreName] = useState(audioEngine.getCurrentTimbreName());
  const [soundSettings, setSoundSettingsState] = useState<SoundSettings>(audioEngine.getSoundSettings());

  useEffect(() => {
    const unsubscribe = audioEngine.setOnTimbreChange(() => {
      setTimbreName(audioEngine.getCurrentTimbreName());
    });
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = audioEngine.setOnSoundSettingsChange(() => {
      setSoundSettingsState(audioEngine.getSoundSettings());
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const playNote = useCallback((pianoKey: PianoKey, channel?: 'left' | 'right') => {
    audioEngine.playNote(pianoKey, channel);
  }, []);

  const stopNote = useCallback((pianoKey: PianoKey, channel?: 'left' | 'right'): number => {
    const stopTime = audioEngine.stopNote(pianoKey, channel);
    if (startTimeRef.current === 0) return 0;
    return stopTime - startTimeRef.current;
  }, []);

  const startPlaybackTimer = useCallback(() => {
    startTimeRef.current = audioEngine.getContext().currentTime;
  }, []);

  const playNoteTimed = useCallback((pianoKey: PianoKey, startTime: number, duration: number, channel?: 'left' | 'right') => {
    audioEngine.playNoteTimed(pianoKey, startTime, duration, channel);
  }, []);

  const getCurrentTime = useCallback((): number => {
    if (startTimeRef.current === 0) return 0;
    return audioEngine.getContext().currentTime - startTimeRef.current;
  }, []);

  const setPreset = useCallback((preset: PresetTimbre) => {
    audioEngine.setPreset(preset);
  }, []);

  const setWaveform = useCallback((waveform: WaveformType) => {
    audioEngine.setTimbreConfig({ waveform });
  }, []);

  const getTimbreConfig = useCallback((): TimbreConfig => {
    return audioEngine.getTimbreConfig();
  }, []);

  const getCurrentPreset = useCallback((): PresetTimbre | null => {
    return audioEngine.getCurrentPreset();
  }, []);

  const setSoundSettings = useCallback((settings: Partial<SoundSettings>) => {
    audioEngine.setSoundSettings(settings);
  }, []);

  const getSoundSettings = useCallback((): SoundSettings => {
    return audioEngine.getSoundSettings();
  }, []);

  return {
    playNote,
    stopNote,
    playNoteTimed,
    startPlaybackTimer,
    getCurrentTime,
    setPreset,
    setWaveform,
    getTimbreConfig,
    getCurrentPreset,
    timbreName,
    soundSettings,
    setSoundSettings,
    getSoundSettings,
  };
}
