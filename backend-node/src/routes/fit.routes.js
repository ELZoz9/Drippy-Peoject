const express = require('express');
const router = express.Router();

const fitController = require('../controllers/fit.controller');

router.post('/recommend/product/:productId', fitController.recommendProduct);

module.exports = router;
