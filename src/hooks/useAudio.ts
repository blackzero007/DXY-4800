import { useCallback, useEffect, useRef } from 'react';
import { PianoKey } from '@/utils/pianoKeys';

class AudioEngine {
  private audioContext: AudioContext | null = null;
  private activeOscillators: Map<string, { oscillator: OscillatorNode; gainNode: GainNode }> = new Map();
  private masterGain: GainNode | null = null;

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

  playNote(pianoKey: PianoKey): void {
    const ctx = this.getContext();
    if (this.activeOscillators.has(pianoKey.note)) {
      this.stopNote(pianoKey);
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = 'triangle';
    oscillator.frequency.value = pianoKey.frequency;

    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    filter.Q.value = 1;

    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.8, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.3, now + 0.3);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain!);

    oscillator.start(now);
    this.activeOscillators.set(pianoKey.note, { oscillator, gainNode });
  }

  stopNote(pianoKey: PianoKey): number {
    const active = this.activeOscillators.get(pianoKey.note);
    if (!active) return 0;

    const ctx = this.getContext();
    const now = ctx.currentTime;
    active.gainNode.gain.cancelScheduledValues(now);
    active.gainNode.gain.setValueAtTime(active.gainNode.gain.value, now);
    active.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    active.oscillator.stop(now + 0.25);
    this.activeOscillators.delete(pianoKey.note);
    return ctx.currentTime;
  }

  playNoteTimed(pianoKey: PianoKey, startTime: number, duration: number): void {
    const ctx = this.getContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = 'triangle';
    oscillator.frequency.value = pianoKey.frequency;

    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    filter.Q.value = 1;

    const start = ctx.currentTime + startTime;
    gainNode.gain.setValueAtTime(0, start);
    gainNode.gain.linearRampToValueAtTime(0.8, start + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.3, start + Math.min(duration * 0.3, 0.3));
    gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain!);

    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }
}

const audioEngine = new AudioEngine();

export function useAudio() {
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
    };
  }, []);

  const playNote = useCallback((pianoKey: PianoKey) => {
    audioEngine.playNote(pianoKey);
  }, []);

  const stopNote = useCallback((pianoKey: PianoKey): number => {
    const stopTime = audioEngine.stopNote(pianoKey);
    if (startTimeRef.current === 0) return 0;
    return stopTime - startTimeRef.current;
  }, []);

  const startPlaybackTimer = useCallback(() => {
    startTimeRef.current = audioEngine.getContext().currentTime;
  }, []);

  const playNoteTimed = useCallback((pianoKey: PianoKey, startTime: number, duration: number) => {
    audioEngine.playNoteTimed(pianoKey, startTime, duration);
  }, []);

  const getCurrentTime = useCallback((): number => {
    if (startTimeRef.current === 0) return 0;
    return audioEngine.getContext().currentTime - startTimeRef.current;
  }, []);

  return { playNote, stopNote, playNoteTimed, startPlaybackTimer, getCurrentTime };
}
