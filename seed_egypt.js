const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function seedData() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    try {
        // ========== INSURANCE COMPANIES ==========
        const companies = [
            { name: 'مصر للتأمين - Misr Insurance',          license: 'EG-INS-001' },
            { name: 'أليانز مصر - Allianz Egypt',             license: 'EG-INS-002' },
            { name: 'AXA Egypt',                              license: 'EG-INS-003' },
            { name: 'MetLife Egypt',                           license: 'EG-INS-004' },
            { name: 'التأمين العربية - Arab Insurance Group',  license: 'EG-INS-005' },
        ];

        const companyIds = [];
        for (const c of companies) {
            try {
                const [result] = await pool.execute(
                    'INSERT INTO InsuranceCompanies (company_name, license_no) VALUES (?, ?)',
                    [c.name, c.license]
                );
                companyIds.push(result.insertId);
                console.log(`✅ Company: ${c.name}`);
            } catch (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    const [rows] = await pool.execute('SELECT company_id FROM InsuranceCompanies WHERE license_no = ?', [c.license]);
                    companyIds.push(rows[0].company_id);
                    console.log(`⏭️  Company exists: ${c.name}`);
                } else throw err;
            }
        }

        // ========== HOSPITALS ==========
        const hospitals = [
            { name: 'مستشفى القصر العيني - Kasr Al-Ainy Hospital',      license: 'EG-HOS-001', type: 'Public' },
            { name: 'مستشفى عين شمس التخصصي - Ain Shams Specialized',   license: 'EG-HOS-002', type: 'Public' },
            { name: 'مستشفى السلام الدولي - Al-Salam International',     license: 'EG-HOS-003', type: 'Private' },
            { name: 'مستشفى دار الفؤاد - Dar Al Fouad Hospital',         license: 'EG-HOS-004', type: 'Private' },
            { name: 'مستشفى المعادي العسكري - Maadi Military Hospital',  license: 'EG-HOS-005', type: 'Public' },
            { name: 'مستشفى كليوباترا - Cleopatra Hospital',             license: 'EG-HOS-006', type: 'Private' },
            { name: 'عيادة الأسرة - Family Health Clinic',               license: 'EG-CLN-001', type: 'Clinic' },
        ];

        const hospitalIds = [];
        for (const h of hospitals) {
            try {
                const [result] = await pool.execute(
                    'INSERT INTO Hospitals (name, license_no, type) VALUES (?, ?, ?)',
                    [h.name, h.license, h.type]
                );
                hospitalIds.push(result.insertId);
                console.log(`✅ Hospital: ${h.name}`);
            } catch (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    const [rows] = await pool.execute('SELECT hospital_id FROM Hospitals WHERE license_no = ?', [h.license]);
                    hospitalIds.push(rows[0].hospital_id);
                    console.log(`⏭️  Hospital exists: ${h.name}`);
                } else throw err;
            }
        }

        // ========== DOCTORS ==========
        const doctors = [
            { name: 'د. أحمد خالد - Dr. Ahmed Khaled',     license: 'EG-DOC-001', hospital_idx: 0 },
            { name: 'د. سارة محمود - Dr. Sara Mahmoud',     license: 'EG-DOC-002', hospital_idx: 1 },
            { name: 'د. محمد عبدالله - Dr. Mohamed Abdullah', license: 'EG-DOC-003', hospital_idx: 2 },
            { name: 'د. نورهان حسن - Dr. Nourhan Hassan',   license: 'EG-DOC-004', hospital_idx: 3 },
            { name: 'د. عمر فاروق - Dr. Omar Farouk',       license: 'EG-DOC-005', hospital_idx: 4 },
        ];

        const doctorIds = [];
        for (const d of doctors) {
            try {
                const [result] = await pool.execute(
                    'INSERT INTO Doctors (name, license_no, hospital_id) VALUES (?, ?, ?)',
                    [d.name, d.license, hospitalIds[d.hospital_idx]]
                );
                doctorIds.push(result.insertId);
                console.log(`✅ Doctor: ${d.name}`);
            } catch (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    const [rows] = await pool.execute('SELECT doctor_id FROM Doctors WHERE license_no = ?', [d.license]);
                    doctorIds.push(rows[0].doctor_id);
                    console.log(`⏭️  Doctor exists: ${d.name}`);
                } else throw err;
            }
        }

        // ========== GET ALL PATIENTS ==========
        const [patients] = await pool.execute('SELECT patient_id FROM Patients');
        console.log(`\nFound ${patients.length} patients. Assigning policies...\n`);

        // ========== POLICIES — 2-3 per patient ==========
        let polCounter = 100;
        for (const patient of patients) {
            // Each patient gets policies from 2 different companies
            const c1 = companyIds[Math.floor(Math.random() * companyIds.length)];
            let c2 = companyIds[Math.floor(Math.random() * companyIds.length)];
            while (c2 === c1 && companyIds.length > 1) c2 = companyIds[Math.floor(Math.random() * companyIds.length)];

            const policyData = [
                { number: `POL-${polCounter++}`, company: c1, coverage: 75000, premium: 2500, start: '2025-01-01', end: '2026-12-31', status: 'Active' },
                { number: `POL-${polCounter++}`, company: c2, coverage: 40000, premium: 1200, start: '2025-06-01', end: '2027-05-31', status: 'Active' },
            ];

            for (const pol of policyData) {
                try {
                    await pool.execute(
                        `INSERT INTO Policies (policy_number, patient_id, company_id, coverage_amount, premium_amount, start_date, end_date, status)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                        [pol.number, patient.patient_id, pol.company, pol.coverage, pol.premium, pol.start, pol.end, pol.status]
                    );
                    console.log(`  ✅ Policy ${pol.number} → Patient #${patient.patient_id}`);
                } catch (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        console.log(`  ⏭️  Policy ${pol.number} already exists`);
                    } else throw err;
                }
            }
        }

        console.log('\n🎉 Seeding complete!');
        console.log(`   ${companies.length} insurance companies`);
        console.log(`   ${hospitals.length} hospitals`);
        console.log(`   ${doctors.length} doctors`);
        console.log(`   ${patients.length * 2} policies assigned`);

    } catch (err) {
        console.error('❌ Seed error:', err);
    }

    process.exit();
}

seedData();
