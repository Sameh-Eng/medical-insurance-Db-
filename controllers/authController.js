const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        const [rows] = await pool.execute(
            `SELECT u.user_id, u.username, u.password_hash, u.role_id, r.role_name 
             FROM Users u 
             JOIN Roles r ON u.role_id = r.role_id 
             WHERE u.username = ?`, 
            [username]
        );

        if (rows.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const user = rows[0];

        // Compare password with hash
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Additional data to fetch based on role
        let referenceId = null;
        if (user.role_name === 'patient') {
            const [pRows] = await pool.execute('SELECT patient_id FROM Patients WHERE user_id = ?', [user.user_id]);
            if (pRows.length > 0) referenceId = pRows[0].patient_id;
        }

        // Generate JWT
        const token = jwt.sign(
            { 
                user_id: user.user_id, 
                role_id: user.role_id, 
                role_name: user.role_name,
                reference_id: referenceId // e.g. patient_id for easy access
            }, 
            process.env.JWT_SECRET, 
            { expiresIn: '8h' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                user_id: user.user_id,
                username: user.username,
                role_name: user.role_name,
                reference_id: referenceId
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error during login' });
    }
};

exports.registerPatient = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { username, password, email, national_id } = req.body;

        if (!username || !password || !email || !national_id) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        await connection.beginTransaction();

        // 1. Hash password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 2. Create User (Role 4 is Patient)
        const [userResult] = await connection.execute(
            'INSERT INTO Users (username, password_hash, email, role_id) VALUES (?, ?, ?, 4)',
            [username, hashedPassword, email]
        );
        const userId = userResult.insertId;

        // 3. Create Patient Record
        await connection.execute(
            'INSERT INTO Patients (national_id, user_id) VALUES (?, ?)',
            [national_id, userId]
        );

        await connection.commit();

        res.status(201).json({ message: 'Registration successful. Please login.' });
    } catch (error) {
        await connection.rollback();
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Username, Email or National ID already exists' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error during registration' });
    } finally {
        connection.release();
    }
};
