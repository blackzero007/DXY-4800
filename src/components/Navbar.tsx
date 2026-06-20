import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Music, Disc3, LogIn, LogOut, User, Trophy, Users, Heart } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setShowDropdown(false);
    navigate('/');
  };

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  if (isAuthPage) {
    return null;
  }

  return (
    <nav className="relative z-10 w-full py-4 px-6">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative">
            <Music className="w-8 h-8 text-neon-pink transition-transform group-hover:scale-110 group-hover:rotate-12" />
            <Disc3 className="w-4 h-4 text-neon-cyan absolute -top-1 -right-1 animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold gradient-text">键盘钢琴师</h1>
            <p className="text-[10px] text-white/40 tracking-widest uppercase">Keyboard Pianist</p>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/"
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                location.pathname === '/'
                  ? 'bg-white/10 text-white neon-border'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
              style={{ color: location.pathname === '/' ? '#ff6b9d' : undefined }}
            >
              钢琴弹奏
            </Link>
            <Link
              to="/duet"
              className={`flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                location.pathname === '/duet'
                  ? 'bg-white/10 text-white neon-border'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
              style={{ color: location.pathname === '/duet' ? '#a29bfe' : undefined }}
            >
              <Users className="w-4 h-4" />
              双人合奏
            </Link>
            <Link
              to="/gallery"
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                location.pathname.startsWith('/gallery')
                  ? 'bg-white/10 text-white neon-border'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
              style={{ color: location.pathname.startsWith('/gallery') ? '#00cec9' : undefined }}
            >
              音乐盒广场
            </Link>
            <Link
              to="/leaderboard"
              className={`flex items-center gap-1.5 px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                location.pathname === '/leaderboard'
                  ? 'bg-white/10 text-white neon-border'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
              style={{ color: location.pathname === '/leaderboard' ? '#fdcb6e' : undefined }}
            >
              <Trophy className="w-4 h-4" />
              排行榜
            </Link>
          </div>

          {isAuthenticated && user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors group"
              >
                <img
                  src={user.avatar}
                  alt={user.nickname}
                  className="w-8 h-8 rounded-full border-2 border-neon-pink/50"
                />
                <span className="text-white/80 text-sm font-medium max-w-[100px] truncate">
                  {user.nickname}
                </span>
              </button>

              {showDropdown && (
                <div className="absolute right-0 top-full mt-2 w-48 glass-card p-2 rounded-xl border border-white/10">
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      navigate(`/user/${user.username}`);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors text-sm"
                  >
                    <User className="w-4 h-4" />
                    个人主页
                  </button>
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      navigate('/favorites');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors text-sm"
                  >
                    <Heart className="w-4 h-4" />
                    我的收藏
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors text-sm"
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-neon-pink to-neon-purple text-white text-sm font-medium hover:scale-105 transition-transform"
            >
              <LogIn className="w-4 h-4" />
              登录
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
