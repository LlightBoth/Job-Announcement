const express = require('express');
const jobsService = require('../services/jobs.service');

const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const jobs = await jobsService.getAllJobs(req.query);
        res.json({ jobs });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const job = await jobsService.getJobById(req.params.id);
        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }
        res.json({ job });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const { title, category_id, company_id } = req.body;
        if (!title || !category_id || !company_id) {
            return res.status(400).json({ message: 'title, category_id, and company_id are required.' });
        }
        const job = await jobsService.createJob(req.body);
        res.status(201).json({ job });
    } catch (err) {
        next(err);
    }
});

router.put('/:id', async (req, res, next) => {
    try {
        const job = await jobsService.updateJob(req.params.id, req.body);
        if (!job) {
            return res.status(404).json({ message: 'Job not found' });
        }
        res.json({ job });
    } catch (err) {
        next(err);
    }
});

router.delete('/:id', async (req, res, next) => {
    try {
        const deleted = await jobsService.deleteJob(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Job not found' });
        }
        res.json({ message: 'Job deleted successfully' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
