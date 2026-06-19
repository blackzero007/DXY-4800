import { create } from 'zustand';
import { MelodyNote } from '@shared/types';

interface RecordingState {
  isRecording: boolean;
  isPlaying: boolean;
  recordedNotes: MelodyNote[];
  currentNoteStartTimes: Map<string, number>;
  recordingStartTime: number;
  recordingDuration: number;

  startRecording: () => void;
  stopRecording: () => void;
  noteOn: (note: string, startTime: number) => void;
  noteOff: (note: string, key: string, frequency: number, endTime: number) => void;
  setIsPlaying: (playing: boolean) => void;
  clearRecording: () => void;
}

export const useRecordingStore = create<RecordingState>((set, get) => ({
  isRecording: false,
  isPlaying: false,
  recordedNotes: [],
  currentNoteStartTimes: new Map(),
  recordingStartTime: 0,
  recordingDuration: 0,

  startRecording: () => {
    set({
      isRecording: true,
      recordedNotes: [],
      currentNoteStartTimes: new Map(),
      recordingStartTime: performance.now(),
      recordingDuration: 0,
    });
  },

  stopRecording: () => {
    const state = get();
    set({
      isRecording: false,
      recordingDuration: (performance.now() - state.recordingStartTime) / 1000,
    });
  },

  noteOn: (note: string, startTime: number) => {
    const state = get();
    if (!state.isRecording) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    const newMap = new Map(state.currentNoteStartTimes);
    newMap.set(note, elapsed);
    set({ currentNoteStartTimes: newMap });
  },

  noteOff: (note: string, key: string, frequency: number, endTime: number) => {
    const state = get();
    if (!state.isRecording) return;
    const startTime = state.currentNoteStartTimes.get(note);
    if (startTime === undefined) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    const duration = Math.max(0.05, elapsed - startTime);
    const newNote: MelodyNote = {
      note,
      frequency,
      startTime,
      duration,
      key,
    };
    const newMap = new Map(state.currentNoteStartTimes);
    newMap.delete(note);
    set({
      recordedNotes: [...state.recordedNotes, newNote],
      currentNoteStartTimes: newMap,
    });
  },

  setIsPlaying: (playing: boolean) => {
    set({ isPlaying: playing });
  },

  clearRecording: () => {
    set({
      recordedNotes: [],
      recordingDuration: 0,
      isPlaying: false,
    });
  },
}));
