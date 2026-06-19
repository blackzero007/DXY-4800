import { create } from 'zustand';
import { MelodyNote } from '@shared/types';
import { PIANO_KEYS } from '@/utils/pianoKeys';

interface RecordingState {
  isRecording: boolean;
  isPlaying: boolean;
  recordedNotes: MelodyNote[];
  currentNoteStartTimes: Map<string, number>;
  recordingStartTime: number;
  recordingDuration: number;
  metronomeAutoStart: boolean;
  onRecordingStart: (() => void) | null;
  onRecordingStop: (() => void) | null;
  editingMelodyId: string | null;
  editingTitle: string;

  startRecording: () => void;
  stopRecording: () => void;
  noteOn: (note: string, startTime: number) => void;
  noteOff: (note: string, key: string, frequency: number, endTime: number) => void;
  setIsPlaying: (playing: boolean) => void;
  clearRecording: () => void;
  setMetronomeAutoStart: (enabled: boolean) => void;
  setRecordingCallbacks: (onStart: () => void, onStop: () => void) => void;

  updateNote: (index: number, updates: Partial<MelodyNote>) => void;
  deleteNote: (index: number) => void;
  transposeAll: (semitones: number) => void;
  setNotes: (notes: MelodyNote[], duration?: number) => void;
  setEditingMelody: (id: string | null, title?: string, notes?: MelodyNote[], duration?: number) => void;
  setEditingTitle: (title: string) => void;
}

export const useRecordingStore = create<RecordingState>((set, get) => ({
  isRecording: false,
  isPlaying: false,
  recordedNotes: [],
  currentNoteStartTimes: new Map(),
  recordingStartTime: 0,
  recordingDuration: 0,
  metronomeAutoStart: true,
  onRecordingStart: null,
  onRecordingStop: null,
  editingMelodyId: null,
  editingTitle: '',

  startRecording: () => {
    set({
      isRecording: true,
      recordedNotes: [],
      currentNoteStartTimes: new Map(),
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

  noteOn: (note: string, _startTime: number) => {
    const state = get();
    if (!state.isRecording) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    const newMap = new Map(state.currentNoteStartTimes);
    newMap.set(note, elapsed);
    set({ currentNoteStartTimes: newMap });
  },

  noteOff: (note: string, key: string, frequency: number, _endTime: number) => {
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

  setMetronomeAutoStart: (enabled: boolean) => {
    set({ metronomeAutoStart: enabled });
  },

  setRecordingCallbacks: (onStart: () => void, onStop: () => void) => {
    set({ onRecordingStart: onStart, onRecordingStop: onStop });
  },

  updateNote: (index: number, updates: Partial<MelodyNote>) => {
    const state = get();
    const newNotes = [...state.recordedNotes];
    if (index >= 0 && index < newNotes.length) {
      newNotes[index] = { ...newNotes[index], ...updates };
      set({ recordedNotes: newNotes });
    }
  },

  deleteNote: (index: number) => {
    const state = get();
    const newNotes = state.recordedNotes.filter((_, i) => i !== index);
    set({ recordedNotes: newNotes });
  },

  transposeAll: (semitones: number) => {
    const state = get();
    const noteOrder = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    const newNotes = state.recordedNotes.map(note => {
      const match = note.note.match(/^([A-G]#?)(\d)$/);
      if (!match) return note;
      
      const noteName = match[1];
      const octave = parseInt(match[2]);
      const noteIndex = noteOrder.indexOf(noteName);
      
      if (noteIndex === -1) return note;
      
      let newIndex = noteIndex + semitones;
      let newOctave = octave;
      
      while (newIndex < 0) {
        newIndex += 12;
        newOctave -= 1;
      }
      while (newIndex >= 12) {
        newIndex -= 12;
        newOctave += 1;
      }
      
      if (newOctave < 0 || newOctave > 8) return note;
      
      const newNoteName = noteOrder[newIndex];
      const newNoteStr = `${newNoteName}${newOctave}`;
      const pianoKey = PIANO_KEYS.find(k => k.note === newNoteStr);
      
      if (pianoKey) {
        return {
          ...note,
          note: newNoteStr,
          frequency: pianoKey.frequency,
          key: pianoKey.key,
        };
      }
      
      return note;
    });
    
    set({ recordedNotes: newNotes });
  },

  setNotes: (notes: MelodyNote[], duration?: number) => {
    set({
      recordedNotes: notes,
      recordingDuration: duration ?? (notes.length > 0 ? Math.max(...notes.map(n => n.startTime + n.duration)) : 0),
    });
  },

  setEditingMelody: (id: string | null, title?: string, notes?: MelodyNote[], duration?: number) => {
    if (notes && duration !== undefined) {
      set({
        editingMelodyId: id,
        editingTitle: title || '',
        recordedNotes: notes,
        recordingDuration: duration,
      });
    } else {
      set({
        editingMelodyId: id,
        editingTitle: title || '',
      });
    }
  },

  setEditingTitle: (title: string) => {
    set({ editingTitle: title });
  },
}));
