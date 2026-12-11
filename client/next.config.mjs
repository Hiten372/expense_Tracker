import { fileURLToPath } from 'node:url';

const configuredOrigin = process.env.LEDGER_API_ORIGIN?.trim();
const onVercel = process.env.VERCEL === '1';
const apiOrigin = URL.parse(configuredOrigin || (onVercel ? '' : 'http://127.0.0.1:3001'));
const allowsHttp = !onVercel && apiOrigin?.protocol === 'http:';

if (apiOrigin?.protocol !== 'https:' && !allowsHttp) {
  throw new Error('Set LEDGER_API_ORIGIN to the public HTTPS URL of the API on Vercel, or an HTTP(S) URL for local development.');
}

export default {
  poweredByHeader: false,
  turbopack: { root: fileURLToPath(new URL('../', import.meta.url)) },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin.origin}/api/:path*` }];
  },
};
