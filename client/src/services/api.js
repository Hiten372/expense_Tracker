export async function api(path = '', options) {
  const response = await fetch('/api' + path, options);
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('ledger:session-expired'));
    }
    const error = new Error(payload.error || 'The request failed.');
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const demoMode = process.env.NEXT_PUBLIC_LEDGER_DEMO === '1';
