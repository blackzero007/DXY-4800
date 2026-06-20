import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Keyboard, Sparkles, ArrowRight, Volume2 } from 'lucide-react';
import Piano from '@/components/Piano';
import RecordingControls from '@/components/RecordingControls';
import TimbreSelector from '@/components/TimbreSelector';
import Metronome from '@/components/Metronome';
import SoundSettings from '@/components/SoundSettings';
import { useAudio } from '@/hooks/useAudio';
import { melodyApi } from '@/services/api';
import { MelodyNote } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import { useRecordingStore } from '@/store/recordingStore';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [publishSuccess, setPublishSuccess] = useState(false);
  const { timbreName } = useAudio();
  const { isAuthenticated, user } = useAuthStore();
  const { setRecordingCallbacks } = useRecordingStore();
  const metronomeRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  useEffect(() => {
    setRecordingCallbacks(
      () => metronomeRef.current?.start?.(),
      () => metronomeRef.current?.stop?.()
    );
  }, [setRecordingCallbacks]);

  const handlePublish = async (notes: MelodyNote[], duration: number) => {
    if (!isAuthenticated || !user) {
      const shouldLogin = window.confirm('发布作品需要登录，是否前往登录？');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }

    try {
      const titleInput = prompt('作品名称：', '未命名作品');
      if (titleInput === null) return;

      const res = await melodyApi.create({
        title: titleInput.trim() || '未命名作品',
        notes,
        duration,
      });

      if (res.success) {
        setPublishSuccess(true);
        setTimeout(() => {
          setPublishSuccess(false);
          navigate('/gallery');
        }, 2000);
      } else {
        alert(res.message || '发布失败，请重试');
      }
    } catch (err) {
      console.error(err);
      alert('发布失败，请重试');
    }
  };

  return (
    <div className="relative z-10 min-h-screen pb-20">
      <SoundSettings />
      <div className="max-w-5xl mx-auto px-6 pt-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-5">
            <Sparkles className="w-4 h-4 text-neon-pink" />
            <span className="text-sm text-white/60">用键盘演奏你的旋律</span>
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold mb-5 leading-tight">
            <span className="gradient-text">键盘钢琴师</span>
          </h1>
          <p className="text-white/50 max-w-lg mx-auto text-base md:text-lg">
            两个八度自由演奏！低八度 ZXCVBNM，高八度 ASDFGHJK，开启你的音乐创作之旅
          </p>
        </div>

        <div className="mb-10 space-y-3">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-neon-cyan text-xs md:text-sm font-semibold whitespace-nowrap">🔽 低八度 C3-B3</span>
            <span className="text-white/60 text-sm whitespace-nowrap">白键:</span>
            {['Z', 'X', 'C', 'V', 'B', 'N', 'M'].map(k => (
              <kbd key={`low-${k}`} className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-xs border border-cyan-500/30">{k}</kbd>
            ))}
            <span className="w-2" />
            <span className="text-white/60 text-sm whitespace-nowrap">黑键:</span>
            {['1', '2', '4', '5', '6'].map(k => (
              <kbd key={`low-b-${k}`} className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-xs border border-cyan-500/30">{k}</kbd>
            ))}
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-neon-pink text-xs md:text-sm font-semibold whitespace-nowrap">🔼 高八度 C4-C5</span>
            <span className="text-white/60 text-sm whitespace-nowrap">白键:</span>
            {['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'].map(k => (
              <kbd key={`high-${k}`} className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs border border-white/20">{k}</kbd>
            ))}
            <span className="w-2" />
            <span className="text-white/60 text-sm whitespace-nowrap">黑键:</span>
            {['W', 'E', 'T', 'Y', 'U'].map(k => (
              <kbd key={`high-b-${k}`} className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs border border-white/20">{k}</kbd>
            ))}
          </div>
        </div>

        <div className="flex justify-center mb-8 overflow-x-auto pb-4">
          <div className="px-4">
            <Piano />
          </div>
        </div>

        <div className="mb-6">
          <Metronome autoStartRef={metronomeRef} />
        </div>

        <div className="mb-6">
          <TimbreSelector />
        </div>

        <div className="mb-10">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Volume2 className="w-4 h-4 text-neon-purple" />
            <span className="text-white/50 text-sm">当前音色：</span>
            <span className="gradient-text font-semibold text-base">{timbreName}</span>
          </div>
          <RecordingControls onPublish={handlePublish} />
        </div>

        {publishSuccess && (
          <div className="fixed inset-x-0 top-20 flex justify-center z-50">
            <div className="glass-card px-6 py-4 flex items-center gap-3 border-neon-green/30" style={{ borderColor: '#55efc4' }}>
              <Sparkles className="w-5 h-5" style={{ color: '#55efc4' }} />
              <span className="text-white">发布成功！正在前往音乐盒广场...</span>
            </div>
          </div>
        )}

        <div className="text-center">
          <button
            onClick={() => navigate('/gallery')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white/70 hover:text-white transition-colors group"
          >
            <span>探索音乐盒广场</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;
