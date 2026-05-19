const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);
router.use(requireRole('hospital_staff'));

router.get('/admissions', staffController.getAdmissions);
router.post('/admissions', staffController.createAdmission);
router.post('/bills', staffController.createBill);

module.exports = router;
