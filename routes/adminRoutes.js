const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Apply auth and role middleware to all admin routes
router.use(authenticateToken);
router.use(requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/users', adminController.getUsers);
router.post('/users', adminController.createUser);

router.get('/companies', adminController.getCompanies);
router.get('/hospitals', adminController.getHospitals);
router.get('/patients', adminController.getPatients);

router.get('/claims', adminController.getAllClaims);
router.post('/claims/:id/review', adminController.reviewClaim);
router.get('/recent-activity', adminController.getRecentActivity);

// /api/reports/... is mapped here in server.js but we should map it properly.
// In server.js we did: app.use('/api/admin', adminRoutes); app.use('/api/reports', adminRoutes);
// So these will handle both /api/admin/reports/... and /api/reports/...
router.get('/claims-by-insurer', adminController.getClaimsByInsurer);
router.get('/policy-utilization', adminController.getPolicyUtilization);

module.exports = router;
