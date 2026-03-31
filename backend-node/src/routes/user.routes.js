const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/auth.middleware');
const userController = require('../controllers/user.controller');

router.get('/profile', authMiddleware, userController.getProfile);

router.get('/wishlist', authMiddleware, userController.getWishlist);
router.post('/wishlist/:productId', authMiddleware, userController.addToWishlist);
router.delete('/wishlist/:productId', authMiddleware, userController.removeFromWishlist);

router.post('/delete-request', authMiddleware, userController.requestAccountDeletion);

module.exports = router;