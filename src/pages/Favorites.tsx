import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Sparkles, LogIn } from 'lucide-react';
import MelodyCard from '@/components/MelodyCard';
import { favoritesApi, MelodySummary } from '@/services/api';
import { useAuthStore } from '@/store/authStore';

const Favorites: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const [melodies, setMelodies] = useState<MelodySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const handleFavoriteChange = (melodyId: string, hasFavorited: boolean) => {
    if (!hasFavorited) {
      setMelodies(prev => prev.filter(m => m.id !== melodyId));
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    const fetchFavorites = async () => {
      setLoading(true);
      try {
        const res = await favoritesApi.list();
        if (res.success) {
          setMelodies(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFavorites();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
        <div className="glass-card p-10 rounded-3xl text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-neon-pink/20 to-neon-purple/20 flex items-center justify-center">
            <Heart className="w-10 h-10 text-neon-pink" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-3">登录后查看收藏夹</h2>
          <p className="text-white/50 mb-6">登录后可以收藏喜欢的作品，方便随时聆听</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-neon-pink to-neon-purple text-white font-medium hover:scale-105 transition-transform"
          >
            <LogIn className="w-5 h-5" />
            立即登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto px-6 pt-8">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-4">
            <Sparkles className="w-4 h-4 text-neon-pink" />
            <span className="text-sm text-white/60">我的收藏</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold gradient-text mb-4">
            个人收藏夹
          </h1>
          <p className="text-white/50 max-w-lg mx-auto">
            珍藏你喜爱的旋律，随时重温那些动人的音符
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass-card h-72 animate-pulse">
                <div className="h-32 bg-white/5" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-white/10 rounded w-3/4" />
                  <div className="h-4 bg-white/5 rounded w-1/2" />
                  <div className="h-px bg-white/5" />
                  <div className="flex justify-between">
                    <div className="h-4 bg-white/5 rounded w-20" />
                    <div className="h-6 bg-white/5 rounded-full w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : melodies.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-neon-pink/10 to-neon-purple/10 flex items-center justify-center">
              <Heart className="w-12 h-12 text-white/20" />
            </div>
            <p className="text-white/40 text-lg mb-4">收藏夹还是空的</p>
            <p className="text-white/30 text-sm mb-6">去广场逛逛，收藏喜欢的作品吧</p>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-neon-cyan to-neon-blue text-white font-medium hover:scale-105 transition-transform"
            >
              前往音乐广场
            </Link>
          </div>
        ) : (
          <>
            <p className="text-white/40 text-sm text-center mb-6">
              共收藏 <span className="text-neon-pink font-semibold">{melodies.length}</span> 首作品
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {melodies.map((melody) => (
                <MelodyCard
                  key={melody.id}
                  melody={melody}
                  onClick={() => navigate(`/gallery/${melody.id}`)}
                  onFavoriteChange={handleFavoriteChange}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Favorites;
