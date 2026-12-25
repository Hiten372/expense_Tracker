export function errorHandler(error, _req, res, _next) {
  if (!error.status) console.error('Request failed', Number.isInteger(error.code) ? error.code : 'internal');
  res
    .status(error.status || 500)
    .json({
      error:
        error.status === 413
          ? "The request is too large."
          : "The request could not be completed.",
    });
}
