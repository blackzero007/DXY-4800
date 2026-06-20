import { create } from 'zustand';
import { MelodyNote, DuetMelody } from '@shared/types';

interface DuetRecordingState {
  isRecording: boolean;
  isPlaying: boolean;
  leftNotes: MelodyNote[];
  rightNotes: MelodyNote[];
  leftCurrentNoteStartTimes: Map<string, number>;
  rightCurrentNoteStartTimes: Map<string, number>;
  recordingStartTime: number;
  recordingDuration: number;
  metronomeAutoStart: boolean;
  onRecordingStart: (() => void) | null;
  onRecordingStop: (() => void) | null;

  startRecording: () => void;
  stopRecording: () => void;
  noteOn: (note: string, channel: 'left' | 'right') => void;
  noteOff: (note: string, key: string, frequency: number, channel: 'left' | 'right') => void;
  setIsPlaying: (playing: boolean) => void;
  clearRecording: () => void;
  setMetronomeAutoStart: (enabled: boolean) => void;
  setRecordingCallbacks: (onStart: () => void, onStop: () => void) => void;
  getDuetMelody: () => DuetMelody;
}

export const useDuetRecordingStore = create<DuetRecordingState>((set, get) => ({
  isRecording: false,
  isPlaying: false,
  leftNotes: [],
  rightNotes: [],
  leftCurrentNoteStartTimes: new Map(),
  rightCurrentNoteStartTimes: new Map(),
  recordingStartTime: 0,
  recordingDuration: 0,
  metronomeAutoStart: true,
  onRecordingStart: null,
  onRecordingStop: null,

  startRecording: () => {
    set({
      isRecording: true,
      leftNotes: [],
      rightNotes: [],
      leftCurrentNoteStartTimes: new Map(),
      rightCurrentNoteStartTimes: new Map(),
      recordingStartTime: performance.now(),
      recordingDuration: 0,
    });
    const state = get();
    if (state.metronomeAutoStart && state.onRecordingStart) {
      state.onRecordingStart();
    }
  },

  stopRecording: () => {
    const state = get();
    set({
      isRecording: false,
      recordingDuration: (performance.now() - state.recordingStartTime) / 1000,
    });
    if (state.metronomeAutoStart && state.onRecordingStop) {
      state.onRecordingStop();
    }
  },

  noteOn: (note: string, channel: 'left' | 'right') => {
    const state = get();
    if (!state.isRecording) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    if (channel === 'left') {
      const newMap = new Map(state.leftCurrentNoteStartTimes);
      newMap.set(note, elapsed);
      set({ leftCurrentNoteStartTimes: newMap });
    } else {
      const newMap = new Map(state.rightCurrentNoteStartTimes);
      newMap.set(note, elapsed);
      set({ rightCurrentNoteStartTimes: newMap });
    }
  },

  noteOff: (note: string, key: string, frequency: number, channel: 'left' | 'right') => {
    const state = get();
    if (!state.isRecording) return;
    const startTime = channel === 'left'
      ? state.leftCurrentNoteStartTimes.get(note)
      : state.rightCurrentNoteStartTimes.get(note);
    if (startTime === undefined) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    const duration = Math.max(0.05, elapsed - startTime);
    const newNote: MelodyNote = {
      note,
      frequency,
      startTime,
      duration,
      key,
      channel,
    };
    if (channel === 'left') {
      const newMap = new Map(state.leftCurrentNoteStartTimes);
      newMap.delete(note);
      set({
        leftNotes: [...state.leftNotes, newNote],
        leftCurrentNoteStartTimes: newMap,
      });
    } else {
      const newMap = new Map(state.rightCurrentNoteStartTimes);
      newMap.delete(note);
      set({
        rightNotes: [...state.rightNotes, newNote],
        rightCurrentNoteStartTimes: newMap,
      });
    }
  },

  setIsPlaying: (playing: boolean) => {
    set({ isPlaying: playing });
  },

  clearRecording: () => {
    set({
      leftNotes: [],
      rightNotes: [],
      recordingDuration: 0,
      isPlaying: false,
    });
  },

  setMetronomeAutoStart: (enabled: boolean) => {
    set({ metronomeAutoStart: enabled });
  },

  setRecordingCallbacks: (onStart: () => void, onStop: () => void) => {
    set({ onRecordingStart: onStart, onRecordingStop: onStop });
  },

  getDuetMelody: () => {
    const state = get();
    const finalDuration = Math.max(
      state.recordingDuration,
      ...state.leftNotes.map(n => n.startTime + n.duration),
      ...state.rightNotes.map(n => n.startTime + n.duration)
    );
    return {
      leftNotes: state.leftNotes,
      rightNotes: state.rightNotes,
      duration: finalDuration,
    };
  },
}));
