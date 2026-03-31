const pool = require('../config/db');

const mapWishlistProductRow = (item) => ({
  id: item.id,
  name: item.name,
  slug: item.slug,
  description: item.description,
  basePrice: Number(item.base_price),
  compareAtPrice: item.compare_at_price
    ? Number(item.compare_at_price)
    : null,
  department: item.department,
  brandId: item.brand_id,
  brand: item.brand,
  categoryId: item.category_id,
  subcategoryId: item.subcategory_id ? Number(item.subcategory_id) : null,
  subcategoryName: item.subcategory_name || null,
  typeId: item.type_id ? Number(item.type_id) : null,
  typeName: item.type_name || null,
  inStock: Number(item.total_stock || 0) > 0,
  imageUrl: item.main_image_url,
  availableSizes: item.sizes_csv
    ? item.sizes_csv.split(',').map((e) => e.trim()).filter(Boolean)
    : [],
  tagIds: item.tag_ids_csv
    ? item.tag_ids_csv.split(',').map((e) => Number(e)).filter(Boolean)
    : [],
  status: item.status,
  isActive: item.is_active,
  createdAt: item.created_at,
});

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('GET WISHLIST USER ID:', userId);

    const [rows] = await pool.query(
      `
      SELECT id, full_name, email, phone_number, role, created_at
      FROM users
      WHERE id = ?
      `,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      user: rows[0],
    });
  } catch (error) {
    console.error('GET PROFILE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

exports.getWishlist = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.slug,
        p.description,
        p.base_price,
        p.compare_at_price,
        p.department,
        p.brand_id,
        b.name AS brand,
        p.category_id,
        p.status,
        p.is_active,
        p.created_at,
        current_cat.name AS current_category_name,
        parent_cat.id AS parent_category_id,
        parent_cat.name AS parent_category_name,
        CASE
          WHEN parent_cat.parent_id IS NULL THEN current_cat.id
          ELSE parent_cat.id
        END AS subcategory_id,
        CASE
          WHEN parent_cat.parent_id IS NULL THEN current_cat.name
          ELSE parent_cat.name
        END AS subcategory_name,
        CASE
          WHEN parent_cat.parent_id IS NULL THEN NULL
          ELSE current_cat.id
        END AS type_id,
        CASE
          WHEN parent_cat.parent_id IS NULL THEN NULL
          ELSE current_cat.name
        END AS type_name,
        (
          SELECT pi.image_url
          FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) AS main_image_url,
        GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR ',') AS sizes_csv,
        GROUP_CONCAT(DISTINCT pti.tag_id ORDER BY pti.tag_id SEPARATOR ',') AS tag_ids_csv,
        COALESCE(SUM(CASE WHEN pv.is_active = 1 THEN pv.stock ELSE 0 END), 0) AS total_stock,
        MAX(uw.created_at) AS wishlist_created_at
      FROM user_wishlist uw
      INNER JOIN products p ON p.id = uw.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN product_variants pv ON pv.product_id = p.id
      LEFT JOIN product_tag_items pti ON pti.product_id = p.id
      LEFT JOIN categories current_cat ON current_cat.id = p.category_id
      LEFT JOIN categories parent_cat ON parent_cat.id = current_cat.parent_id
      WHERE uw.user_id = ?
        AND p.is_active = 1
        AND p.status = 'approved'
      GROUP BY p.id
      ORDER BY wishlist_created_at DESC, p.id DESC
      `,
      [userId]
    );

    return res.json({
      success: true,
      products: rows.map(mapWishlistProductRow),
    });
  } catch (error) {
    console.error('GET WISHLIST ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching wishlist',
      error: error.message,
    });
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    const userId = req.user?.id;
    const productId = Number(req.params.productId || 0);
    console.log('ADD TO WISHLIST => userId:', userId, 'productId', productId);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Valid product id is required',
      });
    }

    const [products] = await pool.query(
      `
      SELECT id
      FROM products
      WHERE id = ?
        AND is_active = 1
        AND status = 'approved'
      LIMIT 1
      `,
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const [existing] = await pool.query(
      `
      SELECT id
      FROM user_wishlist
      WHERE user_id = ? AND product_id = ? AND variant_id IS NULL
      LIMIT 1
      `,
      [userId, productId]
    );

    if (existing.length > 0) {
      return res.json({
        success: true,
        message: 'Product already in wishlist',
      });
    }

    await pool.query(
      `
      INSERT INTO user_wishlist (
        user_id,
        product_id,
        variant_id
      )
      VALUES (?, ?, NULL)
      `,
      [userId, productId]
    );
    console.log('ADD TO WISHLIST INSERTED => userId:', userId, 'productId', productId);

    return res.json({
      success: true,
      message: 'Product added to wishlist',
    });
  } catch (error) {
    console.error('ADD TO WISHLIST ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding to wishlist',
      error: error.message,
    });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user?.id;
    const productId = Number(req.params.productId || 0);
    console.log('REMOVE FROM WISHLIST => userId:', userId, 'productId:', productId);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Valid product id is required',
      });
    }

    await pool.query(
      `
      DELETE FROM user_wishlist
      WHERE user_id = ?
        AND product_id = ?
        AND variant_id IS NULL
      `,
      [userId, productId]
    );

    return res.json({
      success: true,
      message: 'Product removed from wishlist',
    });
  } catch (error) {
    console.error('REMOVE FROM WISHLIST ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while removing from wishlist',
      error: error.message,
    });
  }
};

exports.requestAccountDeletion = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { reason } = req.body || {};

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const [existing] = await pool.query(
      `
      SELECT id, status
      FROM account_deletion_requests
      WHERE user_id = ? AND status = 'pending'
      LIMIT 1
      `,
      [userId]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending deletion request',
      });
    }

    await pool.query(
      `
      INSERT INTO account_deletion_requests (
        user_id,
        reason,
        status
      )
      VALUES (?, ?, 'pending')
      `,
      [userId, reason ? String(reason).trim() : null]
    );

    return res.json({
      success: true,
      message: 'Deletion request submitted successfully',
    });
  } catch (error) {
    console.error('REQUEST ACCOUNT DELETION ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while submitting deletion request',
      error: error.message,
    });
  }
};