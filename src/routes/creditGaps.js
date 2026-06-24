const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/creditGaps');

router.patch('/:id/resolve', ctrl.resolveGap);

module.exports = router;
