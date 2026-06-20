import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Heart, Send, User, Clock, Music2, MessageCircle, LogIn, Sliders } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { melodyApi, favoritesApi } from '@/services/api';
import { Melody, CommentWithUser } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import { useRecordingStore } from '@/store/recordingStore';

const MelodyDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const { isAuthenticated, user } = useAuthStore();
  const { setEditingMelody } = useRecordingStore();

  const [melody, setMelody] = useState<(Melody & { hasLiked: boolean; hasFavorited: boolean }) | null>(null);
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [hasFavorited, setHasFavorited] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [loading, setLoading] = useState(true);
  const timeoutRef = useRef<number[]>([]);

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

    melody.notes.forEach((noteData) => {
      const pianoKey = PIANO_KEYS.find((k) => k.note === noteData.note);
      if (pianoKey) {
        const timeoutId = window.setTimeout(() => {
          playNoteTimed(pianoKey, 0, noteData.duration);
        }, noteData.startTime * 1000);
        timeoutRef.current.push(timeoutId);
      }
    });

    const totalDuration = Math.max(
      melody.duration * 1000,
      ...melody.notes.map((n) => (n.startTime + n.duration) * 1000)
    );
    const endTimeout = window.setTimeout(() => {
      setIsPlaying(false);
    }, totalDuration + 500);
    timeoutRef.current.push(endTimeout);
  };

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
        setComments([res.data, ...comments]);
        setCommentInput('');
      } else {
        alert(res.message || '评论失败');
      }
    } catch (err) {
      console.error(err);
      alert('评论失败，请稍后重试');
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
    return () => {
      timeoutRef.current.forEach(clearTimeout);
    };
  }, []);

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
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8">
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
                {isPlaying ? '停止播放' : '播放全曲'}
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

              {user && melody && user.id === melody.authorId && (
                <button
                  onClick={handleEdit}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan font-semibold transition-all duration-300 border border-neon-cyan/30 hover:border-neon-cyan/50"
                >
                  <Sliders className="w-5 h-5" />
                  编辑
                </button>
              )}
            </div>
          </div>

          <div className="h-24 bg-gradient-to-r from-neon-pink/10 via-neon-purple/10 to-neon-cyan/10 rounded-2xl border border-white/5 flex items-center justify-center gap-1 overflow-hidden px-6">
            {melody.notes.length > 0 ? melody.notes.slice(0, 80).map((note, i) => {
              const keyIndex = PIANO_KEYS.findIndex(k => k.note === note.note);
              const height = 20 + (keyIndex / PIANO_KEYS.length) * 80;
              return (
                <div
                  key={i}
                  className="w-1.5 rounded-full transition-all duration-100"
                  style={{
                    height: `${height}%`,
                    background: `linear-gradient(to top, #ff6b9d, #4834d4, #00cec9)`,
                    animationDelay: `${note.startTime}s`,
                    opacity: isPlaying ? 1 : 0.5,
                  }}
                />
              );
            }) : (
              <span className="text-white/30">暂无音符数据</span>
            )}
          </div>

          <p className="text-white/40 text-xs mt-4 text-center">
            发布于 {formatDate(melody.createdAt)}
          </p>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-6">
            <MessageCircle className="w-5 h-5 text-neon-cyan" />
            <h2 className="font-display text-xl font-bold text-white">评论 ({comments.length})</h2>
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
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="flex items-start justify-between mb-2">
                    <Link
                      to={`/user/${comment.authorUsername}`}
                      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    >
                      <img
                        src={comment.authorAvatar}
                        alt={comment.author}
                        className="w-8 h-8 rounded-full border-2 border-neon-pink/50"
                      />
                      <div>
                        <p className="text-white font-medium text-sm">{comment.author}</p>
                        <p className="text-white/30 text-xs">{formatDate(comment.createdAt)}</p>
                      </div>
                    </Link>
                  </div>
                  <p className="text-white/70 ml-10">{comment.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MelodyDetail;
