// Cloudflare Pages Function for Direct Download
function sanitizeFilename(name: string): string {
  return name.replace(/[^\w\s\u0600-\u06FF\-_.]/gi, '').trim().substring(0, 100) || 'video';
}

export async function onRequest(context: { request: Request }) {
  const url = new URL(context.request.url);
  const videoId = url.searchParams.get('videoId');
  const format = url.searchParams.get('format') || '720';
  const title = url.searchParams.get('title') || 'فيديو';
  const ext = url.searchParams.get('ext') || (format.toLowerCase().includes('mp3') ? 'mp3' : 'mp4');

  if (!videoId) {
    return new Response('معرف الفيديو مطلوب', { status: 400 });
  }

  const isAudio = ext === 'mp3' || format.toLowerCase().includes('mp3');
  const safeTitle = sanitizeFilename(title);
  const pipedInstances = [
    'https://pipedapi.ducks.party',
    'https://api.piped.private.coffee',
  ];

  for (const instance of pipedInstances) {
    try {
      const res = await fetch(`${instance}/streams/${videoId}`, {
        headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const data: any = await res.json();
        const candidate = isAudio
          ? (data?.audioStreams || []).find((s: any) => s.url && s.url.startsWith('http'))
          : (data?.videoStreams || []).find((s: any) => !s.videoOnly && s.format !== 'HLS' && s.url && s.url.startsWith('http') && String(s.quality || '').includes(format))
            || (data?.videoStreams || []).find((s: any) => !s.videoOnly && s.format !== 'HLS' && s.url && s.url.startsWith('http'));

        if (candidate?.url) {
          const mediaRes = await fetch(candidate.url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            signal: AbortSignal.timeout(15000),
          });

          if (mediaRes.ok && mediaRes.status >= 200 && mediaRes.status < 300) {
            const actualExt = isAudio ? 'm4a' : ext;
            const fileName = `${safeTitle}.${actualExt}`;
            const safeAscii = fileName.replace(/[^\x20-\x7E]/g, '_') || `download.${actualExt}`;
            const headers = new Headers(mediaRes.headers);
            headers.set('Access-Control-Allow-Origin', '*');
            headers.set('Access-Control-Expose-Headers', 'Content-Length, Content-Disposition, Content-Type');
            headers.set('Content-Disposition', `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`);
            headers.set('Content-Type', isAudio ? 'audio/mp4' : 'video/mp4');
            return new Response(mediaRes.body, {
              status: 200,
              headers,
            });
          }
        }
      }
    } catch {}
  }

  return new Response('تعذر بدء التحميل المباشر لهذا الفيديو حالياً.', { status: 502 });
}
