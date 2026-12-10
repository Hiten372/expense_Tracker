export function fundController(store) {
  return {
    async list(req, res) {
      res.json({ funds: await store.listFunds(req.userId) });
    },
    async create(req, res) {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length > 60) return res.status(400).json({ error: 'Enter a fund name up to 60 characters.' });
      try {
        res.status(201).json(await store.createFund(req.userId, name));
      } catch (error) {
        if (error.code === 11000) return res.status(409).json({ error: 'A fund with this name already exists.' });
        throw error;
      }
    },
  };
}
