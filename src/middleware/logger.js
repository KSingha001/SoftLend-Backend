// Bonus: logs [timestamp] METHOD /path STATUS Xms
function logger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms        = Date.now() - start;
    const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    console.log(`[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });
  next();
}

module.exports = logger;
