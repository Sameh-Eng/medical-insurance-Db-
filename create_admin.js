const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

async function createAdmin() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const username = 'admin';
    const email = 'admin@medclaim.com';
    const role_id = 1; // Admin
    // bcrypt hash for 'admin123'
    const password_hash = '$2b$12$TtTn2yVxUSfI0.vA7KIqAeymC8mX1nIys62Ctq78gZhPqedyhE/0e';

    try {
        // Delete existing admin to be sure
        await connection.execute('DELETE FROM Users WHERE username = ?', [username]);
        
        await connection.execute(
            'INSERT INTO Users (username, password_hash, email, role_id) VALUES (?, ?, ?, ?)',
            [username, password_hash, email, role_id]
        );
        console.log('Admin user created successfully!');
    } catch (error) {
        console.error('Error creating admin:', error);
    } finally {
        await connection.end();
    }
}

createAdmin();
