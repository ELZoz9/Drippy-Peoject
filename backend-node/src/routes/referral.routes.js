const express = require('express');
const router = express.Router();
const referralController = require('../controllers/referral.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.post('/invite', authMiddleware, referralController.inviteFriend);

module.exports = router;