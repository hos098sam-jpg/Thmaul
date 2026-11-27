// API Configuration for Hybrid Cloudflare Pages + Backend Server deployment
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined' && (window.location.hostname.includes('pages.dev') || window.location.hostname.includes('netlify.app'))) {
    return 'https://ais-pre-3shdpnkbumvwgb2e6bb5ff-514857695585.europe-west2.run.app';
  }
  return '';
}
