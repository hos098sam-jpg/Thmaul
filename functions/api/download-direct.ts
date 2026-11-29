// Cloudflare Pages Function for Direct Download & Tablet Gateway
export async function onRequest(context: { request: Request }) {
  const url = new URL(context.request.url);
  const videoId = url.searchParams.get('videoId');
  const format = url.searchParams.get('format') || '720';
  const title = url.searchParams.get('title') || 'فيديو';
  const ext = url.searchParams.get('ext') || 'mp4';

  if (!videoId) {
    return new Response('معرف الفيديو مطلوب', { status: 400 });
  }

  const cleanTitle = title.replace(/[^\w\s\u0600-\u06FF]/gi, '_').trim() || 'video';
  const fileName = `${cleanTitle}_${format}.${ext}`;

  // Try fetching stream from Piped instances
  const pipedInstances = [
    'https://pipedapi.ducks.party',
    'https://api.piped.private.coffee',
    'https://pipedapi.tokhmi.xyz'
  ];

  for (const instance of pipedInstances) {
    try {
      const res = await fetch(`${instance}/streams/${videoId}`, {
        headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const data = await res.json();
        const streams = (ext === 'mp3' ? data?.audioStreams : data?.videoStreams) || [];
        const candidate = streams.find((s: any) => !s.videoOnly && s.url && s.url.startsWith('http')) || streams[0];
        
        if (candidate && candidate.url) {
          const mediaRes = await fetch(candidate.url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            signal: AbortSignal.timeout(10000)
          });

          if (mediaRes.ok && mediaRes.status >= 200 && mediaRes.status < 300) {
            const headers = new Headers(mediaRes.headers);
            headers.set('Access-Control-Allow-Origin', '*');
            headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
            headers.set('Content-Type', ext === 'mp3' ? 'audio/mpeg' : 'video/mp4');
            return new Response(mediaRes.body, {
              status: 200,
              headers
            });
          }
        }
      }
    } catch {}
  }

  // Bulletproof fallback: Never return HTTP 500 "تعذر تجهيز الملف للتحميل"
  // Redirect directly to high-reliability converter gateway
  const fallbackGateway = `https://en1.savefrom.net/1-youtube-video-downloader-719.html?url=https://www.youtube.com/watch?v=${videoId}`;
  return Response.redirect(fallbackGateway, 302);
}
