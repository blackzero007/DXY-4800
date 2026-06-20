import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Play, Pause, Clock, Music2, User } from 'lucide-react';
import { useAudio } from '@/hooks/useAudio';
import { PIANO_KEYS } from '@/utils/pianoKeys';
import { MelodySummary, melodyApi, favoritesApi } from '@/services/api';
import { useAuthStore } from '@/store/authStore';

interface MelodyCardProps {
  melody: MelodySummary;
  onClick: () => void;
  onFavoriteChange?: (melodyId: string, hasFavorited: boolean) => void;
}

const GRADIENT_COLORS = [
  'from-neon-pink via-neon-purple to-neon-blue',
  'from-neon-cyan via-neon-blue to-neon-purple',
  'from-neon-green via-neon-cyan to-neon-blue',
  'from-neon-yellow via-neon-orange to-neon-pink',
  'from-neon-purple via-neon-pink to-neon-orange',
];

const MelodyCard: React.FC<MelodyCardProps> = ({ melody, onClick, onFavoriteChange }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { playNoteTimed, startPlaybackTimer } = useAudio();
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(melody.hasLiked);
  const [likes, setLikes] = useState(melody.likes);
  const [favorited, setFavorited] = useState(melody.hasFavorited || false);
  const timeoutRef = useRef<number[]>([]);
  const gradientIndex = Math.abs(melody.id.charCodeAt(0)) % GRADIENT_COLORS.length;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - timestamp;
    const days = Math.floor(diff / 86400000);
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN');
  };

  const handlePlayPreview = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      timeoutRef.current.forEach(clearTimeout);
      timeoutRef.current = [];
      setIsPlaying(false);
      return;
    }

    try {
      const res = await fetch(`/api/melodies/${melody.id}`);
      const data = await res.json();
      if (!data.success || !data.data) return;

      setIsPlaying(true);
      startPlaybackTimer();

      data.data.notes.forEach((noteData: any) => {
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
        ...data.data.notes.map((n: any) => (n.startTime + n.duration) * 1000)
      );
      const endTimeout = window.setTimeout(() => {
        setIsPlaying(false);
      }, totalDuration + 500);
      timeoutRef.current.push(endTimeout);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('点赞需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    if (liked) return;
    try {
      const res = await melodyApi.like(melody.id);
      if (res.success) {
        setLiked(true);
        setLikes(res.data.likes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('收藏需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    try {
      if (favorited) {
        const res = await favoritesApi.remove(melody.id);
        if (res.success) {
          setFavorited(false);
          onFavoriteChange?.(melody.id, false);
        }
      } else {
        const res = await favoritesApi.add(melody.id);
        if (res.success) {
          setFavorited(true);
          onFavoriteChange?.(melody.id, true);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    return () => {
      timeoutRef.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <div
      onClick={onClick}
      className="group glass-card overflow-hidden cursor-pointer transition-all duration-500 hover:scale-[1.02] hover:-translate-y-1"
    >
      <div className={`h-32 bg-gradient-to-br ${GRADIENT_COLORS[gradientIndex]} relative overflow-hidden`}>
        <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-30">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 bg-white/60 rounded-full animate-wave-bounce"
              style={{
                animationDelay: `${i * 0.08}s`,
                height: `${20 + (i % 4) * 15}%`,
              }}
            />
          ))}
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={handlePlayPreview}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 ${
              isPlaying
                ? 'bg-white text-neon-purple scale-110'
                : 'bg-white/20 backdrop-blur-sm text-white hover:bg-white hover:text-neon-purple hover:scale-110'
            }`}
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 ml-1 fill-current" />}
          </button>
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/30 backdrop-blur-sm">
          <Clock className="w-3 h-3 text-white/80" />
          <span className="text-xs text-white/80 font-mono">{formatTime(melody.duration)}</span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-lg font-semibold text-white truncate group-hover:text-neon-pink transition-colors">
              {melody.title}
            </h3>
            <Link
              to={`/user/${melody.authorUsername}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 mt-1 text-white/50 text-sm hover:text-neon-pink transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span>{melody.author}</span>
            </Link>
            {melody.tags && melody.tags.length > 0 && (
              <div className="flex gap-1.5 mt-2">
                {melody.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full text-xs bg-white/5 border border-white/10 text-white/40"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-white/5">
          <div className="flex items-center gap-3 text-sm text-white/40">
            <div className="flex items-center gap-1">
              <Music2 className="w-3.5 h-3.5" />
              <span>{melody.noteCount} 音符</span>
            </div>
            <span>{formatDate(melody.createdAt)}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={handleFavorite}
              className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300 ${
                favorited
                  ? 'bg-neon-purple/20 text-neon-purple'
                  : 'text-white/40 hover:text-neon-purple hover:bg-neon-purple/10'
              }`}
              title={favorited ? '取消收藏' : '收藏'}
            >
              <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleLike}
              disabled={liked}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-all duration-300 ${
                liked
                  ? 'bg-neon-pink/20 text-neon-pink cursor-default'
                  : 'text-white/40 hover:text-neon-pink hover:bg-neon-pink/10'
              }`}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
              <span className="text-sm font-medium">{likes}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MelodyCard;
