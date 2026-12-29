const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }

    try {
        // Read the account from the database on every request. The role in an
        // old token can be stale (for example after becoming a provider), and
        // a deleted account must not keep using its token.
        const user = await User.findById(decoded.id).select('_id role');
        if (!user) {
            return res.status(401).json({ message: 'Account no longer exists. Please log in again.' });
        }
        req.user = { ...decoded, id: String(user._id), role: user.role };
        next();
    } catch (err) {
        return res.status(500).json({ message: 'Something went wrong' });
    }
};

exports.requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied' });
        }
        next();
    };
};