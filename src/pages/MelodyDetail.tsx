import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Heart, Send, User, Clock, Music2, MessageCircle, LogIn, Sliders, Download, ChevronDown, ChevronRight, ChevronUp, FileAudio, FileJson, File, Reply, X, Edit3, Trash2, AlertTriangle, Share2 } from 'lucide-react';
import { useAudio, PRESET_CONFIGS, TimbreConfig } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { melodyApi, favoritesApi } from '@/services/api';
import { Melody, CommentWithUser, CommentThread } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import { useRecordingStore } from '@/store/recordingStore';
import { exportMidi, exportWav, exportJson, sanitizeFilename } from '@/utils/exportUtils';
import ShareModal from '@/components/ShareModal';

const MelodyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playNoteTimed, startPlaybackTimer, getTimbreConfig, timbreName } = useAudio();
  const { isAuthenticated, user } = useAuthStore();
  const { setEditingMelody } = useRecordingStore();

  const [melody, setMelody] = useState<(Melody & { hasLiked: boolean; hasFavorited: boolean }) | null>(null);
  const [comments, setComments] = useState<CommentThread[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasFavorited, setHasFavorited] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [selectedTimbre, setSelectedTimbre] = useState<'current' | 'piano' | 'organ' | 'musicbox'>('current');
  const [selectedBpm, setSelectedBpm] = useState(120);
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; authorId: string; authorNickname: string; parentId: string } | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [collapsedThreads, setCollapsedThreads] = useState<Set<string>>(new Set());
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number[]>([]);
  const playbackOffsetRef = useRef(0);
  const playbackStartRef = useRef(0);
  const rafRef = useRef<number>(0);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  const getTotalDuration = useCallback(() => {
    if (!melody) return 0;
    return Math.max(
      melody.duration,
      ...melody.notes.map((n) => n.startTime + n.duration)
    );
  }, [melody]);

  const scheduleNotesFrom = useCallback((offset: number) => {
    if (!melody) return;
    timeoutRef.current.forEach(clearTimeout);
    timeoutRef.current = [];

    melody.notes.forEach((noteData) => {
      const noteEnd = noteData.startTime + noteData.duration;
      if (noteEnd <= offset) return;
      const pianoKey = PIANO_KEYS.find((k) => k.note === noteData.note);
      if (pianoKey) {
        const delay = Math.max(0, noteData.startTime - offset);
        const remainingDuration = noteEnd - Math.max(offset, noteData.startTime);
        const timeoutId = window.setTimeout(() => {
          playNoteTimed(pianoKey, 0, remainingDuration);
        }, delay * 1000);
        timeoutRef.current.push(timeoutId);
      }
    });

    const totalDuration = getTotalDuration();
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
      setCurrentTime(0);
      playbackOffsetRef.current = 0;
    }, (totalDuration - offset) * 1000 + 500);
    timeoutRef.current.push(endTimeout);
  }, [melody, playNoteTimed, getTotalDuration]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      return;
    }
    playbackStartRef.current = performance.now();
    const tick = () => {
      if (!isPlaying) return;
      const elapsed = (performance.now() - playbackStartRef.current) / 1000;
      const t = playbackOffsetRef.current + elapsed;
      const total = getTotalDuration();
      setCurrentTime(Math.min(t, total));
      if (t < total) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [isPlaying, getTotalDuration]);

  const handlePlay = () => {
    if (!melody) return;
    if (isPlaying) {
      timeoutRef.current.forEach(clearTimeout);
      timeoutRef.current = [];
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    startPlaybackTimer();
    playbackOffsetRef.current = currentTime;
    scheduleNotesFrom(currentTime);
  };

  const handleSeek = useCallback((seekTime: number) => {
    const total = getTotalDuration();
    seekTime = Math.max(0, Math.min(seekTime, total));
    if (isPlaying) {
      timeoutRef.current.forEach(clearTimeout);
      timeoutRef.current = [];
      playbackOffsetRef.current = seekTime;
      playbackStartRef.current = performance.now();
      startPlaybackTimer();
      scheduleNotesFrom(seekTime);
    }
    setCurrentTime(seekTime);
  }, [isPlaying, getTotalDuration, startPlaybackTimer, scheduleNotesFrom]);

  const handleProgressBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    handleSeek(ratio * getTotalDuration());
  }, [handleSeek, getTotalDuration]);

  const handleProgressBarMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    handleProgressBarClick(e);

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const bar = progressBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, x / rect.width));
      const seekTime = ratio * getTotalDuration();
      setCurrentTime(seekTime);
      if (isPlaying) {
        timeoutRef.current.forEach(clearTimeout);
        timeoutRef.current = [];
        playbackOffsetRef.current = seekTime;
        playbackStartRef.current = performance.now();
        startPlaybackTimer();
        scheduleNotesFrom(seekTime);
      }
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [handleProgressBarClick, getTotalDuration, isPlaying, startPlaybackTimer, scheduleNotesFrom]);

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [melodyRes, commentsRes] = await Promise.all([
          melodyApi.get(id),
          melodyApi.getComments(id),
        ]);
        if (melodyRes.success) {
          setMelody(melodyRes.data);
          setLikes(melodyRes.data.likes);
          setHasLiked(melodyRes.data.hasLiked);
          setHasFavorited(melodyRes.data.hasFavorited || false);
        }
        if (commentsRes.success) {
          setComments(commentsRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleLike = async () => {
    if (!id || hasLiked) return;
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('点赞需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    try {
      const res = await melodyApi.like(id);
      if (res.success) {
        setLikes(res.data.likes);
        setHasLiked(true);
      } else {
        alert(res.message || '点赞失败');
      }
    } catch (err) {
      console.error(err);
      alert('点赞失败，请稍后重试');
    }
  };

  const handleFavorite = async () => {
    if (!id) return;
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('收藏需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    try {
      if (hasFavorited) {
        const res = await favoritesApi.remove(id);
        if (res.success) {
          setHasFavorited(false);
        }
      } else {
        const res = await favoritesApi.add(id);
        if (res.success) {
          setHasFavorited(true);
        }
      }
    } catch (err) {
      console.error(err);
      alert('收藏失败，请稍后重试');
    }
  };

  const handleEdit = () => {
    if (!melody || !id) return;
    setEditingMelody(id, melody.title, melody.notes, melody.duration);
    navigate(`/editor/${id}`);
  };

  const handleOpenEditModal = () => {
    if (!melody) return;
    setEditTitle(melody.title);
    setEditDescription(melody.description || '');
    setEditTags(Array.isArray(melody.tags) ? [...melody.tags] : []);
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditTitle('');
    setEditDescription('');
    setEditTags([]);
  };

  const handleUpdateMelody = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !editTitle.trim()) return;
    try {
      setIsUpdating(true);
      const res = await melodyApi.update(id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        tags: editTags,
      });
      if (res.success) {
        setMelody(prev => prev ? { ...prev, title: editTitle.trim(), description: editDescription.trim(), tags: editTags } : null);
        handleCloseEditModal();
      } else {
        alert(res.message || '更新失败');
      }
    } catch (err) {
      console.error(err);
      alert('更新失败，请稍后重试');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleOpenDeleteModal = () => {
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
  };

  const handleDeleteMelody = async () => {
    if (!id) return;
    try {
      setIsDeleting(true);
      const res = await melodyApi.remove(id);
      if (res.success) {
        handleCloseDeleteModal();
        navigate('/gallery');
      } else {
        alert(res.message || '删除失败');
      }
    } catch (err) {
      console.error(err);
      alert('删除失败，请稍后重试');
    } finally {
      setIsDeleting(false);
    }
  };

  const countAllComments = (threads: CommentThread[]): number => {
    let count = 0;
    threads.forEach(t => {
      count += 1 + (t.replyCount || 0);
    });
    return count;
  };

  const insertCommentIntoThread = (threads: CommentThread[], newComment: CommentWithUser, parentId: string | null | undefined): CommentThread[] => {
    const newThread: CommentThread = {
      ...newComment,
      replies: [],
      replyCount: 0,
    };

    if (!parentId) {
      return [newThread, ...threads];
    }

    return threads.map(thread => {
      const insert = (t: CommentThread): CommentThread => {
        if (t.id === parentId) {
          return {
            ...t,
            replies: [...t.replies, newThread],
            replyCount: t.replyCount + 1,
          };
        }
        if (t.replies.length > 0) {
          const newReplies = t.replies.map(insert);
          const replyCount = newReplies.reduce((acc, r) => acc + 1 + r.replyCount, 0);
          return {
            ...t,
            replies: newReplies,
            replyCount,
          };
        }
        return t;
      };
      return insert(thread);
    });
  };

  const toggleThreadCollapse = (commentId: string) => {
    setCollapsedThreads(prev => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
  };

  const handleStartReply = (comment: CommentThread) => {
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('回复评论需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    setReplyingTo({
      commentId: comment.id,
      authorId: comment.authorId,
      authorNickname: comment.author,
      parentId: comment.id,
    });
    setReplyInput(`@${comment.author} `);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setReplyInput('');
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !commentInput.trim()) return;
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('发表评论需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    try {
      const res = await melodyApi.addComment(id, {
        content: commentInput.trim(),
      });
      if (res.success) {
        setComments(prev => insertCommentIntoThread(prev, res.data, null));
        setCommentInput('');
      } else {
        alert(res.message || '评论失败');
      }
    } catch (err) {
      console.error(err);
      alert('评论失败，请稍后重试');
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !replyInput.trim() || !replyingTo) return;
    try {
      const res = await melodyApi.addComment(id, {
        content: replyInput.trim(),
        parentId: replyingTo.parentId,
        replyToUserId: replyingTo.authorId,
        replyToUserNickname: replyingTo.authorNickname,
      });
      if (res.success) {
        setComments(prev => insertCommentIntoThread(prev, res.data, replyingTo.parentId));
        setReplyInput('');
        setReplyingTo(null);
      } else {
        alert(res.message || '回复失败');
      }
    } catch (err) {
      console.error(err);
      alert('回复失败，请稍后重试');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      timeoutRef.current.forEach(clearTimeout);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleExportMidi = async () => {
    if (!melody) return;
    try {
      setExporting('midi');
      const filename = sanitizeFilename(melody.title);
      await exportMidi(melody.notes, filename, selectedBpm);
    } catch (err) {
      console.error('MIDI 导出失败:', err);
      alert('MIDI 导出失败，请重试');
    } finally {
      setExporting(null);
      setShowExportMenu(false);
    }
  };

  const handleExportWav = async () => {
    if (!melody) return;
    try {
      setExporting('wav');
      const filename = sanitizeFilename(melody.title);
      let timbreConfig: TimbreConfig;
      if (selectedTimbre === 'current') {
        timbreConfig = getTimbreConfig();
      } else {
        timbreConfig = PRESET_CONFIGS[selectedTimbre];
      }
      await exportWav(melody.notes, filename, timbreConfig);
    } catch (err) {
      console.error('WAV 导出失败:', err);
      alert('WAV 导出失败，请重试');
    } finally {
      setExporting(null);
      setShowExportMenu(false);
    }
  };

  const handleExportJson = () => {
    if (!melody) return;
    try {
      setExporting('json');
      const filename = sanitizeFilename(melody.title);
      exportJson(melody.notes, filename);
    } catch (err) {
      console.error('JSON 导出失败:', err);
      alert('JSON 导出失败，请重试');
    } finally {
      setExporting(null);
      setShowExportMenu(false);
    }
  };

  if (loading) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center">
        <div className="text-white/40">加载中...</div>
      </div>
    );
  }

  if (!melody) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-white/60 text-xl">作品不存在</p>
        <Link to="/gallery" className="btn-primary">返回广场</Link>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-3xl mx-auto px-6 pt-6">
        <button
          onClick={() => navigate('/gallery')}
          className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>返回广场</span>
        </button>

        <div className="glass-card p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-6">
            <div>
              <h1 className="font-display text-3xl md:text-4xl font-bold text-white mb-2">
                {melody.title}
              </h1>
              <div className="flex items-center gap-4 text-white/50">
                <Link to={`/user/${melody.authorUsername}`} className="flex items-center gap-1 hover:text-neon-pink transition-colors">
                  <User className="w-4 h-4" />
                  <span>{melody.author}</span>
                </Link>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{formatTime(melody.duration)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Music2 className="w-4 h-4" />
                  <span>{melody.notes.length} 音符</span>
                </div>
              </div>
              {melody.tags && melody.tags.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {melody.tags.map(tag => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full text-xs bg-white/5 border border-white/10 text-white/40"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handlePlay}
                className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all duration-300 ${
                  isPlaying
                    ? 'bg-white text-neon-purple'
                    : 'bg-gradient-to-r from-neon-pink to-neon-purple text-white hover:scale-105 hover:shadow-lg'
                }`}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 ml-0.5 fill-current" />}
                {isPlaying ? '暂停' : '播放全曲'}
              </button>

              <button
                onClick={handleFavorite}
                className={`flex items-center gap-2 px-5 py-3 rounded-full font-semibold transition-all duration-300 ${
                  hasFavorited
                    ? 'bg-neon-purple/20 text-neon-purple border border-neon-purple/30'
                    : 'bg-white/5 text-white/70 border border-white/10 hover:text-neon-purple hover:border-neon-purple/30 hover:bg-neon-purple/10'
                }`}
                title={hasFavorited ? '取消收藏' : '收藏'}
              >
                <Heart className={`w-5 h-5 ${hasFavorited ? 'fill-current' : ''}`} />
                <span>{hasFavorited ? '已收藏' : '收藏'}</span>
              </button>

              <button
                onClick={handleLike}
                disabled={hasLiked}
                className={`flex items-center gap-2 px-5 py-3 rounded-full font-semibold transition-all duration-300 ${
                  hasLiked
                    ? 'bg-neon-pink/20 text-neon-pink border border-neon-pink/30 cursor-default'
                    : 'bg-white/5 text-white/70 border border-white/10 hover:text-neon-pink hover:border-neon-pink/30 hover:bg-neon-pink/10'
                }`}
              >
                <Heart className={`w-5 h-5 ${hasLiked ? 'fill-current' : ''}`} />
                <span>{likes}</span>
              </button>

              <button
                onClick={() => setShowShareModal(true)}
                className="flex items-center gap-2 px-5 py-3 rounded-full font-semibold transition-all duration-300 bg-white/5 text-white/70 border border-white/10 hover:text-neon-purple hover:border-neon-purple/30 hover:bg-neon-purple/10"
              >
                <Share2 className="w-5 h-5" />
                <span>分享</span>
              </button>

              <div className="relative" ref={exportMenuRef}>
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  disabled={exporting !== null}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/5 text-white/70 border border-white/10 hover:text-neon-pink hover:border-neon-pink/30 hover:bg-neon-pink/10 font-semibold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="w-5 h-5" />
                  <span>{exporting ? '导出中...' : '导出'}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showExportMenu ? 'rotate-180' : ''}`} />
                </button>

                {showExportMenu && (
                  <div className="absolute top-full right-0 mt-2 w-80 glass-card p-4 z-50 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                      <Download className="w-4 h-4 text-neon-pink" />
                      导出作品
                    </h3>

                    <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                      <label className="block text-white/60 text-sm mb-2">MIDI 速度 (BPM)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min="60"
                          max="200"
                          value={selectedBpm}
                          onChange={(e) => setSelectedBpm(Number(e.target.value))}
                          className="flex-1 accent-neon-pink"
                        />
                        <span className="text-white font-mono text-sm w-10 text-right">{selectedBpm}</span>
                      </div>
                    </div>

                    <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                      <label className="block text-white/60 text-sm mb-2">WAV 音色</label>
                      <select
                        value={selectedTimbre}
                        onChange={(e) => setSelectedTimbre(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-neon-pink/50"
                      >
                        <option value="current">当前音色 ({timbreName})</option>
                        <option value="piano">钢琴</option>
                        <option value="organ">风琴</option>
                        <option value="musicbox">八音盒</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <button
                        onClick={handleExportMidi}
                        disabled={exporting !== null}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-neon-purple/10 text-white hover:text-neon-purple border border-white/10 hover:border-neon-purple/30 transition-all duration-200 disabled:opacity-50"
                      >
                        <FileAudio className="w-5 h-5" />
                        <div className="text-left flex-1">
                          <div className="font-medium">MIDI (.mid)</div>
                          <div className="text-xs text-white/40">标准 MIDI 文件，通用音乐格式</div>
                        </div>
                        {exporting === 'midi' && (
                          <div className="w-4 h-4 border-2 border-neon-purple/30 border-t-neon-purple rounded-full animate-spin" />
                        )}
                      </button>

                      <button
                        onClick={handleExportWav}
                        disabled={exporting !== null}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-neon-cyan/10 text-white hover:text-neon-cyan border border-white/10 hover:border-neon-cyan/30 transition-all duration-200 disabled:opacity-50"
                      >
                        <FileAudio className="w-5 h-5" />
                        <div className="text-left flex-1">
                          <div className="font-medium">WAV 音频 (.wav)</div>
                          <div className="text-xs text-white/40">无损音频，包含当前音色效果</div>
                        </div>
                        {exporting === 'wav' && (
                          <div className="w-4 h-4 border-2 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
                        )}
                      </button>

                      <button
                        onClick={handleExportJson}
                        disabled={exporting !== null}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 hover:bg-neon-pink/10 text-white hover:text-neon-pink border border-white/10 hover:border-neon-pink/30 transition-all duration-200 disabled:opacity-50"
                      >
                        <FileJson className="w-5 h-5" />
                        <div className="text-left flex-1">
                          <div className="font-medium">JSON 数据 (.json)</div>
                          <div className="text-xs text-white/40">原始旋律数据，便于二次开发</div>
                        </div>
                        {exporting === 'json' && (
                          <div className="w-4 h-4 border-2 border-neon-pink/30 border-t-neon-pink rounded-full animate-spin" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {user && melody && user.id === melody.authorId && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleOpenEditModal}
                    className="flex items-center gap-2 px-4 py-3 rounded-full bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan font-semibold transition-all duration-300 border border-neon-cyan/30 hover:border-neon-cyan/50"
                    title="编辑作品信息"
                  >
                    <Edit3 className="w-5 h-5" />
                    编辑
                  </button>
                  <button
                    onClick={handleOpenDeleteModal}
                    className="flex items-center gap-2 px-4 py-3 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 font-semibold transition-all duration-300 border border-red-500/30 hover:border-red-500/50"
                    title="删除作品"
                  >
                    <Trash2 className="w-5 h-5" />
                    删除
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="h-24 bg-gradient-to-r from-neon-pink/10 via-neon-purple/10 to-neon-cyan/10 rounded-2xl border border-white/5 flex items-center justify-center gap-1 overflow-hidden px-6">
            {melody.notes.length > 0 ? melody.notes.slice(0, 80).map((note, i) => {
              const keyIndex = PIANO_KEYS.findIndex(k => k.note === note.note);
              const height = 20 + (keyIndex / PIANO_KEYS.length) * 80;
              const isNoteActive = isPlaying && currentTime >= note.startTime && currentTime <= note.startTime + note.duration;
              return (
                <div
                  key={i}
                  className="w-1.5 rounded-full transition-all duration-100"
                  style={{
                    height: `${height}%`,
                    background: isNoteActive
                      ? 'linear-gradient(to top, #ff6b9d, #ffffff, #00cec9)'
                      : 'linear-gradient(to top, #ff6b9d, #4834d4, #00cec9)',
                    animationDelay: `${note.startTime}s`,
                    opacity: isNoteActive ? 1 : isPlaying ? 0.4 : 0.5,
                    boxShadow: isNoteActive ? '0 0 8px #ff6b9d, 0 0 16px #4834d4' : 'none',
                    transform: isNoteActive ? 'scaleY(1.15)' : 'scaleY(1)',
                  }}
                />
              );
            }) : (
              <span className="text-white/30">暂无音符数据</span>
            )}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-white/50 mb-1.5 font-mono">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(getTotalDuration())}</span>
            </div>
            <div
              ref={progressBarRef}
              className="relative h-2 bg-white/10 rounded-full cursor-pointer group"
              onClick={handleProgressBarClick}
              onMouseDown={handleProgressBarMouseDown}
            >
              <div
                className="absolute top-0 left-0 h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${getTotalDuration() > 0 ? (currentTime / getTotalDuration()) * 100 : 0}%`,
                  background: 'linear-gradient(90deg, #ff6b9d, #4834d4, #00cec9)',
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-lg shadow-neon-purple/50 transition-[left] duration-75 opacity-0 group-hover:opacity-100"
                style={{
                  left: `${getTotalDuration() > 0 ? (currentTime / getTotalDuration()) * 100 : 0}%`,
                  transform: 'translate(-50%, -50%)',
                  background: 'linear-gradient(135deg, #ff6b9d, #4834d4)',
                  border: '2px solid rgba(255,255,255,0.8)',
                }}
              />
            </div>
          </div>

          {melody.description && (
            <div className="mt-6 p-4 bg-white/[0.03] rounded-xl border border-white/5">
              <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{melody.description}</p>
            </div>
          )}

          <p className="text-white/40 text-xs mt-4 text-center">
            发布于 {formatDate(melody.createdAt)}
          </p>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-6">
            <MessageCircle className="w-5 h-5 text-neon-cyan" />
            <h2 className="font-display text-xl font-bold text-white">评论 ({countAllComments(comments)})</h2>
          </div>

          {isAuthenticated && user ? (
            <form onSubmit={handleSubmitComment} className="mb-8 space-y-3">
              <div className="flex items-start gap-3">
                <img
                  src={user.avatar}
                  alt={user.nickname}
                  className="w-10 h-10 rounded-full border-2 border-neon-cyan/50 flex-shrink-0"
                />
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-white/80 text-sm font-medium">{user.nickname}</span>
                  </div>
                  <input
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="说点什么吧..."
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-pink/50 transition-colors"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!commentInput.trim()}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-neon-cyan to-neon-blue text-white font-medium text-sm hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      <Send className="w-4 h-4" />
                      发表评论
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="mb-8 p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <p className="text-white/50 mb-3">登录后可以发表评论，和大家一起交流</p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-neon-cyan to-neon-blue text-white font-medium text-sm hover:scale-105 transition-transform"
              >
                <LogIn className="w-4 h-4" />
                登录后评论
              </Link>
            </div>
          )}

          {comments.length === 0 ? (
            <p className="text-center text-white/30 py-8">还没有评论，来抢沙发吧！</p>
          ) : (
            <div className="space-y-3">
              {comments.map((thread) => (
                <CommentItem
                  key={thread.id}
                  comment={thread}
                  depth={0}
                  formatDate={formatDate}
                  collapsedThreads={collapsedThreads}
                  onToggleCollapse={toggleThreadCollapse}
                  onStartReply={handleStartReply}
                  replyingTo={replyingTo}
                  replyInput={replyInput}
                  setReplyInput={setReplyInput}
                  onSubmitReply={handleSubmitReply}
                  onCancelReply={handleCancelReply}
                  isAuthenticated={isAuthenticated}
                  currentUserAvatar={user?.avatar}
                  currentUserNickname={user?.nickname}
                  navigate={navigate}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card p-6 w-full max-w-md mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-xl font-bold text-white">编辑作品</h2>
              <button
                onClick={handleCloseEditModal}
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateMelody} className="space-y-4">
              <div>
                <label className="block text-white/60 text-sm mb-2">作品名称</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="请输入作品名称"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 transition-colors"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-white/60 text-sm mb-2">作品简介</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="简单介绍一下你的作品..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-neon-cyan/50 transition-colors resize-none"
                />
              </div>
              <div>
                <label className="block text-white/60 text-sm mb-2">作品标签 <span className="text-white/30">（最多3个）</span></label>
                <div className="flex flex-wrap gap-2">
                  {['古典', '流行', '练习', '原创', '即兴'].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setEditTags(prev => {
                          if (prev.includes(tag)) return prev.filter(t => t !== tag);
                          if (prev.length >= 3) return prev;
                          return [...prev, tag];
                        });
                      }}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                        editTags.includes(tag)
                          ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                          : 'text-white/50 hover:text-white hover:bg-white/5 border border-white/10'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  disabled={isUpdating}
                  className="px-5 py-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 font-medium transition-all disabled:opacity-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isUpdating || !editTitle.trim()}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-neon-cyan to-neon-blue text-white font-medium hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {isUpdating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      保存中...
                    </>
                  ) : (
                    '保存'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card p-6 w-full max-w-md mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-white">确认删除</h2>
                <p className="text-white/50 text-sm">此操作无法撤销</p>
              </div>
            </div>
            <div className="bg-white/[0.03] rounded-xl p-4 mb-6 border border-white/5">
              <p className="text-white/70 text-sm leading-relaxed">
                确定要删除作品 <span className="text-white font-medium">「{melody?.title}」</span> 吗？
              </p>
              <p className="text-white/50 text-xs mt-2">
                删除后，该作品的所有评论数据也将被一并清除。
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={handleCloseDeleteModal}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 font-medium transition-all disabled:opacity-50"
              >
                取消
              </button>
              <button
                onClick={handleDeleteMelody}
                disabled={isDeleting}
                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-red-500 to-red-600 text-white font-medium hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    删除中...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    确认删除
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {melody && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          title={melody.title}
          author={melody.author}
          noteCount={melody.notes.length}
          duration={melody.duration}
          melodyId={melody.id}
        />
      )}
    </div>
  );
};

interface CommentItemProps {
  comment: CommentThread;
  depth: number;
  formatDate: (timestamp: number) => string;
  collapsedThreads: Set<string>;
  onToggleCollapse: (commentId: string) => void;
  onStartReply: (comment: CommentThread) => void;
  replyingTo: { commentId: string; authorId: string; authorNickname: string; parentId: string } | null;
  replyInput: string;
  setReplyInput: (value: string) => void;
  onSubmitReply: (e: React.FormEvent) => void;
  onCancelReply: () => void;
  isAuthenticated: boolean;
  currentUserAvatar?: string;
  currentUserNickname?: string;
  navigate: (path: string) => void;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  depth,
  formatDate,
  collapsedThreads,
  onToggleCollapse,
  onStartReply,
  replyingTo,
  replyInput,
  setReplyInput,
  onSubmitReply,
  onCancelReply,
  isAuthenticated,
  currentUserAvatar,
  currentUserNickname,
  navigate,
}) => {
  const isCollapsed = collapsedThreads.has(comment.id);
  const hasReplies = comment.replies && comment.replies.length > 0;
  const isReplyingHere = replyingTo?.commentId === comment.id;
  const borderColors = [
    'border-neon-pink/30',
    'border-neon-purple/30',
    'border-neon-cyan/30',
    'border-neon-blue/30',
    'border-yellow-400/30',
  ];
  const borderColor = borderColors[depth % borderColors.length];

  const renderContentWithMentions = (content: string) => {
    const parts = content.split(/(@\S+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return (
          <span key={i} className="text-neon-cyan font-medium">
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="space-y-3">
      <div
        className={`p-4 rounded-xl bg-white/[0.03] border ${depth > 0 ? 'ml-4 md:ml-8' : ''} ${depth > 0 ? `border-l-4 ${borderColor}` : 'border-white/5'}`}
      >
        <div className="flex items-start justify-between mb-2 gap-3">
          <Link
            to={`/user/${comment.authorUsername}`}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity flex-1 min-w-0"
          >
            <img
              src={comment.authorAvatar}
              alt={comment.author}
              className={`w-8 h-8 rounded-full border-2 flex-shrink-0 ${depth === 0 ? 'border-neon-pink/50' : borderColor.replace('/30', '/50')}`}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-white font-medium text-sm truncate">{comment.author}</p>
                {comment.replyToUserNickname && comment.replyToUserNickname !== comment.author && (
                  <span className="text-white/30 text-xs flex items-center gap-1">
                    <ChevronRight className="w-3 h-3" />
                    回复
                    <span className="text-neon-cyan">@{comment.replyToUserNickname}</span>
                  </span>
                )}
              </div>
              <p className="text-white/30 text-xs">{formatDate(comment.createdAt)}</p>
            </div>
          </Link>

          <div className="flex items-center gap-1 flex-shrink-0">
            {hasReplies && (
              <button
                onClick={() => onToggleCollapse(comment.id)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-white/50 hover:text-neon-cyan hover:bg-neon-cyan/10 transition-all"
                title={isCollapsed ? '展开回复' : '折叠回复'}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                <span>{comment.replyCount} 条</span>
              </button>
            )}
            <button
              onClick={() => onStartReply(comment)}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-white/50 hover:text-neon-pink hover:bg-neon-pink/10 transition-all"
              title="回复"
            >
              <Reply className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">回复</span>
            </button>
          </div>
        </div>

        <p className="text-white/70 ml-10 text-sm leading-relaxed">
          {renderContentWithMentions(comment.content)}
        </p>

        {isReplyingHere && (
          <form onSubmit={onSubmitReply} className="mt-4 ml-10 space-y-3">
            <div className="flex items-start gap-3">
              {currentUserAvatar && (
                <img
                  src={currentUserAvatar}
                  alt={currentUserNickname}
                  className="w-8 h-8 rounded-full border-2 border-neon-pink/50 flex-shrink-0"
                />
              )}
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-white/60 text-xs">
                    回复 <span className="text-neon-cyan">@{comment.author}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onCancelReply}
                    className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"
                    title="取消"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                  placeholder={`回复 @${comment.author}...`}
                  autoFocus
                  className="w-full px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-neon-pink/50 transition-colors"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onCancelReply}
                    className="px-4 py-2 rounded-lg text-white/60 text-sm hover:text-white hover:bg-white/10 transition-all"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={!replyInput.replace(`@${comment.author} `, '').trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-neon-pink to-neon-purple text-white font-medium text-sm hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    <Send className="w-3.5 h-3.5" />
                    发送
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>

      {hasReplies && !isCollapsed && (
        <div className="space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              formatDate={formatDate}
              collapsedThreads={collapsedThreads}
              onToggleCollapse={onToggleCollapse}
              onStartReply={onStartReply}
              replyingTo={replyingTo}
              replyInput={replyInput}
              setReplyInput={setReplyInput}
              onSubmitReply={onSubmitReply}
              onCancelReply={onCancelReply}
              isAuthenticated={isAuthenticated}
              currentUserAvatar={currentUserAvatar}
              currentUserNickname={currentUserNickname}
              navigate={navigate}
            />
          ))}
        </div>
      )}

      {hasReplies && isCollapsed && (
        <button
          onClick={() => onToggleCollapse(comment.id)}
          className={`ml-4 md:ml-8 text-xs text-neon-cyan/70 hover:text-neon-cyan flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-neon-cyan/10 transition-all ${depth > 0 ? 'ml-8 md:ml-16' : ''}`}
        >
          <ChevronDown className="w-3.5 h-3.5" />
          展开 {comment.replyCount} 条回复
        </button>
      )}
    </div>
  );
};

export default MelodyDetail;
