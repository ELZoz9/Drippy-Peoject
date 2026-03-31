const express = require('express');
const router = express.Router();
const addressController = require('../controllers/address.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.get('/', authMiddleware, addressController.listAddresses);
router.post('/create', authMiddleware, addressController.createAddress);
router.put('/:id', authMiddleware, addressController.updateAddress);
router.delete('/:id', authMiddleware, addressController.deleteAddress);
router.post('/:id/default', authMiddleware, addressController.setDefaultAddress);

module.exports = router;