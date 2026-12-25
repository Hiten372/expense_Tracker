import { cache } from 'react';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import { demoMode } from './api.js';

const apiOrigin = process.env.LEDGER_API_ORIGIN || 'http://127.0.0.1:3001';

let lastWarmup = 0;

function warmApi() {
  // Overlap a sleeping API's startup with entering credentials. The initial
  // dashboard redirect and the sign-in page can both reach this code.
  if (Date.now() - lastWarmup < 60_000) return;
  lastWarmup = Date.now();
  after(async () => {
    try {
      const response = await fetch(new URL('/', apiOrigin), {
        method: 'HEAD', cache: 'no-store', redirect: 'manual',
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) lastWarmup = 0;
    } catch {
      // A failed warmup must never prevent a real login attempt.
      lastWarmup = 0;
    }
  });
}

async function request(path, cookie) {
  return fetch(new URL('/api' + path, apiOrigin), {
    headers: { cookie },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });
}

export const getSession = cache(async () => {
  const jar = await cookies();
  if (!demoMode && !jar.has('ledger_session')) {
    warmApi();
    return null;
  }

  const cookie = jar.toString();
  const response = await request('/auth/me', cookie);
  if (response.status === 401 && !demoMode) return null;
  if (!response.ok) throw new Error('Ledger could not check your session.');

  const { user } = await response.json();
  return { user, cookie };
});

export async function loadDashboard() {
  const jar = await cookies();
  if (!demoMode && !jar.has('ledger_session')) {
    warmApi();
    return null;
  }

  const response = await request('/dashboard', jar.toString());
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Ledger could not load your data.');
  return response.json();
}
