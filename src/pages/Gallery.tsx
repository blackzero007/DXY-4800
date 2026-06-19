import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Clock, Sparkles } from 'lucide-react';
import MelodyCard from '@/components/MelodyCard';
import { melodyApi, MelodySummary } from '@/services/api';
import { SortMode } from '@shared/types';

const Gallery: React.FC = () => {
  const navigate = useNavigate();
  const [melodies, setMelodies] = useState<MelodySummary[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('hot');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMelodies = async () => {
      setLoading(true);
      try {
        const res = await melodyApi.list(sortMode);
        if (res.success) {
          setMelodies(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMelodies();
  }, [sortMode]);

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto px-6 pt-8">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-4">
            <Sparkles className="w-4 h-4 text-neon-yellow" />
            <span className="text-sm text-white/60">公共音乐盒</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold gradient-text mb-4">
            音乐盒广场
          </h1>
          <p className="text-white/50 max-w-lg mx-auto">
            聆听他人创作的旋律，获取灵感，互动交流
          </p>
        </div>

        <div className="flex items-center justify-center mb-8">
          <div className="glass-card p-1.5 rounded-full inline-flex">
            <button
              onClick={() => setSortMode('hot')}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                sortMode === 'hot'
                  ? 'bg-gradient-to-r from-neon-pink to-neon-orange text-white shadow-lg'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <Flame className="w-4 h-4" />
              热门
            </button>
            <button
              onClick={() => setSortMode('latest')}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                sortMode === 'latest'
                  ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <Clock className="w-4 h-4" />
              最新
            </button>
          </div>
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
            <p className="text-white/40 text-lg">还没有作品，快去创作第一首吧！</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {melodies.map((melody) => (
              <MelodyCard
                key={melody.id}
                melody={melody}
                onClick={() => navigate(`/gallery/${melody.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Gallery;
