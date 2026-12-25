function readCursor(value) {
  if (typeof value !== 'string' || !/^[\w-]{1,512}$/.test(value)) return null;
  try {
    const [date, id] = JSON.parse(Buffer.from(value, 'base64url').toString());
    if (typeof date === 'string' && /^20\d\d-\d\d-\d\d$/.test(date) &&
        typeof id === 'string' && id) return { date, id };
  } catch {
    // Invalid cursor.
  }
  return null;
}

﻿export function transactionController(store) {
  async function save(req, res, id) {
    const key = !id ? req.get('Idempotency-Key') : undefined;
    if (key !== undefined && !/^[a-f0-9-]{32,64}$/i.test(key)) {
      return res.status(400).json({ error: 'Invalid request key.' });
    }
    const { fundId } = req.transaction;
    if (fundId && !await store.ownsFund(req.userId, fundId)) {
      return res.status(404).json({ error: 'Fund not found.' });
    }
    const item = await store.save(req.userId, id, req.transaction, key);
    if (!item) return res.status(404).json({ error: 'Transaction not found.' });
    res.status(id ? 200 : 201).json(item);
  }

  return {
    async list(req, res) {
      const { limit = '30', cursor } = req.query;
      const position = cursor === undefined ? null : readCursor(cursor);
      if (typeof limit !== 'string' || !/^[1-9]\d?$|^100$/.test(limit) ||
          (cursor !== undefined && !position)) {
        return res.status(400).json({ error: 'Invalid page size or cursor.' });
      }
      res.json({ mode: store.mode, ...await store.page(req.userId, Number(limit), position) });
    },
    create(req, res) {
      return save(req, res, null);
    },
    update(req, res) {
      return save(req, res, req.params.id);
    },
    async remove(req, res) {
      if (await store.remove(req.userId, req.params.id)) return res.status(204).end();
      res.status(404).json({ error: 'Transaction not found.' });
    },
  };
}
