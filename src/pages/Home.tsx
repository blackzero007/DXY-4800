import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Keyboard, Sparkles, ArrowRight, Volume2 } from 'lucide-react';
import Piano from '@/components/Piano';
import RecordingControls from '@/components/RecordingControls';
import TimbreSelector from '@/components/TimbreSelector';
import Metronome from '@/components/Metronome';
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
            按下电脑键盘上的 A S D F G H J K L 键，开启你的音乐创作之旅
          </p>
        </div>

        <div className="mb-10">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Keyboard className="w-5 h-5 text-neon-cyan" />
            <span className="text-white/60 text-sm">
              白键: <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">A</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">S</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">D</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">F</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">G</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">H</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">J</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">K</kbd>
            </span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <span className="w-5" />
            <span className="text-white/60 text-sm">
              黑键: <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">W</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">E</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">T</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">Y</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-xs mx-1">U</kbd>
            </span>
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
