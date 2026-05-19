const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config();

async function seed() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    try {
        // Find a patient user or create one
        const [users] = await pool.query('SELECT * FROM Users JOIN Patients ON Users.user_id = Patients.user_id LIMIT 1');
        let patientId;
        if (users.length === 0) {
            console.log('No patient found, creating one...');
            const hash = await bcrypt.hash('password123', 10);
            // Ensure patient role exists
            const [roles] = await pool.query('SELECT role_id FROM Roles WHERE role_name = "patient"');
            const roleId = roles.length ? roles[0].role_id : 4;

            const [userRes] = await pool.query('INSERT INTO Users (username, password_hash, email, role_id) VALUES (?, ?, ?, ?)', ['testpatient', hash, 'patient@test.com', roleId]);
            const userId = userRes.insertId;
            const [patRes] = await pool.query('INSERT INTO Patients (national_id, user_id) VALUES (?, ?)', ['1234567890', userId]);
            patientId = patRes.insertId;
        } else {
            patientId = users[0].patient_id;
        }

        // Check for insurance company
        const [companies] = await pool.query('SELECT * FROM InsuranceCompanies LIMIT 1');
        let companyId;
        if (companies.length === 0) {
            const [compRes] = await pool.query('INSERT INTO InsuranceCompanies (company_name, license_no) VALUES (?, ?)', ['HealthPlus Inc.', 'LIC-9990']);
            companyId = compRes.insertId;
        } else {
            companyId = companies[0].company_id;
        }

        // Insert a Policy
        const [policies] = await pool.query('SELECT * FROM Policies WHERE patient_id = ?', [patientId]);
        let policyId;
        if (policies.length === 0) {
            const [polRes] = await pool.query(`
                INSERT INTO Policies (policy_number, patient_id, company_id, coverage_amount, premium_amount, start_date, end_date, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')
            `, ['POL-555-XYZ', patientId, companyId, 50000.00, 1500.00, '2025-01-01', '2026-12-31']);
            policyId = polRes.insertId;
            console.log('Inserted policy:', policyId);
        } else {
            policyId = policies[0].policy_id;
        }

        // Insert hospital and doctor
        const [hospitals] = await pool.query('SELECT * FROM Hospitals LIMIT 1');
        let hospitalId;
        if (hospitals.length === 0) {
            const [hRes] = await pool.query('INSERT INTO Hospitals (name, license_no, type) VALUES (?, ?, ?)', ['City General Hospital', 'H-1001', 'Public']);
            hospitalId = hRes.insertId;
        } else {
            hospitalId = hospitals[0].hospital_id;
        }

        const [doctors] = await pool.query('SELECT * FROM Doctors LIMIT 1');
        let doctorId;
        if (doctors.length === 0) {
            const [dRes] = await pool.query('INSERT INTO Doctors (name, license_no, hospital_id) VALUES (?, ?, ?)', ['Dr. Smith', 'D-555', hospitalId]);
            doctorId = dRes.insertId;
        } else {
            doctorId = doctors[0].doctor_id;
        }

        // Insert admission and bill
        const [admissions] = await pool.query('SELECT * FROM Admissions WHERE patient_id = ? LIMIT 1', [patientId]);
        let admissionId;
        if (admissions.length === 0) {
            const [aRes] = await pool.query(`
                INSERT INTO Admissions (patient_id, hospital_id, doctor_id, admission_date, discharge_date, diagnosis, treatment)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [patientId, hospitalId, doctorId, '2025-05-10', '2025-05-12', 'Flu', 'Rest and medication']);
            admissionId = aRes.insertId;
        } else {
            admissionId = admissions[0].admission_id;
        }

        const [bills] = await pool.query('SELECT * FROM HospitalBills WHERE admission_id = ?', [admissionId]);
        if (bills.length === 0) {
            await pool.query(`
                INSERT INTO HospitalBills (admission_id, total_amount, medication_cost, service_cost, payment_status)
                VALUES (?, ?, ?, ?, 'Unpaid')
            `, [admissionId, 1500.00, 500.00, 1000.00]);
            console.log('Inserted admission and bill');
        }

        console.log('Seed completed successfully.');
    } catch (e) {
        console.error('Seed error:', e);
    }
    process.exit();
}

seed();
