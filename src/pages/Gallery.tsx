import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Clock, Sparkles, Search, X, Music2, Timer, Loader2, Tag } from 'lucide-react';
import MelodyCard from '@/components/MelodyCard';
import { melodyApi, MelodySummary, ListMelodiesParams, TagInfo } from '@/services/api';
import { SortMode, DurationRange } from '@shared/types';

const PAGE_SIZE = 12;

const DURATION_OPTIONS: { value: DurationRange; label: string; desc: string }[] = [
  { value: 'all', label: '全部', desc: '' },
  { value: 'short', label: '短曲', desc: '<30s' },
  { value: 'medium', label: '中曲', desc: '30-120s' },
  { value: 'long', label: '长曲', desc: '>120s' },
];

function MelodyCardSkeleton() {
  return (
    <div className="glass-card h-72 animate-pulse">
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
  );
}

const Gallery: React.FC = () => {
  const navigate = useNavigate();
  const [melodies, setMelodies] = useState<MelodySummary[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('hot');
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [durationRange, setDurationRange] = useState<DurationRange>('all');
  const [noteMin, setNoteMin] = useState<string>('');
  const [noteMax, setNoteMax] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [availableTags, setAvailableTags] = useState<TagInfo[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isFetchingRef = useRef(false);

  const fetchMelodies = useCallback(async (cursor?: string | null, reset = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    if (reset) {
      setInitialLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const params: ListMelodiesParams = {
        sort: sortMode,
        pageSize: PAGE_SIZE,
      };
      if (reset) {
        params.page = 1;
      } else if (cursor) {
        params.cursor = cursor;
      }
      if (searchText.trim()) params.search = searchText.trim();
      if (durationRange !== 'all') params.durationRange = durationRange;
      if (noteMin !== '' && !Number.isNaN(Number(noteMin))) {
        params.noteMin = Number(noteMin);
      }
      if (noteMax !== '' && !Number.isNaN(Number(noteMax))) {
        params.noteMax = Number(noteMax);
      }
      if (selectedTag) params.tag = selectedTag;

      const res = await melodyApi.list(params);
      if (res.success) {
        const { items, pagination } = res.data;
        if (reset) {
          setMelodies(items);
        } else {
          setMelodies(prev => [...prev, ...items]);
        }
        setHasMore(pagination.hasMore);
        setNextCursor(pagination.nextCursor);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setInitialLoading(false);
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [sortMode, searchText, durationRange, noteMin, noteMax, selectedTag]);

  useEffect(() => {
    fetchMelodies(null, true);
  }, [fetchMelodies]);

  useEffect(() => {
    melodyApi.getTags().then(res => {
      if (res.success) {
        setAvailableTags(res.data);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !initialLoading && !isFetchingRef.current) {
          fetchMelodies(nextCursor);
        }
      },
      { rootMargin: '200px' }
    );

    const sentinel = sentinelRef.current;
    if (sentinel) {
      observerRef.current.observe(sentinel);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, loadingMore, initialLoading, nextCursor, fetchMelodies]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setSearchText(value);
    }, 300);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchText('');
  };

  const resetFilters = () => {
    clearSearch();
    setDurationRange('all');
    setNoteMin('');
    setNoteMax('');
    setSelectedTag('');
  };

  const hasActiveFilters =
    searchText !== '' || durationRange !== 'all' || noteMin !== '' || noteMax !== '' || selectedTag !== '';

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

        <div className="mb-6">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="搜索作品名称或作者..."
              className="w-full pl-12 pr-12 py-3.5 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/30 focus:outline-none focus:border-neon-pink/50 focus:ring-2 focus:ring-neon-pink/20 transition-all"
            />
            {searchInput && (
              <button
                onClick={clearSearch}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {availableTags.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <Tag className="w-4 h-4 text-white/60" />
              <span className="text-white/60 text-sm">标签筛选：</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <button
                onClick={() => setSelectedTag('')}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                  selectedTag === ''
                    ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                    : 'text-white/50 hover:text-white hover:bg-white/5 border border-white/10'
                }`}
              >
                全部
              </button>
              {availableTags.map(tag => (
                <button
                  key={tag.name}
                  onClick={() => setSelectedTag(selectedTag === tag.name ? '' : tag.name)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                    selectedTag === tag.name
                      ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                      : 'text-white/50 hover:text-white hover:bg-white/5 border border-white/10'
                  }`}
                >
                  {tag.name}
                  <span className="ml-1.5 text-xs opacity-60">{tag.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="glass-card p-5 rounded-2xl mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-white/60 text-sm">
                <Timer className="w-4 h-4" />
                <span>时长：</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setDurationRange(opt.value)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                      durationRange === opt.value
                        ? 'bg-gradient-to-r from-neon-cyan to-neon-blue text-white shadow-lg'
                        : 'text-white/50 hover:text-white hover:bg-white/5 border border-white/10'
                    }`}
                  >
                    {opt.label}
                    {opt.desc && (
                      <span className="ml-1 text-xs opacity-70">({opt.desc})</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-white/60 text-sm">
                <Music2 className="w-4 h-4" />
                <span>音符数：</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={noteMin}
                  onChange={(e) => setNoteMin(e.target.value)}
                  placeholder="最小"
                  className="w-20 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/30 text-sm focus:outline-none focus:border-neon-purple/50 transition-all"
                />
                <span className="text-white/30">—</span>
                <input
                  type="number"
                  min="0"
                  value={noteMax}
                  onChange={(e) => setNoteMax(e.target.value)}
                  placeholder="最大"
                  className="w-20 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/30 text-sm focus:outline-none focus:border-neon-purple/50 transition-all"
                />
              </div>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white/40 hover:text-neon-pink hover:bg-neon-pink/10 rounded-lg transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                  重置
                </button>
              )}
            </div>
          </div>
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

        {!initialLoading && !hasActiveFilters && melodies.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-white/40 text-lg">还没有作品，快去创作第一首吧！</p>
          </div>
        ) : !initialLoading && hasActiveFilters && melodies.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-white/40 text-lg">没有找到符合条件的作品，试试调整筛选条件吧</p>
            <button
              onClick={resetFilters}
              className="mt-4 px-5 py-2 text-sm text-neon-pink hover:bg-neon-pink/10 rounded-full transition-all"
            >
              清除筛选条件
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {initialLoading
                ? Array.from({ length: PAGE_SIZE }).map((_, i) => (
                    <MelodyCardSkeleton key={i} />
                  ))
                : melodies.map((melody) => (
                    <MelodyCard
                      key={melody.id}
                      melody={melody}
                      onClick={() => navigate(`/gallery/${melody.id}`)}
                    />
                  ))}
            </div>

            {loadingMore && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <MelodyCardSkeleton key={`more-${i}`} />
                ))}
              </div>
            )}

            {loadingMore && (
              <div className="flex items-center justify-center gap-2 py-6 text-white/40">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm">加载中...</span>
              </div>
            )}

            {!hasMore && !initialLoading && melodies.length > 0 && (
              <div className="text-center py-8">
                <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10">
                  <span className="text-white/30 text-sm">— 没有更多了 —</span>
                </div>
              </div>
            )}

            <div ref={sentinelRef} className="h-1" />
          </>
        )}
      </div>
    </div>
  );
};

export default Gallery;
