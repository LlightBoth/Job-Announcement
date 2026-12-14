const express = require('express');
const authService = require('../services/auth.service');

const router = express.Router();

router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Please fill in all fields.' });
        }
        const user = await authService.login(email, password);
        res.json({ message: 'Login successful!', user });
    } catch (err) {
        next(err);
    }
});

router.post('/register', async (req, res, next) => {
    try {
        const { fullname, email, phone, password } = req.body;
        if (!fullname || !email || !phone || !password) {
            return res.status(400).json({ message: 'Please fill in all fields.' });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
        }
        const user = await authService.register({ fullname, email, phone, password });
        res.status(201).json({ message: 'Account created successfully!', user });
    } catch (err) {
        next(err);
    }
});

router.post('/reset-password', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and new password are required.' });
        }
        const result = await authService.resetPassword(email, password);
        res.json(result);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
