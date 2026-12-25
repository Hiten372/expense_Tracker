const enabled = process.env.LEDGER_TIMINGS === '1';

function report(operation, start, status) {
  console.info(JSON.stringify({
    operation, ms: Number((performance.now() - start).toFixed(2)), status,
    uptimeSeconds: Math.floor(process.uptime()),
  }));
}

export async function timed(operation, run) {
  if (!enabled) return run();
  const start = performance.now();
  try {
    const result = await run();
    report(operation, start, 'ok');
    return result;
  } catch (error) {
    report(operation, start, 'error');
    throw error;
  }
}

export function timeRequest(req, res, next) {
  if (enabled) {
    const start = performance.now();
    const route = req.path.split('/').slice(1, 3);
    const operation = ['auth/register', 'auth/login', 'auth/me', 'dashboard', 'transactions', 'funds'].includes(route.join('/'))
      ? route.join('/') : 'other';
    res.once('finish', () => report(req.method + ' ' + operation, start, res.statusCode));
  }
  next();
}
