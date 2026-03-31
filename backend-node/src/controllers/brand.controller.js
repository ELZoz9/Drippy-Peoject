const pool = require('../config/db');

const listBrands = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        b.id,
        b.name,
        b.slug,
        b.logo_url,
        COUNT(DISTINCT p.id) AS products_count
      FROM brands b
      LEFT JOIN sellers s
        ON s.id = b.seller_id
      LEFT JOIN users u
        ON u.id = s.user_id
      LEFT JOIN products p
        ON p.brand_id = b.id
       AND p.status = 'approved'
       AND COALESCE(p.is_active, 1) = 1
      WHERE COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
      GROUP BY b.id, b.name, b.slug, b.logo_url
      ORDER BY b.name ASC
    `);

    return res.json({
      success: true,
      brands: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        logoUrl: row.logo_url || null,
        productsCount: Number(row.products_count || 0),
      })),
    });
  } catch (error) {
    console.error('LIST BRANDS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching brands',
      error: error.message,
    });
  }
};

module.exports = {
  listBrands,
};