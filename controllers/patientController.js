const pool = require('../config/db');

// Helper to ensure patients only access their own data
const verifyPatientAccess = (req, res, patientId) => {
    if (req.user.role_name === 'patient' && String(req.user.reference_id) !== String(patientId)) {
        return false;
    }
    return true;
};

exports.getPolicies = async (req, res) => {
    try {
        const patientId = req.params.id;
        
        if (!verifyPatientAccess(req, res, patientId)) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const [policies] = await pool.execute('SELECT * FROM vw_policy_utilization WHERE patient_id = ?', [patientId]);
        res.json(policies);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching policies' });
    }
};

exports.getClaims = async (req, res) => {
    try {
        const patientId = req.params.id;

        if (!verifyPatientAccess(req, res, patientId)) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const [claims] = await pool.execute(`
            SELECT c.*, p.policy_number, ic.company_name, r.amount_paid 
            FROM Claims c
            JOIN Policies p ON c.policy_id = p.policy_id
            JOIN InsuranceCompanies ic ON p.company_id = ic.company_id
            LEFT JOIN Reimbursements r ON c.claim_id = r.claim_id
            WHERE p.patient_id = ?
        `, [patientId]);
        
        res.json(claims);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching claims' });
    }
};

exports.getAdmissions = async (req, res) => {
    try {
        const patientId = req.params.id;

        if (!verifyPatientAccess(req, res, patientId)) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const [admissions] = await pool.execute(`
            SELECT a.*, h.name as hospital_name, d.name as doctor_name
            FROM Admissions a
            JOIN Hospitals h ON a.hospital_id = h.hospital_id
            JOIN Doctors d ON a.doctor_id = d.doctor_id
            WHERE a.patient_id = ?
        `, [patientId]);
        
        res.json(admissions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching admissions' });
    }
};

exports.submitClaim = async (req, res) => {
    try {
        const { policy_id, bill_id, claim_amount, notes } = req.body;
        
        // Basic validation
        if (!policy_id || !claim_amount) {
            return res.status(400).json({ message: 'Missing required fields' });
        }
        
        // Execute stored procedure
        const connection = await pool.getConnection();
        try {
            // If bill_id is missing, we pass null
            await connection.execute('CALL SubmitClaim(?, ?, ?, ?, @out_claim_number)', [policy_id, bill_id || null, claim_amount, notes || '']);
            const [rows] = await connection.execute('SELECT @out_claim_number AS claim_number');
            connection.release();
            
            res.status(201).json({ 
                message: 'Claim submitted successfully',
                claim_number: rows[0].claim_number
            });
        } catch (dbError) {
            connection.release();
            throw dbError; // Caught by outer catch
        }
    } catch (error) {
        console.error(error);
        if (error.sqlState === '45000') {
            return res.status(400).json({ message: error.message }); // Contains DB trigger/procedure signal message
        }
        if (error.code === 'ER_DUP_ENTRY') {
             return res.status(400).json({ message: 'This claim already exists.' });
        }
        res.status(500).json({ message: 'Error submitting claim' });
    }
};
