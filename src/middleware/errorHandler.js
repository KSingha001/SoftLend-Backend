// Central error handler — always returns { error, code }
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code   = err.code   || 'INTERNAL_ERROR';
  res.status(status).json({ error: err.message || 'Something went wrong', code });
}

module.exports = errorHandler;
