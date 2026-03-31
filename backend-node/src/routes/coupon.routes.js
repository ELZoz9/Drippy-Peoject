const express = require("express");
const router = express.Router();

const couponController = require("../controllers/coupon.controller");
const authMiddleware = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");


router.get(
  "/",
  authMiddleware,
  requireRole("seller", "admin"),
  couponController.listCoupons
);

router.post(
  "/",
  authMiddleware,
  requireRole("seller", "admin"),
  couponController.createCoupon
);

router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("seller", "admin"),
  couponController.updateCouponStatus
);

module.exports = router;