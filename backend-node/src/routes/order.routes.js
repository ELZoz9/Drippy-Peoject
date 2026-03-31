const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.get('/', authMiddleware, orderController.listOrders);
router.post('/create', authMiddleware, orderController.createOrder);
router.get('/:id', authMiddleware, orderController.getOrderDetails);

module.exports = router;