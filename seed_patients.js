const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
dotenv.config();

async function seedPatients() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    const password = '233439';
    const hash = await bcrypt.hash(password, 12);

    const patients = [
        { username: 'maichel',  email: 'maichel@medclaim.com',  national_id: '30405098306341' },
        { username: 'emad',     email: 'emad@medclaim.com',     national_id: '30405098306342' },
        { username: 'makram',   email: 'makram@medclaim.com',   national_id: '30405098306343' },
        { username: 'remon',    email: 'remon@medclaim.com',    national_id: '30405098306344' },
        { username: 'ramez',    email: 'ramez@medclaim.com',    national_id: '30405098306345' },
    ];

    for (const p of patients) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();
            const [userResult] = await conn.execute(
                'INSERT INTO Users (username, password_hash, email, role_id) VALUES (?, ?, ?, 4)',
                [p.username, hash, p.email]
            );
            await conn.execute(
                'INSERT INTO Patients (national_id, user_id) VALUES (?, ?)',
                [p.national_id, userResult.insertId]
            );
            await conn.commit();
            console.log(`✅ Created patient: ${p.username} (NID: ${p.national_id})`);
        } catch (err) {
            await conn.rollback();
            if (err.code === 'ER_DUP_ENTRY') {
                console.log(`⏭️  Skipped ${p.username} (already exists)`);
            } else {
                console.error(`❌ Error for ${p.username}:`, err.message);
            }
        } finally {
            conn.release();
        }
    }

    console.log('\nAll patients seeded. Password for all: 233439');
    process.exit();
}

seedPatients();
