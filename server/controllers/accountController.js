const { validationResult } = require('express-validator');
const User = require('../models/User');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

exports.getAccount = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json({ user: publicUser(user) });
    } catch (err) {
        res.status(500).json({ message: 'Something went wrong', error: err.message });
    }
};

exports.updateAccount = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (req.body.name) user.name = req.body.name;
        user.phone = req.body.phone;
        await user.save();

        res.json({ user: publicUser(user) });
    } catch (err) {
        res.status(500).json({ message: 'Something went wrong', error: err.message });
    }
};