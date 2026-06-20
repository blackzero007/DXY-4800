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

class AudioEngine {
  private audioContext: AudioContext | null = null;
  private activeOscillators: Map<string, { oscillator: OscillatorNode; gainNode: GainNode; pannerNode?: StereoPannerNode }> = new Map();
  private masterGain: GainNode | null = null;
  private timbreConfig: TimbreConfig = PRESET_CONFIGS.piano;
  private currentPreset: PresetTimbre | null = 'piano';
  private onTimbreChangeCallbacks: Set<() => void> = new Set();

  getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 0.5;
      this.masterGain.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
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

    let pannerNode: StereoPannerNode | undefined;
    if (channel) {
      pannerNode = ctx.createStereoPanner();
      pannerNode.pan.value = channel === 'left' ? -1 : 1;
      gainNode.connect(pannerNode);
      pannerNode.connect(this.masterGain!);
    } else {
      gainNode.connect(this.masterGain!);
    }

    return { oscillator, gainNode, pannerNode };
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

    if (channel) {
      const pannerNode = ctx.createStereoPanner();
      pannerNode.pan.value = channel === 'left' ? -1 : 1;
      gainNode.connect(pannerNode);
      pannerNode.connect(this.masterGain!);
    } else {
      gainNode.connect(this.masterGain!);
    }

    oscillator.start(start);
    oscillator.stop(sustainEnd + releaseTime + 0.05);
  }
}

const audioEngine = new AudioEngine();

export function useAudio() {
  const startTimeRef = useRef<number>(0);
  const [timbreName, setTimbreName] = useState(audioEngine.getCurrentTimbreName());

  useEffect(() => {
    const unsubscribe = audioEngine.setOnTimbreChange(() => {
      setTimbreName(audioEngine.getCurrentTimbreName());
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
  };
}
