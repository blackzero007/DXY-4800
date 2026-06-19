import { useCallback, useEffect, useState } from 'react';

export type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8';

export const TIME_SIGNATURES: { value: TimeSignature; beats: number; subdivision: number }[] = [
  { value: '2/4', beats: 2, subdivision: 4 },
  { value: '3/4', beats: 3, subdivision: 4 },
  { value: '4/4', beats: 4, subdivision: 4 },
  { value: '6/8', beats: 6, subdivision: 8 },
];

class MetronomeEngine {
  private audioContext: AudioContext | null = null;
  private nextNoteTime: number = 0;
  private currentBeat: number = 0;
  private schedulerTimer: number | null = null;
  private isRunning: boolean = false;
  private bpm: number = 120;
  private timeSignature: TimeSignature = '4/4';
  private volume: number = 0.7;
  private onBeatCallback: ((beat: number, isDownbeat: boolean) => void) | null = null;

  private getBeatsPerMeasure(): number {
    const sig = TIME_SIGNATURES.find(s => s.value === this.timeSignature);
    return sig ? sig.beats : 4;
  }

  getContext(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  setBpm(bpm: number): void {
    this.bpm = bpm;
  }

  getBpm(): number {
    return this.bpm;
  }

  setTimeSignature(sig: TimeSignature): void {
    this.timeSignature = sig;
    this.currentBeat = 0;
  }

  getTimeSignature(): TimeSignature {
    return this.timeSignature;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  getVolume(): number {
    return this.volume;
  }

  setOnBeat(callback: (beat: number, isDownbeat: boolean) => void): void {
    this.onBeatCallback = callback;
  }

  private scheduleClick(time: number, isDownbeat: boolean): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.value = isDownbeat ? 1000 : 800;
    osc.type = 'square';

    const now = time;
    const peakGain = this.volume * (isDownbeat ? 0.8 : 0.4);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.start(now);
    osc.stop(now + 0.06);

    if (this.onBeatCallback) {
      this.onBeatCallback(this.currentBeat, isDownbeat);
    }
  }

  private scheduler(): void {
    const ctx = this.getContext();
    const scheduleAheadTime = 0.1;
    const beatsPerMeasure = this.getBeatsPerMeasure();
    const secondsPerBeat = 60.0 / this.bpm;

    while (this.nextNoteTime < ctx.currentTime + scheduleAheadTime) {
      const isDownbeat = this.currentBeat === 0;
      this.scheduleClick(this.nextNoteTime, isDownbeat);

      this.nextNoteTime += secondsPerBeat;
      this.currentBeat = (this.currentBeat + 1) % beatsPerMeasure;
    }
  }

  start(): void {
    if (this.isRunning) return;
    const ctx = this.getContext();
    this.isRunning = true;
    this.currentBeat = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.schedulerTimer = window.setInterval(() => this.scheduler(), 25);
  }

  stop(): void {
    this.isRunning = false;
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.currentBeat = 0;
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }
}

const metronomeEngine = new MetronomeEngine();

export function useMetronome() {
  const [bpm, setBpmState] = useState(metronomeEngine.getBpm());
  const [timeSignature, setTimeSignatureState] = useState<TimeSignature>(metronomeEngine.getTimeSignature());
  const [volume, setVolumeState] = useState(metronomeEngine.getVolume());
  const [isRunning, setIsRunning] = useState(metronomeEngine.getIsRunning());
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isDownbeat, setIsDownbeat] = useState(false);

  useEffect(() => {
    metronomeEngine.setOnBeat((beat, downbeat) => {
      setCurrentBeat(beat);
      setIsDownbeat(downbeat);
    });
    return () => {
      metronomeEngine.setOnBeat(() => {});
    };
  }, []);

  const setBpm = useCallback((newBpm: number) => {
    const clamped = Math.max(40, Math.min(240, newBpm));
    metronomeEngine.setBpm(clamped);
    setBpmState(clamped);
  }, []);

  const setTimeSignature = useCallback((sig: TimeSignature) => {
    metronomeEngine.setTimeSignature(sig);
    setTimeSignatureState(sig);
  }, []);

  const setVolume = useCallback((newVolume: number) => {
    metronomeEngine.setVolume(newVolume);
    setVolumeState(newVolume);
  }, []);

  const start = useCallback(() => {
    metronomeEngine.start();
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    metronomeEngine.stop();
    setIsRunning(false);
    setCurrentBeat(0);
    setIsDownbeat(false);
  }, []);

  const toggle = useCallback(() => {
    if (metronomeEngine.getIsRunning()) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const getBeatsPerMeasure = useCallback(() => {
    const sig = TIME_SIGNATURES.find(s => s.value === timeSignature);
    return sig ? sig.beats : 4;
  }, [timeSignature]);

  return {
    bpm,
    setBpm,
    timeSignature,
    setTimeSignature,
    volume,
    setVolume,
    isRunning,
    start,
    stop,
    toggle,
    currentBeat,
    isDownbeat,
    getBeatsPerMeasure,
  };
}
