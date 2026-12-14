const express = require('express');
const categoriesService = require('../services/categories.service');

const router = express.Router();

router.get('/', async (req, res, next) => {
    try {
        const categories = await categoriesService.getAllCategories();
        res.json({ categories });
    } catch (err) {
        next(err);
    }
});

router.get('/:id', async (req, res, next) => {
    try {
        const category = await categoriesService.getCategoryById(req.params.id);
        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }
        res.json({ category });
    } catch (err) {
        next(err);
    }
});

router.post('/', async (req, res, next) => {
    try {
        if (!req.body.name) {
            return res.status(400).json({ message: 'Category name is required.' });
        }
        const category = await categoriesService.createCategory(req.body);
        res.status(201).json({ category });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
