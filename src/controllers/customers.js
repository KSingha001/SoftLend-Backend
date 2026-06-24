const db = require('../config/db');
const { validatePAN, validateMobile } = require('../helpers/validators');

// POST /customers
async function createCustomer(req, res, next) {
  try {
    const { name, mobile, pan } = req.body;

    if (!name || !mobile || !pan) {
      return res.status(400).json({ error: 'name, mobile and pan are required', code: 'MISSING_FIELDS' });
    }
    if (!validateMobile(mobile)) {
      return res.status(400).json({ error: 'Mobile must be exactly 10 digits', code: 'INVALID_MOBILE' });
    }
    if (!validatePAN(pan)) {
      return res.status(400).json({ error: 'PAN must match format AAAAA9999A', code: 'INVALID_PAN' });
    }

    const [result] = await db.execute(
      'INSERT INTO customers (name, mobile, pan) VALUES (?, ?, ?)',
      [name, mobile, pan]
    );

    return res.status(201).json({ id: result.insertId, name, mobile });
  } catch (err) {
    // MySQL duplicate entry error code
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A customer with this mobile already exists', code: 'MOBILE_CONFLICT' });
    }
    next(err);
  }
}

// POST /customers/:id/credit-score
async function updateCreditScore(req, res, next) {
  try {
    const { id }          = req.params;
    const { cibil_score } = req.body;

    if (cibil_score === undefined || typeof cibil_score !== 'number') {
      return res.status(400).json({ error: 'cibil_score (number) is required', code: 'MISSING_FIELDS' });
    }
    if (cibil_score < 300 || cibil_score > 900) {
      return res.status(400).json({ error: 'cibil_score must be between 300 and 900', code: 'INVALID_SCORE' });
    }

    const [rows] = await db.execute('SELECT id FROM customers WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }

    await db.execute(
      'UPDATE customers SET cibil_score = ?, score_fetched_at = NOW() WHERE id = ?',
      [cibil_score, id]
    );

    const [updated] = await db.execute(
      'SELECT id, name, cibil_score, score_fetched_at FROM customers WHERE id = ?',
      [id]
    );
    return res.status(200).json(updated[0]);
  } catch (err) {
    next(err);
  }
}

// GET /customers/:id/credit-profile
async function getCreditProfile(req, res, next) {
  try {
    const { id } = req.params;

    const [customers] = await db.execute(
      'SELECT id, name, cibil_score, score_fetched_at FROM customers WHERE id = ?',
      [id]
    );
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }
    const customer = customers[0];

    const [gaps] = await db.execute(
      `SELECT id, factor, impact, estimated_score_gain, action_description, status, resolved_at
       FROM credit_gaps WHERE customer_id = ? ORDER BY created_at ASC`,
      [id]
    );

    const openGaps     = gaps.filter(g => g.status === 'open');
    const resolvedGaps = gaps.filter(g => g.status === 'resolved');
    const potentialScore = (customer.cibil_score || 0) +
      openGaps.reduce((sum, g) => sum + g.estimated_score_gain, 0);

    return res.status(200).json({
      customer_id:     customer.id,
      name:            customer.name,
      cibil_score:     customer.cibil_score,
      score_fetched_at: customer.score_fetched_at,
      potential_score: potentialScore,
      gaps,
      open_gaps:       openGaps.length,
      resolved_gaps:   resolvedGaps.length,
    });
  } catch (err) {
    next(err);
  }
}

// Bonus: GET /customers/:id/improvement-summary
async function getImprovementSummary(req, res, next) {
  try {
    const { id } = req.params;

    const [customers] = await db.execute(
      'SELECT id, cibil_score FROM customers WHERE id = ?', [id]
    );
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }

    const [gaps] = await db.execute(
      'SELECT status, estimated_score_gain FROM credit_gaps WHERE customer_id = ?', [id]
    );

    const resolved       = gaps.filter(g => g.status === 'resolved');
    const open           = gaps.filter(g => g.status === 'open');
    const scoreRecovered = resolved.reduce((s, g) => s + g.estimated_score_gain, 0);
    const remainingGain  = open.reduce((s, g)     => s + g.estimated_score_gain, 0);

    return res.status(200).json({
      customer_id:       customers[0].id,
      gaps_resolved:     resolved.length,
      score_recovered:   scoreRecovered,
      remaining_potential_gain: remainingGain,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createCustomer, updateCreditScore, getCreditProfile, getImprovementSummary };
