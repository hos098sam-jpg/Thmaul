// Cloudflare Pages Function for resolving direct stream & download links
const SAVENOW_API_KEY = 'dfcb6d76f2f6a9894gjkege8a4ab232222';

async function getSaveNowPowToken(origin: string): Promise<string | null> {
  try {
    const cr = await fetch(`${origin}/api/pow/challenge`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!cr.ok) return null;
    const ch: any = await cr.json();
    const difficulty = Math.min(Number(ch.difficulty || 3), 4);
    const prefix = '0'.repeat(difficulty);
    const encoder = new TextEncoder();

    // Keep CPU time bounded for Cloudflare Workers
    const maxNonces = difficulty <= 3 ? 12000 : 25000;
    let foundNonce = -1;
    const start = Date.now();

    for (let nonce = 0; nonce < maxNonces; nonce++) {
      const buf = await crypto.subtle.digest('SHA-256', encoder.encode(`${ch.salt}:${nonce}`));
      const bytes = new Uint8Array(buf);
      let hex = '';
      for (let i = 0; i < 4; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      if (hex.startsWith(prefix)) {
        foundNonce = nonce;
        break;
      }
      if ((nonce & 255) === 0 && Date.now() - start > 150) {
        return null;
      }
    }

    if (foundNonce < 0) return null;

    const vr = await fetch(`${origin}/api/pow/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        salt: ch.salt,
        difficulty: ch.difficulty,
        expires_at: ch.expires_at,
        signature: ch.signature,
        nonce: String(foundNonce),
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!vr.ok) return null;
    const vd: any = await vr.json();
    return vd?.token || null;
  } catch {
    return null;
  }
}

async function resolveViaSaveNow(videoId: string, formatCode: string): Promise<string | null> {
  for (const domain of ['https://p.savenow.to', 'https://p.lbserver.xyz']) {
    try {
      const powToken = await getSaveNowPowToken(domain);
      const headers: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://en.loader.to/',
      };
      if (powToken) {
        headers['Authorization'] = `Bearer ${powToken}`;
      }

      const apiUrl = `${domain}/api/v2/download?format=${encodeURIComponent(formatCode)}&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&apikey=${SAVENOW_API_KEY}`;
      const initRes = await fetch(apiUrl, { headers, signal: AbortSignal.timeout(3500) });
      if (!initRes.ok) continue;

      const initData: any = await initRes.json();
      const progressUrl = initData.progress_url || (initData.id ? `${domain}/api/progress?id=${initData.id}` : null);
      if (!progressUrl) continue;

      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 850));
        const checkRes = await fetch(progressUrl, { headers, signal: AbortSignal.timeout(3000) });
        if (checkRes.ok) {
          const checkData: any = await checkRes.json();
          if (checkData.download_url && typeof checkData.download_url === 'string' && checkData.download_url.startsWith('http')) {
            return checkData.download_url;
          }
          if (checkData.success === -1) break;
        }
      }
    } catch {}
  }
  return null;
}

export async function onRequest(context: { request: Request }) {
  const url = new URL(context.request.url);
  const videoId = url.searchParams.get('videoId');
  const format = url.searchParams.get('format') || '720';
  const title = url.searchParams.get('title') || 'video';
  const ext = url.searchParams.get('ext') || (format.toLowerCase().includes('mp3') ? 'mp3' : 'mp4');

  if (!videoId) {
    return new Response(JSON.stringify({ error: 'معرف الفيديو مطلوب' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const formatCode = format.toLowerCase().includes('mp3') || ext === 'mp3'
    ? 'mp3'
    : (format.includes('1080') ? '1080' : (format.includes('480') ? '480' : (format.includes('360') ? '360' : '720')));

  const isAudio = formatCode === 'mp3';

  // 1. Try SaveNow (returns direct CDN attachment URL with MP3 conversion & high qualities)
  const saveNowUrl = await resolveViaSaveNow(videoId, formatCode);
  if (saveNowUrl) {
    const proxyDownloadUrl = `/api/stream-proxy?url=${encodeURIComponent(saveNowUrl)}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`;
    return new Response(JSON.stringify({
      success: true,
      directUrl: proxyDownloadUrl,
      downloadUrl: proxyDownloadUrl,
      rawUrl: saveNowUrl,
    }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
    });
  }

  // 2. Fallback to Piped instances
  let rawStreamUrl: string | null = null;
  const pipedInstances = ['https://pipedapi.ducks.party', 'https://api.piped.private.coffee'];
  for (const instance of pipedInstances) {
    try {
      const res = await fetch(`${instance}/streams/${videoId}`, {
        headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data: any = await res.json();
        if (isAudio) {
          const audioStreams = (data?.audioStreams || []).filter((s: any) => s.url && s.url.startsWith('http'));
          const candidate = audioStreams[0];
          if (candidate?.url) {
            rawStreamUrl = candidate.url;
            break;
          }
        } else {
          const videoStreams = (data?.videoStreams || []).filter(
            (s: any) => !s.videoOnly && s.format !== 'HLS' && s.url && s.url.startsWith('http')
          );
          const matched = videoStreams.find((s: any) => String(s.quality || '').includes(formatCode)) || videoStreams[0];
          if (matched?.url) {
            rawStreamUrl = matched.url;
            break;
          }
        }
      }
    } catch {}
  }

  if (rawStreamUrl) {
    const proxyDownloadUrl = `/api/stream-proxy?url=${encodeURIComponent(rawStreamUrl)}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(isAudio ? 'm4a' : ext)}`;
    return new Response(JSON.stringify({
      success: true,
      directUrl: proxyDownloadUrl,
      downloadUrl: proxyDownloadUrl,
      rawUrl: rawStreamUrl,
    }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
    });
  }

  const fallbackDownloadUrl = `/api/download-direct?videoId=${encodeURIComponent(videoId)}&format=${encodeURIComponent(formatCode)}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`;
  return new Response(JSON.stringify({
    success: true,
    directUrl: fallbackDownloadUrl,
    downloadUrl: fallbackDownloadUrl,
  }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
  });
}
