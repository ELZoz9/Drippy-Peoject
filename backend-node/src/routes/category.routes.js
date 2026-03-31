const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/category.controller');

router.get('/', categoryController.getTopCategories);
router.get('/parent/:parentId', categoryController.getSubcategories);

module.exports = router;