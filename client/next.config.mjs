import { fileURLToPath } from 'node:url';

const apiOrigin = process.env.LEDGER_API_ORIGIN || 'http://127.0.0.1:3001';

export default {
  poweredByHeader: false,
  turbopack: { root: fileURLToPath(new URL('../', import.meta.url)) },
  async rewrites() {
    return [{ source: '/api/:path*', destination: new URL('/api/:path*', apiOrigin).href }];
  },
};
