const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function test() {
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
        const [rows] = await pool.query('SELECT * FROM vw_policy_utilization');
        console.log('vw_policy_utilization:', rows);
    } catch (e) {
        console.error('Error fetching vw_policy_utilization:', e.message);
    }

    try {
        const [rows2] = await pool.query('SELECT * FROM vw_active_claims');
        console.log('vw_active_claims:', rows2);
    } catch (e) {
        console.error('Error fetching vw_active_claims:', e.message);
    }

    process.exit();
}

test();
