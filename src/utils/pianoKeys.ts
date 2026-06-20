export interface PianoKey {
  note: string;
  frequency: number;
  key: string;
  isBlack: boolean;
  color: string;
  channel?: 'left' | 'right';
}

const NOTE_FREQUENCIES: Record<string, number> = {
  'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13,
  'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00,
  'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
  'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25,
  'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99,
  'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
};

const WHITE_KEY_COLORS = [
  '#ff6b9d',
  '#ffa07a',
  '#ffeaa7',
  '#55efc4',
  '#00cec9',
  '#74b9ff',
  '#a29bfe',
  '#ff6b9d',
  '#ffa07a',
];

export const PIANO_KEYS: PianoKey[] = [
  { note: 'C4', frequency: NOTE_FREQUENCIES['C4'], key: 'a', isBlack: false, color: WHITE_KEY_COLORS[0] },
  { note: 'C#4', frequency: NOTE_FREQUENCIES['C#4'], key: 'w', isBlack: true, color: '#ff8fb8' },
  { note: 'D4', frequency: NOTE_FREQUENCIES['D4'], key: 's', isBlack: false, color: WHITE_KEY_COLORS[1] },
  { note: 'D#4', frequency: NOTE_FREQUENCIES['D#4'], key: 'e', isBlack: true, color: '#ffb38a' },
  { note: 'E4', frequency: NOTE_FREQUENCIES['E4'], key: 'd', isBlack: false, color: WHITE_KEY_COLORS[2] },
  { note: 'F4', frequency: NOTE_FREQUENCIES['F4'], key: 'f', isBlack: false, color: WHITE_KEY_COLORS[3] },
  { note: 'F#4', frequency: NOTE_FREQUENCIES['F#4'], key: 't', isBlack: true, color: '#7fffcc' },
  { note: 'G4', frequency: NOTE_FREQUENCIES['G4'], key: 'g', isBlack: false, color: WHITE_KEY_COLORS[4] },
  { note: 'G#4', frequency: NOTE_FREQUENCIES['G#4'], key: 'y', isBlack: true, color: '#66e0de' },
  { note: 'A4', frequency: NOTE_FREQUENCIES['A4'], key: 'h', isBlack: false, color: WHITE_KEY_COLORS[5] },
  { note: 'A#4', frequency: NOTE_FREQUENCIES['A#4'], key: 'u', isBlack: true, color: '#a0ccff' },
  { note: 'B4', frequency: NOTE_FREQUENCIES['B4'], key: 'j', isBlack: false, color: WHITE_KEY_COLORS[6] },
  { note: 'C5', frequency: NOTE_FREQUENCIES['C5'], key: 'k', isBlack: false, color: WHITE_KEY_COLORS[7] },
];

export const WHITE_KEYS = PIANO_KEYS.filter(k => !k.isBlack);
export const BLACK_KEYS = PIANO_KEYS.filter(k => k.isBlack);

export const KEY_TO_NOTE: Record<string, PianoKey> = PIANO_KEYS.reduce(
  (acc, key) => ({ ...acc, [key.key.toLowerCase()]: key }),
  {} as Record<string, PianoKey>
);

export const DUET_LEFT_KEYS: PianoKey[] = [
  { note: 'C4', frequency: NOTE_FREQUENCIES['C4'], key: 'a', isBlack: false, color: WHITE_KEY_COLORS[0], channel: 'left' },
  { note: 'C#4', frequency: NOTE_FREQUENCIES['C#4'], key: 'q', isBlack: true, color: '#ff8fb8', channel: 'left' },
  { note: 'D4', frequency: NOTE_FREQUENCIES['D4'], key: 's', isBlack: false, color: WHITE_KEY_COLORS[1], channel: 'left' },
  { note: 'D#4', frequency: NOTE_FREQUENCIES['D#4'], key: 'w', isBlack: true, color: '#ffb38a', channel: 'left' },
  { note: 'E4', frequency: NOTE_FREQUENCIES['E4'], key: 'd', isBlack: false, color: WHITE_KEY_COLORS[2], channel: 'left' },
  { note: 'F4', frequency: NOTE_FREQUENCIES['F4'], key: 'f', isBlack: false, color: WHITE_KEY_COLORS[3], channel: 'left' },
  { note: 'F#4', frequency: NOTE_FREQUENCIES['F#4'], key: 'e', isBlack: true, color: '#7fffcc', channel: 'left' },
  { note: 'G4', frequency: NOTE_FREQUENCIES['G4'], key: 'g', isBlack: false, color: WHITE_KEY_COLORS[4], channel: 'left' },
  { note: 'G#4', frequency: NOTE_FREQUENCIES['G#4'], key: 'r', isBlack: true, color: '#66e0de', channel: 'left' },
  { note: 'A4', frequency: NOTE_FREQUENCIES['A4'], key: 'h', isBlack: false, color: WHITE_KEY_COLORS[5], channel: 'left' },
  { note: 'A#4', frequency: NOTE_FREQUENCIES['A#4'], key: 't', isBlack: true, color: '#a0ccff', channel: 'left' },
  { note: 'B4', frequency: NOTE_FREQUENCIES['B4'], key: 'j', isBlack: false, color: WHITE_KEY_COLORS[6], channel: 'left' },
];

export const DUET_RIGHT_KEYS: PianoKey[] = [
  { note: 'C5', frequency: NOTE_FREQUENCIES['C5'], key: 'z', isBlack: false, color: WHITE_KEY_COLORS[0], channel: 'right' },
  { note: 'C#5', frequency: NOTE_FREQUENCIES['C#5'], key: 'y', isBlack: true, color: '#ff8fb8', channel: 'right' },
  { note: 'D5', frequency: NOTE_FREQUENCIES['D5'], key: 'x', isBlack: false, color: WHITE_KEY_COLORS[1], channel: 'right' },
  { note: 'D#5', frequency: NOTE_FREQUENCIES['D#5'], key: 'u', isBlack: true, color: '#ffb38a', channel: 'right' },
  { note: 'E5', frequency: NOTE_FREQUENCIES['E5'], key: 'c', isBlack: false, color: WHITE_KEY_COLORS[2], channel: 'right' },
  { note: 'F5', frequency: NOTE_FREQUENCIES['F5'], key: 'v', isBlack: false, color: WHITE_KEY_COLORS[3], channel: 'right' },
  { note: 'F#5', frequency: NOTE_FREQUENCIES['F#5'], key: 'i', isBlack: true, color: '#7fffcc', channel: 'right' },
  { note: 'G5', frequency: NOTE_FREQUENCIES['G5'], key: 'b', isBlack: false, color: WHITE_KEY_COLORS[4], channel: 'right' },
  { note: 'G#5', frequency: NOTE_FREQUENCIES['G#5'], key: 'o', isBlack: true, color: '#66e0de', channel: 'right' },
  { note: 'A5', frequency: NOTE_FREQUENCIES['A5'], key: 'n', isBlack: false, color: WHITE_KEY_COLORS[5], channel: 'right' },
  { note: 'A#5', frequency: NOTE_FREQUENCIES['A#5'], key: 'p', isBlack: true, color: '#a0ccff', channel: 'right' },
  { note: 'B5', frequency: NOTE_FREQUENCIES['B5'], key: 'm', isBlack: false, color: WHITE_KEY_COLORS[6], channel: 'right' },
];

export const DUET_ALL_KEYS: PianoKey[] = [...DUET_LEFT_KEYS, ...DUET_RIGHT_KEYS];

export const DUET_LEFT_WHITE_KEYS = DUET_LEFT_KEYS.filter(k => !k.isBlack);
export const DUET_LEFT_BLACK_KEYS = DUET_LEFT_KEYS.filter(k => k.isBlack);
export const DUET_RIGHT_WHITE_KEYS = DUET_RIGHT_KEYS.filter(k => !k.isBlack);
export const DUET_RIGHT_BLACK_KEYS = DUET_RIGHT_KEYS.filter(k => k.isBlack);

export const DUET_KEY_TO_NOTE: Record<string, PianoKey> = DUET_ALL_KEYS.reduce(
  (acc, key) => ({ ...acc, [key.key.toLowerCase()]: key }),
  {} as Record<string, PianoKey>
);
