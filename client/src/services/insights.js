import { api } from './api.js';

export async function loadInsights(period, entries, signal, guest = false) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const monthly = period.length === 7;
  if (monthly && !guest) {
    try {
      const data = await api('/insights?' + new URLSearchParams({ month: period, timeZone }), { signal, cache: 'no-store' });
      if (!Array.isArray(data?.insights)) throw new Error('Invalid insights response');
      return data;
    } catch (error) {
      if (error.status !== 404 || signal.aborted) throw error;
    }
  }
  const { calculateInsights, periodFor } = await import('../../../server/services/insights.js');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date());
  if (monthly) return { insights: calculateInsights(entries, periodFor(period, today)) };

  // Longer ranges use the journal already loaded by the Analytics page.
  const rows = entries.filter((r) => !r.fundId && r.type !== 'transfer' && r.date <= today &&
    (period === 'all' || r.date.startsWith(period)));
  if (!rows.length) return { insights: [] };
  const start = period === 'all' ? rows.reduce((first, r) => r.date < first ? r.date : first, today) : period + '-01-01';
  const end = period === 'all' || today.startsWith(period) ? today : period + '-12-31';
  return { insights: calculateInsights(rows, { start, end, today, history: start }) };
}
