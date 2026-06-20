import { MelodyNote } from '@shared/types';
import { PIANO_KEYS } from './pianoKeys';
import { PRESET_CONFIGS, TimbreConfig } from '@/hooks/useAudio';

const NOTE_OFF = 0x80;
const NOTE_ON = 0x90;
const PROGRAM_CHANGE = 0xc0;
const META_EVENT = 0xff;
const META_TEMPO = 0x51;
const META_END_OF_TRACK = 0x2f;

function noteToMidiNumber(note: string): number {
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const match = note.match(/^([A-G]#?)(\d)$/);
  if (!match) return 60;
  
  const noteName = match[1];
  const octave = parseInt(match[2]);
  const noteIndex = noteNames.indexOf(noteName);
  
  if (noteIndex === -1) return 60;
  
  return (octave + 1) * 12 + noteIndex;
}

function writeVariableLength(value: number): number[] {
  const buffer: number[] = [];
  let v = value;
  
  buffer.push(v & 0x7f);
  v >>= 7;
  
  while (v > 0) {
    buffer.push(0x80 | (v & 0x7f));
    v >>= 7;
  }
  
  return buffer.reverse();
}

function writeInt16(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff];
}

function writeInt32(value: number): number[] {
  return [
    (value >> 24) & 0xff,
    (value >> 16) & 0xff,
    (value >> 8) & 0xff,
    value & 0xff
  ];
}

function writeString(str: string): number[] {
  return str.split('').map(c => c.charCodeAt(0));
}

export function notesToMidi(notes: MelodyNote[], bpm: number = 120, title: string = 'Melody'): ArrayBuffer {
  const ticksPerQuarter = 480;
  const microsecondsPerBeat = Math.floor(60000000 / bpm);
  
  const sortedNotes = [...notes].sort((a, b) => a.startTime - b.startTime);
  
  const events: { time: number; status: number; data: number[] }[] = [];
  
  events.push({
    time: 0,
    status: META_EVENT,
    data: [META_TEMPO, 0x03, (microsecondsPerBeat >> 16) & 0xff, (microsecondsPerBeat >> 8) & 0xff, microsecondsPerBeat & 0xff]
  });
  
  events.push({
    time: 0,
    status: META_EVENT,
    data: [0x03, title.length, ...writeString(title)]
  });
  
  events.push({
    time: 0,
    status: PROGRAM_CHANGE,
    data: [0]
  });
  
  sortedNotes.forEach(note => {
    const midiNote = noteToMidiNumber(note.note);
    const velocity = 100;
    
    const startTick = Math.round(note.startTime * bpm * ticksPerQuarter / 60);
    const endTick = Math.round((note.startTime + note.duration) * bpm * ticksPerQuarter / 60);
    
    events.push({
      time: startTick,
      status: NOTE_ON,
      data: [midiNote, velocity]
    });
    
    events.push({
      time: endTick,
      status: NOTE_OFF,
      data: [midiNote, 0]
    });
  });
  
  events.sort((a, b) => {
    if (a.time !== b.time) return a.time - b.time;
    if (a.status === NOTE_OFF && b.status === NOTE_ON) return -1;
    return 0;
  });
  
  const trackData: number[] = [];
  let lastTime = 0;
  
  events.forEach(event => {
    const deltaTime = event.time - lastTime;
    lastTime = event.time;
    
    trackData.push(...writeVariableLength(deltaTime));
    trackData.push(event.status);
    trackData.push(...event.data);
  });
  
  trackData.push(...writeVariableLength(0));
  trackData.push(META_EVENT, META_END_OF_TRACK, 0x00);
  
  const headerChunk: number[] = [
    ...writeString('MThd'),
    ...writeInt32(6),
    ...writeInt16(0),
    ...writeInt16(1),
    ...writeInt16(ticksPerQuarter)
  ];
  
  const trackChunk: number[] = [
    ...writeString('MTrk'),
    ...writeInt32(trackData.length),
    ...trackData
  ];
  
  const midiData = [...headerChunk, ...trackChunk];
  const buffer = new Uint8Array(midiData);
  return buffer.buffer;
}

export async function notesToWav(
  notes: MelodyNote[],
  timbreConfig: TimbreConfig = PRESET_CONFIGS.piano,
  sampleRate: number = 44100
): Promise<ArrayBuffer> {
  const totalDuration = Math.max(...notes.map(n => n.startTime + n.duration), 1) + 1;
  
  const offlineCtx = new (window.OfflineAudioContext || (window as any).webkitOfflineAudioContext)(
    2,
    Math.ceil(totalDuration * sampleRate),
    sampleRate
  );
  
  const masterGain = offlineCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(offlineCtx.destination);
  
  const { waveform, filterType, filterFreq, filterQ, attackTime, decayTime, sustainLevel, releaseTime, peakGain } = timbreConfig;
  
  notes.forEach(note => {
    const pianoKey = PIANO_KEYS.find(k => k.note === note.note);
    if (!pianoKey) return;
    
    const oscillator = offlineCtx.createOscillator();
    const gainNode = offlineCtx.createGain();
    const filter = offlineCtx.createBiquadFilter();
    
    oscillator.type = waveform;
    oscillator.frequency.value = pianoKey.frequency;
    
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;
    
    const startTime = note.startTime;
    const duration = note.duration;
    const effectiveDuration = Math.max(duration, attackTime + decayTime + 0.05);
    const sustainEnd = startTime + effectiveDuration;
    
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(peakGain, startTime + attackTime);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(sustainLevel * peakGain, 0.001), startTime + attackTime + decayTime);
    gainNode.gain.setValueAtTime(Math.max(sustainLevel * peakGain, 0.001), sustainEnd);
    gainNode.gain.exponentialRampToValueAtTime(0.001, sustainEnd + releaseTime);
    
    oscillator.connect(filter);
    filter.connect(gainNode);
    
    if (note.channel) {
      const pannerNode = offlineCtx.createStereoPanner();
      pannerNode.pan.value = note.channel === 'left' ? -1 : 1;
      gainNode.connect(pannerNode);
      pannerNode.connect(masterGain);
    } else {
      gainNode.connect(masterGain);
    }
    
    oscillator.start(startTime);
    oscillator.stop(sustainEnd + releaseTime + 0.05);
  });
  
  const renderedBuffer = await offlineCtx.startRendering();
  
  const numChannels = renderedBuffer.numberOfChannels;
  const length = renderedBuffer.length;
  const wavBuffer = new ArrayBuffer(44 + length * numChannels * 2);
  const view = new DataView(wavBuffer);
  
  const writeWavString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  
  writeWavString(0, 'RIFF');
  view.setUint32(4, 36 + length * numChannels * 2, true);
  writeWavString(8, 'WAVE');
  writeWavString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeWavString(36, 'data');
  view.setUint32(40, length * numChannels * 2, true);
  
  const channels: Float32Array[] = [];
  for (let i = 0; i < numChannels; i++) {
    channels.push(renderedBuffer.getChannelData(i));
  }
  
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, Math.round(intSample), true);
      offset += 2;
    }
  }
  
  return wavBuffer;
}

export function notesToJson(notes: MelodyNote[], title: string = 'Melody'): string {
  const data = {
    title,
    version: '1.0',
    exportedAt: new Date().toISOString(),
    totalNotes: notes.length,
    totalDuration: Math.max(...notes.map(n => n.startTime + n.duration), 0),
    notes: notes
  };
  return JSON.stringify(data, null, 2);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportMidi(notes: MelodyNote[], title: string = 'melody', bpm: number = 120): Promise<void> {
  const midiData = notesToMidi(notes, bpm, title);
  const blob = new Blob([midiData], { type: 'audio/midi' });
  downloadBlob(blob, `${title}.mid`);
}

export async function exportWav(
  notes: MelodyNote[],
  title: string = 'melody',
  timbreConfig?: TimbreConfig
): Promise<void> {
  const wavData = await notesToWav(notes, timbreConfig);
  const blob = new Blob([wavData], { type: 'audio/wav' });
  downloadBlob(blob, `${title}.wav`);
}

export function exportJson(notes: MelodyNote[], title: string = 'melody'): void {
  const jsonData = notesToJson(notes, title);
  const blob = new Blob([jsonData], { type: 'application/json' });
  downloadBlob(blob, `${title}.json`);
}

export function sanitizeFilename(filename: string): string {
  return filename.replace(/[<>:"/\\|?*]/g, '_').trim() || 'untitled';
}
