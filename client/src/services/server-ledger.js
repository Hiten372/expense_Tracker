import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { demoMode } from './api.js';

const apiOrigin = process.env.LEDGER_API_ORIGIN || 'http://127.0.0.1:3001';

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
  if (!demoMode && !jar.has('ledger_session')) return null;

  const cookie = jar.toString();
  const response = await request('/auth/me', cookie);
  if (response.status === 401 && !demoMode) return null;
  if (!response.ok) throw new Error('Ledger could not check your session.');

  const { user } = await response.json();
  return { user, cookie };
});

export async function requireSession(path, searchParams) {
  const session = await getSession();
  if (session) return;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  }
  const query = params.toString();
  redirect('/login?' + new URLSearchParams({ next: path + (query ? '?' + query : '') }));
}

export async function getLedger(cookie) {
  const [transactions, accounts] = await Promise.all([
    request('/transactions', cookie),
    request('/funds', cookie),
  ]);
  if (transactions.status === 401 || accounts.status === 401) return null;
  if (!transactions.ok || !accounts.ok) throw new Error('Ledger could not load your data.');

  const [{ entries }, { funds }] = await Promise.all([transactions.json(), accounts.json()]);
  return { entries, funds };
}
