const express = require('express');
const router = express.Router();

const sellerController = require('../controllers/seller.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { productImagesUpload } = require('../middleware/upload.middleware');

router.post(
  '/apply',
  authMiddleware,
  requireRole('user'),
  sellerController.applySellerAccount
);

router.get(
  '/me',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getMySellerProfile
);

router.get(
  '/categories/tree',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getSellerCategoriesTree
);

router.get(
  '/products',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.listMyProducts
);

router.get(
  '/products/:id',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getMyProductDetails
);

router.post(
  '/products',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.createProduct
);

router.put(
  '/products/:id',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.updateProduct
);

router.get(
  '/products/:id/size-chart',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getMyProductSizeChart
);

router.put(
  '/products/:id/size-chart',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.replaceMyProductSizeChart
);

router.delete(
  '/products/:id',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.deleteProduct
);

router.get(
  '/products/:id/images',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getMyProductImages
);

router.post(
  '/products/:id/images',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.addProductImage
);

router.post(
  '/products/:id/images/upload',
  authMiddleware,
  requireRole('seller', 'admin'),
  productImagesUpload.array('files', 10),
  sellerController.uploadProductImages
);

router.delete(
  '/products/:id/images/:imageId',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.deleteProductImage

);

router.patch(
  '/products/:id/images/:imageId/main',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.setProductMainImage
);

router.patch(
  '/products/:id/images/reorder',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.reorderProductImages
);


router.get(
  '/products/:id/variants',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getMyProductVariants
);

router.post(
  '/products/:id/variants',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.addProductVariant
);

router.put(
  '/products/:id/variants/:variantId',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.updateProductVariant
);

router.delete(
  '/products/:id/variants/:variantId',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.deleteProductVariant
);

router.get(
  '/orders',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.listSellerOrders
);

router.get(
  '/orders/:id',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getSellerOrderDetails
);

router.patch(
  '/orders/:id/status',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.updateSellerOrderItemStatus

);

router.patch(
  '/orders/items/:itemId/status',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.updateSellerOrderItemStatusByItem
);

router.get(
  '/variants',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.listSellerVariants
);

router.patch(
  '/variants/:id/stock',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.updateSellerVariantStock
);

router.get(
  '/dashboard/stats',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.getSellerDashboardStats
);

router.get(
  '/coupons',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.listMyCoupons
);

router.post(
  '/coupons',
  authMiddleware,
  requireRole('seller', 'admin'),
  sellerController.createMyCoupon
);
module.exports = router;
