import React, { useMemo } from 'react';
import { SheetNote, getNotePosition } from '@/utils/sheetMusic';

interface SheetMusicDisplayProps {
  notes: SheetNote[];
  currentIndex: number;
  title: string;
}

const SheetMusicDisplay: React.FC<SheetMusicDisplayProps> = ({ notes, currentIndex, title }) => {
  const visibleNotes = useMemo(() => {
    const start = Math.max(0, currentIndex - 4);
    const end = Math.min(notes.length, currentIndex + 8);
    return notes.slice(start, end).map((note, idx) => ({
      ...note,
      index: start + idx,
      isCurrent: start + idx === currentIndex,
      isPast: start + idx < currentIndex,
    }));
  }, [notes, currentIndex]);

  const staffLines = [-2, -1, 0, 1, 2];
  const trebleClefNotes = ['E4', 'G4', 'B4', 'D5', 'F5'];
  const bassClefNotes = ['G3', 'B3', 'D4', 'F4', 'A4'];

  const getYPosition = (note: string): number => {
    const pos = getNotePosition(note);
    return 100 - pos * 12;
  };

  const getLedgerLines = (note: string): number[] => {
    const pos = getNotePosition(note);
    const lines: number[] = [];
    if (pos <= -2) {
      for (let i = -2; i >= pos; i -= 2) {
        lines.push(i);
      }
    }
    if (pos >= 8) {
      for (let i = 8; i <= pos; i += 2) {
        lines.push(i);
      }
    }
    return lines;
  };

  const getNoteColor = (isCurrent: boolean, isPast: boolean): string => {
    if (isCurrent) return '#facc15';
    if (isPast) return '#22c55e';
    return '#e2e8f0';
  };

  return (
    <div className="w-full glass-card p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-white/60">进度:</span>
          <span className="text-sm font-semibold text-neon-cyan">
            {currentIndex} / {notes.length}
          </span>
        </div>
      </div>
      
      <div className="relative h-32 bg-slate-900/50 rounded-lg overflow-x-auto">
        <svg width="100%" height="100%" viewBox="0 0 800 128" preserveAspectRatio="none">
          {staffLines.map((line, idx) => (
            <line
              key={`staff-${idx}`}
              x1="50"
              y1={50 + idx * 12}
              x2="750"
              y2={50 + idx * 12}
              stroke="#475569"
              strokeWidth="1"
            />
          ))}
          
          <text x="30" y="75" fontSize="32" fill="#94a3b8" fontFamily="serif">𝄞</text>
          
          {visibleNotes.map((note, idx) => {
            const xPos = 80 + idx * 45;
            const yPos = getYPosition(note.note);
            const ledgerLines = getLedgerLines(note.note);
            const isSharp = note.note.includes('#');
            const color = getNoteColor(note.isCurrent, note.isPast);
            
            return (
              <g key={idx}>
                {ledgerLines.map((linePos, lineIdx) => (
                  <line
                    key={`ledger-${lineIdx}`}
                    x1={xPos - 12}
                    y1={100 - linePos * 12}
                    x2={xPos + 12}
                    y2={100 - linePos * 12}
                    stroke={color}
                    strokeWidth="1.5"
                  />
                ))}
                
                {isSharp && (
                  <text
                    x={xPos - 18}
                    y={yPos + 4}
                    fontSize="14"
                    fill={color}
                    fontWeight="bold"
                  >
                    ♯
                  </text>
                )}
                
                <ellipse
                  cx={xPos}
                  cy={yPos}
                  rx="10"
                  ry="7"
                  fill={color}
                  className={note.isCurrent ? 'animate-pulse-slow' : ''}
                  style={{
                    filter: note.isCurrent 
                      ? 'drop-shadow(0 0 8px #facc15) drop-shadow(0 0 16px #facc15)' 
                      : note.isPast
                      ? 'drop-shadow(0 0 4px #22c55e)'
                      : 'none',
                  }}
                />
                
                {note.isCurrent && (
                  <line
                    x1={xPos}
                    y1={yPos - 7}
                    x2={xPos}
                    y2={yPos - 35}
                    stroke={color}
                    strokeWidth="2"
                  />
                )}
                
                {note.lyric && (
                  <text
                    x={xPos}
                    y="115"
                    fontSize="10"
                    fill={color}
                    textAnchor="middle"
                    className="font-bold"
                  >
                    {note.lyric}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      
      <div className="mt-3 flex items-center justify-center gap-4 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-yellow-400" />
          <span className="text-white/60">当前音符</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-white/60">已完成</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-slate-300" />
          <span className="text-white/60">待演奏</span>
        </div>
      </div>
    </div>
  );
};

export default SheetMusicDisplay;
