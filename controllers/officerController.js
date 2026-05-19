const pool = require('../config/db');

exports.getPendingClaims = async (req, res) => {
    try {
        const status = req.query.status || 'Pending';
        const [claims] = await pool.execute("SELECT * FROM vw_active_claims WHERE status = ? ORDER BY submission_date ASC", [status]);
        res.json(claims);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching pending claims' });
    }
};

exports.getClaimDetails = async (req, res) => {
    try {
        const claimId = req.params.id;
        const [claims] = await pool.execute("SELECT * FROM vw_active_claims WHERE claim_id = ?", [claimId]);
        if (claims.length === 0) {
            return res.status(404).json({ message: 'Claim not found' });
        }
        res.json(claims[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching claim details' });
    }
};

exports.reviewClaim = async (req, res) => {
    try {
        const claimId = req.params.id;
        const { decision, approved_amount, rejection_reason } = req.body;
        const reviewerId = req.user.user_id;

        if (!decision || (decision === 'Approved' && approved_amount == null) || (decision === 'Rejected' && !rejection_reason)) {
            return res.status(400).json({ message: 'Missing required review fields' });
        }

        await pool.execute(
            'CALL ReviewClaim(?, ?, ?, ?, ?)',
            [claimId, decision, approved_amount || 0, reviewerId, rejection_reason || '']
        );

        res.json({ message: 'Claim review submitted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error reviewing claim' });
    }
};

exports.reimburseClaim = async (req, res) => {
    try {
        const claimId = req.params.id;
        const { amount, method, reference_number } = req.body;

        if (!amount || !method) {
            return res.status(400).json({ message: 'Amount and payment method are required' });
        }

        // We assume ProcessReimbursement exists or we do it manually. 
        // The guide says: (optional) ProcessReimbursement. Let's do it manually just in case it's not present.
        const [result] = await pool.execute(
            'INSERT INTO Reimbursements (claim_id, amount_paid, payment_method, reference_number) VALUES (?, ?, ?, ?)',
            [claimId, amount, method, reference_number || null]
        );

        res.json({ message: 'Reimbursement processed successfully', reimbursementId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error processing reimbursement' });
    }
};

exports.getFraudFlags = async (req, res) => {
    try {
        const resolved = req.query.resolved !== undefined ? req.query.resolved : 0;
        const [flags] = await pool.execute("SELECT * FROM vw_fraud_monitor WHERE resolved = ?", [resolved]);
        res.json(flags);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching fraud flags' });
    }
};

exports.createFraudFlag = async (req, res) => {
    try {
        const { claim_id, reason, severity } = req.body;
        const flaggerId = req.user.user_id;

        if (!claim_id || !reason || !severity) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const [result] = await pool.execute(
            'INSERT INTO FraudFlags (claim_id, flagged_by, reason, severity, resolved) VALUES (?, ?, ?, ?, 0)',
            [claim_id, flaggerId, reason, severity]
        );

        res.status(201).json({ message: 'Fraud flag created', flagId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating fraud flag' });
    }
};

exports.resolveFraudFlag = async (req, res) => {
    try {
        const flagId = req.params.id;
        await pool.execute('UPDATE FraudFlags SET resolved = 1 WHERE flag_id = ?', [flagId]);
        res.json({ message: 'Fraud flag resolved successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error resolving fraud flag' });
    }
};
