import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Circle, Square, Play, Pause, Trash2, Send, Clock, Sliders } from 'lucide-react';
import { useRecordingStore } from '@/store/recordingStore';
import { useAudio } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { MelodyNote } from '@shared/types';

interface RecordingControlsProps {
  onPublish: (notes: MelodyNote[], duration: number) => void;
}

const RecordingControls: React.FC<RecordingControlsProps> = ({ onPublish }) => {
  const navigate = useNavigate();
  const { isRecording, isPlaying, recordedNotes, recordingDuration, startRecording, stopRecording, setIsPlaying, clearRecording, setEditingMelody } = useRecordingStore();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showPublishModal, setShowPublishModal] = useState(false);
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
    if (recordedNotes.length === 0) return;
    if (isPlaying) {
      playbackTimeoutRef.current.forEach(clearTimeout);
      playbackTimeoutRef.current = [];
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    startPlaybackTimer();

    recordedNotes.forEach((noteData) => {
      const pianoKey = PIANO_KEYS.find((k) => k.note === noteData.note);
      if (pianoKey) {
        const timeoutId = window.setTimeout(() => {
          playNoteTimed(pianoKey, 0, noteData.duration);
        }, noteData.startTime * 1000);
        playbackTimeoutRef.current.push(timeoutId);
      }
    });

    const totalDuration = Math.max(
      recordingDuration * 1000,
      ...recordedNotes.map((n) => (n.startTime + n.duration) * 1000)
    );
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
    }, totalDuration + 500);
    playbackTimeoutRef.current.push(endTimeout);
  };

  const handleStop = () => {
    stopRecording();
    setElapsedTime(0);
  };

  const handleEditClick = () => {
    if (recordedNotes.length === 0) return;
    const finalDuration = Math.max(
      recordingDuration,
      ...recordedNotes.map(n => n.startTime + n.duration)
    );
    setEditingMelody(null, '', recordedNotes, finalDuration);
    navigate('/editor');
  };

  const handlePublishClick = () => {
    if (recordedNotes.length === 0) return;
    setShowPublishModal(true);
  };

  const handleConfirmPublish = (_title: string, _author: string) => {
    const finalDuration = Math.max(
      recordingDuration,
      ...recordedNotes.map((n) => n.startTime + n.duration)
    );
    onPublish(recordedNotes, finalDuration);
    setShowPublishModal(false);
    clearRecording();
  };

  const noteCount = recordedNotes.length;

  return (
    <div className="glass-card p-6 w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {isRecording && (
            <>
              <Circle className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" />
              <span className="text-red-400 font-mono text-lg">{formatTime(elapsedTime)}</span>
            </>
          )}
          {!isRecording && noteCount > 0 && (
            <>
              <Clock className="w-4 h-4 text-neon-cyan" />
              <span className="text-neon-cyan font-mono text-lg">
                {formatTime(Math.max(recordingDuration * 1000, ...recordedNotes.map(n => (n.startTime + n.duration) * 1000)))}
              </span>
              <span className="text-white/40 text-sm">·</span>
              <span className="text-white/60 text-sm">{noteCount} 个音符</span>
            </>
          )}
          {!isRecording && noteCount === 0 && (
            <span className="text-white/40 text-sm">按下录制按钮开始创作</span>
          )}
        </div>
      </div>

      {isRecording && <WaveformVisualizer />}

      <div className="flex items-center justify-center gap-4">
        {!isRecording ? (
          <>
            <button
              onClick={startRecording}
              className="group flex items-center gap-2 px-6 py-3 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-red-500/30"
            >
              <Circle className="w-5 h-5 fill-current group-hover:animate-pulse" />
              开始录制
            </button>
            {noteCount > 0 && (
              <>
                <button
                  onClick={handlePlayback}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan font-semibold transition-all duration-300 border border-neon-cyan/30 hover:border-neon-cyan/50"
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  {isPlaying ? '停止' : '试听'}
                </button>
                <button
                  onClick={clearRecording}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white/80 font-semibold transition-all duration-300 border border-white/10"
                >
                  <Trash2 className="w-5 h-5" />
                  丢弃
                </button>
                <button
                  onClick={handleEditClick}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-neon-purple/20 hover:bg-neon-purple/30 text-neon-purple font-semibold transition-all duration-300 border border-neon-purple/30 hover:border-neon-purple/50"
                >
                  <Sliders className="w-5 h-5" />
                  编辑
                </button>
                <button
                  onClick={handlePublishClick}
                  className="flex items-center gap-2 px-6 py-3 rounded-full btn-primary"
                >
                  <Send className="w-5 h-5" />
                  发布
                </button>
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

      {showPublishModal && (
        <PublishModal
          onClose={() => setShowPublishModal(false)}
          onPublish={handleConfirmPublish}
        />
      )}
    </div>
  );
};

const WaveformVisualizer: React.FC = () => {
  const bars = Array.from({ length: 32 }, (_, i) => i);
  return (
    <div className="flex items-center justify-center gap-1 h-16 mb-6">
      {bars.map((i) => (
        <div
          key={i}
          className="w-1.5 rounded-full bg-gradient-to-t from-neon-pink via-neon-purple to-neon-cyan animate-wave-bounce"
          style={{
            animationDelay: `${i * 0.03}s`,
            height: `${30 + Math.random() * 70}%`,
          }}
        />
      ))}
    </div>
  );
};

interface PublishModalProps {
  onClose: () => void;
  onPublish: (title: string, author: string) => void;
}

const PublishModal: React.FC<PublishModalProps> = ({ onClose, onPublish }) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="glass-card p-8 w-full max-w-md animate-float" onClick={(e) => e.stopPropagation()} style={{ animationDuration: '3s' }}>
        <h3 className="font-display text-2xl font-bold gradient-text mb-6 text-center">发布作品</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-white/60 mb-2">作品名称</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给你的旋律起个名字..."
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-pink/50 transition-colors"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm text-white/60 mb-2">你的名字</label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="匿名艺术家"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 transition-colors"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="flex-1 btn-ghost"
          >
            取消
          </button>
          <button
            onClick={() => onPublish(title || '未命名作品', author || '匿名艺术家')}
            disabled={!title.trim()}
            className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            发布
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecordingControls;
