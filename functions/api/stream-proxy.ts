// Cloudflare Pages Function for Stream Proxy with Attachment Headers
function sanitizeFilename(name: string): string {
  return name.replace(/[^\w\s\u0600-\u06FF\-_.]/gi, '').trim().substring(0, 100) || 'video';
}

export async function onRequest(context: { request: Request }) {
  const url = new URL(context.request.url);
  const targetUrl = url.searchParams.get('url');
  const title = url.searchParams.get('title') || 'video';
  const ext = url.searchParams.get('ext') || 'mp4';

  if (!targetUrl) {
    return new Response('رابط الوسائط غير موجود', { status: 400 });
  }

  try {
    const reqHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    };
    const range = context.request.headers.get('Range');
    if (range && !targetUrl.includes('piped.private.coffee') && !targetUrl.includes('savenow.to') && !targetUrl.includes('lbserver.xyz')) {
      reqHeaders['Range'] = range;
    }

    const upstreamRes = await fetch(targetUrl, {
      headers: reqHeaders,
      redirect: 'follow',
    });

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      return new Response('تعذر جلب دفق الوسائط من الخادم الأصلي', { status: 502 });
    }

    const safeTitle = sanitizeFilename(title);
    const filename = `${safeTitle}.${ext}`;
    const safeAscii = filename.replace(/[^\x20-\x7E]/g, '_') || `download.${ext}`;

    const newHeaders = new Headers(upstreamRes.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.set('Access-Control-Expose-Headers', 'Content-Length, Content-Disposition, Content-Type');
    newHeaders.set('Content-Disposition', `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
    if (!newHeaders.get('Content-Type')) {
      newHeaders.set('Content-Type', ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : 'video/mp4');
    }

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      headers: newHeaders,
    });
  } catch (err: any) {
    return new Response(`فشل تدفق الوسائط: ${err?.message || 'خطأ'}`, { status: 500 });
  }
}
