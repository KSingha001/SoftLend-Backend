require('dotenv').config();

const express      = require('express');
const logger       = require('./src/middleware/logger');
const errorHandler = require('./src/middleware/errorHandler');

const customerRoutes  = require('./src/routes/customers');
const creditGapRoutes = require('./src/routes/creditGaps');
const offerRoutes     = require('./src/routes/offers');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(logger);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/customers',   customerRoutes);
app.use('/credit-gaps', creditGapRoutes);
app.use('/offers',      offerRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ── 404 catch-all ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Softlend API running on http://localhost:${PORT}`);
});
