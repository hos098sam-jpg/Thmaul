// API Configuration - Always use same-origin /api endpoints
// Works seamlessly on Node/Express, Cloudflare Pages Functions (/functions/api/*), and Vercel
export function getApiBaseUrl(): string {
  return '';
}
