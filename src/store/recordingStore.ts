import { create } from 'zustand';
import { MelodyNote, Track } from '@shared/types';
import { PIANO_KEYS } from '@/utils/pianoKeys';

const TRACK_COLORS = ['#06b6d4', '#ec4899', '#a855f7', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#84cc16'];

const generateTrackId = () => `track-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

const createDefaultTrack = (index: number): Track => ({
  id: generateTrackId(),
  name: `轨道 ${index + 1}`,
  notes: [],
  color: TRACK_COLORS[index % TRACK_COLORS.length],
  muted: false,
  solo: false,
  volume: 1,
});

interface RecordingState {
  isRecording: boolean;
  isPlaying: boolean;
  isOverdubbing: boolean;
  tracks: Track[];
  activeTrackId: string | null;
  currentNoteStartTimes: Map<string, number>;
  recordingStartTime: number;
  recordingDuration: number;
  metronomeAutoStart: boolean;
  onRecordingStart: (() => void) | null;
  onRecordingStop: (() => void) | null;
  editingMelodyId: string | null;
  editingTitle: string;

  recordedNotes: MelodyNote[];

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

  startOverdubbing: () => void;
  stopOverdubbing: () => void;
  addTrack: () => void;
  deleteTrack: (trackId: string) => void;
  setActiveTrack: (trackId: string) => void;
  toggleMute: (trackId: string) => void;
  toggleSolo: (trackId: string) => void;
  setTrackVolume: (trackId: string, volume: number) => void;
  renameTrack: (trackId: string, name: string) => void;
  getAllNotes: () => MelodyNote[];
  getPlayableNotes: () => MelodyNote[];
}

export const useRecordingStore = create<RecordingState>((set, get) => ({
  isRecording: false,
  isPlaying: false,
  isOverdubbing: false,
  tracks: [createDefaultTrack(0)],
  activeTrackId: null,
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
    const firstTrackId = get().tracks[0]?.id || createDefaultTrack(0).id;
    set({
      isRecording: true,
      isOverdubbing: false,
      tracks: [createDefaultTrack(0)],
      activeTrackId: firstTrackId,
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
    const allNotes = state.getAllNotes();
    const duration = (performance.now() - state.recordingStartTime) / 1000;
    set({
      isRecording: false,
      isOverdubbing: false,
      activeTrackId: null,
      recordingDuration: duration,
      recordedNotes: allNotes,
    });
    if (state.metronomeAutoStart && state.onRecordingStop) {
      state.onRecordingStop();
    }
  },

  noteOn: (note: string, _startTime: number) => {
    const state = get();
    if (!state.isRecording || !state.activeTrackId) return;
    const elapsed = (performance.now() - state.recordingStartTime) / 1000;
    const newMap = new Map(state.currentNoteStartTimes);
    newMap.set(note, elapsed);
    set({ currentNoteStartTimes: newMap });
  },

  noteOff: (note: string, key: string, frequency: number, _endTime: number) => {
    const state = get();
    if (!state.isRecording || !state.activeTrackId) return;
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

    const newTracks = state.tracks.map(track => {
      if (track.id === state.activeTrackId) {
        return { ...track, notes: [...track.notes, newNote] };
      }
      return track;
    });

    set({
      tracks: newTracks,
      currentNoteStartTimes: newMap,
      recordedNotes: get().getAllNotes(),
    });
  },

  setIsPlaying: (playing: boolean) => {
    set({ isPlaying: playing });
  },

  clearRecording: () => {
    set({
      tracks: [createDefaultTrack(0)],
      activeTrackId: null,
      recordedNotes: [],
      recordingDuration: 0,
      isPlaying: false,
      isOverdubbing: false,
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
    const allNotes = state.getAllNotes();
    const newNotes = [...allNotes];
    if (index >= 0 && index < newNotes.length) {
      newNotes[index] = { ...newNotes[index], ...updates };
      const newTracks = state.tracks.map(track => ({ ...track, notes: [] }));
      if (newTracks[0]) {
        newTracks[0].notes = newNotes;
      }
      set({ tracks: newTracks, recordedNotes: newNotes });
    }
  },

  deleteNote: (index: number) => {
    const state = get();
    const allNotes = state.getAllNotes();
    const newNotes = allNotes.filter((_, i) => i !== index);
    const newTracks = state.tracks.map(track => ({ ...track, notes: [] }));
    if (newTracks[0]) {
      newTracks[0].notes = newNotes;
    }
    set({ tracks: newTracks, recordedNotes: newNotes });
  },

  transposeAll: (semitones: number) => {
    const state = get();
    const noteOrder = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    const transposeNotes = (notes: MelodyNote[]) => notes.map(note => {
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

    const newTracks = state.tracks.map(track => ({
      ...track,
      notes: transposeNotes(track.notes),
    }));
    
    set({ tracks: newTracks, recordedNotes: get().getAllNotes() });
  },

  setNotes: (notes: MelodyNote[], duration?: number) => {
    const newTracks = [
      {
        ...createDefaultTrack(0),
        notes: [...notes],
      },
    ];
    set({
      tracks: newTracks,
      activeTrackId: newTracks[0].id,
      recordedNotes: notes,
      recordingDuration: duration ?? (notes.length > 0 ? Math.max(...notes.map(n => n.startTime + n.duration)) : 0),
    });
  },

  setEditingMelody: (id: string | null, title?: string, notes?: MelodyNote[], duration?: number) => {
    if (notes && duration !== undefined) {
      const newTracks = [
        {
          ...createDefaultTrack(0),
          notes: [...notes],
        },
      ];
      set({
        editingMelodyId: id,
        editingTitle: title || '',
        tracks: newTracks,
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

  startOverdubbing: () => {
    const state = get();
    if (state.isRecording || state.tracks.length === 0) return;
    
    const newTrackIndex = state.tracks.length;
    const newTrack = createDefaultTrack(newTrackIndex);
    
    set({
      isRecording: true,
      isOverdubbing: true,
      tracks: [...state.tracks, newTrack],
      activeTrackId: newTrack.id,
      currentNoteStartTimes: new Map(),
      recordingStartTime: performance.now(),
    });
    
    if (state.metronomeAutoStart && state.onRecordingStart) {
      state.onRecordingStart();
    }
  },

  stopOverdubbing: () => {
    const state = get();
    const allNotes = state.getAllNotes();
    set({
      isRecording: false,
      isOverdubbing: false,
      activeTrackId: null,
      recordedNotes: allNotes,
    });
    if (state.metronomeAutoStart && state.onRecordingStop) {
      state.onRecordingStop();
    }
  },

  addTrack: () => {
    const state = get();
    const newTrackIndex = state.tracks.length;
    const newTrack = createDefaultTrack(newTrackIndex);
    set({
      tracks: [...state.tracks, newTrack],
    });
  },

  deleteTrack: (trackId: string) => {
    const state = get();
    if (state.tracks.length <= 1) return;
    const newTracks = state.tracks.filter(t => t.id !== trackId);
    const newActiveId = state.activeTrackId === trackId ? newTracks[0]?.id || null : state.activeTrackId;
    set({
      tracks: newTracks,
      activeTrackId: newActiveId,
      recordedNotes: get().getAllNotes(),
    });
  },

  setActiveTrack: (trackId: string) => {
    set({ activeTrackId: trackId });
  },

  toggleMute: (trackId: string) => {
    const state = get();
    const newTracks = state.tracks.map(track => {
      if (track.id === trackId) {
        return { ...track, muted: !track.muted };
      }
      return track;
    });
    set({ tracks: newTracks, recordedNotes: get().getAllNotes() });
  },

  toggleSolo: (trackId: string) => {
    const state = get();
    const hasOtherSolo = state.tracks.some(t => t.id !== trackId && t.solo);
    const newTracks = state.tracks.map(track => {
      if (track.id === trackId) {
        return { ...track, solo: !track.solo };
      }
      if (!hasOtherSolo && !track.solo) {
        return track;
      }
      return track;
    });
    set({ tracks: newTracks, recordedNotes: get().getPlayableNotes() });
  },

  setTrackVolume: (trackId: string, volume: number) => {
    const state = get();
    const newTracks = state.tracks.map(track => {
      if (track.id === trackId) {
        return { ...track, volume: Math.max(0, Math.min(1, volume)) };
      }
      return track;
    });
    set({ tracks: newTracks });
  },

  renameTrack: (trackId: string, name: string) => {
    const state = get();
    const newTracks = state.tracks.map(track => {
      if (track.id === trackId) {
        return { ...track, name };
      }
      return track;
    });
    set({ tracks: newTracks });
  },

  getAllNotes: () => {
    const state = get();
    return state.tracks.flatMap(track => track.notes);
  },

  getPlayableNotes: () => {
    const state = get();
    const hasSolo = state.tracks.some(t => t.solo);
    return state.tracks
      .filter(track => {
        if (track.muted) return false;
        if (hasSolo && !track.solo) return false;
        return true;
      })
      .flatMap(track => track.notes);
  },
}));
