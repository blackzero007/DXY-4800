import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Music, Disc3 } from 'lucide-react';

const Navbar: React.FC = () => {
  const location = useLocation();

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

        <div className="flex items-center gap-2">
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
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
