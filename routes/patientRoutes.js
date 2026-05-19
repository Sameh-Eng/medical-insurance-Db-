const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const { authenticateToken } = require('../middleware/auth');

// Any authenticated user might need to hit these if they are admins/officers looking at patient data
// But the controller checks if they are a patient, they can only view THEIR OWN data.
router.use(authenticateToken);

router.get('/:id/policies', patientController.getPolicies);
router.get('/:id/claims', patientController.getClaims);
router.get('/:id/admissions', patientController.getAdmissions);

// Note: In the guide /api/claims/submit is used. We can place it here temporarily and mount appropriately.
// Or we can create a dedicated routes/claimRoutes.js. Let's export it and we can mount it in server.js
// Wait, the guide says POST /api/claims/submit. I'll put it here and adjust server.js.
router.post('/claims/submit', patientController.submitClaim); 

module.exports = router;
