const pool = require('../config/db');

exports.createAdmission = async (req, res) => {
    try {
        const { national_id, doctor_id, admission_date, discharge_date, diagnosis, treatment } = req.body;

        // Staff is linked to a hospital somehow, the guide doesn't explicitly link staff to hospital in DB schema table,
        // But says "staff can SELECT own hospital records" meaning they likely have a hospital_id in Users or Staff table.
        // For now, let's assume `req.user.reference_id` is their hospital_id.
        const hospitalId = req.user.reference_id; 

        if (!national_id || !doctor_id || !admission_date || !diagnosis) {
            return res.status(400).json({ message: 'Missing required admission fields' });
        }

        // 1. Get patient_id from national_id
        const [patients] = await pool.execute('SELECT patient_id FROM Patients WHERE national_id = ?', [national_id]);
        if (patients.length === 0) {
            return res.status(404).json({ message: 'Patient not found with that national ID' });
        }
        const patientId = patients[0].patient_id;

        // 2. Insert admission
        const [result] = await pool.execute(
            `INSERT INTO Admissions 
             (patient_id, hospital_id, doctor_id, admission_date, discharge_date, diagnosis, treatment) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [patientId, hospitalId, doctor_id, admission_date, discharge_date || null, diagnosis, treatment || '']
        );

        res.status(201).json({ message: 'Admission created', admissionId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating admission' });
    }
};

exports.createBill = async (req, res) => {
    try {
        const { admission_id, total_amount, medication_cost, service_cost, payment_status } = req.body;

        if (!admission_id || total_amount == null) {
            return res.status(400).json({ message: 'Missing required bill fields' });
        }

        // Ensure the staff is creating a bill for their own hospital's admission
        const hospitalId = req.user.reference_id;
        const [admissions] = await pool.execute('SELECT hospital_id FROM Admissions WHERE admission_id = ?', [admission_id]);
        if (admissions.length === 0) {
            return res.status(404).json({ message: 'Admission not found' });
        }
        if (admissions[0].hospital_id !== hospitalId) {
            return res.status(403).json({ message: 'You can only create bills for your own hospital' });
        }

        const [result] = await pool.execute(
            `INSERT INTO HospitalBills 
             (admission_id, total_amount, medication_cost, service_cost, payment_status) 
             VALUES (?, ?, ?, ?, ?)`,
            [admission_id, total_amount, medication_cost || 0, service_cost || 0, payment_status || 'Unpaid']
        );

        res.status(201).json({ message: 'Bill created', billId: result.insertId });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'A bill already exists for this admission' });
        }
        res.status(500).json({ message: 'Error creating bill' });
    }
};

exports.getAdmissions = async (req, res) => {
    try {
        const hospitalId = req.user.reference_id;
        const [admissions] = await pool.execute(`
            SELECT a.*, p.national_id, u.username as patient_name, d.name as doctor_name
            FROM Admissions a
            JOIN Patients p ON a.patient_id = p.patient_id
            JOIN Users u ON p.user_id = u.user_id
            JOIN Doctors d ON a.doctor_id = d.doctor_id
            WHERE a.hospital_id = ?
        `, [hospitalId]);
        
        res.json(admissions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching admissions' });
    }
};
