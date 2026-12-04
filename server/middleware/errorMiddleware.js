export function notFound(req, res) { res.status(404).json({ error: 'Route not found.' }); }
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  if (status >= 500) console.error(err.message);
  res.status(status).json({ error: status >= 500 ? 'Internal server error.' : err.message });
}
