const express = require('express');
const router = express.Router();

const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middleware/auth.middleware');
const couponController = require('../controllers/coupon.controller');
const { categoryImageUpload } = require('../middleware/upload.middleware');
const { bannerMediaUpload } = require('../middleware/upload.middleware');
const { requireRole } = require('../middleware/role.middleware');
const adminDeletionController = require('../controllers/admin.account-deletion.controller');


router.get(
  '/dashboard',
  authMiddleware,
  requireRole('admin'),
  adminController.getAdminDashboardStats
);

router.get(
  '/users',
  authMiddleware,
  requireRole('admin'),
  adminController.listUsers
);

router.post(
  '/users',
  authMiddleware,
  requireRole('admin'),
  adminController.addUserByAdmin
);

router.patch(
  '/users/:id/status',
  authMiddleware,
  requireRole('admin'),
  adminController.updateUserStatus
);

router.patch(
  '/users/:id/verify',
  authMiddleware,
  requireRole('admin'),
  adminController.verifyUserByAdmin
);

router.get(
  '/sellers',
  authMiddleware,
  requireRole('admin'),
  adminController.listSellers
);


router.get(
  '/sellers/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.getSellerDetails
);

router.post(
  '/sellers',
  authMiddleware,
  requireRole('admin'),
  adminController.addSellerByAdmin
);


router.post(
  '/sellers/upload-logo',
  authMiddleware,
  requireRole('admin'),
  categoryImageUpload.single('image'),
  adminController.uploadAdminSellerLogo
);

router.patch(
  '/sellers/:id/status',
  authMiddleware,
  requireRole('admin'),
  adminController.updateSellerStatus
);


router.get(
  '/products/pending',
  authMiddleware,
  requireRole('admin'),
  adminController.listProductsForApproval
);

router.patch(
  '/products/:id/status',
  authMiddleware,
  requireRole('admin'),
  adminController.updateProductStatus
);
router.get(
  '/products',
  authMiddleware,
  requireRole('admin'),
  adminController.listAllProductsForAdmin
);

router.get(
  '/products/:id/variants',
  authMiddleware,
  requireRole('admin'),
  adminController.getAdminProductVariants
);

router.patch(
  '/products/:id/variants/:variantId',
  authMiddleware,
  requireRole('admin'),
  adminController.updateAdminProductVariant
);

router.get(
  '/analytics',
  authMiddleware,
  requireRole('admin'),
  adminController.getAdminPlatformAnalytics
);

router.get(
  '/coupons',
  authMiddleware,
  requireRole('admin'),
  couponController.adminListCoupons
);

router.get(
  '/coupons/:id',
  authMiddleware,
  requireRole('admin'),
  couponController.adminGetCouponDetails
);

router.post(
  '/coupons',
  authMiddleware,
  requireRole('admin'),
  couponController.adminCreateCoupon
);

router.patch(
  '/coupons/:id/review',
  authMiddleware,
  requireRole('admin'),
  couponController.adminUpdateCouponReviewStatus
);

router.patch(
  '/coupons/:id/active',
  authMiddleware,
  requireRole('admin'),
  couponController.adminToggleCouponActive
);


router.get(
  '/orders',
  authMiddleware,
  requireRole('admin'),
  adminController.listAdminOrders
);

router.get(
  '/orders/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.getAdminOrderDetails
);

router.patch(
  '/orders/items/:itemId/status',
  authMiddleware,
  requireRole('admin'),
  adminController.updateAdminOrderItemStatus
);
router.get(
  '/notifications',
  authMiddleware,
  requireRole('admin'),
  adminController.listAdminNotifications
);

router.post(
  '/notifications',
  authMiddleware,
  requireRole('admin'),
  adminController.createAdminNotification
);

router.get(
  '/system/categories',
  authMiddleware,
  requireRole('admin'),
  adminController.getAdminCategoryTree
);

router.post(
  '/system/categories',
  authMiddleware,
  requireRole('admin'),
  adminController.createAdminCategory
);

router.patch(
  '/system/categories/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.updateAdminCategory
);

router.post(
  '/system/categories/upload-image',
  authMiddleware,
  requireRole('admin'),
  categoryImageUpload.single('image'),
  adminController.uploadAdminCategoryImage
);

router.get(
  '/system/banners',
  authMiddleware,
  requireRole('admin'),
  adminController.listAdminHomeBanners
);

router.post(
  '/system/banners',
  authMiddleware,
  requireRole('admin'),
  adminController.createAdminHomeBanner
);

router.post(
  '/system/banners/upload-media',
  authMiddleware,
  requireRole('admin'),
  bannerMediaUpload.single('file'),
  adminController.uploadAdminBannerMedia
);

router.patch(
  '/system/banners/reorder',
  authMiddleware,
  requireRole('admin'),
  adminController.reorderAdminHomeBanners
);



router.patch(
  '/system/banners/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.updateAdminHomeBanner
);

router.delete(
  '/system/banners/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.deleteAdminHomeBanner
);


router.get(
  '/system/collections',
  authMiddleware,
  requireRole('admin'),
  adminController.listAdminCollections
);

router.post(
  '/system/collections',
  authMiddleware,
  requireRole('admin'),
  adminController.createAdminCollection
);

router.patch(
  '/system/collections/:id',
  authMiddleware,
  requireRole('admin'),
  adminController.updateAdminCollection
);

router.post(
  '/system/collections/:id/items',
  authMiddleware,
  requireRole('admin'),
  adminController.addProductToCollection
);

router.delete(
  '/system/collections/:id/items/:itemId',
  authMiddleware,
  requireRole('admin'),
  adminController.removeProductFromCollection
);

router.post(
  '/system/collections/preview',
  authMiddleware,
  requireRole('admin'),
  adminController.previewAdminCollectionProducts
);

router.get(
  '/system/brands',
  authMiddleware,
  requireRole('admin'),
  adminController.listAdminBrandsForSystemFilters
);

router.get(
  '/account-deletion-requests',
  authMiddleware,
  requireRole('admin'),
  adminDeletionController.listDeletionRequests
);

router.patch(
  '/account-deletion-requests/:id/review',
  authMiddleware,
  requireRole('admin'),
  adminDeletionController.reviewDeletionRequest
);

module.exports = router;