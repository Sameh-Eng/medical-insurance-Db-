const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) return res.status(401).json({ message: 'Authentication token required' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid or expired token' });
        
        req.user = user; // expected to have user_id and role_name / role_id
        next();
    });
};

const requireRole = (roleName) => {
    return (req, res, next) => {
        if (!req.user || req.user.role_name !== roleName) {
            return res.status(403).json({ message: `Access denied. Requires role: ${roleName}` });
        }
        next();
    };
};

module.exports = {
    authenticateToken,
    requireRole
};
