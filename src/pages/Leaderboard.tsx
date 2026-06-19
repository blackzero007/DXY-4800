import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trophy, Crown, Medal, Heart, User, TrendingUp, Calendar } from 'lucide-react';
import { LeaderboardType, LeaderboardEntry } from '@shared/types';
import { leaderboardApi } from '@/services/api';

const TAB_OPTIONS: { value: LeaderboardType; label: string; icon: React.ReactNode }[] = [
  { value: 'daily', label: '日榜', icon: <Calendar className="w-4 h-4" /> },
  { value: 'weekly', label: '周榜', icon: <Calendar className="w-4 h-4" /> },
  { value: 'monthly', label: '月榜', icon: <Calendar className="w-4 h-4" /> },
];

const getRankBadge = (rank: number) => {
  switch (rank) {
    case 1:
      return (
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 shadow-lg shadow-yellow-500/30">
          <Crown className="w-5 h-5 text-white" />
        </div>
      );
    case 2:
      return (
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-gray-300 to-gray-500 shadow-lg shadow-gray-400/30">
          <Medal className="w-5 h-5 text-white" />
        </div>
      );
    case 3:
      return (
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 shadow-lg shadow-amber-600/30">
          <Trophy className="w-5 h-5 text-white" />
        </div>
      );
    default:
      return (
        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/5 border border-white/10">
          <span className="text-white/60 font-bold">{rank}</span>
        </div>
      );
  }
};

interface LeaderboardCardProps {
  entry: LeaderboardCardEntry;
  onClick: () => void;
}

interface LeaderboardCardEntry {
  rank: number;
  melodyId: string;
  title: string;
  author: string;
  authorId: string;
  authorUsername: string;
  likesIncrement: number;
}

const LeaderboardCard: React.FC<LeaderboardCardProps> = ({ entry, onClick }) => {
  const gradientIndex = Math.abs(entry.melodyId.charCodeAt(0)) % 5;
  const GRADIENT_COLORS = [
    'from-neon-pink via-neon-purple to-neon-blue',
    'from-neon-cyan via-neon-blue to-neon-purple',
    'from-neon-green via-neon-cyan to-neon-blue',
    'from-neon-yellow via-neon-orange to-neon-pink',
    'from-neon-purple via-neon-pink to-neon-orange',
  ];

  return (
    <div
      onClick={onClick}
      className="group glass-card overflow-hidden cursor-pointer transition-all duration-500 hover:scale-[1.02] hover:-translate-y-1 flex items-center gap-4 p-4"
    >
      {getRankBadge(entry.rank)}

      <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${GRADIENT_COLORS[gradientIndex]} flex items-center justify-center flex-shrink-0 relative overflow-hidden`}>
        <div className="absolute inset-0 flex items-center justify-center gap-0.5 opacity-30">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="w-1 bg-white/60 rounded-full"
              style={{
                height: `${20 + (i % 3) * 15}%`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-display text-lg font-semibold text-white truncate group-hover:text-neon-pink transition-colors">
          {entry.title}
        </h3>
        <Link
          to={`/user/${entry.authorUsername}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1 mt-1 text-white/50 text-sm hover:text-neon-pink transition-colors"
        >
          <User className="w-3.5 h-3.5" />
          <span>{entry.author}</span>
        </Link>
      </div>

      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-neon-pink/10 text-neon-pink">
        <Heart className="w-4 h-4 fill-current" />
        <span className="font-semibold text-sm">+{entry.likesIncrement}</span>
      </div>
    </div>
  );
};

const Leaderboard: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<LeaderboardType>('daily');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const res = await leaderboardApi.getLeaderboard(activeTab);
        if (res.success) {
          setEntries(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [activeTab]);

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <div className="max-w-4xl mx-auto px-6 pt-8">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-4">
            <TrendingUp className="w-4 h-4 text-neon-yellow" />
            <span className="text-sm text-white/60">热门榜单</span>
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold gradient-text mb-4">
            排行榜
          </h1>
          <p className="text-white/50 max-w-lg mx-auto">
            基于时间段点赞增量排行，发现最受欢迎的作品
          </p>
        </div>

        <div className="flex items-center justify-center mb-8">
          <div className="glass-card p-1.5 rounded-full inline-flex">
            {TAB_OPTIONS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeTab === tab.value
                    ? 'bg-gradient-to-r from-neon-pink to-neon-orange text-white shadow-lg'
                    : 'text-white/50 hover:text-white hover:bg-white/5'
                }`}
              >
                  <Trophy className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="glass-card h-24 animate-pulse flex items-center gap-4 p-4">
                <div className="w-10 h-10 rounded-full bg-white/5" />
                <div className="w-16 h-16 rounded-xl bg-white/5" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-white/10 rounded w-1/3" />
                  <div className="h-4 bg-white/5 rounded w-1/4" />
                </div>
                <div className="w-20 h-8 rounded-full bg-white/5" />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20">
          <p className="text-white/40 text-lg">该时段暂无排行数据</p>
          </div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <LeaderboardCard
                key={entry.melodyId}
                entry={entry}
                onClick={() => navigate(`/gallery/${entry.melodyId}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
