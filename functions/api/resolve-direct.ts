// Cloudflare Pages Function for resolving direct stream & download gateways
export async function onRequest(context: { request: Request }) {
  const url = new URL(context.request.url);
  const videoId = url.searchParams.get('videoId');
  const format = url.searchParams.get('format') || '720';
  const title = url.searchParams.get('title') || 'video';
  const ext = url.searchParams.get('ext') || 'mp4';

  if (!videoId) {
    return new Response(JSON.stringify({ error: 'معرف الفيديو مطلوب' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const downloadUrl = `/api/download-direct?videoId=${encodeURIComponent(videoId)}&format=${encodeURIComponent(format)}&title=${encodeURIComponent(title)}&ext=${encodeURIComponent(ext)}`;
  const playerUrl = `/?player=${encodeURIComponent(videoId)}&format=${encodeURIComponent(format)}&title=${encodeURIComponent(title)}`;
  const fallbackGateway = `https://en1.savefrom.net/1-youtube-video-downloader-719.html?url=https://www.youtube.com/watch?v=${videoId}`;
  const dirpyGateway = `https://dirpy.com/studio?url=https://www.youtube.com/watch?v=${videoId}`;

  // Try to find a direct stream URL if possible
  let rawStreamUrl: string | null = null;
  const pipedInstances = ['https://pipedapi.ducks.party', 'https://api.piped.private.coffee'];
  for (const instance of pipedInstances) {
    try {
      const res = await fetch(`${instance}/streams/${videoId}`, {
        headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(2000)
      });
      if (res.ok) {
        const data = await res.json();
        const streams = (ext === 'mp3' ? data?.audioStreams : data?.videoStreams) || [];
        const candidate = streams.find((s: any) => !s.videoOnly && s.url && s.url.startsWith('http')) || streams[0];
        if (candidate?.url) {
          rawStreamUrl = candidate.url;
          break;
        }
      }
    } catch {}
  }

  return new Response(JSON.stringify({
    success: true,
    directUrl: rawStreamUrl || downloadUrl,
    downloadUrl: downloadUrl,
    rawUrl: rawStreamUrl,
    playerUrl: playerUrl,
    fallbackGateway: fallbackGateway,
    dirpyGateway: dirpyGateway
  }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
  });
}
