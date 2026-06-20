import React, { useEffect, useState } from 'react';
import { Trophy, Star, RotateCcw, Home } from 'lucide-react';

interface TeachingCompleteProps {
  score: number;
  totalNotes: number;
  correctNotes: number;
  wrongNotes: number;
  songTitle: string;
  onRestart: () => void;
  onClose: () => void;
}

const Confetti: React.FC = () => {
  const [particles, setParticles] = useState<Array<{ id: number; left: number; color: string; delay: number; size: number }>>([]);

  useEffect(() => {
    const colors = ['#ff6b9d', '#facc15', '#22c55e', '#74b9ff', '#a29bfe', '#00cec9'];
    const newParticles = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 2,
      size: 6 + Math.random() * 8,
    }));
    setParticles(newParticles);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((p) => (
        <div
          key={p.id}
          className="confetti"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
};

const TeachingComplete: React.FC<TeachingCompleteProps> = ({
  score,
  totalNotes,
  correctNotes,
  wrongNotes,
  songTitle,
  onRestart,
  onClose,
}) => {
  const [showContent, setShowContent] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (showContent) {
      const duration = 1500;
      const steps = 30;
      const increment = score / steps;
      let current = 0;
      const interval = setInterval(() => {
        current += increment;
        if (current >= score) {
          setDisplayScore(score);
          clearInterval(interval);
        } else {
          setDisplayScore(Math.floor(current));
        }
      }, duration / steps);
      return () => clearInterval(interval);
    }
  }, [showContent, score]);

  const getStars = (): number => {
    if (score >= 95) return 3;
    if (score >= 80) return 2;
    if (score >= 60) return 1;
    return 0;
  };

  const getGrade = (): { label: string; color: string } => {
    if (score >= 95) return { label: '完美!', color: 'text-yellow-400' };
    if (score >= 85) return { label: '优秀!', color: 'text-green-400' };
    if (score >= 70) return { label: '良好', color: 'text-cyan-400' };
    if (score >= 60) return { label: '及格', color: 'text-blue-400' };
    return { label: '继续加油', color: 'text-slate-400' };
  };

  const stars = getStars();
  const grade = getGrade();

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40">
      <Confetti />
      
      <div 
        className={`relative glass-card p-8 max-w-md w-full mx-4 transform transition-all duration-500 ${
          showContent ? 'animate-bounce-in' : 'scale-0 opacity-0'
        }`}
      >
        <div className="text-center">
          <div className="mb-6">
            <Trophy className="w-16 h-16 mx-auto text-yellow-400 mb-2" style={{ filter: 'drop-shadow(0 0 20px #facc15)' }} />
            <h2 className="text-2xl font-bold text-white mb-1">演奏完成!</h2>
            <p className="text-white/60">{songTitle}</p>
          </div>

          <div className="mb-6">
            <div className={`text-4xl font-bold ${grade.color} mb-2`}>
              {displayScore} <span className="text-xl">分</span>
            </div>
            <div className={`text-lg font-semibold ${grade.color}`}>
              {grade.label}
            </div>
          </div>

          <div className="flex justify-center gap-2 mb-6">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={`w-10 h-10 transition-all duration-500 ${
                  i <= stars
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-slate-600'
                }`}
                style={{
                  filter: i <= stars ? 'drop-shadow(0 0 10px #facc15)' : 'none',
                  transitionDelay: `${i * 200}ms`,
                  transform: i <= stars ? 'scale(1)' : 'scale(0.8)',
                }}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8 text-center">
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-2xl font-bold text-neon-cyan">{totalNotes}</div>
              <div className="text-xs text-white/50">总音符</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-2xl font-bold text-green-400">{correctNotes}</div>
              <div className="text-xs text-white/50">正确</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-2xl font-bold text-red-400">{wrongNotes}</div>
              <div className="text-xs text-white/50">错误</div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onRestart}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              再来一次
            </button>
            <button
              onClick={onClose}
              className="flex-1 btn-ghost flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" />
              返回
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeachingComplete;
