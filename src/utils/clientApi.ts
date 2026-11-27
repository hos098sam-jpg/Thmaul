// Client-side fallback API utility for Cloudflare Pages (.pages.dev) static deployment
export async function clientFallbackSearch(query: string) {
  const instances = [
    'https://invidious.f5.si',
    'https://inv.tux.pizza',
    'https://vid.puffyan.us',
    'https://api.piped.private.coffee',
    'https://pipedapi.kavin.rocks'
  ];
  for (const instance of instances) {
    try {
      const res = await fetch(`${instance}/api/v1/search?q=${encodeURIComponent(query)}&type=video`, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          return list.map((item: any) => ({
            id: item.videoId,
            title: item.title,
            description: item.description || '',
            author: {
              name: item.author || 'قناة',
              channelUrl: item.authorUrl ? `${instance}${item.authorUrl}` : '',
              avatar: item.authorThumbnails?.[0]?.url || '',
            },
            duration: item.lengthSeconds ? `${Math.floor(item.lengthSeconds / 60)}:${String(item.lengthSeconds % 60).padStart(2, '0')}` : '03:00',
            views: item.viewCount ? `${(item.viewCount / 1000).toFixed(1)}K` : 'موافق',
            publishedText: item.publishedText || '',
            thumbnail: item.videoThumbnails?.[0]?.url || `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
            videoUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
            isShort: item.lengthSeconds <= 60,
          }));
        }
      }
    } catch {}
  }
  return [];
}

export async function clientFallbackExtract(urlOrId: string) {
  const extractId = (str: string) => {
    if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
    const match = str.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i);
    return match ? match[1] : null;
  };

  const videoId = extractId(urlOrId);
  if (!videoId) throw new Error('رابط غير صالح');

  const instances = ['https://api.piped.private.coffee', 'https://pipedapi.kavin.rocks', 'https://invidious.f5.si'];
  for (const instance of instances) {
    try {
      const res = await fetch(`${instance}/streams/${videoId}`, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.title) {
          const title = data.title;
          const author = data.uploader || 'قناة';
          const duration = data.duration || 210;
          const thumbnail = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
          const formats: any[] = [];

          if (data.videoStreams) {
            for (const s of data.videoStreams) {
              if (s.url && s.url.startsWith('http') && !s.videoOnly) {
                const proxyUrl = `/api/stream-proxy?url=${encodeURIComponent(s.url)}&title=${encodeURIComponent(title)}&ext=mp4`;
                formats.push({
                  itag: s.itag || 22,
                  quality: s.quality || '720p',
                  height: s.height || 720,
                  ext: 'mp4',
                  hasVideo: true,
                  hasAudio: true,
                  size: '25.0 MB',
                  downloadUrl: proxyUrl,
                  directUrl: proxyUrl
                });
              }
            }
          }

          if (formats.length === 0) {
            const fallbackProxyUrl = `/api/download-direct?videoId=${videoId}&format=720&title=${encodeURIComponent(title)}&ext=mp4`;
            formats.push({
              itag: 22,
              quality: '720p HD',
              height: 720,
              ext: 'mp4',
              hasVideo: true,
              hasAudio: true,
              size: '30.0 MB',
              downloadUrl: fallbackProxyUrl,
              directUrl: fallbackProxyUrl
            });
          }

          const audioProxyUrl = `/api/download-direct?videoId=${videoId}&format=mp3&title=${encodeURIComponent(title)}&ext=mp3`;

          return {
            id: videoId,
            title,
            description: `مقطع ${title}`,
            author: { name: author, channelUrl: '', avatar: '' },
            durationSeconds: duration,
            durationFormatted: `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`,
            views: 15000,
            viewsFormatted: '15K',
            thumbnail,
            embedUrl: `https://www.youtube.com/embed/${videoId}`,
            videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
            formats,
            highDefFormats: [],
            audioFormats: [
              {
                itag: 320,
                quality: '320 kbps (MP3 عالي النقاوة)',
                bitrate: 320,
                ext: 'mp3',
                hasVideo: false,
                hasAudio: true,
                size: '8.5 MB',
                downloadUrl: audioProxyUrl,
                directUrl: audioProxyUrl
              }
            ]
          };
        }
      }
    } catch {}
  }

  throw new Error('تعذر جلب تفاصيل الفيديو');
}
