const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/offers');

router.patch('/:id/status', ctrl.updateOfferStatus);
router.get('/:id/emi',      ctrl.getEMI);

module.exports = router;
