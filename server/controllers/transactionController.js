export function transactionController(store) {
  async function save(req, res, id) {
    const { fundId } = req.transaction;
    if (fundId && !await store.ownsFund(req.userId, fundId)) {
      return res.status(404).json({ error: 'Fund not found.' });
    }
    const item = await store.save(req.userId, id, req.transaction);
    if (!item) return res.status(404).json({ error: 'Transaction not found.' });
    res.status(id ? 200 : 201).json(item);
  }

  return {
    async list(req, res) {
      res.json({ mode: store.mode, entries: await store.list(req.userId) });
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
