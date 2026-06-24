const db = require('../config/db');
const { calculateEMI } = require('../helpers/emiCalculator');

// POST /customers/:id/offers
async function createOffer(req, res, next) {
  try {
    const { id } = req.params;
    const { lender, amount, interest_rate, tenure_months, min_score_required } = req.body;

    if (!lender || !amount || !interest_rate || !tenure_months) {
      return res.status(400).json({ error: 'lender, amount, interest_rate and tenure_months are required', code: 'MISSING_FIELDS' });
    }

    const [customers] = await db.execute('SELECT id FROM customers WHERE id = ?', [id]);
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }

    const [result] = await db.execute(
      `INSERT INTO offers (customer_id, lender, amount, interest_rate, tenure_months, min_score_required)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, lender, amount, interest_rate, tenure_months, min_score_required || 650]
    );

    return res.status(201).json({
      id:     result.insertId,
      lender,
      amount,
      status: 'pending',
    });
  } catch (err) {
    next(err);
  }
}

// GET /customers/:id/offers  (supports ?locked=true|false)
async function listOffers(req, res, next) {
  try {
    const { id }     = req.params;
    const { locked } = req.query;

    const [customers] = await db.execute(
      'SELECT id, cibil_score FROM customers WHERE id = ?', [id]
    );
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found', code: 'CUSTOMER_NOT_FOUND' });
    }
    const customerScore = customers[0].cibil_score || 0;

    const [offers] = await db.execute(
      'SELECT * FROM offers WHERE customer_id = ?', [id]
    );

    let result = offers.map(offer => {
      const isLocked  = customerScore < offer.min_score_required;
      const scoreGap  = isLocked ? offer.min_score_required - customerScore : 0;
      return { ...offer, locked: isLocked, score_gap: scoreGap };
    });

    // Filter by ?locked= query param
    if (locked === 'true')  result = result.filter(o => o.locked);
    if (locked === 'false') result = result.filter(o => !o.locked);

    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

// PATCH /offers/:id/status
async function updateOfferStatus(req, res, next) {
  try {
    const { id }     = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'status is required', code: 'MISSING_FIELDS' });
    }

    // Fetch offer + customer score
    const [rows] = await db.execute(
      `SELECT o.*, c.cibil_score
       FROM offers o
       JOIN customers c ON o.customer_id = c.id
       WHERE o.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Offer not found', code: 'OFFER_NOT_FOUND' });
    }
    const offer         = rows[0];
    const customerScore = offer.cibil_score || 0;

    // Validate state machine: pending → active → disbursed only
    const validTransitions = { pending: 'active', active: 'disbursed' };
    if (validTransitions[offer.status] !== status) {
      return res.status(422).json({
        error: `Invalid transition: ${offer.status} → ${status}. Allowed: pending→active→disbursed`,
        code:  'INVALID_TRANSITION',
      });
    }

    // Enforce score gate when moving to active
    if (status === 'active' && customerScore < offer.min_score_required) {
      return res.status(422).json({
        error: `Offer is locked. Customer score ${customerScore} is below required ${offer.min_score_required}.`,
        code:  'OFFER_LOCKED',
      });
    }

    await db.execute('UPDATE offers SET status = ? WHERE id = ?', [status, id]);

    const [updated] = await db.execute('SELECT * FROM offers WHERE id = ?', [id]);
    return res.status(200).json(updated[0]);
  } catch (err) {
    next(err);
  }
}

// GET /offers/:id/emi  (pure calculation, no DB write)
async function getEMI(req, res, next) {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      'SELECT id, amount, interest_rate, tenure_months FROM offers WHERE id = ?', [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Offer not found', code: 'OFFER_NOT_FOUND' });
    }
    const offer      = rows[0];
    const monthlyEMI = calculateEMI(
      parseFloat(offer.amount),
      parseFloat(offer.interest_rate),
      offer.tenure_months
    );

    return res.status(200).json({
      offer_id:       offer.id,
      principal:      parseFloat(offer.amount),
      interest_rate:  parseFloat(offer.interest_rate),
      tenure_months:  offer.tenure_months,
      monthly_emi:    monthlyEMI,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createOffer, listOffers, updateOfferStatus, getEMI };
