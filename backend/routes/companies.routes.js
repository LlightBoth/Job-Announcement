const express = require('express');
const companiesService = require('../services/companies.service');

const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const companies = await companiesService.getAllCompanies();
        res.json({ companies });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const company = await companiesService.getCompanyById(req.params.id);
        if (!company) {
            return res.status(404).json({ message: 'Company not found' });
        }
        res.json({ company });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        if (!req.body.name) {
            return res.status(400).json({ message: 'Company name is required.' });
        }
        const company = await companiesService.createCompany(req.body);
        res.status(201).json({ company });
    } catch (err) {
        next(err);
    }
});

router.patch('/:id/status', async (req, res, next) => {
    try {
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ message: 'status is required.' });
        }
        const company = await companiesService.updateCompanyStatus(req.params.id, status);
        if (!company) {
            return res.status(404).json({ message: 'Company not found' });
        }
        res.json({ company });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
