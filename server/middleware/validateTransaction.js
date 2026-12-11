export function parseTransaction(body) {
  const { date, type, category, description, cents, fundId } = body ?? {};
  if (typeof date !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(date)) return null;
  const parsed = new Date(date);
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date) return null;
  if (!['income', 'expense', 'transfer'].includes(type) || typeof category !== 'string' ||
      !category.trim() || category.length > 80 || typeof description !== 'string' || description.length > 150 ||
      !Number.isSafeInteger(cents) || cents === 0 || Math.abs(cents) > 100000000000) return null;
  if (fundId !== undefined && fundId !== null && (typeof fundId !== 'string' || fundId.length > 80)) return null;
  return {
    date, type, cents, category: category.trim(), description: description.trim() || category.trim(),
    fundId: fundId || null,
  };
}
export function validateTransaction(req, res, next) {
  const values = parseTransaction(req.body);
  if (!values) return res.status(400).json({ error: 'Check the date, category and amount.' });
  req.transaction = values;
  next();
}
