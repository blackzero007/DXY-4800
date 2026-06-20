import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Circle, Square, Play, Pause, Trash2, Send, Clock, Sliders, Layers, Volume2, VolumeX, Headphones, Plus, X, Edit2, Check } from 'lucide-react';
import { useRecordingStore } from '@/store/recordingStore';
import { useAudio } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { MelodyNote, Track } from '@shared/types';

interface RecordingControlsProps {
  onPublish: (notes: MelodyNote[], duration: number, tags?: string[]) => void;
}

const RecordingControls: React.FC<RecordingControlsProps> = ({ onPublish }) => {
  const navigate = useNavigate();
  const {
    isRecording,
    isPlaying,
    isOverdubbing,
    tracks,
    recordedNotes,
    recordingDuration,
    startRecording,
    stopRecording,
    setIsPlaying,
    clearRecording,
    setEditingMelody,
    startOverdubbing,
    stopOverdubbing,
    toggleMute,
    toggleSolo,
    setTrackVolume,
    renameTrack,
    deleteTrack,
    getPlayableNotes,
  } = useRecordingStore();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showMixer, setShowMixer] = useState(false);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editingTrackName, setEditingTrackName] = useState('');
  const timerRef = useRef<number | null>(null);
  const playbackTimeoutRef = useRef<number[]>([]);
  const overdubPlaybackTimeoutRef = useRef<number[]>([]);
  const activeTrackIdRef = useRef<string | null>(null);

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

  useEffect(() => {
    return () => {
      playbackTimeoutRef.current.forEach(clearTimeout);
      overdubPlaybackTimeoutRef.current.forEach(clearTimeout);
    };
  }, []);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor((ms % 1000) / 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds}`;
  };

  const handlePlayback = () => {
    const playableNotes = getPlayableNotes();
    if (playableNotes.length === 0) return;
    if (isPlaying) {
      playbackTimeoutRef.current.forEach(clearTimeout);
      playbackTimeoutRef.current = [];
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    startPlaybackTimer();

    playableNotes.forEach((noteData) => {
      const pianoKey = PIANO_KEYS.find((k) => k.note === noteData.note);
      if (pianoKey) {
        const timeoutId = window.setTimeout(() => {
          playNoteTimed(pianoKey, 0, noteData.duration);
        }, noteData.startTime * 1000);
        playbackTimeoutRef.current.push(timeoutId);
      }
    });

    const allNotes = getPlayableNotes();
    const totalDuration = Math.max(
      recordingDuration * 1000,
      ...allNotes.map((n) => (n.startTime + n.duration) * 1000)
    );
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
    }, totalDuration + 500);
    playbackTimeoutRef.current.push(endTimeout);
  };

  const handleStop = () => {
    if (isOverdubbing) {
      overdubPlaybackTimeoutRef.current.forEach(clearTimeout);
      overdubPlaybackTimeoutRef.current = [];
      stopOverdubbing();
    } else {
      stopRecording();
    }
    setElapsedTime(0);
  };

  const handleOverdub = () => {
    if (isOverdubbing) {
      overdubPlaybackTimeoutRef.current.forEach(clearTimeout);
      overdubPlaybackTimeoutRef.current = [];
      stopOverdubbing();
      setElapsedTime(0);
    } else {
      const existingTracks = tracks.filter(t => t.notes.length > 0 && !t.muted);
      const hasSolo = tracks.some(t => t.solo);
      const tracksToPlay = hasSolo
        ? existingTracks.filter(t => t.solo)
        : existingTracks;

      startOverdubbing();

      startPlaybackTimer();
      tracksToPlay.forEach(track => {
        track.notes.forEach((noteData) => {
          const pianoKey = PIANO_KEYS.find((k) => k.note === noteData.note);
          if (pianoKey) {
            const timeoutId = window.setTimeout(() => {
              playNoteTimed(pianoKey, 0, noteData.duration);
            }, noteData.startTime * 1000);
            overdubPlaybackTimeoutRef.current.push(timeoutId);
          }
        });
      });
    }
  };

  const handleEditClick = () => {
    const allNotes = getPlayableNotes();
    if (allNotes.length === 0) return;
    const finalDuration = Math.max(
      recordingDuration,
      ...allNotes.map(n => n.startTime + n.duration)
    );
    setEditingMelody(null, '', allNotes, finalDuration);
    navigate('/editor');
  };

  const handlePublishClick = () => {
    const allNotes = getPlayableNotes();
    if (allNotes.length === 0) return;
    setShowPublishModal(true);
  };

  const handleConfirmPublish = (_title: string, _author: string, tags?: string[]) => {
    const allNotes = getPlayableNotes();
    const finalDuration = Math.max(
      recordingDuration,
      ...allNotes.map((n) => n.startTime + n.duration)
    );
    onPublish(allNotes, finalDuration, tags);
    setShowPublishModal(false);
    clearRecording();
  };

  const startRenameTrack = (track: Track) => {
    setEditingTrackId(track.id);
    setEditingTrackName(track.name);
  };

  const finishRenameTrack = (trackId: string) => {
    if (editingTrackName.trim()) {
      renameTrack(trackId, editingTrackName.trim());
    }
    setEditingTrackId(null);
    setEditingTrackName('');
  };

  const noteCount = recordedNotes.length;
  const trackCount = tracks.filter(t => t.notes.length > 0).length;

  return (
    <div className="glass-card p-6 w-full max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {isRecording && (
            <>
              <Circle className="w-4 h-4 text-red-500 fill-red-500 animate-pulse" />
              <span className="text-red-400 font-mono text-lg">{formatTime(elapsedTime)}</span>
              {isOverdubbing && (
                <span className="px-2 py-0.5 text-xs rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  叠录中
                </span>
              )}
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
              {trackCount > 1 && (
                <>
                  <span className="text-white/40 text-sm">·</span>
                  <span className="text-white/60 text-sm">{trackCount} 条音轨</span>
                </>
              )}
            </>
          )}
          {!isRecording && noteCount === 0 && (
            <span className="text-white/40 text-sm">按下录制按钮开始创作</span>
          )}
        </div>
        {!isRecording && noteCount > 0 && (
          <button
            onClick={() => setShowMixer(!showMixer)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-300 ${
              showMixer
                ? 'bg-neon-purple/30 text-neon-purple border border-neon-purple/50'
                : 'bg-white/5 text-white/60 hover:text-white/80 border border-white/10 hover:border-white/20'
            }`}
          >
            <Sliders className="w-4 h-4" />
            混音台
          </button>
        )}
      </div>

      {isRecording && <WaveformVisualizer />}

      {showMixer && !isRecording && (
        <div className="mb-6 p-4 rounded-xl bg-black/20 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white/80 font-semibold text-sm">音轨列表</h4>
            <span className="text-white/40 text-xs">{tracks.length} 条轨道</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {tracks.map((track) => (
              <TrackItem
                key={track.id}
                track={track}
                isEditing={editingTrackId === track.id}
                editingName={editingTrackName}
                onToggleMute={() => toggleMute(track.id)}
                onToggleSolo={() => toggleSolo(track.id)}
                onVolumeChange={(v) => setTrackVolume(track.id, v)}
                onStartRename={() => startRenameTrack(track)}
                onFinishRename={() => finishRenameTrack(track.id)}
                onEditingNameChange={setEditingTrackName}
                onDelete={() => deleteTrack(track.id)}
                canDelete={tracks.length > 1 && track.notes.length === 0}
              />
            ))}
          </div>
        </div>
      )}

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
            {noteCount > 0 && (
              <>
                <button
                  onClick={handleOverdub}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-neon-purple/20 hover:bg-neon-purple/30 text-neon-purple font-semibold transition-all duration-300 border border-neon-purple/30 hover:border-neon-purple/50"
                >
                  <Layers className="w-5 h-5" />
                  叠录
                </button>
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
            {isOverdubbing ? '停止叠录' : '停止录制'}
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

interface TrackItemProps {
  track: Track;
  isEditing: boolean;
  editingName: string;
  onToggleMute: () => void;
  onToggleSolo: () => void;
  onVolumeChange: (volume: number) => void;
  onStartRename: () => void;
  onFinishRename: () => void;
  onEditingNameChange: (name: string) => void;
  onDelete: () => void;
  canDelete: boolean;
}

const TrackItem: React.FC<TrackItemProps> = ({
  track,
  isEditing,
  editingName,
  onToggleMute,
  onToggleSolo,
  onVolumeChange,
  onStartRename,
  onFinishRename,
  onEditingNameChange,
  onDelete,
  canDelete,
}) => {
  const noteCount = track.notes.length;

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 ${
        track.muted ? 'bg-white/5 opacity-60' : 'bg-white/5 hover:bg-white/10'
      }`}
      style={{ borderLeft: `3px solid ${track.color}` }}
    >
      {isEditing ? (
        <input
          type="text"
          value={editingName}
          onChange={(e) => onEditingNameChange(e.target.value)}
          onBlur={onFinishRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onFinishRename();
            if (e.key === 'Escape') {
              onEditingNameChange(track.name);
              onFinishRename();
            }
          }}
          className="flex-1 px-2 py-1 text-sm bg-white/10 border border-white/20 rounded text-white focus:outline-none focus:border-neon-purple/50"
          autoFocus
        />
      ) : (
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-white/90 font-medium text-sm truncate">{track.name}</span>
            {noteCount > 0 && (
              <span className="text-white/40 text-xs">{noteCount} 音符</span>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1">
        <button
          onClick={onToggleSolo}
          className={`p-1.5 rounded transition-colors ${
            track.solo
              ? 'bg-yellow-500/30 text-yellow-400'
              : 'hover:bg-white/10 text-white/40 hover:text-white/60'
          }`}
          title="独奏"
        >
          <Headphones className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleMute}
          className={`p-1.5 rounded transition-colors ${
            track.muted
              ? 'bg-red-500/30 text-red-400'
              : 'hover:bg-white/10 text-white/40 hover:text-white/60'
          }`}
          title="静音"
        >
          {track.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <div className="w-20">
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={track.volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-full h-1 accent-neon-cyan"
          />
        </div>
        {!isEditing && (
          <button
            onClick={onStartRename}
            className="p-1.5 rounded hover:bg-white/10 text-white/40 hover:text-white/60 transition-colors"
            title="重命名"
          >
            <Edit2 className="w-4 h-4" />
          </button>
        )}
        {isEditing && (
          <button
            onClick={onFinishRename}
            className="p-1.5 rounded hover:bg-white/10 text-neon-green transition-colors"
            title="确认"
          >
            <Check className="w-4 h-4" />
          </button>
        )}
        {canDelete && (
          <button
            onClick={onDelete}
            className="p-1.5 rounded hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors"
            title="删除轨道"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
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
  onPublish: (title: string, author: string, tags?: string[]) => void;
}

const AVAILABLE_TAGS = ['古典', '流行', '练习', '原创', '即兴'];

const PublishModal: React.FC<PublishModalProps> = ({ onClose, onPublish }) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      }
      if (prev.length >= 3) return prev;
      return [...prev, tag];
    });
  };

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
          <div>
            <label className="block text-sm text-white/60 mb-2">作品标签 <span className="text-white/30">（可选，最多3个）</span></label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_TAGS.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    selectedTags.includes(tag)
                      ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                      : 'text-white/50 hover:text-white hover:bg-white/5 border border-white/10'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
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
            onClick={() => onPublish(title || '未命名作品', author || '匿名艺术家', selectedTags.length > 0 ? selectedTags : undefined)}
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
