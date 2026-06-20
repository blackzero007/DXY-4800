import React, { useState, useEffect, useRef } from 'react';
import { Circle, Square, Play, Pause, Trash2, Clock, Headphones } from 'lucide-react';
import { useDuetRecordingStore } from '@/store/duetRecordingStore';
import { useAudio } from '@/hooks/useAudio';
import { DUET_ALL_KEYS } from '@/utils/pianoKeys';
import { DuetMelody } from '@shared/types';

interface DuetRecordingControlsProps {
  onPublish?: (duetMelody: DuetMelody) => void;
}

const DuetRecordingControls: React.FC<DuetRecordingControlsProps> = ({ onPublish }) => {
  const {
    isRecording,
    isPlaying,
    leftNotes,
    rightNotes,
    recordingDuration,
    startRecording,
    stopRecording,
    setIsPlaying,
    clearRecording,
    getDuetMelody,
  } = useDuetRecordingStore();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<number | null>(null);
  const playbackTimeoutRef = useRef<number[]>([]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setElapsedTime((prev) => prev + 100);
      }, 100);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording) {
      setElapsedTime(0);
    }
  }, [isRecording]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((ms % 1000) / 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds}`;
  };

  const handlePlayback = () => {
    if (leftNotes.length === 0 && rightNotes.length === 0) return;
    if (isPlaying) {
      playbackTimeoutRef.current.forEach(clearTimeout);
      playbackTimeoutRef.current = [];
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    startPlaybackTimer();

    [...leftNotes, ...rightNotes].forEach((noteData) => {
      const pianoKey = DUET_ALL_KEYS.find((k) => k.note === noteData.note);
      if (pianoKey && noteData.channel) {
        const timeoutId = window.setTimeout(() => {
          playNoteTimed(pianoKey, 0, noteData.duration, noteData.channel);
        }, noteData.startTime * 1000);
        playbackTimeoutRef.current.push(timeoutId);
      }
    });

    const duetMelody = getDuetMelody();
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
    }, duetMelody.duration * 1000 + 500);
    playbackTimeoutRef.current.push(endTimeout);
  };

  const handleStop = () => {
    stopRecording();
    setElapsedTime(0);
  };

  const leftNoteCount = leftNotes.length;
  const rightNoteCount = rightNotes.length;
  const totalNoteCount = leftNoteCount + rightNoteCount;

  const duetMelody = getDuetMelody();

  return (
    <div className="glass-card p-6 w-full max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {isRecording && (
            <>
              <Circle className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" />
              <span className="text-red-400 font-mono text-lg">{formatTime(elapsedTime)}</span>
              <span className="text-white/40 text-sm">·</span>
              <span className="text-red-400/80 text-sm">录制中...</span>
            </>
          )}
          {!isRecording && totalNoteCount > 0 && (
            <>
              <Clock className="w-4 h-4 text-neon-cyan" />
              <span className="text-neon-cyan font-mono text-lg">
                {formatTime(duetMelody.duration * 1000)}
              </span>
              <span className="text-white/40 text-sm">·</span>
              <span className="text-red-400 text-sm">左: {leftNoteCount}</span>
              <span className="text-white/40 text-sm">|</span>
              <span className="text-blue-400 text-sm">右: {rightNoteCount}</span>
            </>
          )}
          {!isRecording && totalNoteCount === 0 && (
            <span className="text-white/40 text-sm">按下录制按钮开始双人合奏</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Headphones className="w-4 h-4 text-neon-purple" />
          <span className="text-white/50 text-xs">建议佩戴耳机体验立体声</span>
        </div>
      </div>

      {isRecording && <DuetWaveformVisualizer />}

      <div className="flex items-center justify-center gap-4 flex-wrap">
        {!isRecording ? (
          <>
            <button
              onClick={startRecording}
              className="group flex items-center gap-2 px-6 py-3 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-red-500/30"
            >
              <Circle className="w-5 h-5 fill-current group-hover:animate-pulse" />
              开始录制
            </button>
            {totalNoteCount > 0 && (
              <>
                <button
                  onClick={handlePlayback}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan font-semibold transition-all duration-300 border border-neon-cyan/30 hover:border-neon-cyan/50"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  {isPlaying ? '停止' : '试听双声道'}
                </button>
                <button
                  onClick={clearRecording}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white/80 font-semibold transition-all duration-300 border border-white/10"
                >
                  <Trash2 className="w-5 h-5" />
                  丢弃
                </button>
                {onPublish && (
                  <button
                    onClick={() => onPublish(getDuetMelody())}
                    className="flex items-center gap-2 px-6 py-3 rounded-full btn-primary"
                  >
                    保存合奏
                  </button>
                )}
              </>
            )}
          </>
        ) : (
          <button
            onClick={handleStop}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition-all duration-300 border border-white/20"
          >
            <Square className="w-5 h-5 fill-current" />
            停止录制
          </button>
        )}
      </div>

      {!isRecording && totalNoteCount > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <div className="text-red-400 text-sm font-semibold mb-2">左声道 · 低音区</div>
            <div className="text-white/80 text-2xl font-bold">{leftNoteCount}</div>
            <div className="text-white/40 text-xs">个音符</div>
          </div>
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <div className="text-blue-400 text-sm font-semibold mb-2">右声道 · 高音区</div>
            <div className="text-white/80 text-2xl font-bold">{rightNoteCount}</div>
            <div className="text-white/40 text-xs">个音符</div>
          </div>
        </div>
      )}
    </div>
  );
};

const DuetWaveformVisualizer: React.FC = () => {
  const bars = Array.from({ length: 32 }, (_, i) => i);
  return (
    <div className="flex items-center justify-center gap-1 h-16 mb-6">
      {bars.map((i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full animate-wave-bounce ${
            i < 16
              ? 'bg-gradient-to-t from-red-600 via-red-500 to-red-400'
              : 'bg-gradient-to-t from-blue-600 via-blue-500 to-blue-400'
          }`}
          style={{
            animationDelay: `${i * 0.03}s`,
            height: `${30 + Math.random() * 70}%`,
          }}
        />
      ))}
    </div>
  );
};

export default DuetRecordingControls;
