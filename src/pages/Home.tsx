import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, Volume2, BookOpen, Music, RotateCcw } from 'lucide-react';
import Piano from '@/components/Piano';
import RecordingControls from '@/components/RecordingControls';
import TimbreSelector from '@/components/TimbreSelector';
import SheetMusicDisplay from '@/components/SheetMusicDisplay';
import TeachingComplete from '@/components/TeachingComplete';
import Metronome from '@/components/Metronome';
import SoundSettings from '@/components/SoundSettings';
import { useAudio } from '@/hooks/useAudio';
import { melodyApi } from '@/services/api';
import { MelodyNote } from '@shared/types';
import { useAuthStore } from '@/store/authStore';
import { useRecordingStore } from '@/store/recordingStore';
import { SHEET_MUSIC, SheetMusic } from '@/utils/sheetMusic';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [publishSuccess, setPublishSuccess] = useState(false);
  const { timbreName } = useAudio();
  const { isAuthenticated, user } = useAuthStore();
  const { setRecordingCallbacks } = useRecordingStore();
  const metronomeRef = useRef<{ start: () => void; stop: () => void } | null>(null);

  const [teachingMode, setTeachingMode] = useState(false);
  const [selectedSheet, setSelectedSheet] = useState<SheetMusic>(SHEET_MUSIC[0]);
  const [currentNoteIndex, setCurrentNoteIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [showComplete, setShowComplete] = useState(false);
  const [showSheetSelector, setShowSheetSelector] = useState(false);

  const currentExpectedNote = teachingMode && currentNoteIndex < selectedSheet.notes.length
    ? selectedSheet.notes[currentNoteIndex].note
    : null;

  const calculateScore = useCallback((): number => {
    const total = correctCount + wrongCount;
    if (total === 0) return 0;
    const accuracy = correctCount / total;
    const completionBonus = currentNoteIndex >= selectedSheet.notes.length ? 10 : 0;
    return Math.min(100, Math.round(accuracy * 90) + completionBonus);
  }, [correctCount, wrongCount, currentNoteIndex, selectedSheet.notes.length]);

  const handleCorrectNote = useCallback(() => {
    setCorrectCount(prev => prev + 1);
    setCurrentNoteIndex(prev => {
      const next = prev + 1;
      if (next >= selectedSheet.notes.length) {
        setTimeout(() => setShowComplete(true), 500);
      }
      return next;
    });
  }, [selectedSheet.notes.length]);

  const handleWrongNote = useCallback(() => {
    setWrongCount(prev => prev + 1);
  }, []);

  const handleRestart = useCallback(() => {
    setCurrentNoteIndex(0);
    setCorrectCount(0);
    setWrongCount(0);
    setShowComplete(false);
  }, []);

  const handleCloseTeaching = useCallback(() => {
    setTeachingMode(false);
    setShowComplete(false);
    handleRestart();
  }, [handleRestart]);

  const toggleTeachingMode = () => {
    if (teachingMode) {
      handleCloseTeaching();
    } else {
      setTeachingMode(true);
      handleRestart();
    }
  };

  const handleSheetSelect = (sheet: SheetMusic) => {
    setSelectedSheet(sheet);
    setShowSheetSelector(false);
    handleRestart();
  };

  const sheetSelectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sheetSelectorRef.current && !sheetSelectorRef.current.contains(event.target as Node)) {
        setShowSheetSelector(false);
      }
    };

    if (showSheetSelector) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSheetSelector]);

  useEffect(() => {
    setRecordingCallbacks(
      () => metronomeRef.current?.start?.(),
      () => metronomeRef.current?.stop?.()
    );
  }, [setRecordingCallbacks]);

  const handlePublish = async (notes: MelodyNote[], duration: number, tags?: string[]) => {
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
        tags,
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
        <div className="text-center mb-8">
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

        <div className="flex justify-center gap-3 mb-6 flex-wrap">
          <button
            onClick={toggleTeachingMode}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold transition-all duration-300 ${
              teachingMode
                ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg shadow-yellow-500/30'
                : 'bg-white/5 text-white/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            {teachingMode ? '退出教学模式' : '教学模式'}
          </button>

          {teachingMode && (
            <>
              <div className="relative" ref={sheetSelectorRef}>
                <button
                  onClick={() => setShowSheetSelector(!showSheetSelector)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold bg-white/5 text-white/80 hover:bg-white/10 border border-white/10 transition-all duration-300"
                >
                  <Music className="w-5 h-5" />
                  {selectedSheet.title}
                </button>

                {showSheetSelector && (
                  <div className="absolute top-full mt-2 left-0 right-0 glass-card p-2 min-w-[200px] z-30 animate-slide-up">
                    {SHEET_MUSIC.map((sheet) => (
                      <button
                        key={sheet.id}
                        onClick={() => handleSheetSelect(sheet)}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                          selectedSheet.id === sheet.id
                            ? 'bg-neon-cyan/20 text-neon-cyan'
                            : 'text-white/70 hover:bg-white/5'
                        }`}
                      >
                        <div className="font-semibold">{sheet.title}</div>
                        <div className="text-xs opacity-60">
                          {sheet.author} · {sheet.difficulty === 'easy' ? '简单' : sheet.difficulty === 'medium' ? '中等' : '困难'}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold bg-white/5 text-white/80 hover:bg-white/10 border border-white/10 transition-all duration-300"
              >
                <RotateCcw className="w-5 h-5" />
                重新开始
              </button>

              <div className="flex items-center gap-4 px-5 py-2.5 rounded-full bg-white/5 border border-white/10">
                <div className="text-center">
                  <div className="text-xs text-white/50">正确</div>
                  <div className="text-lg font-bold text-green-400">{correctCount}</div>
                </div>
                <div className="w-px h-6 bg-white/10" />
                <div className="text-center">
                  <div className="text-xs text-white/50">错误</div>
                  <div className="text-lg font-bold text-red-400">{wrongCount}</div>
                </div>
              </div>
            </>
          )}
        </div>

        {teachingMode && (
          <SheetMusicDisplay
            notes={selectedSheet.notes}
            currentIndex={currentNoteIndex}
            title={selectedSheet.title}
          />
        )}

        {!teachingMode && (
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
        )}

        <div className="flex justify-center mb-8 overflow-x-auto pb-4">
          <div className="px-4">
            <Piano
              teachingMode={teachingMode}
              expectedNote={currentExpectedNote}
              onCorrectNote={handleCorrectNote}
              onWrongNote={handleWrongNote}
            />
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

      {showComplete && (
        <TeachingComplete
          score={calculateScore()}
          totalNotes={selectedSheet.notes.length}
          correctNotes={correctCount}
          wrongNotes={wrongCount}
          songTitle={selectedSheet.title}
          onRestart={handleRestart}
          onClose={handleCloseTeaching}
        />
      )}
    </div>
  );
};

export default Home;
