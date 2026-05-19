const express = require('express');
const router = express.Router();
const officerController = require('../controllers/officerController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);
// We allow insurance_officer to access these. Admins can probably too, but keeping it strict to the guide.
router.use(requireRole('insurance_officer'));

// Claims
router.get('/claims', officerController.getPendingClaims);
router.get('/claims/:id', officerController.getClaimDetails);
router.post('/claims/:id/review', officerController.reviewClaim);
router.post('/claims/:id/reimburse', officerController.reimburseClaim);

// Fraud Flags
router.get('/fraud-flags', officerController.getFraudFlags);
router.post('/fraud-flags', officerController.createFraudFlag);
router.patch('/fraud-flags/:id/resolve', officerController.resolveFraudFlag);

module.exports = router;
