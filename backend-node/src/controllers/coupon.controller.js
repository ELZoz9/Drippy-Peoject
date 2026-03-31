const pool = require("../config/db");

function mapCouponRow(coupon) {
  return {
    id: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discount_type: coupon.discount_type,
    discount_value: Number(coupon.discount_value || 0),
    max_uses: coupon.max_uses !== null ? Number(coupon.max_uses) : null,
    used_count: Number(coupon.used_count || 0),
    min_order_amount:
      coupon.min_order_amount !== null
        ? Number(coupon.min_order_amount)
        : null,
    valid_from: coupon.valid_from,
    valid_to: coupon.valid_to,
    is_active: Number(coupon.is_active || 0),
    created_by: coupon.created_by,
    created_at: coupon.created_at,
    updated_at: coupon.updated_at,

    ownerType: coupon.seller_id ? "seller" : "admin",

    creator: {
      name: coupon.creator_name || null,
      email: coupon.creator_email || null,
      role: coupon.creator_role || null,
    },

    seller: coupon.seller_id
      ? {
          id: coupon.seller_id,
          storeName: coupon.store_name,
          brandName: coupon.brand_name || null,
        }
      : null,

    review_status: Number(coupon.is_active) === 1 ? "approved" : "inactive",
  };
}

const listCoupons = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.description,
        c.discount_type,
        c.discount_value,
        c.max_uses,
        c.used_count,
        c.min_order_amount,
        c.valid_from,
        c.valid_to,
        c.is_active,
        c.created_by,
        c.created_at,
        c.updated_at,

        u.full_name AS creator_name,
        u.email AS creator_email,
        u.role AS creator_role,

        s.id AS seller_id,
        s.store_name,
        b.name AS brand_name

      FROM coupons c
      LEFT JOIN users u ON u.id = c.created_by
      LEFT JOIN sellers s ON s.user_id = c.created_by
      LEFT JOIN brands b ON b.seller_id = s.id
      WHERE c.created_by = ?
      ORDER BY c.id DESC
      `,
      [req.user.id]
    );

    return res.json({
      success: true,
      coupons: rows.map(mapCouponRow),
    });
  } catch (error) {
    console.error("LIST COUPONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching coupons",
      error: error.message,
    });
  }
};

const createCoupon = async (req, res) => {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      max_uses,
      min_order_amount,
      valid_from,
      valid_to,
    } = req.body || {};

    if (!code || !discount_type || discount_value === undefined) {
      return res.status(400).json({
        success: false,
        message: "code, discount_type, and discount_value are required",
      });
    }

    if (!["percentage", "fixed"].includes(discount_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount type",
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();

    const [existingRows] = await pool.query(
      `SELECT id FROM coupons WHERE code = ? LIMIT 1`,
      [normalizedCode]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Coupon code already exists",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO coupons
      (
        code,
        description,
        discount_type,
        discount_value,
        max_uses,
        used_count,
        min_order_amount,
        valid_from,
        valid_to,
        is_active,
        created_by,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 1, ?, NOW(), NOW())
      `,
      [
        normalizedCode,
        description || null,
        discount_type,
        Number(discount_value),
        max_uses !== undefined && max_uses !== null && max_uses !== ""
          ? Number(max_uses)
          : null,
        min_order_amount !== undefined &&
        min_order_amount !== null &&
        min_order_amount !== ""
          ? Number(min_order_amount)
          : null,
        valid_from || null,
        valid_to || null,
        req.user.id,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      couponId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE COUPON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating coupon",
      error: error.message,
    });
  }
};

const updateCouponStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body || {};

    if (is_active === undefined) {
      return res.status(400).json({
        success: false,
        message: "is_active is required",
      });
    }

    const [result] = await pool.query(
      `
      UPDATE coupons
      SET is_active = ?
      WHERE id = ? AND created_by = ?
      `,
      [is_active ? 1 : 0, id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    return res.json({
      success: true,
      message: "Coupon status updated",
    });
  } catch (error) {
    console.error("UPDATE COUPON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating coupon",
      error: error.message,
    });
  }
};

const adminListCoupons = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.description,
        c.discount_type,
        c.discount_value,
        c.max_uses,
        c.used_count,
        c.min_order_amount,
        c.valid_from,
        c.valid_to,
        c.is_active,
        c.created_by,
        c.created_at,
        c.updated_at,

        u.full_name AS creator_name,
        u.email AS creator_email,
        u.role AS creator_role,

        s.id AS seller_id,
        s.store_name,
        b.name AS brand_name

      FROM coupons c
      LEFT JOIN users u ON u.id = c.created_by
      LEFT JOIN sellers s ON s.user_id = c.created_by
      LEFT JOIN brands b ON b.seller_id = s.id
      ORDER BY c.id DESC
      `
    );

    return res.json({
      success: true,
      coupons: rows.map(mapCouponRow),
    });
  } catch (error) {
    console.error("ADMIN LIST COUPONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching promotions",
      error: error.message,
    });
  }
};

const adminGetCouponDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.description,
        c.discount_type,
        c.discount_value,
        c.max_uses,
        c.used_count,
        c.min_order_amount,
        c.valid_from,
        c.valid_to,
        c.is_active,
        c.created_by,
        c.created_at,
        c.updated_at,

        u.full_name AS creator_name,
        u.email AS creator_email,
        u.role AS creator_role,

        s.id AS seller_id,
        s.store_name,
        b.name AS brand_name

      FROM coupons c
      LEFT JOIN users u ON u.id = c.created_by
      LEFT JOIN sellers s ON s.user_id = c.created_by
      LEFT JOIN brands b ON b.seller_id = s.id
      WHERE c.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Promotion not found",
      });
    }

    return res.json({
      success: true,
      coupon: mapCouponRow(rows[0]),
    });
  } catch (error) {
    console.error("ADMIN GET COUPON DETAILS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching promotion details",
      error: error.message,
    });
  }
};

const adminCreateCoupon = async (req, res) => {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      max_uses,
      min_order_amount,
      valid_from,
      valid_to,
      is_active,
    } = req.body || {};

    if (!code || !discount_type || discount_value === undefined) {
      return res.status(400).json({
        success: false,
        message: "code, discount_type, and discount_value are required",
      });
    }

    if (!["percentage", "fixed"].includes(discount_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount type",
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();

    const [existingRows] = await pool.query(
      `SELECT id FROM coupons WHERE code = ? LIMIT 1`,
      [normalizedCode]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Coupon code already exists",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO coupons (
  code,
  description,
  discount_type,
  discount_value,
  max_uses,
  used_count,
  min_order_amount,
  valid_from,
  valid_to,
  is_active,
  created_by,
  created_at
)
VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, NOW())
      `,
      [
        normalizedCode,
        description || null,
        discount_type,
        Number(discount_value),
        max_uses !== undefined && max_uses !== null && max_uses !== ""
          ? Number(max_uses)
          : null,
        min_order_amount !== undefined &&
        min_order_amount !== null &&
        min_order_amount !== ""
          ? Number(min_order_amount)
          : null,
        valid_from || null,
        valid_to || null,
        is_active ? 1 : 0,
        req.user.id,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Promotion created successfully",
      couponId: result.insertId,
    });
  } catch (error) {
    console.error("ADMIN CREATE COUPON ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating promotion",
      error: error.message,
    });
  }
};

const adminUpdateCouponReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { review_status } = req.body || {};

    if (!["approved", "rejected"].includes(review_status)) {
      return res.status(400).json({
        success: false,
        message: "review_status must be approved or rejected",
      });
    }

    const [couponRows] = await pool.query(
      `SELECT id FROM coupons WHERE id = ? LIMIT 1`,
      [id]
    );

    if (couponRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Promotion not found",
      });
    }

    const nextIsActive = review_status === "approved" ? 1 : 0;

    await pool.query(
      `
      UPDATE coupons
      SET is_active = ?
      WHERE id = ?
      `,
      [nextIsActive, id]
    );

    return res.json({
      success: true,
      message:
        review_status === "approved"
          ? "Promotion approved successfully"
          : "Promotion rejected successfully",
    });
  } catch (error) {
    console.error("ADMIN UPDATE COUPON REVIEW STATUS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while reviewing promotion",
      error: error.message,
    });
  }
};

const adminToggleCouponActive = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body || {};

    if (is_active === undefined) {
      return res.status(400).json({
        success: false,
        message: "is_active is required",
      });
    }

    const [result] = await pool.query(
      `
      UPDATE coupons
      SET is_active = ?
      WHERE id = ?
      `,
      [is_active ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Promotion not found",
      });
    }

    return res.json({
      success: true,
      message: is_active
        ? "Promotion activated successfully"
        : "Promotion deactivated successfully",
    });
  } catch (error) {
    console.error("ADMIN TOGGLE COUPON ACTIVE ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating promotion status",
      error: error.message,
    });
  }
};

module.exports = {
  listCoupons,
  createCoupon,
  updateCouponStatus,
  adminListCoupons,
  adminGetCouponDetails,
  adminCreateCoupon,
  adminUpdateCouponReviewStatus,
  adminToggleCouponActive,
};