const express = require('express');
const usersService = require('../services/users.service');

const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const users = await usersService.getAllUsers();
        res.json({ users });
    } catch (err) {
        next(err);
    }
});

router.get('/:email', async (req, res, next) => {
    try {
        const user = await usersService.getUserByEmail(req.params.email);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ user: usersService.sanitizeUser(user) });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'email and password are required.' });
        }
        const user = await usersService.createUser(req.body);
        res.status(201).json({ user });
    } catch (err) {
        next(err);
    }
});

router.put('/:email', async (req, res, next) => {
    try {
        const user = await usersService.updateUser(req.params.email, req.body);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ user });
    } catch (err) {
        next(err);
    }
});

router.patch('/:email/status', async (req, res, next) => {
    try {
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ message: 'status is required.' });
        }
        const user = await usersService.updateUserStatus(req.params.email, status);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ user });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
