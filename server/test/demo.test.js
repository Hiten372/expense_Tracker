import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRequest, sampleLedger } from '../../client/src/services/demo.js';
import { loadInsights } from '../../client/src/services/insights.js';

test('demo data resets and stays within the selected day across year boundaries', () => {
  const date = '2026-01-01';
  const { entries, funds } = sampleLedger(date);
  assert.equal(new Set(entries.map((row) => row.id)).size, entries.length);
  assert.ok(entries.every((row) => row.date <= date && Number.isSafeInteger(row.cents)));
  assert.ok(entries.some((row) => row.date === date));
  assert.ok(funds.every((fund) => entries.some((row) => row.fundId === fund.id)));
  entries.length = 0;
  assert.ok(sampleLedger(date).entries.length > 0);
});

test('guest writes and monthly insights never call the account API', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected network request'); });
  const { entries } = sampleLedger('2025-12-19');
  const item = await demoRequest('/transactions', { method: 'POST', body: JSON.stringify(entries[0]) });
  assert.notEqual(item.id, entries[0].id);
  const path = '/transactions/' + item.id;
  const edit = await demoRequest(path, { method: 'PUT', body: JSON.stringify({ ...item, cents: 125 }) });
  assert.equal(edit.id, item.id);
  assert.equal(edit.cents, 125);
  assert.equal(await demoRequest(path, { method: 'DELETE' }), null);
  await assert.rejects(demoRequest('/transactions', { method: 'POST', body: '{}' }));
  await assert.rejects(demoRequest('/auth/me'));
  const { insights } = await loadInsights('2025-12', entries, new AbortController().signal, true);
  assert.ok(insights.length > 0);
  assert.equal(fetch.mock.calls.length, 0);
});
