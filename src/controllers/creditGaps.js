const db = require('../config/db');

const VALID_IMPACTS = ['high', 'medium', 'low'];

// POST /customers/:id/credit-gaps
async function addCreditGap(req, res, next) {
  try {
    const { id } = req.params;
    const { factor, current_value, ideal_value, impact, estimated_score_gain, action_description } = req.body;

    // Validate required fields
    if (!factor || !current_value || !ideal_value || !impact || estimated_score_gain === undefined || !action_description) {
      return res.status(400).json({ error: 'All fields are required', code: 'MISSING_FIELDS' });
    }
    if (!VALID_IMPACTS.includes(impact)) {
      return res.status(400).json({ error: 'impact must be high, medium, or low', code: 'INVALID_IMPACT' });
    }
    if (typeof estimated_score_gain !== 'number' || estimated_score_gain <= 0) {
      return res.status(400).json({ error: 'estimated_score_gain must be a positive number', code: 'INVALID_SCORE_GAIN' });
    }

    const [customers] = await db.execute('SELECT id FROM customers WHERE id = ?', [id]);
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }

    const [result] = await db.execute(
      `INSERT INTO credit_gaps
        (customer_id, factor, current_value, ideal_value, impact, estimated_score_gain, action_description)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, factor, current_value, ideal_value, impact, estimated_score_gain, action_description]
    );

    return res.status(201).json({ id: result.insertId, factor, status: 'open' });
  } catch (err) {
    next(err);
  }
}

// PATCH /credit-gaps/:id/resolve
async function resolveGap(req, res, next) {
  try {
    const { id } = req.params;

    const [gaps] = await db.execute('SELECT id, status FROM credit_gaps WHERE id = ?', [id]);
    if (gaps.length === 0) {
      return res.status(404).json({ error: 'Credit gap not found', code: 'GAP_NOT_FOUND' });
    }
    if (gaps[0].status === 'resolved') {
      return res.status(422).json({ error: 'Gap is already resolved', code: 'ALREADY_RESOLVED' });
    }

    await db.execute(
      'UPDATE credit_gaps SET status = "resolved", resolved_at = NOW() WHERE id = ?',
      [id]
    );

    const [updated] = await db.execute(
      'SELECT id, factor, status, resolved_at FROM credit_gaps WHERE id = ?',
      [id]
    );
    return res.status(200).json(updated[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { addCreditGap, resolveGap };
