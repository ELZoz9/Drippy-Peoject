const pool = require('../config/db');


function slugifyBrand(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function buildAdminSellerDerivedValues(fullName = '') {
  const cleanName = String(fullName || '').trim();
  const fallback = 'Seller';

  const baseName = cleanName || fallback;

  return {
    storeName: cleanName ? `${cleanName} Store` : 'Seller Store',
    brandName: baseName,
    brandSlug: slugifyBrand(baseName),
  };
}

const uploadAdminSellerLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Logo image is required',
      });
    }

    const filePath = `/uploads/categories/${req.file.filename}`;

    return res.json({
      success: true,
      message: 'Seller logo uploaded successfully',
      logoUrl: filePath,
    });
  } catch (error) {
    console.error('UPLOAD ADMIN SELLER LOGO ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading seller logo',
      error: error.message,
    });
  }
};

const listSellers = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        s.id,
        s.user_id,
        s.store_name,
        s.description,
        s.logo_url,
        s.phone,
        s.status,
        s.created_at,
        u.full_name,
        u.email,
        u.status AS user_status,
        b.id AS brand_id,
        b.name AS brand_name,
        b.logo_url AS brand_logo_url,
        COUNT(DISTINCT p.id) AS products_count,
        COUNT(DISTINCT CASE WHEN COALESCE(v.total_stock, 0) > 0 THEN p.id END) AS in_stock_products,
        COUNT(DISTINCT CASE WHEN COALESCE(v.total_stock, 0) <= 0 THEN p.id END) AS out_of_stock_products
      FROM sellers s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN brands b ON b.seller_id = s.id
      LEFT JOIN products p ON p.seller_id = s.id
      LEFT JOIN (
        SELECT
          product_id,
          SUM(stock) AS total_stock
        FROM product_variants
        GROUP BY product_id
      ) v ON v.product_id = p.id
      GROUP BY
        s.id,
        s.user_id,
        s.store_name,
        s.description,
        s.logo_url,
        s.phone,
        s.status,
        s.created_at,
        u.full_name,
        u.email,
        u.status,
        b.id,
        b.name,
        b.logo_url
      ORDER BY s.id DESC
    `);

    return res.json({
      success: true,
      sellers: rows.map((s) => ({
        id: s.id,
        userId: s.user_id,
        storeName: s.store_name,
        description: s.description,
        logoUrl: s.brand_logo_url || s.logo_url || null,
        phone: s.phone,
        status: s.status,
        createdAt: s.created_at,
        fullName: s.full_name,
        email: s.email,
        userStatus: s.user_status,
        productsCount: Number(s.products_count || 0),
        inStockProducts: Number(s.in_stock_products || 0),
        outOfStockProducts: Number(s.out_of_stock_products || 0),
        brand: s.brand_id
          ? {
              id: s.brand_id,
              name: s.brand_name,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error('LIST SELLERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching sellers',
      error: error.message,
    });
  }
};

const updateSellerStatus = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!['pending', 'approved', 'blocked', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid seller status',
      });
    }

    const [sellerRows] = await conn.query(
      `
      SELECT id, user_id
      FROM sellers
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (sellerRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Seller not found',
      });
    }

    const sellerId = sellerRows[0].id;
    const userId = sellerRows[0].user_id;

    await conn.beginTransaction();

    await conn.query(
      `
      UPDATE sellers
      SET status = ?
      WHERE id = ?
      `,
      [status, sellerId]
    );

    let userStatus = 'active';
    if (status === 'pending') userStatus = 'pending';
    if (status === 'blocked' || status === 'rejected') userStatus = 'blocked';

    await conn.query(
      `
      UPDATE users
      SET status = ?
      WHERE id = ?
      `,
      [userStatus, userId]
    );

    const brandIsActive = status === 'approved' ? 1 : 0;
    await conn.query(
      `
      UPDATE brands
      SET is_active = ?
      WHERE seller_id = ?
      `,
      [brandIsActive, sellerId]
    );

    const productIsActive = status === 'approved' ? 1 : 0;
    await conn.query(
      `
      UPDATE products
      SET is_active = ?
      WHERE seller_id = ?
      `,
      [productIsActive, sellerId]
    );

    await conn.commit();

    return res.json({
      success: true,
      message: 'Seller status updated successfully',
    });
  } catch (error) {
    await conn.rollback();
    console.error('UPDATE SELLER STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating seller status',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const listProductsForApproval = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        s.store_name,
        b.name AS brand_name,
        c.name AS category_name
      FROM products p
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.status = 'pending'
      ORDER BY p.id DESC
    `);

    return res.json({
      success: true,
      products: rows.map((p) => ({
        id: p.id,
        sellerId: p.seller_id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        department: p.department,
        categoryId: p.category_id,
        categoryName: p.category_name,
        brandId: p.brand_id,
        brandName: p.brand_name,
        basePrice: Number(p.base_price),
        compareAtPrice: p.compare_at_price
          ? Number(p.compare_at_price)
          : null,
        status: p.status,
        storeName: p.store_name,
      })),
    });
  } catch (error) {
    console.error('LIST PRODUCTS FOR APPROVAL ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching products for approval',
      error: error.message,
    });
  }
};

const updateProductStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    const allowedStatuses = ['draft', 'pending', 'approved', 'rejected', 'inactive'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product status',
      });
    }

    const [productRows] = await pool.query(
      `
      SELECT id, status, published_at
      FROM products
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const product = productRows[0];

    let isActive = 1;
    if (status === 'inactive') {
      isActive = 0;
    }

    let publishedAt = product.published_at || null;
    if (status === 'approved' && !publishedAt) {
      publishedAt = new Date();
    }

    const [result] = await pool.query(
      `
      UPDATE products
      SET
        status = ?,
        is_active = ?,
        published_at = ?,
        updated_at = NOW()
      WHERE id = ?
      `,
      [status, isActive, publishedAt, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    return res.json({
      success: true,
      message: 'Product status updated successfully',
    });
  } catch (error) {
    console.error('UPDATE PRODUCT STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating product status',
      error: error.message,
    });
  }
};

const listCoupons = async (req, res) => {
  try {
    const [rows] = await pool.query(`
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
        s.id AS seller_id,
        s.store_name,
        u.full_name,
        u.email
      FROM coupons c
      LEFT JOIN users u ON u.id = c.created_by
      LEFT JOIN sellers s ON s.user_id = c.created_by
      ORDER BY c.id DESC
    `);

    return res.json({
      success: true,
      coupons: rows.map((coupon) => ({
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
        seller: coupon.seller_id
          ? {
              id: coupon.seller_id,
              storeName: coupon.store_name,
              fullName: coupon.full_name,
              email: coupon.email,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error('LIST COUPONS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching coupons',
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
        message: 'is_active is required',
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
        message: 'Coupon not found',
      });
    }

    return res.json({
      success: true,
      message: is_active
        ? 'Coupon approved and activated successfully'
        : 'Coupon deactivated successfully',
    });
  } catch (error) {
    console.error('UPDATE COUPON STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating coupon status',
      error: error.message,
    });
  }
};


const getAdminDashboardStats = async (req, res) => {
  try {
    const validOrderStatuses = [
      'Being Prepared',
      'Ready for Pickup',
      'Shipped',
      'Delivered',
    ];

    const validItemStatuses = [
      'Being Prepared',
      'Ready For Pickup',
      'Shipped',
      'Delivered',
    ];

    const [[usersRow]] = await pool.query(
      `SELECT COUNT(*) AS total_users FROM users`
    );

    const [[sellersRow]] = await pool.query(
      `SELECT COUNT(*) AS total_sellers FROM sellers`
    );

    const [[pendingSellersRow]] = await pool.query(
      `SELECT COUNT(*) AS pending_sellers FROM sellers WHERE status = 'pending'`
    );

    const [[pendingProductsRow]] = await pool.query(
      `SELECT COUNT(*) AS pending_products FROM products WHERE status = 'pending'`
    );

    const [[ordersRow]] = await pool.query(
      `SELECT COUNT(*) AS total_orders FROM orders`
    );

    const [[revenueRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(grand_total), 0) AS total_revenue
      FROM orders
      WHERE status IN (?)
      `,
      [validOrderStatuses]
    );

    const [[todaySalesRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(grand_total), 0) AS today_sales
      FROM orders
      WHERE status IN (?)
        AND DATE(created_at) = CURDATE()
      `,
      [validOrderStatuses]
    );

    const [[monthSalesRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(grand_total), 0) AS month_sales
      FROM orders
      WHERE status IN (?)
        AND YEAR(created_at) = YEAR(CURDATE())
        AND MONTH(created_at) = MONTH(CURDATE())
      `,
      [validOrderStatuses]
    );

    const [[yearSalesRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(grand_total), 0) AS year_sales
      FROM orders
      WHERE status IN (?)
        AND YEAR(created_at) = YEAR(CURDATE())
      `,
      [validOrderStatuses]
    );

    const [[avgOrderValueRow]] = await pool.query(
      `
      SELECT COALESCE(AVG(grand_total), 0) AS avg_order_value
      FROM orders
      WHERE status IN (?)
      `,
      [validOrderStatuses]
    );

    const [[signups24hRow]] = await pool.query(
      `
      SELECT COUNT(*) AS signups_24h
      FROM users
      WHERE created_at >= NOW() - INTERVAL 1 DAY
      `
    );

    const [[signups7dRow]] = await pool.query(
      `
      SELECT COUNT(*) AS signups_7d
      FROM users
      WHERE created_at >= NOW() - INTERVAL 7 DAY
      `
    );

    const [[signups30dRow]] = await pool.query(
      `
      SELECT COUNT(*) AS signups_30d
      FROM users
      WHERE created_at >= NOW() - INTERVAL 30 DAY
      `
    );

    const [[active24hRow]] = await pool.query(
      `
      SELECT COUNT(*) AS active_24h
      FROM users
      WHERE last_login_at IS NOT NULL
        AND last_login_at >= NOW() - INTERVAL 1 DAY
      `
    );

    const [[active7dRow]] = await pool.query(
      `
      SELECT COUNT(*) AS active_7d
      FROM users
      WHERE last_login_at IS NOT NULL
        AND last_login_at >= NOW() - INTERVAL 7 DAY
      `
    );

    const [[active30dRow]] = await pool.query(
      `
      SELECT COUNT(*) AS active_30d
      FROM users
      WHERE last_login_at IS NOT NULL
        AND last_login_at >= NOW() - INTERVAL 30 DAY
      `
    );

    const [roleRows] = await pool.query(
      `
      SELECT role, COUNT(*) AS total
      FROM users
      GROUP BY role
      `
    );

    const [statusRows] = await pool.query(
      `
      SELECT status, COUNT(*) AS total
      FROM users
      GROUP BY status
      `
    );

    const [genderRows] = await pool.query(
      `
      SELECT
        COALESCE(gender, 'unspecified') AS gender,
        COUNT(*) AS total
      FROM users
      GROUP BY COALESCE(gender, 'unspecified')
      `
    );

    const [orderStatusRows] = await pool.query(
      `
      SELECT status, COUNT(*) AS total
      FROM orders
      GROUP BY status
      ORDER BY total DESC
      `
    );

    const [salesByCategoryRows] = await pool.query(
      `
      SELECT
        c.id AS category_id,
        c.name AS category_name,
        pc.id AS parent_category_id,
        pc.name AS parent_category_name,
        COALESCE(SUM(oi.line_total), 0) AS revenue,
        COALESCE(SUM(oi.qty), 0) AS qty_sold
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories pc ON pc.id = c.parent_id
      WHERE oi.status IN (?)
      GROUP BY
        c.id,
        c.name,
        pc.id,
        pc.name
      ORDER BY revenue DESC
      LIMIT 10
      `,
      [validItemStatuses]
    );

    const [topProductsRows] = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.sku,
        s.store_name,
        COALESCE(SUM(oi.qty), 0) AS qty_sold,
        COALESCE(SUM(oi.line_total), 0) AS revenue
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      WHERE oi.status IN (?)
      GROUP BY
        p.id,
        p.name,
        p.sku,
        s.store_name
      ORDER BY qty_sold DESC, revenue DESC
      LIMIT 5
      `,
      [validItemStatuses]
    );

    const [topSellersRows] = await pool.query(
      `
      SELECT
        s.id,
        s.store_name,
        b.name AS brand_name,
        COALESCE(SUM(oi.line_total), 0) AS revenue,
        COALESCE(SUM(oi.qty), 0) AS items_sold,
        COUNT(DISTINCT oi.order_id) AS orders_count
      FROM sellers s
      LEFT JOIN brands b ON b.seller_id = s.id
      LEFT JOIN order_items oi
        ON oi.seller_id = s.id
        AND oi.status IN (?)
      GROUP BY
        s.id,
        s.store_name,
        b.name
      ORDER BY revenue DESC, items_sold DESC
      LIMIT 5
      `,
      [validItemStatuses]
    );

    const [topBrandsRows] = await pool.query(
      `
      SELECT
        b.id,
        b.name,
        COALESCE(SUM(oi.line_total), 0) AS revenue,
        COALESCE(SUM(oi.qty), 0) AS items_sold
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id
      LEFT JOIN order_items oi
        ON oi.product_id = p.id
        AND oi.status IN (?)
      GROUP BY
        b.id,
        b.name
      ORDER BY revenue DESC, items_sold DESC
      LIMIT 5
      `,
      [validItemStatuses]
    );

    const [lowStockRows] = await pool.query(
      `
      SELECT
        pv.id,
        pv.product_id,
        pv.sku,
        pv.size,
        pv.color,
        COALESCE(pv.stock, 0) AS stock,
        p.name AS product_name
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE COALESCE(pv.stock, 0) > 0
        AND COALESCE(pv.stock, 0) <= 5
      ORDER BY pv.stock ASC, pv.id DESC
      LIMIT 10
      `
    );

    const [[outOfStockRow]] = await pool.query(
      `
      SELECT COUNT(*) AS out_of_stock_variants
      FROM product_variants
      WHERE COALESCE(stock, 0) <= 0
      `
    );

    const [wishlistRows] = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.sku,
        COUNT(uw.id) AS wishlist_count
      FROM user_wishlist uw
      JOIN products p ON p.id = uw.product_id
      GROUP BY
        p.id,
        p.name,
        p.sku
      ORDER BY wishlist_count DESC
      LIMIT 5
      `
    );

    const [recentUsersRows] = await pool.query(
      `
      SELECT
        id,
        full_name,
        email,
        role,
        status,
        created_at
      FROM users
      ORDER BY id DESC
      LIMIT 5
      `
    );

    const [recentOrdersRows] = await pool.query(
      `
      SELECT
        id,
        order_number,
        full_name,
        grand_total,
        status,
        created_at
      FROM orders
      ORDER BY id DESC
      LIMIT 5
      `
    );

    const [eventTypeRows] = await pool.query(
      `
      SELECT
        event_type,
        COUNT(*) AS total
      FROM app_events
      GROUP BY event_type
      ORDER BY total DESC
      LIMIT 8
      `
    );

    const roleMap = {
      user: 0,
      seller: 0,
      admin: 0,
    };

    roleRows.forEach((row) => {
      roleMap[row.role] = Number(row.total || 0);
    });

    const statusMap = {
      active: 0,
      pending: 0,
      blocked: 0,
    };

    statusRows.forEach((row) => {
      statusMap[row.status] = Number(row.total || 0);
    });

    const genderMap = {
      male: 0,
      female: 0,
      unspecified: 0,
    };

    genderRows.forEach((row) => {
      genderMap[row.gender] = Number(row.total || 0);
    });

    return res.json({
      success: true,
      stats: {
        totalUsers: Number(usersRow.total_users || 0),
        totalSellers: Number(sellersRow.total_sellers || 0),
        pendingSellers: Number(pendingSellersRow.pending_sellers || 0),
        pendingProducts: Number(pendingProductsRow.pending_products || 0),
        totalOrders: Number(ordersRow.total_orders || 0),
        totalRevenue: Number(revenueRow.total_revenue || 0),

        sales: {
          today: Number(todaySalesRow.today_sales || 0),
          month: Number(monthSalesRow.month_sales || 0),
          year: Number(yearSalesRow.year_sales || 0),
          averageOrderValue: Number(avgOrderValueRow.avg_order_value || 0),
        },

        users: {
          signups: {
            last24h: Number(signups24hRow.signups_24h || 0),
            last7d: Number(signups7dRow.signups_7d || 0),
            last30d: Number(signups30dRow.signups_30d || 0),
          },
          active: {
            last24h: Number(active24hRow.active_24h || 0),
            last7d: Number(active7dRow.active_7d || 0),
            last30d: Number(active30dRow.active_30d || 0),
          },
          roles: roleMap,
          statuses: statusMap,
          genders: genderMap,
        },

        orders: {
          breakdown: orderStatusRows.map((row) => ({
            status: row.status,
            total: Number(row.total || 0),
          })),
          recent: recentOrdersRows.map((row) => ({
            id: row.id,
            orderNumber: row.order_number,
            fullName: row.full_name,
            grandTotal: Number(row.grand_total || 0),
            status: row.status,
            createdAt: row.created_at,
          })),
        },

        products: {
          salesByCategory: salesByCategoryRows.map((row) => ({
            categoryId: row.category_id,
            categoryName: row.category_name,
            parentCategoryId: row.parent_category_id,
            parentCategoryName: row.parent_category_name,
            revenue: Number(row.revenue || 0),
            qtySold: Number(row.qty_sold || 0),
          })),
          topProducts: topProductsRows.map((row) => ({
            id: row.id,
            name: row.name,
            sku: row.sku,
            storeName: row.store_name,
            qtySold: Number(row.qty_sold || 0),
            revenue: Number(row.revenue || 0),
          })),
          lowStockVariants: lowStockRows.map((row) => ({
            id: row.id,
            productId: row.product_id,
            productName: row.product_name,
            sku: row.sku,
            size: row.size,
            color: row.color,
            stock: Number(row.stock || 0),
          })),
          outOfStockVariants: Number(outOfStockRow.out_of_stock_variants || 0),
          mostWishlisted: wishlistRows.map((row) => ({
            id: row.id,
            name: row.name,
            sku: row.sku,
            wishlistCount: Number(row.wishlist_count || 0),
          })),
        },

        topSellers: topSellersRows.map((row) => ({
          id: row.id,
          storeName: row.store_name,
          brandName: row.brand_name,
          revenue: Number(row.revenue || 0),
          itemsSold: Number(row.items_sold || 0),
          ordersCount: Number(row.orders_count || 0),
        })),

        topBrands: topBrandsRows.map((row) => ({
          id: row.id,
          name: row.name,
          revenue: Number(row.revenue || 0),
          itemsSold: Number(row.items_sold || 0),
        })),

        recentUsers: recentUsersRows.map((row) => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          role: row.role,
          status: row.status,
          createdAt: row.created_at,
        })),

        behavior: {
          topEventTypes: eventTypeRows.map((row) => ({
            eventType: row.event_type,
            total: Number(row.total || 0),
          })),
        },
      },
    });
  } catch (error) {
    console.error('GET ADMIN DASHBOARD STATS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching admin dashboard stats',
      error: error.message,
    });
  }
};



const getAdminPlatformAnalytics = async (req, res) => {
  try {
    const [[usersSummaryRow]] = await pool.query(`
      SELECT
        COUNT(*) AS total_users,
        SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS customers_count,
        SUM(CASE WHEN role = 'seller' THEN 1 ELSE 0 END) AS sellers_count,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS admins_count,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_users,
        SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) AS blocked_users
      FROM users
    `);

    const [[ordersSummaryRow]] = await pool.query(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(grand_total), 0) AS total_sales,
        COALESCE(AVG(grand_total), 0) AS average_order_value
      FROM orders
    `);

    const [orderStatusRows] = await pool.query(`
      SELECT
        status,
        COUNT(*) AS total
      FROM orders
      GROUP BY status
      ORDER BY total DESC
    `);

    const [topSellersRows] = await pool.query(`
      SELECT
        s.id,
        s.store_name,
        b.name AS brand_name,
        COUNT(DISTINCT oi.order_id) AS total_orders,
        COALESCE(SUM(oi.line_total), 0) AS total_revenue,
        COALESCE(SUM(oi.qty), 0) AS total_items_sold
      FROM sellers s
      LEFT JOIN brands b
        ON b.seller_id = s.id
      LEFT JOIN order_items oi
        ON oi.seller_id = s.id
       AND oi.status IN ('Being Prepared', 'Ready For Pickup', 'Shipped', 'Delivered')
      GROUP BY
        s.id,
        s.store_name,
        b.name
      ORDER BY total_revenue DESC, total_orders DESC, s.id DESC
      LIMIT 5
    `);

    const [topProductsRows] = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.sku,
        s.store_name,
        COALESCE(SUM(oi.qty), 0) AS total_qty_sold,
        COALESCE(SUM(oi.line_total), 0) AS total_revenue
      FROM products p
      LEFT JOIN sellers s
        ON s.id = p.seller_id
      LEFT JOIN order_items oi
        ON oi.product_id = p.id
       AND oi.status IN ('Being Prepared', 'Ready For Pickup', 'Shipped', 'Delivered')
      GROUP BY
        p.id,
        p.name,
        p.sku,
        s.store_name
      ORDER BY total_qty_sold DESC, total_revenue DESC, p.id DESC
      LIMIT 5
    `);

    const [recentUsersRows] = await pool.query(`
      SELECT
        id,
        full_name,
        email,
        role,
        status,
        created_at
      FROM users
      ORDER BY created_at DESC, id DESC
      LIMIT 5
    `);

    return res.json({
      success: true,
      analytics: {
        userBehavior: {
          totalUsers: Number(usersSummaryRow.total_users || 0),
          customersCount: Number(usersSummaryRow.customers_count || 0),
          sellersCount: Number(usersSummaryRow.sellers_count || 0),
          adminsCount: Number(usersSummaryRow.admins_count || 0),
          activeUsers: Number(usersSummaryRow.active_users || 0),
          pendingUsers: Number(usersSummaryRow.pending_users || 0),
          blockedUsers: Number(usersSummaryRow.blocked_users || 0),
          recentUsers: recentUsersRows.map((user) => ({
            id: user.id,
            fullName: user.full_name,
            email: user.email,
            role: user.role,
            status: user.status,
            createdAt: user.created_at,
          })),
        },
        sales: {
          totalOrders: Number(ordersSummaryRow.total_orders || 0),
          totalSales: Number(ordersSummaryRow.total_sales || 0),
          averageOrderValue: Number(ordersSummaryRow.average_order_value || 0),
          orderStatuses: orderStatusRows.map((row) => ({
            status: row.status,
            total: Number(row.total || 0),
          })),
          topProducts: topProductsRows.map((product) => ({
            id: product.id,
            name: product.name,
            sku: product.sku,
            storeName: product.store_name,
            totalQtySold: Number(product.total_qty_sold || 0),
            totalRevenue: Number(product.total_revenue || 0),
          })),
        },
        topSellers: topSellersRows.map((seller) => ({
          id: seller.id,
          storeName: seller.store_name,
          brandName: seller.brand_name,
          totalOrders: Number(seller.total_orders || 0),
          totalRevenue: Number(seller.total_revenue || 0),
          totalItemsSold: Number(seller.total_items_sold || 0),
        })),
      },
    });
  } catch (error) {
    console.error('GET ADMIN PLATFORM ANALYTICS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching platform analytics',
      error: error.message,
    });
  }
};

const getSellerDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `
      SELECT
        s.id,
        s.user_id,
        s.store_name,
        s.description,
        s.logo_url,
        s.phone,
        s.status,
        s.created_at,
        u.full_name,
        u.email,
        u.status AS user_status,
        b.id AS brand_id,
        b.name AS brand_name,
        b.slug AS brand_slug,
        b.logo_url AS brand_logo_url,
        b.cover_image_url,
        b.description AS brand_description,
        b.is_featured,
        b.is_active
      FROM sellers s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN brands b ON b.seller_id = s.id
      WHERE s.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Seller not found',
      });
    }

    const seller = rows[0];

    const [[productsRow]] = await pool.query(
      `
      SELECT COUNT(*) AS total_products
      FROM products
      WHERE seller_id = ?
      `,
      [seller.id]
    );

    const [[ordersRow]] = await pool.query(
      `
      SELECT COUNT(DISTINCT order_id) AS total_orders
      FROM order_items
      WHERE seller_id = ?
      `,
      [seller.id]
    );

    const [[revenueRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(line_total), 0) AS total_revenue
      FROM order_items
      WHERE seller_id = ?
        AND status IN ('Being Prepared', 'Ready For Pickup', 'Shipped', 'Delivered')
      `,
      [seller.id]
    );

    return res.json({
      success: true,
      seller: {
        id: seller.id,
        userId: seller.user_id,
        storeName: seller.store_name,
        description: seller.description,
        logoUrl: seller.logo_url,
        phone: seller.phone,
        status: seller.status,
        createdAt: seller.created_at,
        fullName: seller.full_name,
        email: seller.email,
        userStatus: seller.user_status,
        brand: seller.brand_id
          ? {
              id: seller.brand_id,
              name: seller.brand_name,
              slug: seller.brand_slug,
              logoUrl: seller.brand_logo_url,
              coverImageUrl: seller.cover_image_url,
              description: seller.brand_description,
              isFeatured: seller.is_featured,
              isActive: seller.is_active,
            }
          : null,
        stats: {
          totalProducts: Number(productsRow.total_products || 0),
          totalOrders: Number(ordersRow.total_orders || 0),
          totalRevenue: Number(revenueRow.total_revenue || 0),
        },
        compliance: {
          identityVerified: seller.status === 'approved',
          brandLinked: !!seller.brand_id,
          hasProducts: Number(productsRow.total_products || 0) > 0,
          accountActive: seller.user_status === 'active',
        },
        disputes: [],
      },
    });
  } catch (error) {
    console.error('GET SELLER DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller details',
      error: error.message,
    });
  }
};

const addSellerByAdmin = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const {
      full_name,
      email,
      password,
      phone,
      description,
      logo_url,
    } = req.body || {};

    if (!full_name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'full_name, email, password, and phone are required',
      });
    }

    const bcrypt = require('bcryptjs');

    const [existingUsers] = await conn.query(
      `SELECT id FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    const derived = buildAdminSellerDerivedValues(full_name);

    await conn.beginTransaction();

    const hashedPassword = await bcrypt.hash(password, 10);

    const [userResult] = await conn.query(
      `
      INSERT INTO users (
        full_name,
        email,
        password_hash,
        phone_number,
        role,
        status,
        created_at
      )
      VALUES (?, ?, ?, ?, 'seller', 'active', NOW())
      `,
      [full_name, email, hashedPassword, phone]
    );

    const userId = userResult.insertId;

    const [sellerResult] = await conn.query(
      `
      INSERT INTO sellers (
        user_id,
        store_name,
        description,
        logo_url,
        phone,
        status,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, 'approved', NOW())
      `,
      [
        userId,
        derived.storeName,
        description || null,
        logo_url || null,
        phone,
      ]
    );

    const sellerId = sellerResult.insertId;

    await conn.query(
      `
      INSERT INTO brands (
        name,
        slug,
        logo_url,
        description,
        is_featured,
        is_active,
        created_by,
        created_at,
        updated_at,
        seller_id
      )
      VALUES (?, ?, ?, ?, 0, 1, ?, NOW(), NOW(), ?)
      `,
      [
        derived.brandName,
        derived.brandSlug || null,
        logo_url || null,
        description || null,
        req.user.id,
        sellerId,
      ]
    );

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: 'Seller added successfully',
      sellerId,
      userId,
    });
  } catch (error) {
    await conn.rollback();
    console.error('ADD SELLER BY ADMIN ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding seller',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const listUsers = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        full_name,
        email,
        role,
        status,
        phone_number,
        created_at
      FROM users
      ORDER BY id DESC
    `);

    return res.json({
      success: true,
      users: rows.map((u) => ({
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        status: u.status,
        phone_number: u.phone_number,
        created_at: u.created_at,
      })),
    });
  } catch (error) {
    console.error('LIST USERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching users',
      error: error.message,
    });
  }
};

const addUserByAdmin = async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');

    const {
      full_name,
      email,
      password,
      phone,
      role,
      status,
    } = req.body || {};

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'full_name, email, and password are required',
      });
    }

    const safeRole = ['user', 'seller', 'admin'].includes(role) ? role : 'user';
    const safeStatus = ['active', 'blocked', 'pending'].includes(status)
      ? status
      : 'active';

    const [existingUsers] = await pool.query(
      `SELECT id FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    if (phone) {
      const [existingPhones] = await pool.query(
        `SELECT id FROM users WHERE phone_number = ? LIMIT 1`,
        [phone]
      );

      if (existingPhones.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Phone number already exists',
        });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `
      INSERT INTO users (
        full_name,
        email,
        password_hash,
        phone_number,
        role,
        status,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        full_name,
        email,
        passwordHash,
        phone || null,
        safeRole,
        safeStatus,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'User added successfully',
      userId: result.insertId,
    });
  } catch (error) {
    console.error('ADD USER BY ADMIN ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding user',
      error: error.message,
    });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!['active', 'blocked', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user status',
      });
    }

    const [result] = await pool.query(
      `UPDATE users SET status = ? WHERE id = ?`,
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      message: 'User status updated successfully',
    });
  } catch (error) {
    console.error('UPDATE USER STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating user status',
      error: error.message,
    });
  }
};

const verifyUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      `
      UPDATE users
      SET status = 'active'
      WHERE id = ?
      `,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      message: 'User verified successfully',
    });
  } catch (error) {
    console.error('VERIFY USER BY ADMIN ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while verifying user',
      error: error.message,
    });
  }
};

const listAllProductsForAdmin = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.is_active,
        p.created_at,

        s.store_name,
        b.name AS brand_name,
        c.name AS category_name,
        pc.name AS parent_category_name,

        pi.image_url AS main_image,

        COUNT(DISTINCT pv.id) AS variant_count,
        COALESCE(SUM(pv.stock), 0) AS total_stock,
        GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR '||') AS sizes_raw,
        GROUP_CONCAT(DISTINCT pv.color ORDER BY pv.color SEPARATOR '||') AS colors_raw

      FROM products p
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories pc ON pc.id = c.parent_id
      LEFT JOIN product_images pi
        ON pi.product_id = p.id AND pi.is_main = 1
      LEFT JOIN product_variants pv
        ON pv.product_id = p.id

      GROUP BY
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.is_active,
        p.created_at,
        s.store_name,
        b.name,
        c.name,
        pc.name,
        pi.image_url

      ORDER BY p.id DESC
    `);

    return res.json({
      success: true,
      products: rows.map((p) => ({
        id: p.id,
        sellerId: p.seller_id,
        storeName: p.store_name,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        department: p.department,
        categoryId: p.category_id,
        categoryName: p.category_name,
        parentCategoryName: p.parent_category_name,
        brandId: p.brand_id,
        brandName: p.brand_name,
        basePrice: Number(p.base_price || 0),
        compareAtPrice: p.compare_at_price ? Number(p.compare_at_price) : null,
        status: p.status,
        isActive: Number(p.is_active || 0),
        createdAt: p.created_at,
        mainImage: p.main_image,
        image: p.main_image,
        variantCount: Number(p.variant_count || 0),
        totalStock: Number(p.total_stock || 0),
        sizes: p.sizes_raw ? p.sizes_raw.split("||").filter(Boolean) : [],
        colors: p.colors_raw ? p.colors_raw.split("||").filter(Boolean) : [],
      })),
    });
  } catch (error) {
    console.error("LIST ALL PRODUCTS FOR ADMIN ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching admin products",
      error: error.message,
    });
  }
};

const getAdminProductVariants = async (req, res) => {
  try {
    const { id } = req.params;

    const [productRows] = await pool.query(
      `
      SELECT id
      FROM products
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const [variants] = await pool.query(
      `
      SELECT
        id,
        product_id,
        sku,
        size,
        color,
        price,
        stock,
        is_active,
        created_at,
        updated_at
      FROM product_variants
      WHERE product_id = ?
      ORDER BY id DESC
      `,
      [id]
    );

    return res.json({
      success: true,
      variants: variants.map((v) => ({
        id: v.id,
        productId: v.product_id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        price: v.price ? Number(v.price) : null,
        stock: Number(v.stock || 0),
        isActive: v.is_active,
        createdAt: v.created_at,
        updatedAt: v.updated_at,
      })),
    });
  } catch (error) {
    console.error('GET ADMIN PRODUCT VARIANTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching product variants',
      error: error.message,
    });
  }
};

const updateAdminProductVariant = async (req, res) => {
  try {
    const { id, variantId } = req.params;
    const { sku, size, color, price, stock, is_active } = req.body || {};

    const [productRows] = await pool.query(
      `
      SELECT id
      FROM products
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const [variantRows] = await pool.query(
      `
      SELECT id
      FROM product_variants
      WHERE id = ? AND product_id = ?
      LIMIT 1
      `,
      [variantId, id]
    );

    if (variantRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found for this product',
      });
    }

    const [result] = await pool.query(
      `
      UPDATE product_variants
      SET
        sku = COALESCE(?, sku),
        size = COALESCE(?, size),
        color = COALESCE(?, color),
        price = COALESCE(?, price),
        stock = COALESCE(?, stock),
        is_active = COALESCE(?, is_active),
        updated_at = NOW()
      WHERE id = ? AND product_id = ?
      `,
      [
        sku || null,
        size || null,
        color || null,
        price !== undefined ? Number(price) : null,
        stock !== undefined ? Number(stock) : null,
        is_active !== undefined ? Number(is_active) : null,
        variantId,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found or not updated',
      });
    }

    return res.json({
      success: true,
      message: 'Product variant updated successfully',
    });
  } catch (error) {
    console.error('UPDATE ADMIN PRODUCT VARIANT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating variant',
      error: error.message,
    });
  }
};

const listAdminOrders = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.payment_method,
        o.payment_status,
        o.status,
        o.subtotal,
        o.shipment,
        o.discount,
        o.grand_total,
        COUNT(DISTINCT oi.id) AS items_count,
        COALESCE(SUM(oi.line_total), 0) AS items_total,
        COUNT(DISTINCT oi.seller_id) AS sellers_count
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      GROUP BY
        o.id,
        o.order_number,
        o.created_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.payment_method,
        o.payment_status,
        o.status,
        o.subtotal,
        o.shipment,
        o.discount,
        o.grand_total
      ORDER BY o.id DESC
    `);

    const [[totalsRow]] = await pool.query(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(grand_total), 0) AS total_sales,
        SUM(CASE WHEN status IN ('Pending Payment', 'Being Prepared', 'Ready for Pickup', 'Shipped') THEN 1 ELSE 0 END) AS open_orders,
        SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END) AS shipped_orders,
        SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_orders,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_orders
      FROM orders
    `);

    return res.json({
      success: true,
      summary: {
        totalOrders: Number(totalsRow.total_orders || 0),
        totalSales: Number(totalsRow.total_sales || 0),
        openOrders: Number(totalsRow.open_orders || 0),
        shippedOrders: Number(totalsRow.shipped_orders || 0),
        deliveredOrders: Number(totalsRow.delivered_orders || 0),
        cancelledOrders: Number(totalsRow.cancelled_orders || 0),
      },
      orders: rows.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        createdAt: o.created_at,
        fullName: o.full_name,
        phone: o.phone,
        city: o.city,
        deliveryAddress: o.delivery_address,
        paymentMethod: o.payment_method,
        paymentStatus: o.payment_status,
        status: o.status,
        subtotal: Number(o.subtotal || 0),
        shipment: Number(o.shipment || 0),
        discount: Number(o.discount || 0),
        grandTotal: Number(o.grand_total || 0),
        itemsCount: Number(o.items_count || 0),
        itemsTotal: Number(o.items_total || 0),
        sellersCount: Number(o.sellers_count || 0),
      })),
    });
  } catch (error) {
    console.error('LIST ADMIN ORDERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching admin orders',
      error: error.message,
    });
  }
};

const getAdminOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const [orders] = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.updated_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.notes,
        o.payment_method,
        o.payment_status,
        o.status,
        o.subtotal,
        o.shipment,
        o.discount,
        o.grand_total,
        u.id AS user_id,
        u.full_name AS user_full_name,
        u.email AS user_email
      FROM orders o
      LEFT JOIN users u ON u.id = o.user_id
      WHERE o.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const order = orders[0];

    const [items] = await pool.query(
      `
      SELECT
        oi.id,
        oi.order_id,
        oi.seller_id,
        oi.product_id,
        oi.product_name,
        oi.product_image,
        oi.unit_price,
        oi.qty,
        oi.size_value,
        oi.color_value,
        oi.line_total,
        oi.status,
        oi.variant_id,
        oi.variant_label,
        oi.shipping_provider,
        oi.shipping_company,
        oi.tracking_number,
        oi.ready_for_pickup_at,
        oi.shipped_at,
        oi.delivered_at,
        oi.cancelled_at,
        oi.cancellation_reason,
        s.store_name
      FROM order_items oi
      LEFT JOIN sellers s ON s.id = oi.seller_id
      WHERE oi.order_id = ?
      ORDER BY oi.id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        fullName: order.full_name,
        phone: order.phone,
        city: order.city,
        deliveryAddress: order.delivery_address,
        notes: order.notes,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        status: order.status,
        subtotal: Number(order.subtotal || 0),
        shipment: Number(order.shipment || 0),
        discount: Number(order.discount || 0),
        grandTotal: Number(order.grand_total || 0),
        user: order.user_id
          ? {
              id: order.user_id,
              fullName: order.user_full_name,
              email: order.user_email,
            }
          : null,
        items: items.map((item) => ({
          id: item.id,
          orderId: item.order_id,
          sellerId: item.seller_id,
          storeName: item.store_name,
          productId: item.product_id,
          name: item.product_name,
          image: item.product_image,
          price: Number(item.unit_price || 0),
          qty: Number(item.qty || 0),
          size: item.size_value,
          color: item.color_value,
          lineTotal: Number(item.line_total || 0),
          status: item.status,
          variantId: item.variant_id,
          variantLabel: item.variant_label,
          shipment: {
            shippingProvider: item.shipping_provider,
            shippingCompany: item.shipping_company,
            trackingNumber: item.tracking_number,
            readyForPickupAt: item.ready_for_pickup_at,
            shippedAt: item.shipped_at,
            deliveredAt: item.delivered_at,
            cancelledAt: item.cancelled_at,
            cancellationReason: item.cancellation_reason,
          },
        })),
      },
    });
  } catch (error) {
    console.error('GET ADMIN ORDER DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching admin order details',
      error: error.message,
    });
  }
};

const updateAdminOrderItemStatus = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { status } = req.body || {};

    const allowedStatuses = [
      'Being Prepared',
      'Ready for Pickup',
      'Ready For Pickup',
      'Shipped',
      'Delivered',
      'Cancelled',
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order item status',
      });
    }

    const [itemRows] = await pool.query(
      `
      SELECT id, order_id
      FROM order_items
      WHERE id = ?
      LIMIT 1
      `,
      [itemId]
    );

    if (itemRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order item not found',
      });
    }

    const orderItem = itemRows[0];
    

   let readyForPickupAt = null;
    let shippedAt = null;
    let deliveredAt = null;
    let cancelledAt = null;

    if (status === 'Ready For Pickup') {
      readyForPickupAt = new Date();
    }

    if (status === 'Shipped') {
      shippedAt = new Date();
    }

    if (status === 'Delivered') {
      deliveredAt = new Date();
    }

    if (status === 'Cancelled') {
      cancelledAt = new Date();}

    const now = new Date();

    await pool.query(
      `
      UPDATE order_items
      SET
        status = ?,
        ready_for_pickup_at = CASE
          WHEN ? IN ('Ready for Pickup', 'Ready For Pickup') THEN COALESCE(ready_for_pickup_at, ?)
          ELSE ready_for_pickup_at
        END,
        shipped_at = CASE
          WHEN ? = 'Shipped' THEN COALESCE(shipped_at, ?)
          ELSE shipped_at
        END,
        delivered_at = CASE
          WHEN ? = 'Delivered' THEN COALESCE(delivered_at, ?)
          ELSE delivered_at
        END,
        cancelled_at = CASE
          WHEN ? = 'Cancelled' THEN COALESCE(cancelled_at, ?)
          ELSE cancelled_at
        END,
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        status,
        status,
        now,
        status,
        now,
        status,
        now,
        status,
        now,
        itemId,
      ]
    );

    const [statusesRows] = await pool.query(
      `
      SELECT status
      FROM order_items
      WHERE order_id = ?
      `,
      [orderItem.order_id]
    );


    let nextOrderStatus = 'Being Prepared';

    const statuses = statusesRows.map((row) => row.status);


    if (statuses.every((s) => s === 'Cancelled')) {
      nextOrderStatus = 'Cancelled';
    } else if (statuses.every((s) => s === 'Delivered')) {
      nextOrderStatus = 'Delivered';
    } else if (statuses.some((s) => s === 'Shipped' || s === 'Delivered')) {
      nextOrderStatus = 'Shipped';
    } else if (statuses.some((s) => s === 'Ready for Pickup' || s === 'Ready For Pickup')) {
      nextOrderStatus = 'Ready for Pickup';
    } else if (statuses.some((s) => s === 'Pending Payment')) {
      nextOrderStatus = 'Pending Payment';
    }

    await pool.query(
      `
      UPDATE orders
      SET status = ?, updated_at = NOW()
      WHERE id = ?
      `,
      [nextOrderStatus, orderItem.order_id]
    );

    return res.json({
      success: true,
      message: 'Order item status updated successfully',
    });
  } catch (error) {
    console.error('UPDATE ADMIN ORDER ITEM STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating order item status',
      error: error.message,
    });
  }
};

const listAdminNotifications = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        n.id,
        n.target_type,
        n.user_id,
        n.seller_id,
        n.title,
        n.body,
        n.image_url,
        n.click_action,
        n.is_read,
        n.read_at,
        n.created_at,
        n.updated_at,

        u.full_name AS user_name,
        u.email AS user_email,

        s.store_name AS seller_store_name,
        su.full_name AS seller_owner_name,
        su.email AS seller_owner_email

      FROM notifications n
      LEFT JOIN users u
        ON u.id = n.user_id
      LEFT JOIN sellers s
        ON s.id = n.seller_id
      LEFT JOIN users su
        ON su.id = s.user_id
      ORDER BY n.id DESC
    `);

    return res.json({
      success: true,
      notifications: rows.map((row) => ({
        id: row.id,
        targetType: row.target_type,
        userId: row.user_id,
        sellerId: row.seller_id,
        title: row.title,
        body: row.body,
        imageUrl: row.image_url,
        clickAction: row.click_action,
        isRead: Number(row.is_read || 0),
        readAt: row.read_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        target: {
          user:
            row.user_id
              ? {
                  id: row.user_id,
                  name: row.user_name,
                  email: row.user_email,
                }
              : null,
          seller:
            row.seller_id
              ? {
                  id: row.seller_id,
                  storeName: row.seller_store_name,
                  ownerName: row.seller_owner_name,
                  ownerEmail: row.seller_owner_email,
                }
              : null,
        },
      })),
    });
  } catch (error) {
    console.error("LIST ADMIN NOTIFICATIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching notifications",
      error: error.message,
    });
  }
};

const createAdminNotification = async (req, res) => {
  try {
    const {
      target_type,
      user_id,
      seller_id,
      title,
      body,
      image_url,
      click_action,
    } = req.body || {};

    const allowedTargetTypes = ["user", "seller", "all_users", "all_sellers"];

    if (!allowedTargetTypes.includes(target_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid target_type",
      });
    }

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: "title and body are required",
      });
    }

    if (target_type === "user" && !user_id) {
      return res.status(400).json({
        success: false,
        message: "user_id is required when target_type = user",
      });
    }

    if (target_type === "seller" && !seller_id) {
      return res.status(400).json({
        success: false,
        message: "seller_id is required when target_type = seller",
      });
    }

    if (target_type === "user") {
      const [userRows] = await pool.query(
        `SELECT id FROM users WHERE id = ? LIMIT 1`,
        [user_id]
      );

      if (userRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }
    }

    if (target_type === "seller") {
      const [sellerRows] = await pool.query(
        `SELECT id FROM sellers WHERE id = ? LIMIT 1`,
        [seller_id]
      );

      if (sellerRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Seller not found",
        });
      }
    }

    const [result] = await pool.query(
      `
      INSERT INTO notifications (
        target_type,
        user_id,
        seller_id,
        title,
        body,
        image_url,
        click_action,
        is_read,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, NOW())
      `,
      [
        target_type,
        target_type === "user" ? Number(user_id) : null,
        target_type === "seller" ? Number(seller_id) : null,
        title,
        body,
        image_url || null,
        click_action || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Notification created successfully",
      notificationId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE ADMIN NOTIFICATION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating notification",
      error: error.message,
    });
  }
};

const mapCategoryNode = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  parentId: row.parent_id,
  imageUrl: row.image_url,
  sortOrder: Number(row.sort_order || 0),
  isFeatured: Number(row.is_featured || 0),
  isActive: Number(row.is_active || 0),
  createdAt: row.created_at,
  children: [],
});


const mapAdminCategoryNode = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  audience: row.audience,
  parentId: row.parent_id,
  imageUrl: row.image_url,
  sortOrder: Number(row.sort_order || 0),
  isFeatured: Number(row.is_featured || 0),
  isActive: Number(row.is_active || 0),
  createdAt: row.created_at,
  children: [],
});

const getAdminCategoryTree = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        name,
        slug,
        audience,
        parent_id,
        image_url,
        sort_order,
        is_featured,
        is_active,
        created_at
      FROM categories
      ORDER BY sort_order ASC, id ASC
    `);

    const allNodes = rows.map(mapAdminCategoryNode);
    const byId = new Map();
    allNodes.forEach((node) => byId.set(node.id, node));

    const roots = [];

    for (const node of allNodes) {
      if (node.parentId) {
        const parent = byId.get(node.parentId);
        if (parent) {
          parent.children.push(node);
        } else {
          roots.push(node);
        }
      } else {
        roots.push(node);
      }
    }

    return res.json({
      success: true,
      categories: roots,
      flat: allNodes,
    });
  } catch (error) {
    console.error("GET ADMIN CATEGORY TREE ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching category tree",
      error: error.message,
    });
  }
};


const createAdminCategory = async (req, res) => {
  try {
    const {
      name,
      slug,
      audience,
      parent_id,
      image_url,
      sort_order,
      is_featured,
      is_active,
    } = req.body || {};

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "name is required",
      });
    }

    const allowedAudiences = ["men", "women", "unisex"];
    const safeAudience = allowedAudiences.includes(audience)
      ? audience
      : "unisex";

    const normalizedSlug =
      slug && String(slug).trim() !== ""
        ? String(slug).trim().toLowerCase()
        : String(name).trim().toLowerCase().replace(/\s+/g, "-");

    const [existingRows] = await pool.query(
      `SELECT id FROM categories WHERE slug = ? LIMIT 1`,
      [normalizedSlug]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Category slug already exists",
      });
    }

    let parentId = null;

    if (parent_id) {
      const [parentRows] = await pool.query(
        `
        SELECT id, parent_id
        FROM categories
        WHERE id = ?
        LIMIT 1
        `,
        [parent_id]
      );

      if (parentRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Parent category not found",
        });
      }

      parentId = Number(parent_id);

      const parent = parentRows[0];

      if (parent.parent_id) {
        const [grandParentRows] = await pool.query(
          `SELECT id, parent_id FROM categories WHERE id = ? LIMIT 1`,
          [parent.parent_id]
        );

        if (
          grandParentRows.length > 0 &&
          grandParentRows[0].parent_id !== null
        ) {
          return res.status(400).json({
            success: false,
            message: "Only 3 levels are allowed: category → subcategory → type",
          });
        }
      }
    }

    const [result] = await pool.query(
      `
      INSERT INTO categories (
        parent_id,
        image_url,
        sort_order,
        is_featured,
        name,
        slug,
        audience,
        is_active,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        parentId,
        image_url || null,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : 0,
        is_featured ? 1 : 0,
        name,
        normalizedSlug,
        safeAudience,
        is_active === undefined ? 1 : is_active ? 1 : 0,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      categoryId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE ADMIN CATEGORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating category",
      error: error.message,
    });
  }
};


const updateAdminCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      audience,
      parent_id,
      image_url,
      sort_order,
      is_featured,
      is_active,
    } = req.body || {};

    const [categoryRows] = await pool.query(
      `
      SELECT id, parent_id
      FROM categories
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (categoryRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const currentCategory = categoryRows[0];

    if (parent_id && Number(parent_id) === Number(id)) {
      return res.status(400).json({
        success: false,
        message: "Category cannot be its own parent",
      });
    }

    let safeParentId = currentCategory.parent_id;

    if (parent_id !== undefined) {
      if (!parent_id) {
        safeParentId = null;
      } else {
        const [parentRows] = await pool.query(
          `
          SELECT id, parent_id
          FROM categories
          WHERE id = ?
          LIMIT 1
          `,
          [parent_id]
        );

        if (parentRows.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Parent category not found",
          });
        }

        const parent = parentRows[0];

        if (parent.parent_id) {
          const [grandParentRows] = await pool.query(
            `
            SELECT id, parent_id
            FROM categories
            WHERE id = ?
            LIMIT 1
            `,
            [parent.parent_id]
          );

          if (
            grandParentRows.length > 0 &&
            grandParentRows[0].parent_id !== null
          ) {
            return res.status(400).json({
              success: false,
              message: "Only 3 levels are allowed: category → subcategory → type",
            });
          }
        }

        safeParentId = Number(parent_id);
      }
    }

    let safeSlug = null;
    if (slug !== undefined && slug !== null && String(slug).trim() !== "") {
      safeSlug = String(slug).trim().toLowerCase();

      const [slugRows] = await pool.query(
        `SELECT id FROM categories WHERE slug = ? AND id <> ? LIMIT 1`,
        [safeSlug, id]
      );

      if (slugRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Category slug already exists",
        });
      }
    }

    const allowedAudiences = ["men", "women", "unisex"];
    const safeAudience =
      audience !== undefined && allowedAudiences.includes(audience)
        ? audience
        : null;

    const [result] = await pool.query(
      `
      UPDATE categories
      SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        audience = COALESCE(?, audience),
        parent_id = ?,
        image_url = ?,
        sort_order = COALESCE(?, sort_order),
        is_featured = COALESCE(?, is_featured),
        is_active = COALESCE(?, is_active),
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        name || null,
        safeSlug,
        safeAudience,
        safeParentId,
        image_url === undefined ? null : image_url,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : null,
        is_featured !== undefined ? (is_featured ? 1 : 0) : null,
        is_active !== undefined ? (is_active ? 1 : 0) : null,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not updated",
      });
    }

    return res.json({
      success: true,
      message: "Category updated successfully",
    });
  } catch (error) {
    console.error("UPDATE ADMIN CATEGORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating category",
      error: error.message,
    });
  }
};

const listAdminHomeBanners = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        hb.id,
        hb.title,
        hb.internal_name,
        hb.media_type,
        hb.media_url,
        hb.placement,
        hb.audience,
        hb.collection_id,
        c.name AS collection_name,
        hb.sort_order,
        hb.is_active,
        hb.starts_at,
        hb.ends_at,
        hb.created_at,
        hb.updated_at
      FROM home_banners hb
      LEFT JOIN collections c ON c.id = hb.collection_id
      ORDER BY hb.audience ASC, hb.placement ASC, hb.sort_order ASC, hb.id DESC
    `);

    return res.json({
      success: true,
      banners: rows.map((row) => ({
        id: row.id,
        title: row.title,
        internalName: row.internal_name || null,
        mediaType: row.media_type,
        mediaUrl: row.media_url,
        placement: row.placement,
        audience: row.audience,
        collectionId: row.collection_id || null,
        collectionName: row.collection_name || null,
        sortOrder: Number(row.sort_order || 0),
        isActive: Number(row.is_active || 0),
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  } catch (error) {
    console.error("LIST ADMIN HOME BANNERS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching banners",
      error: error.message,
    });
  }
};

const createAdminHomeBanner = async (req, res) => {
  try {
    const {
      title,
      internal_name,
      media_type,
      media_url,
      placement,
      audience,
      collection_id,
      sort_order,
      is_active,
      starts_at,
      ends_at,
    } = req.body || {};

    if (!title || !media_type || !media_url || !placement || !audience) {
      return res.status(400).json({
        success: false,
        message: "title, media_type, media_url, placement, and audience are required",
      });
    }

    if (!["image", "video"].includes(media_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid media_type",
      });
    }

    if (!["hero", "secondary"].includes(placement)) {
      return res.status(400).json({
        success: false,
        message: "Invalid placement",
      });
    }

    if (!["women", "men"].includes(audience)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audience",
      });
    }

    if (placement === "secondary") {
      const [existing] = await pool.query(
        `SELECT id FROM home_banners WHERE placement = 'secondary' AND audience = ? AND id <> 0 LIMIT 1`,
        [audience]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `A secondary banner already exists for ${audience}`,
        });
      }
    }

    const [result] = await pool.query(
      `
      INSERT INTO home_banners (
        title,
        internal_name,
        media_type,
        media_url,
        placement,
        audience,
        collection_id,
        sort_order,
        is_active,
        starts_at,
        ends_at,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        title,
        internal_name || null,
        media_type,
        media_url,
        placement,
        audience,
        collection_id || null,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : 0,
        is_active === undefined ? 1 : is_active ? 1 : 0,
        starts_at || null,
        ends_at || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Banner created successfully",
      bannerId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE ADMIN HOME BANNER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating banner",
      error: error.message,
    });
  }
};

const updateAdminHomeBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      internal_name,
      media_type,
      media_url,
      placement,
      audience,
      collection_id,
      sort_order,
      is_active,
      starts_at,
      ends_at,
    } = req.body || {};

    if (audience && !["women", "men"].includes(audience)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audience",
      });
    }

    if (placement && !["hero", "secondary"].includes(placement)) {
      return res.status(400).json({
        success: false,
        message: "Invalid placement",
      });
    }

    if (media_type && !["image", "video"].includes(media_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid media_type",
      });
    }

    if (placement === "secondary" && audience) {
      const [existing] = await pool.query(
        `SELECT id FROM home_banners WHERE placement = 'secondary' AND audience = ? AND id <> ? LIMIT 1`,
        [audience, id]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `A secondary banner already exists for ${audience}`,
        });
      }
    }

    const [result] = await pool.query(
      `
      UPDATE home_banners
      SET
        title = COALESCE(?, title),
        internal_name = ?,
        media_type = COALESCE(?, media_type),
        media_url = COALESCE(?, media_url),
        placement = COALESCE(?, placement),
        audience = COALESCE(?, audience),
        collection_id = ?,
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active),
        starts_at = ?,
        ends_at = ?,
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        title || null,
        internal_name === undefined ? null : internal_name,
        media_type || null,
        media_url || null,
        placement || null,
        audience || null,
        collection_id === undefined ? null : collection_id || null,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : null,
        is_active !== undefined ? (is_active ? 1 : 0) : null,
        starts_at === undefined ? null : starts_at,
        ends_at === undefined ? null : ends_at,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    return res.json({
      success: true,
      message: "Banner updated successfully",
    });
  } catch (error) {
    console.error("UPDATE ADMIN HOME BANNER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating banner",
      error: error.message,
    });
  }
};


const listAdminCollections = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.cover_image_url,
        c.banner_id,
        c.collection_type,
        c.audience,
        c.category_id,
        c.subcategory_id,
        c.type_category_id,
        c.show_on_home,
        c.sort_order,
        c.is_active,
        c.only_in_stock,
        c.only_discounted,
        c.only_new_arrivals,
        c.new_arrivals_days,
        c.starts_at,
        c.ends_at,
        c.created_at,
        c.updated_at,
        cat.name AS category_name,
        sub.name AS subcategory_name,
        typ.name AS type_category_name,
        (
          SELECT COUNT(*)
          FROM collection_items ci
          WHERE ci.collection_id = c.id
        ) AS manual_items_count
      FROM collections c
      LEFT JOIN categories cat ON cat.id = c.category_id
      LEFT JOIN categories sub ON sub.id = c.subcategory_id
      LEFT JOIN categories typ ON typ.id = c.type_category_id
      ORDER BY c.sort_order ASC, c.id DESC
    `);

    const collections = [];

    for (const row of rows) {
      let itemsCount = Number(row.manual_items_count || 0);

      if (itemsCount === 0) {
        const conditions = [`p.status = 'approved'`];
        const params = [];

        if (row.audience && row.audience !== 'all') {
          if (row.audience === 'women') {
            conditions.push(`(p.department = 'women' OR p.department = 'unisex')`);
          } else if (row.audience === 'men') {
            conditions.push(`(p.department = 'men' OR p.department = 'unisex')`);
          } else if (row.audience === 'unisex') {
            conditions.push(`p.department = 'unisex'`);
          }
        }

        const finalCategoryId =
          row.type_category_id || row.subcategory_id || row.category_id;

        if (finalCategoryId) {
          conditions.push(`p.category_id = ?`);
          params.push(Number(finalCategoryId));
        }

        if (Number(row.only_discounted || 0) === 1) {
          conditions.push(`p.compare_at_price IS NOT NULL`);
          conditions.push(`p.compare_at_price > p.base_price`);
        }

        if (Number(row.only_new_arrivals || 0) === 1) {
          conditions.push(`p.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`);
          params.push(Number(row.new_arrivals_days || 30));
        }

        if (Number(row.only_in_stock || 0) === 1) {
          conditions.push(`
            EXISTS (
              SELECT 1
              FROM product_variants pv
              WHERE pv.product_id = p.id
                AND pv.is_active = 1
                AND pv.stock > 0
            )
          `);
        }

        const [countRows] = await pool.query(
          `
          SELECT COUNT(*) AS total
          FROM products p
          WHERE ${conditions.join('\n AND ')}
          `,
          params
        );

        itemsCount = Number(countRows[0]?.total || 0);
      }

      collections.push({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description,
        coverImageUrl: row.cover_image_url,
        bannerId: row.banner_id,
        collectionType: row.collection_type,
        audience: row.audience,
        categoryId: row.category_id,
        categoryName: row.category_name,
        subcategoryId: row.subcategory_id,
        subcategoryName: row.subcategory_name,
        typeCategoryId: row.type_category_id,
        typeCategoryName: row.type_category_name,
        onlyInStock: Number(row.only_in_stock || 0),
        onlyDiscounted: Number(row.only_discounted || 0),
        onlyNewArrivals: Number(row.only_new_arrivals || 0),
        newArrivalsDays: Number(row.new_arrivals_days || 30),
        showOnHome: Number(row.show_on_home || 0),
        sortOrder: Number(row.sort_order || 0),
        isActive: Number(row.is_active || 0),
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        itemsCount,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      });
    }

    return res.json({
      success: true,
      collections,
    });
  } catch (error) {
    console.error("LIST ADMIN COLLECTIONS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching collections",
      error: error.message,
    });
  }
};



const createAdminCollection = async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      cover_image_url,
      banner_id,
      collection_type,
      source_mode,
      audience,
      category_id,
      subcategory_id,
      type_category_id,
      season,
      brand_ids,
      only_in_stock,
      only_discounted,
      only_new_arrivals,
      max_products,
      show_on_home,
      home_section_title,
      sort_order,
      is_active,
      starts_at,
      ends_at,
    } = req.body || {};

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "name is required",
      });
    }

    const normalizedSlug =
      slug && String(slug).trim() !== ""
        ? String(slug).trim().toLowerCase()
        : String(name).trim().toLowerCase().replace(/\s+/g, "-");

    const allowedTypes = [
      "normal",
      "essential",
      "exclusive",
      "collaboration",
      "campaign",
    ];

    const allowedModes = ["manual", "dynamic", "hybrid"];
    const allowedAudiences = ['all', 'men', 'women', 'unisex'];

if (audience && !allowedAudiences.includes(audience)) {
  return res.status(400).json({
    success: false,
    message: 'Invalid audience',
  });
}

    if (source_mode && !allowedModes.includes(source_mode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid source_mode",
      });
    }

    if (audience && !allowedAudiences.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audience",
      });
    }

    const [existingRows] = await pool.query(
      `SELECT id FROM collections WHERE slug = ? LIMIT 1`,
      [normalizedSlug]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Collection slug already exists",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO collections (
        name,
        slug,
        description,
        cover_image_url,
        banner_id,
        collection_type,
        source_mode,
        audience,
        category_id,
        subcategory_id,
        type_category_id,
        season,
        only_in_stock,
        only_discounted,
        only_new_arrivals,
        max_products,
        show_on_home,
        home_section_title,
        sort_order,
        is_active,
        starts_at,
        ends_at,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        name,
        normalizedSlug,
        description || null,
        cover_image_url || null,
        banner_id || null,
        collection_type || "normal",
        source_mode || "dynamic",
        audience || null,
        category_id || null,
        subcategory_id || null,
        type_category_id || null,
        season || null,
        only_in_stock === undefined ? 1 : only_in_stock ? 1 : 0,
        only_discounted ? 1 : 0,
        only_new_arrivals ? 1 : 0,
        max_products ? Number(max_products) : 24,
        show_on_home ? 1 : 0,
        home_section_title || null,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : 0,
        is_active === undefined ? 1 : is_active ? 1 : 0,
        starts_at || null,
        ends_at || null,
      ]
    );

    await syncCollectionBrandFilters(result.insertId, brand_ids || []);

    return res.status(201).json({
      success: true,
      message: "Collection created successfully",
      collectionId: result.insertId,
    });
  } catch (error) {
    console.error("CREATE ADMIN COLLECTION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating collection",
      error: error.message,
    });
  }
};



const updateAdminCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      description,
      cover_image_url,
      banner_id,
      collection_type,
      source_mode,
      audience,
      category_id,
      subcategory_id,
      type_category_id,
      season, 
      brand_ids,
      only_in_stock,
      only_discounted,
      new_arrivals_days,
      only_new_arrivals,
      max_products,
      show_on_home,
      home_section_title,
      sort_order,
      is_active,
      starts_at,
      ends_at,
    } = req.body || {};

    if (slug) {
      const normalizedSlug = String(slug).trim().toLowerCase();

      const [slugRows] = await pool.query(
        `SELECT id FROM collections WHERE slug = ? AND id <> ? LIMIT 1`,
        [normalizedSlug, id]
      );

      if (slugRows.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Collection slug already exists",
        });
      }
    }

    const allowedModes = ["manual", "dynamic", "hybrid"];

    const allowedAudiences = ['all', 'men', 'women', 'unisex'];

if (audience !== undefined && audience !== null && audience !== '' && !allowedAudiences.includes(audience)) {
  return res.status(400).json({
    success: false,
    message: 'Invalid audience',
  });
}

    if (audience && !allowedAudiences.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audience",
      });
    }

    const [result] = await pool.query(
      `
      UPDATE collections
      SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        description = ?,
        cover_image_url = ?,
        banner_id = ?,
        collection_type = COALESCE(?, collection_type),
        source_mode = COALESCE(?, source_mode),
        audience = ?,
        category_id = ?,
        subcategory_id = ?,
        type_category_id = ?,
        season = ?,
        only_in_stock = COALESCE(?, only_in_stock),
        only_discounted = COALESCE(?, only_discounted),
        new_arrivals_days = COALESCE(?, new_arrivals_days),
        only_new_arrivals = COALESCE(?, only_new_arrivals),
        max_products = COALESCE(?, max_products),
        show_on_home = COALESCE(?, show_on_home),
        home_section_title = ?,
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active),
        starts_at = ?,
        ends_at = ?,
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        name || null,
        slug ? String(slug).trim().toLowerCase() : null,
        description === undefined ? null : description,
        cover_image_url === undefined ? null : cover_image_url,
        banner_id === undefined ? null : banner_id || null,
        collection_type || null,
        source_mode || null,
        audience === undefined ? null : audience || null,
        category_id === undefined ? null : category_id || null,
        subcategory_id === undefined ? null : subcategory_id || null,
        type_category_id === undefined ? null : type_category_id || null,
        season === undefined ? null : season || null,
        only_in_stock !== undefined ? (only_in_stock ? 1 : 0) : null,
        only_discounted !== undefined ? (only_discounted ? 1 : 0) : null,
        new_arrivals_days !== undefined && new_arrivals_days !== null && new_arrivals_days !== ""
          ? Number(new_arrivals_days)
          : null,
        only_new_arrivals !== undefined ? (only_new_arrivals ? 1 : 0) : null,
        max_products !== undefined && max_products !== null && max_products !== ""
          ? Number(max_products)
          : null,
        show_on_home !== undefined ? (show_on_home ? 1 : 0) : null,
        home_section_title === undefined ? null : home_section_title,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : null,
        is_active !== undefined ? (is_active ? 1 : 0) : null,
        starts_at === undefined ? null : starts_at,
        ends_at === undefined ? null : ends_at,
        id,
      ]
    );
    if (brand_ids !== undefined) {
      await syncCollectionBrandFilters(id, brand_ids || []);
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Collection not found",
      });
    }

    return res.json({
      success: true,
      message: "Collection updated successfully",
    });
  } catch (error) {
    console.error("UPDATE ADMIN COLLECTION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating collection",
      error: error.message,
    });
  }
};

const addProductToCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const { product_id, sort_order } = req.body || {};

    if (!product_id) {
      return res.status(400).json({
        success: false,
        message: "product_id is required",
      });
    }

    const [collectionRows] = await pool.query(
      `SELECT id FROM collections WHERE id = ? LIMIT 1`,
      [id]
    );

    if (collectionRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Collection not found",
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? LIMIT 1`,
      [product_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const [existingRows] = await pool.query(
      `SELECT id FROM collection_items WHERE collection_id = ? AND product_id = ? LIMIT 1`,
      [id, product_id]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Product already exists in this collection",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO collection_items (
        collection_id,
        product_id,
        sort_order,
        created_at
      )
      VALUES (?, ?, ?, NOW())
      `,
      [
        id,
        product_id,
        sort_order !== undefined && sort_order !== null && sort_order !== ""
          ? Number(sort_order)
          : 0,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Product added to collection successfully",
      collectionItemId: result.insertId,
    });
  } catch (error) {
    console.error("ADD PRODUCT TO COLLECTION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while adding product to collection",
      error: error.message,
    });
  }
};

const removeProductFromCollection = async (req, res) => {
  try {
    const { id, itemId } = req.params;

    const [result] = await pool.query(
      `
      DELETE FROM collection_items
      WHERE id = ? AND collection_id = ?
      `,
      [itemId, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Collection item not found",
      });
    }

    return res.json({
      success: true,
      message: "Product removed from collection successfully",
    });
  } catch (error) {
    console.error("REMOVE PRODUCT FROM COLLECTION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while removing product from collection",
      error: error.message,
    });
  }
};

const uploadAdminCategoryImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Category image is required',
      });
    }

const baseUrl =
  process.env.APP_PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;

const imageUrl = `${baseUrl}/uploads/categories/${req.file.filename}`;

    return res.status(201).json({
      success: true,
      message: 'Category image uploaded successfully',
      imageUrl,
    });
  } catch (error) {
    console.error('UPLOAD ADMIN CATEGORY IMAGE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading category image',
      error: error.message,
    });
  }
};


const previewAdminCollectionProducts = async (req, res) => {
  try {
    const {
      audience,
      category_id,
      subcategory_id,
      type_category_id,
      season,
      brand_ids,
      only_in_stock,
      only_discounted,
      only_new_arrivals,
      new_arrivals_days,
      max_products,
    } = req.body || {};

    const where = [`p.is_active = 1`, `p.status = 'approved'`];
    const params = [];

    if (audience === 'men') {
      where.push(`p.department IN ('men', 'unisex')`);
    } else if (audience === 'women') {
      where.push(`p.department IN ('women', 'unisex')`);
    } else if (audience === 'unisex') {
      where.push(`p.department = 'unisex'`);
    }

    if (season) {
      where.push(`p.season = ?`);
      params.push(season);
    }


    if (type_category_id) {
      where.push(`p.category_id = ?`);
      params.push(Number(type_category_id));
    } else if (subcategory_id) {
      where.push(`p.category_id IN (
        SELECT c.id
        FROM categories c
        WHERE c.id = ? OR c.parent_id = ?
      )`);
      params.push(Number(subcategory_id), Number(subcategory_id));
    } else if (category_id) {
      where.push(`p.category_id IN (
        SELECT c.id
        FROM categories c
        WHERE c.id = ?
           OR c.parent_id = ?
           OR c.parent_id IN (
             SELECT id FROM categories WHERE parent_id = ?
           )
      )`);
      params.push(Number(category_id), Number(category_id), Number(category_id));
    }

    const normalizedBrandIds = Array.isArray(brand_ids)
  ? brand_ids.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)
  : [];

if (normalizedBrandIds.length > 0) {
  where.push(`p.brand_id IN (${normalizedBrandIds.map(() => '?').join(',')})`);
  params.push(...normalizedBrandIds);
}

    if (only_discounted) {
      where.push(`p.compare_at_price IS NOT NULL AND p.compare_at_price > p.base_price`);
    }

    if (only_new_arrivals) {
      where.push(`COALESCE(p.published_at, p.created_at) >= NOW() - INTERVAL ? DAY`);
      params.push(Number(new_arrivals_days || 30));
    }

    if (only_in_stock) {
      where.push(`EXISTS (
        SELECT 1
        FROM product_variants pv
        WHERE pv.product_id = p.id
          AND pv.is_active = 1
          AND COALESCE(pv.stock, 0) > 0
      )`);
    }

    const limit = Number(max_products || 24);

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM products p
      WHERE ${where.join(' AND ')}
      `,
      params
    );

    const [rows] = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.slug,
        p.base_price,
        p.compare_at_price,
        p.department,
        p.season,
        p.created_at,
        p.published_at,
        b.name AS brand_name,
        c.name AS category_name,
        (
          SELECT pi.image_url
          FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) AS image_url
      FROM products p
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(' AND ')}
      ORDER BY COALESCE(p.published_at, p.created_at) DESC, p.id DESC
      LIMIT ?
      `,
      [...params, limit]
    );

    return res.json({
      success: true,
      total: Number(countRows[0]?.total || 0),
      products: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        imageUrl: row.image_url,
        basePrice: Number(row.base_price || 0),
        compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : null,
        department: row.department,
        season: row.season,
        brandName: row.brand_name,
        categoryName: row.category_name,
        createdAt: row.created_at,
        publishedAt: row.published_at,
      })),
    });
  } catch (error) {
    console.error('PREVIEW ADMIN COLLECTION PRODUCTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while previewing collection products',
      error: error.message,
    });
  }
};

const syncCollectionBrandFilters = async (collectionId, brandIds = []) => {
  const normalized = Array.from(
    new Set(
      (Array.isArray(brandIds) ? brandIds : [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );

  await pool.query(
    `DELETE FROM collection_brand_filters WHERE collection_id = ?`,
    [collectionId]
  );

  if (normalized.length === 0) return;

  const values = normalized.map((brandId) => [collectionId, brandId]);

  await pool.query(
    `
    INSERT INTO collection_brand_filters (collection_id, brand_id)
    VALUES ?
    `,
    [values]
  );
};

const listAdminBrandsForSystemFilters = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        b.id,
        b.name,
        b.slug,
        b.is_active,
        s.store_name
      FROM brands b
      LEFT JOIN sellers s ON s.id = b.seller_id
      WHERE b.is_active = 1
      ORDER BY b.name ASC
    `);

    return res.json({
      success: true,
      brands: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        storeName: row.store_name,
        isActive: Number(row.is_active || 0),
      })),
    });
  } catch (error) {
    console.error("LIST ADMIN BRANDS FOR SYSTEM FILTERS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching brands",
      error: error.message,
    });
  }
};

const uploadAdminBannerMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Banner media file is required',
      });
    }

    const baseUrl =
      process.env.APP_PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;

    const mediaUrl = `${baseUrl}/uploads/banners/${req.file.filename}`;
    const mime = req.file.mimetype || '';
    const mediaType = mime.startsWith('video/') ? 'video' : 'image';

    return res.status(201).json({
      success: true,
      message: 'Banner media uploaded successfully',
      mediaUrl,
      mediaType,
    });
  } catch (error) {
    console.error('UPLOAD ADMIN BANNER MEDIA ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading banner media',
      error: error.message,
    });
  }
};

const reorderAdminHomeBanners = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const { banners } = req.body || {};

    if (!Array.isArray(banners) || banners.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'banners array is required',
      });
    }

    await conn.beginTransaction();

    for (const item of banners) {
      if (!item?.id || item?.sort_order === undefined) continue;

      await conn.query(
        `
        UPDATE home_banners
        SET sort_order = ?, updated_at = NOW()
        WHERE id = ?
        `,
        [Number(item.sort_order || 0), Number(item.id)]
      );
    }

    await conn.commit();

    return res.json({
      success: true,
      message: 'Banner order updated successfully',
    });
  } catch (error) {
    await conn.rollback();
    console.error('REORDER ADMIN HOME BANNERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while reordering banners',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};
const deleteAdminHomeBanner = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      `
      DELETE FROM home_banners
      WHERE id = ?
      `,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    return res.json({
      success: true,
      message: "Banner deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ADMIN HOME BANNER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting banner",
      error: error.message,
    });
  }
};

module.exports = {
  listSellers,
  addUserByAdmin,
  updateSellerStatus,
  uploadAdminSellerLogo,
  getSellerDetails,
  addSellerByAdmin,
  getAdminProductVariants,
  updateAdminProductVariant,
  listAllProductsForAdmin,
  listProductsForApproval,
  updateProductStatus,
  listUsers,

  updateUserStatus,
  verifyUserByAdmin,
  listCoupons,
  updateCouponStatus,
  getAdminDashboardStats,
  getAdminPlatformAnalytics,
  listAdminOrders,
  getAdminOrderDetails,
  updateAdminOrderItemStatus,
  listAdminNotifications,
  createAdminNotification,
  getAdminCategoryTree,
  createAdminCategory,
  updateAdminCategory,
  listAdminHomeBanners,
  createAdminHomeBanner,
  updateAdminHomeBanner,
  reorderAdminHomeBanners,
  uploadAdminBannerMedia,
  uploadAdminCategoryImage,
  listAdminCollections,
  createAdminCollection,
  updateAdminCollection,
  addProductToCollection,
  previewAdminCollectionProducts,
  removeProductFromCollection,
  listAdminBrandsForSystemFilters,
  deleteAdminHomeBanner,
  mapCategoryNode,
};