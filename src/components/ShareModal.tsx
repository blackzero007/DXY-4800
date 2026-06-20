import React, { useEffect, useRef, useState } from 'react';
import { X, Copy, Download, Share2, Music, User, Music2, Clock, Sparkles } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { sanitizeFilename } from '@/utils/exportUtils';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  author: string;
  noteCount: number;
  duration: number;
  melodyId: string;
}

const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  title,
  author,
  noteCount,
  duration,
  melodyId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { showToast } = useToast();
  const [shareText, setShareText] = useState('');

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/gallery/${melodyId}` : '';

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const text = `🎵 《${title}》- ${author} 演奏的美妙旋律，共 ${noteCount} 个音符，时长 ${formatTime(duration)}。快来听听吧！`;
    setShareText(text);
  }, [title, author, noteCount, duration]);

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      drawShareImage();
    }
  }, [isOpen, title, author, noteCount, duration]);

  const drawShareImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 600;
    const height = 400;
    canvas.width = width;
    canvas.height = height;

    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#1e1b4b');
    gradient.addColorStop(0.35, '#312e81');
    gradient.addColorStop(0.7, '#701a75');
    gradient.addColorStop(1, '#be185d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const glowGradient = ctx.createRadialGradient(width * 0.8, height * 0.2, 0, width * 0.8, height * 0.2, 250);
    glowGradient.addColorStop(0, 'rgba(255, 107, 157, 0.3)');
    glowGradient.addColorStop(1, 'rgba(255, 107, 157, 0)');
    ctx.fillStyle = glowGradient;
    ctx.fillRect(0, 0, width, height);

    const glowGradient2 = ctx.createRadialGradient(width * 0.2, height * 0.8, 0, width * 0.2, height * 0.8, 200);
    glowGradient2.addColorStop(0, 'rgba(0, 206, 201, 0.25)');
    glowGradient2.addColorStop(1, 'rgba(0, 206, 201, 0)');
    ctx.fillStyle = glowGradient2;
    ctx.fillRect(0, 0, width, height);

    const barCount = 24;
    const barWidth = 8;
    const barGap = 6;
    const totalBarWidth = barCount * (barWidth + barGap) - barGap;
    const startX = (width - totalBarWidth) / 2;
    const barBaseY = height * 0.55;
    const maxBarHeight = 80;

    const drawRoundRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    for (let i = 0; i < barCount; i++) {
      const barHeight = 20 + Math.sin((i / barCount) * Math.PI * 2 + 1) * maxBarHeight * 0.4 + Math.random() * maxBarHeight * 0.3;
      const x = startX + i * (barWidth + barGap);
      const y = barBaseY - barHeight / 2;

      const barGradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
      barGradient.addColorStop(0, 'rgba(255, 107, 157, 0.8)');
      barGradient.addColorStop(0.5, 'rgba(72, 52, 212, 0.8)');
      barGradient.addColorStop(1, 'rgba(0, 206, 201, 0.8)');
      ctx.fillStyle = barGradient;
      drawRoundRect(x, y, barWidth, barHeight, 4);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 36px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const displayTitle = title.length > 18 ? title.slice(0, 18) + '...' : title;
    ctx.fillText(displayTitle, width / 2, height * 0.22);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '18px "Inter", system-ui, sans-serif';
    ctx.fillText(`演奏者：${author}`, width / 2, height * 0.32);

    const statsY = height * 0.78;
    const statGap = 100;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 22px "Inter", system-ui, sans-serif';
    ctx.fillText(String(noteCount), width / 2 - statGap, statsY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '13px "Inter", system-ui, sans-serif';
    ctx.fillText('音符数', width / 2 - statGap, statsY + 22);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 22px "Inter", system-ui, sans-serif';
    ctx.fillText(formatTime(duration), width / 2, statsY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '13px "Inter", system-ui, sans-serif';
    ctx.fillText('时长', width / 2, statsY + 22);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 22px "Inter", system-ui, sans-serif';
    ctx.fillText('🎹', width / 2 + statGap, statsY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '13px "Inter", system-ui, sans-serif';
    ctx.fillText('钢琴旋律', width / 2 + statGap, statsY + 22);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '12px "Inter", system-ui, sans-serif';
    ctx.fillText('🎵 用音乐记录美好', width / 2, height - 28);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('链接已复制', 'success');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('链接已复制', 'success');
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
      showToast('分享文案已复制', 'success');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText + ' ' + shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast('分享文案已复制', 'success');
    }
  };

  const handleDownloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `${sanitizeFilename(title)}_分享图.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('分享图已下载', 'success');
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="glass-card p-6 w-full max-w-lg mx-4 animate-in zoom-in-95 slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-neon-pink to-neon-purple flex items-center justify-center">
              <Share2 className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">分享作品</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          <div className="bg-white/[0.03] rounded-xl border border-white/10 overflow-hidden">
            <div className="p-3 pb-0">
              <p className="text-white/50 text-xs mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-neon-pink" />
                作品卡片预览
              </p>
            </div>
            <div className="p-3 flex justify-center">
              <canvas
                ref={canvasRef}
                className="rounded-lg shadow-2xl max-w-full"
                style={{ maxHeight: '240px' }}
              />
            </div>
            <div className="px-3 pb-3">
              <button
                onClick={handleDownloadImage}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gradient-to-r from-neon-pink/20 to-neon-purple/20 text-white/80 hover:text-white border border-white/10 hover:border-neon-pink/30 transition-all duration-300 text-sm font-medium"
              >
                <Download className="w-4 h-4" />
                下载分享图
              </button>
            </div>
          </div>

          <div className="bg-white/[0.03] rounded-xl border border-white/10 p-4">
            <p className="text-white/50 text-xs mb-3 flex items-center gap-1.5">
              <Copy className="w-3.5 h-3.5 text-neon-cyan" />
              分享链接
            </p>
            <div className="flex gap-2">
              <div className="flex-1 px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white/70 text-sm font-mono truncate">
                {shareUrl}
              </div>
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-neon-cyan/20 hover:bg-neon-cyan/30 text-neon-cyan font-medium text-sm transition-all border border-neon-cyan/30 hover:border-neon-cyan/50"
              >
                <Copy className="w-4 h-4" />
                复制
              </button>
            </div>
          </div>

          <div className="bg-white/[0.03] rounded-xl border border-white/10 p-4">
            <p className="text-white/50 text-xs mb-3 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-neon-purple" />
              分享文案
            </p>
            <p className="text-white/80 text-sm leading-relaxed mb-3 px-3 py-3 bg-white/5 rounded-lg border border-white/10">
              {shareText}
            </p>
            <button
              onClick={handleCopyText}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gradient-to-r from-neon-purple/20 to-neon-pink/20 text-white/80 hover:text-white border border-white/10 hover:border-neon-purple/30 transition-all duration-300 text-sm font-medium"
            >
              <Copy className="w-4 h-4" />
              复制完整文案
            </button>
          </div>

          <div className="flex gap-2 text-white/40 text-xs">
            <div className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              <span>{author}</span>
            </div>
            <div className="flex items-center gap-1">
              <Music2 className="w-3.5 h-3.5" />
              <span>{noteCount} 音符</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
