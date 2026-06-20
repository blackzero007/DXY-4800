import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Trash2, Save, Plus, Minus, Music2, Clock, Copy, Check } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { useRecordingStore } from '@/store/recordingStore';
import { melodyApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';

const PIXELS_PER_SECOND = 100;
const NOTE_HEIGHT = 24;
const KEYBOARD_WIDTH = 80;
const MIN_NOTE_DURATION = 0.1;
const GRID_INTERVAL = 0.5;

const MelodyEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const { user } = useAuthStore();
  const {
    recordedNotes,
    recordingDuration,
    isPlaying,
    setIsPlaying,
    updateNote,
    deleteNote,
    transposeAll,
    editingMelodyId,
    editingTitle,
    setEditingMelody,
  } = useRecordingStore();

  const [selectedNoteIndex, setSelectedNoteIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragType, setDragType] = useState<'move' | 'resize' | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragNoteIndex, setDragNoteIndex] = useState<number | null>(null);
  const [dragStartTime, setDragStartTime] = useState(0);
  const [dragDuration, setDragDuration] = useState(0);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveAsNewSuccess, setSaveAsNewSuccess] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [titleInput, setTitleInput] = useState(editingTitle || '未命名作品');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const playbackTimeoutRef = useRef<number[]>([]);

  useEffect(() => {
    if (id && id !== editingMelodyId) {
      loadMelody(id);
    } else if (!id && recordedNotes.length === 0) {
      navigate('/');
    } else {
      setTitleInput(editingTitle || '未命名作品');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadMelody = async (melodyId: string) => {
    try {
      setLoading(true);
      const res = await melodyApi.get(melodyId);
      if (res.success) {
        setEditingMelody(melodyId, res.data.title, res.data.notes, res.data.duration);
        setTitleInput(res.data.title);
        setSelectedTags(Array.isArray(res.data.tags) ? [...res.data.tags] : []);
      } else {
        alert(res.message || '加载失败');
        navigate('/gallery');
      }
    } catch (err) {
      console.error(err);
      alert('加载失败，请稍后重试');
      navigate('/gallery');
    } finally {
      setLoading(false);
    }
  };

  const totalDuration = Math.max(
    recordingDuration,
    ...recordedNotes.map(n => n.startTime + n.duration),
    4
  );

  const pianoRollWidth = Math.max(totalDuration * PIXELS_PER_SECOND, 800);
  const pianoRollHeight = PIANO_KEYS.length * NOTE_HEIGHT;

  const getNoteY = (noteName: string) => {
    const reversedKeys = [...PIANO_KEYS].reverse();
    const index = reversedKeys.findIndex(k => k.note === noteName);
    return index >= 0 ? index * NOTE_HEIGHT : 0;
  };

  const getNoteAtPosition = (x: number, y: number): number | null => {
    for (let i = recordedNotes.length - 1; i >= 0; i--) {
      const note = recordedNotes[i];
      const noteX = note.startTime * PIXELS_PER_SECOND;
      const noteY = getNoteY(note.note);
      const noteWidth = note.duration * PIXELS_PER_SECOND;
      
      if (x >= noteX && x <= noteX + noteWidth &&
          y >= noteY && y <= noteY + NOTE_HEIGHT) {
        return i;
      }
    }
    return null;
  };

  const isOnResizeHandle = (x: number, noteIndex: number): boolean => {
    const note = recordedNotes[noteIndex];
    const noteRight = (note.startTime + note.duration) * PIXELS_PER_SECOND;
    return Math.abs(x - noteRight) < 8;
  };

  const handleMouseDown = (e: React.MouseEvent, noteIndex: number) => {
    e.stopPropagation();
    const rect = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    
    setSelectedNoteIndex(noteIndex);
    setDragNoteIndex(noteIndex);
    setDragStartX(x);
    setDragStartTime(recordedNotes[noteIndex].startTime);
    setDragDuration(recordedNotes[noteIndex].duration);
    
    if (isOnResizeHandle(x, noteIndex)) {
      setDragType('resize');
    } else {
      setDragType('move');
    }
    setIsDragging(true);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || dragNoteIndex === null || !scrollContainerRef.current) return;
    
    const rect = scrollContainerRef.current.querySelector('.piano-roll-content')?.getBoundingClientRect();
    if (!rect) return;
    
    const x = e.clientX - rect.left;
    const deltaX = x - dragStartX;
    const deltaTime = deltaX / PIXELS_PER_SECOND;

    if (dragType === 'move') {
      const newStartTime = Math.max(0, dragStartTime + deltaTime);
      updateNote(dragNoteIndex, { startTime: newStartTime });
    } else if (dragType === 'resize') {
      const newDuration = Math.max(MIN_NOTE_DURATION, dragDuration + deltaTime);
      updateNote(dragNoteIndex, { duration: newDuration });
    }
  }, [isDragging, dragNoteIndex, dragStartX, dragStartTime, dragDuration, dragType, updateNote]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setDragType(null);
    setDragNoteIndex(null);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handlePianoRollClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const noteIndex = getNoteAtPosition(x, y);
    if (noteIndex === null) {
      setSelectedNoteIndex(null);
    }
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

    const totalDurationMs = Math.max(
      recordingDuration * 1000,
      ...recordedNotes.map((n) => (n.startTime + n.duration) * 1000)
    );
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
    }, totalDurationMs + 500);
    playbackTimeoutRef.current.push(endTimeout);
  };

  const handleDeleteNote = () => {
    if (selectedNoteIndex === null) return;
    deleteNote(selectedNoteIndex);
    setSelectedNoteIndex(null);
  };

  const handleTranspose = (semitones: number) => {
    transposeAll(semitones);
  };

  const AVAILABLE_TAGS = ['古典', '流行', '练习', '原创', '即兴'];

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      }
      if (prev.length >= 3) return prev;
      return [...prev, tag];
    });
  };

  const handleSave = async () => {
    if (recordedNotes.length === 0) return;
    
    const finalDuration = Math.max(
      ...recordedNotes.map(n => n.startTime + n.duration)
    );

    if (editingMelodyId) {
      try {
        const res = await melodyApi.update(editingMelodyId, {
          title: titleInput.trim() || '未命名作品',
          notes: recordedNotes,
          duration: finalDuration,
          tags: selectedTags,
        });
        if (res.success) {
          setSaveSuccess(true);
          setTimeout(() => setSaveSuccess(false), 2000);
        } else {
          alert(res.message || '保存失败');
        }
      } catch (err) {
        console.error(err);
        alert('保存失败，请稍后重试');
      }
    } else {
      handleSaveAsNew();
    }
  };

  const handleSaveAsNew = async () => {
    if (recordedNotes.length === 0) return;
    
    if (!user) {
      const shouldLogin = window.confirm('保存作品需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }

    const finalDuration = Math.max(
      ...recordedNotes.map(n => n.startTime + n.duration)
    );

    try {
      const res = await melodyApi.create({
        title: titleInput.trim() || '未命名作品',
        notes: recordedNotes,
        duration: finalDuration,
        tags: selectedTags,
      });
      if (res.success) {
        setSaveAsNewSuccess(true);
        setEditingMelody(res.data.id, titleInput, recordedNotes, finalDuration);
        setTimeout(() => {
          setSaveAsNewSuccess(false);
          navigate('/gallery');
        }, 1500);
      } else {
        alert(res.message || '保存失败');
      }
    } catch (err) {
      console.error(err);
      alert('保存失败，请稍后重试');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    return () => {
      playbackTimeoutRef.current.forEach(clearTimeout);
    };
  }, []);

  if (loading) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center">
        <div className="text-white/40">加载中...</div>
      </div>
    );
  }

  const reversedKeys = [...PIANO_KEYS].reverse();

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-white/50 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>返回</span>
          </button>

          <div className="flex items-center gap-2">
            <Music2 className="w-5 h-5 text-neon-cyan" />
            <h1 className="font-display text-xl font-bold text-white">旋律编辑器</h1>
          </div>

          <div className="w-20" />
        </div>

        <div className="glass-card p-6 mb-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4 flex-1">
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="flex-1 max-w-md px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-pink/50 transition-colors font-display text-lg"
                placeholder="作品名称"
              />
            </div>

            <div className="flex items-center gap-2 text-white/60 text-sm">
              <Clock className="w-4 h-4" />
              <span>{formatTime(totalDuration)}</span>
              <span className="text-white/30">·</span>
              <span>{recordedNotes.length} 音符</span>
            </div>
          </div>

          <div className="flex items-center gap-3 mb-6">
            <span className="text-white/40 text-sm shrink-0">标签：</span>
            <div className="flex gap-2 flex-wrap">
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
            <span className="text-white/20 text-xs ml-auto shrink-0">可选 1-3 个</span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={handlePlayback}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold transition-all duration-300 ${
                isPlaying
                  ? 'bg-white text-neon-purple'
                  : 'bg-gradient-to-r from-neon-pink to-neon-purple text-white hover:scale-105'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
              {isPlaying ? '停止' : '播放'}
            </button>

            <div className="h-6 w-px bg-white/10" />

            <div className="flex items-center gap-1">
              <button
                onClick={() => handleTranspose(-1)}
                className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/10"
                title="降低半音"
              >
                <Minus className="w-4 h-4" />
                <span className="text-xs">降半音</span>
              </button>
              <button
                onClick={() => handleTranspose(1)}
                className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors border border-white/10"
                title="升高半音"
              >
                <Plus className="w-4 h-4" />
                <span className="text-xs">升半音</span>
              </button>
            </div>

            <button
              onClick={handleDeleteNote}
              disabled={selectedNoteIndex === null}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 font-medium transition-colors border border-red-500/20 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              <span className="text-sm">删除音符</span>
            </button>

            <div className="flex-1" />

            <button
              onClick={handleSaveAsNew}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-semibold transition-all duration-300 border border-white/10"
            >
              <Copy className="w-4 h-4" />
              另存为新版本
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full btn-primary"
            >
              <Save className="w-4 h-4" />
              {editingMelodyId ? '保存修改' : '保存作品'}
            </button>
          </div>

          {selectedNoteIndex !== null && recordedNotes[selectedNoteIndex] && (
            <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="text-sm text-white/50 mb-2">选中音符</div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-white/40">音高：</span>
                  <span className="text-neon-cyan font-mono">{recordedNotes[selectedNoteIndex].note}</span>
                </div>
                <div>
                  <span className="text-white/40">开始时间：</span>
                  <span className="text-neon-pink font-mono">
                    {formatTime(recordedNotes[selectedNoteIndex].startTime)}
                  </span>
                </div>
                <div>
                  <span className="text-white/40">时长：</span>
                  <span className="text-neon-purple font-mono">
                    {recordedNotes[selectedNoteIndex].duration.toFixed(2)}s
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div 
          className="glass-card overflow-hidden"
          ref={scrollContainerRef}
        >
          <div className="flex overflow-auto">
            <div 
              className="flex-shrink-0 bg-white/5 border-r border-white/10"
              style={{ width: KEYBOARD_WIDTH }}
            >
              {reversedKeys.map((key) => (
                <div
                  key={key.note}
                  className={`flex items-center justify-end pr-2 text-xs font-mono ${
                    key.isBlack ? 'bg-black/30 text-white/60' : 'text-white/40'
                  }`}
                  style={{ 
                    height: NOTE_HEIGHT, 
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  <span className={key.isBlack ? 'text-[10px]' : ''}>{key.note}</span>
                </div>
              ))}
            </div>

            <div className="relative overflow-x-auto">
              <div
                className="piano-roll-content relative cursor-crosshair"
                style={{ width: pianoRollWidth, height: pianoRollHeight }}
                onClick={handlePianoRollClick}
              >
                {reversedKeys.map((key, index) => (
                  <div
                    key={key.note}
                    className={`absolute left-0 right-0 ${
                      key.isBlack ? 'bg-black/20' : ''
                    }`}
                    style={{
                      top: index * NOTE_HEIGHT,
                      height: NOTE_HEIGHT,
                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                    }}
                  />
                ))}

                {Array.from({ length: Math.ceil(totalDuration / GRID_INTERVAL) + 1 }).map((_, i) => {
                  const time = i * GRID_INTERVAL;
                  const isMajor = time % 1 === 0;
                  return (
                    <div
                      key={i}
                      className={`absolute top-0 bottom-0 ${
                        isMajor ? 'bg-white/10' : 'bg-white/5'
                      }`}
                      style={{ left: time * PIXELS_PER_SECOND, width: 1 }}
                    />
                  );
                })}

                {recordedNotes.map((note, index) => {
                  const noteY = getNoteY(note.note);
                  const pianoKey = PIANO_KEYS.find(k => k.note === note.note);
                  const isSelected = selectedNoteIndex === index;
                  
                  return (
                    <div
                      key={index}
                      className={`absolute rounded cursor-move transition-shadow ${
                        isSelected 
                          ? 'ring-2 ring-white shadow-lg z-10' 
                          : 'hover:brightness-110'
                      }`}
                      style={{
                        left: note.startTime * PIXELS_PER_SECOND,
                        top: noteY + 1,
                        width: note.duration * PIXELS_PER_SECOND - 2,
                        height: NOTE_HEIGHT - 2,
                        backgroundColor: pianoKey?.color || '#74b9ff',
                        opacity: 0.9,
                      }}
                      onMouseDown={(e) => handleMouseDown(e, index)}
                    >
                      <div 
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/30 rounded-r"
                      />
                    </div>
                  );
                })}
              </div>

              <div 
                className="h-6 bg-white/5 border-t border-white/10 flex"
                style={{ width: pianoRollWidth }}
              >
                {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-shrink-0 pl-1 text-[10px] text-white/30 font-mono"
                    style={{ width: PIXELS_PER_SECOND }}
                  >
                    {i}s
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 text-center text-white/30 text-sm">
          拖拽音符调整位置，拖拽右侧边缘调整时长，点击选中后可删除
        </div>

        {saveSuccess && (
          <div className="fixed inset-x-0 top-20 flex justify-center z-50">
            <div className="glass-card px-6 py-4 flex items-center gap-3 border-neon-green/30" style={{ borderColor: '#55efc4' }}>
              <Check className="w-5 h-5" style={{ color: '#55efc4' }} />
              <span className="text-white">保存成功！</span>
            </div>
          </div>
        )}

        {saveAsNewSuccess && (
          <div className="fixed inset-x-0 top-20 flex justify-center z-50">
            <div className="glass-card px-6 py-4 flex items-center gap-3 border-neon-cyan/30">
              <Check className="w-5 h-5 text-neon-cyan" />
              <span className="text-white">已另存为新版本，正在前往广场...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MelodyEditor;
