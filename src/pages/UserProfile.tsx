import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Flame, Clock, Calendar, Music, Heart, ArrowLeft } from 'lucide-react';
import MelodyCard from '@/components/MelodyCard';
import { userApi, MelodySummary } from '@/services/api';
import { UserProfile, SortMode } from '@shared/types';

const UserProfilePage: React.FC = () => {
  const { name } = useParams<{ name: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [melodies, setMelodies] = useState<MelodySummary[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('hot');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!name) return;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [profileRes, melodiesRes] = await Promise.all([
          userApi.getProfile(name),
          userApi.listMelodies(name, sortMode),
        ]);
        if (profileRes.success) {
          setProfile(profileRes.data);
        } else {
          setError(profileRes.message || '获取用户信息失败');
        }
        if (melodiesRes.success) {
          setMelodies(melodiesRes.data);
        }
      } catch (err) {
        console.error(err);
        setError('加载失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [name, sortMode]);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center">
        <div className="text-white/40">加载中...</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-white/60 text-xl">{error || '用户不存在'}</p>
        <Link to="/gallery" className="btn-primary">返回广场</Link>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-6xl mx-auto px-6 pt-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </button>

        <div className="glass-card p-8 mb-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <img
              src={profile.avatar}
              alt={profile.nickname}
              className="w-24 h-24 rounded-full border-4 border-neon-pink/50 shadow-lg shadow-neon-pink/20"
            />
            <div className="flex-1 text-center md:text-left">
              <h1 className="font-display text-3xl md:text-4xl font-bold text-white mb-2">
                {profile.nickname}
              </h1>
              <p className="text-white/50 mb-4">@{profile.username}</p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-white/60 text-sm">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-neon-cyan" />
                  <span>加入于 {formatDate(profile.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-6 md:gap-10">
              <div className="text-center">
                <div className="font-display text-3xl font-bold gradient-text mb-1">
                  {profile.melodyCount}
                </div>
                <div className="flex items-center gap-1 text-white/50 text-sm">
                  <Music className="w-4 h-4" />
                  <span>作品</span>
                </div>
              </div>
              <div className="text-center">
                <div className="font-display text-3xl font-bold gradient-text mb-1">
                  {profile.totalLikes}
                </div>
                <div className="flex items-center gap-1 text-white/50 text-sm">
                  <Heart className="w-4 h-4" />
                  <span>获赞</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold text-white mb-6">
            作品列表
          </h2>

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

          {melodies.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-white/40 text-lg">该用户还没有发布作品</p>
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
    </div>
  );
};

export default UserProfilePage;
