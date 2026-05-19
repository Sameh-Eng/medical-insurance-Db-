const pool = require('../config/db');
const bcrypt = require('bcrypt');

exports.getStats = async (req, res) => {
    try {
        const [policies] = await pool.execute("SELECT COUNT(*) as count FROM Policies WHERE status='Active'");
        const [claims] = await pool.execute("SELECT COUNT(*) as count FROM Claims WHERE status='Pending'");
        const [fraudFlags] = await pool.execute("SELECT COUNT(*) as count FROM FraudFlags WHERE resolved=0");
        const [reimbursements] = await pool.execute("SELECT SUM(amount_paid) as total FROM Reimbursements");

        res.json({
            activePolicies: policies[0].count,
            pendingClaims: claims[0].count,
            openFraudFlags: fraudFlags[0].count,
            totalReimbursed: reimbursements[0].total || 0
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching stats' });
    }
};

exports.getUsers = async (req, res) => {
    try {
        const [users] = await pool.execute(`
            SELECT u.user_id, u.username, u.email, r.role_name 
            FROM Users u 
            JOIN Roles r ON u.role_id = r.role_id
        `);
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching users' });
    }
};

exports.createUser = async (req, res) => {
    try {
        const { username, email, password, role_id } = req.body;
        
        if (!username || !email || !password || !role_id) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        
        const [result] = await pool.execute(
            'INSERT INTO Users (username, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
            [username, email, hashedPassword, role_id]
        );

        res.status(201).json({ message: 'User created successfully', userId: result.insertId });
    } catch (error) {
        console.error(error);
        // Handle duplicate entries (e.g. username or email)
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Username or email already exists' });
        }
        res.status(500).json({ message: 'Error creating user' });
    }
};

exports.getClaimsByInsurer = async (req, res) => {
    try {
        const [reports] = await pool.execute(`
            SELECT ic.company_name,
                   COUNT(cl.claim_id) AS total_claims,
                   SUM(cl.claim_amount) AS total_claimed,
                   AVG(cl.claim_amount) AS avg_claim
            FROM InsuranceCompanies ic
            JOIN Policies pol ON ic.company_id = pol.company_id
            JOIN Claims cl ON pol.policy_id = cl.policy_id
            GROUP BY ic.company_name
        `);
        res.json(reports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error generating report' });
    }
};

exports.getPolicyUtilization = async (req, res) => {
    try {
        const [utilization] = await pool.execute('SELECT * FROM vw_policy_utilization');
        res.json(utilization);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error generating report' });
    }
};

exports.getCompanies = async (req, res) => {
    try {
        const [companies] = await pool.execute('SELECT * FROM InsuranceCompanies');
        res.json(companies);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching companies' });
    }
};

exports.getHospitals = async (req, res) => {
    try {
        const [hospitals] = await pool.execute('SELECT * FROM Hospitals');
        res.json(hospitals);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching hospitals' });
    }
};

exports.getPatients = async (req, res) => {
    try {
        const [patients] = await pool.execute(`
            SELECT p.patient_id, p.national_id, u.username, u.email 
            FROM Patients p 
            JOIN Users u ON p.user_id = u.user_id
        `);
        res.json(patients);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching patients' });
    }
};

exports.getAllClaims = async (req, res) => {
    try {
        const statusFilter = req.query.status;
        let query = `
            SELECT c.claim_id, c.claim_number, c.claim_amount, c.submission_date, c.status,
                   pol.policy_number, pol.coverage_amount,
                   ic.company_name,
                   u.username AS patient_name, pt.national_id
            FROM Claims c
            JOIN Policies pol ON c.policy_id = pol.policy_id
            JOIN InsuranceCompanies ic ON pol.company_id = ic.company_id
            JOIN Patients pt ON pol.patient_id = pt.patient_id
            JOIN Users u ON pt.user_id = u.user_id
        `;
        const params = [];
        if (statusFilter) {
            query += ' WHERE c.status = ?';
            params.push(statusFilter);
        }
        query += ' ORDER BY c.submission_date DESC';
        
        const [claims] = await pool.execute(query, params);
        res.json(claims);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching claims' });
    }
};

exports.reviewClaim = async (req, res) => {
    try {
        const claimId = req.params.id;
        const { decision, approved_amount, rejection_reason } = req.body;
        const reviewerId = req.user.user_id;

        if (!decision || !['Approved', 'Rejected'].includes(decision)) {
            return res.status(400).json({ message: 'Decision must be Approved or Rejected' });
        }
        if (decision === 'Approved' && (approved_amount == null || approved_amount <= 0)) {
            return res.status(400).json({ message: 'Approved amount is required for approval' });
        }
        if (decision === 'Rejected' && !rejection_reason) {
            return res.status(400).json({ message: 'Rejection reason is required' });
        }

        await pool.execute(
            'CALL ReviewClaim(?, ?, ?, ?, ?)',
            [claimId, decision, approved_amount || 0, reviewerId, rejection_reason || '']
        );

        res.json({ message: `Claim ${decision.toLowerCase()} successfully` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error reviewing claim' });
    }
};

exports.getRecentActivity = async (req, res) => {
    try {
        const [activity] = await pool.execute(`
            SELECT c.claim_id, c.claim_number, c.claim_amount, c.submission_date, c.status,
                   u.username AS patient_name, pt.national_id
            FROM Claims c
            JOIN Policies pol ON c.policy_id = pol.policy_id
            JOIN Patients pt ON pol.patient_id = pt.patient_id
            JOIN Users u ON pt.user_id = u.user_id
            ORDER BY c.submission_date DESC
            LIMIT 5
        `);
        res.json(activity);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching recent activity' });
    }
};
