const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/customers');
const gapCtrl  = require('../controllers/creditGaps');
const offerCtrl = require('../controllers/offers');

router.post('/',                               ctrl.createCustomer);
router.post('/:id/credit-score',               ctrl.updateCreditScore);
router.post('/:id/credit-gaps',                gapCtrl.addCreditGap);
router.get('/:id/credit-profile',              ctrl.getCreditProfile);
router.get('/:id/improvement-summary',         ctrl.getImprovementSummary); // bonus
router.post('/:id/offers',                     offerCtrl.createOffer);
router.get('/:id/offers',                      offerCtrl.listOffers);

module.exports = router;
