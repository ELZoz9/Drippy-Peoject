const express = require('express');
const router = express.Router();
const collectionController = require('../controllers/collection.controller');

router.get('/:id/products', collectionController.getCollectionProducts);

module.exports = router;