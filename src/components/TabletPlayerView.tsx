import React, { useState } from 'react';
import { 
  ArrowRight, 
  Download, 
  Play, 
  Sparkles, 
  ExternalLink, 
  CheckCircle2, 
  Film, 
  Music, 
  HelpCircle,
  Share2,
  Check,
  ShieldCheck,
  Zap,
  Monitor
} from 'lucide-react';
import { VideoData } from '../types';

interface TabletPlayerViewProps {
  videoId: string;
  title?: string;
  initialFormat?: string;
  onBack: () => void;
  isDarkMode: boolean;
}

export const TabletPlayerView: React.FC<TabletPlayerViewProps> = ({
  videoId,
  title: initialTitle,
  initialFormat = '720p',
  onBack,
  isDarkMode,
}) => {
  const [playerSource, setPlayerSource] = useState<'nocookie' | 'piped' | 'yewtube'>('nocookie');
  const [copied, setCopied] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState(initialFormat);

  const cleanTitle = initialTitle || 'فيديو تعليمي ومحاضرة دراسية';

  // Embed URLs for bypassing blocks
  const embedUrls = {
    nocookie: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
    piped: `https://piped.video/embed/${videoId}`,
    yewtube: `https://yewtu.be/embed/${videoId}`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDirectDownload = (quality: string, ext = 'mp4') => {
    const fileName = `${cleanTitle.replace(/[^\w\s\u0600-\u06FF]/gi, '_')}_${quality}.${ext}`;
    const targetUrl = `/api/download-direct?videoId=${videoId}&format=${encodeURIComponent(quality)}&title=${encodeURIComponent(cleanTitle)}&ext=${ext}`;

    const a = document.createElement('a');
    a.href = targetUrl;
    a.setAttribute('download', fileName);
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch {}
    }, 1500);
  };

  const openExternalGateway = (service: 'savefrom' | 'dirpy') => {
    const ytUrl = `https://www.youtube.com/watch?v=${videoId}`;
    let target = `https://en1.savefrom.net/1-youtube-video-downloader-719.html?url=${encodeURIComponent(ytUrl)}`;
    if (service === 'dirpy') {
      target = `https://dirpy.com/studio?url=${encodeURIComponent(ytUrl)}`;
    }
    window.open(target, '_blank');
  };

  return (
    <div className={`min-h-screen py-6 px-4 font-sans ${isDarkMode ? 'bg-[#0a0a0f] text-neutral-100' : 'bg-slate-50 text-slate-800'}`} dir="rtl">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Top Header Navigation */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-800 pb-4">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-bold transition shadow-sm cursor-pointer ${
              isDarkMode ? 'bg-neutral-900 hover:bg-neutral-800 text-amber-400 border border-neutral-800' : 'bg-white hover:bg-slate-100 text-amber-600 border border-slate-300'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة لصفحة البحث الرئيسية</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-500 to-yellow-400 text-neutral-950 flex items-center gap-1 shadow-md">
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>مشغل سحر التحميل المباشر</span>
            </span>
          </div>
        </div>

        {/* Video Player Box (Unblocked for School Tablet) */}
        <div className="relative rounded-2xl overflow-hidden bg-black border-2 border-amber-500/30 shadow-2xl aspect-video group">
          <iframe
            src={embedUrls[playerSource]}
            title={cleanTitle}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {/* Player Server Switcher (If one source is blocked on the tablet) */}
        <div className="flex items-center justify-between flex-wrap gap-2 text-xs p-3 rounded-xl bg-neutral-900/60 border border-neutral-800 text-neutral-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>سيرفر تشغيل الفيديو (لتجاوز حجب المدارس):</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPlayerSource('nocookie')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                playerSource === 'nocookie' ? 'bg-amber-500 text-black' : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
              }`}
            >
              سيرفر 1 (سريع جداً)
            </button>
            <button
              type="button"
              onClick={() => setPlayerSource('piped')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                playerSource === 'piped' ? 'bg-amber-500 text-black' : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
              }`}
            >
              سيرفر 2 (بروكسي مشفر)
            </button>
            <button
              type="button"
              onClick={() => setPlayerSource('yewtube')}
              className={`px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                playerSource === 'yewtube' ? 'bg-amber-500 text-black' : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
              }`}
            >
              سيرفر 3 (بديل عالمي)
            </button>
          </div>
        </div>

        {/* Video Title and Share Info */}
        <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-xl flex flex-col md:flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-base md:text-lg font-extrabold text-white leading-snug">
              {cleanTitle}
            </h1>
            <p className="text-xs text-neutral-400 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>جاهز للمشاهدة والتحميل المباشر بدون قيود أو إعلانات</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-200 transition shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'تم نسخ الرابط!' : 'مشاركة الرابط'}</span>
          </button>
        </div>

        {/* Direct Download Options Grid */}
        <div className="p-6 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
            <h2 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
              <Download className="w-5 h-5 text-amber-400" />
              <span>أزرار التحميل المباشر إلى تابلت المدرسة أو الهاتف</span>
            </h2>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              روابط فورية
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {/* 1080p */}
            <button
              type="button"
              onClick={() => handleDirectDownload('1080')}
              className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 via-neutral-800 to-neutral-800 hover:from-amber-500/30 border border-amber-500/40 text-right space-y-1 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-400">1080p Full HD</span>
                <Film className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-amber-300 transition">تحميل بأعلى جودة</div>
              <div className="text-[11px] text-neutral-400">فيديو MP4 متوافق تماماً</div>
            </button>

            {/* 720p */}
            <button
              type="button"
              onClick={() => handleDirectDownload('720')}
              className="p-4 rounded-xl bg-gradient-to-br from-cyan-500/20 via-neutral-800 to-neutral-800 hover:from-cyan-500/30 border border-cyan-500/40 text-right space-y-1 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-cyan-400">720p HD</span>
                <Film className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-cyan-300 transition">تحميل بجودة HD عالية</div>
              <div className="text-[11px] text-neutral-400">الحجم متوازن والسرعة فائقة</div>
            </button>

            {/* 360p */}
            <button
              type="button"
              onClick={() => handleDirectDownload('360')}
              className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/20 via-neutral-800 to-neutral-800 hover:from-emerald-500/30 border border-emerald-500/40 text-right space-y-1 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-400">360p SD</span>
                <Film className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition">تحميل سريع موفر للباقة</div>
              <div className="text-[11px] text-neutral-400">خفيف ومناسب للباقات الضعيفة</div>
            </button>

            {/* MP3 Audio */}
            <button
              type="button"
              onClick={() => handleDirectDownload('mp3', 'mp3')}
              className="p-4 rounded-xl bg-gradient-to-br from-purple-500/20 via-neutral-800 to-neutral-800 hover:from-purple-500/30 border border-purple-500/40 text-right space-y-1 transition group cursor-pointer sm:col-span-2 md:col-span-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-400">MP3 HQ</span>
                <Music className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-purple-300 transition">تحميل صوت نقي (MP3)</div>
              <div className="text-[11px] text-neutral-400">للاستماع للشرح بدون فيديو</div>
            </button>

            {/* External High-Speed Gateway 1 */}
            <button
              type="button"
              onClick={() => openExternalGateway('savefrom')}
              className="p-4 rounded-xl bg-neutral-800 hover:bg-neutral-750 border border-neutral-700 text-right space-y-1 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-400">سيرفر خارجي 1</span>
                <ExternalLink className="w-4 h-4 text-neutral-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition">سيرفر التحميل السريع 1</div>
              <div className="text-[11px] text-neutral-400">فتح أداة التحميل المباشرة الفورية</div>
            </button>

            {/* External High-Speed Gateway 2 */}
            <button
              type="button"
              onClick={() => openExternalGateway('dirpy')}
              className="p-4 rounded-xl bg-neutral-800 hover:bg-neutral-750 border border-neutral-700 text-right space-y-1 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-blue-400">سيرفر خارجي 2</span>
                <ExternalLink className="w-4 h-4 text-neutral-400" />
              </div>
              <div className="text-sm font-bold text-white group-hover:text-blue-300 transition">سيرفر التحميل السريع 2</div>
              <div className="text-[11px] text-neutral-400">تنزيل مباشر للفيديو والصوتيات</div>
            </button>
          </div>
        </div>

        {/* Student Tablet Guidance Box */}
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed space-y-2">
          <div className="font-extrabold text-amber-300 flex items-center gap-1.5 text-sm">
            <HelpCircle className="w-4 h-4" />
            <span>طريقة تنزيل الفيديو لتابلت المدرسة بسهولة تامة:</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-neutral-300 text-xs">
            <li>اضغط على جودتك المفضلة (مثلاً <strong>720p HD</strong> أو <strong>1080p</strong>) ليبدأ التنزيل مباشرة.</li>
            <li>أو داخل مشغل الفيديو أعلاه: يمكنك الضغط على زر النقاط الثلاث (<strong>⋮</strong>) في شريط التحكم واختيار <strong>تنزيل (Download)</strong>.</li>
            <li>ستجد الملف تم حفظه مباشرة في مجلد التنزيلات (<strong>Downloads</strong>) داخل ملفات التابلت، ليمكنك فتحه ومراجعته في أي وقت بدون اتصال بالإنترنت.</li>
          </ol>
        </div>

      </div>
    </div>
  );
};
