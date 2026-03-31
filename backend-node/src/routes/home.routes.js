const express = require('express');
const router = express.Router();
const homeController = require('../controllers/home.controller');

router.get('/banners', homeController.getHomeBanners);
router.get('/collections', homeController.getHomeCollections);

module.exports = router;