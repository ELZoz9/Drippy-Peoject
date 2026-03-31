const pool = require('../config/db');

const mapCategory = (item) => ({
  id: item.id,
  name: item.name,
  slug: item.slug,
  parentId: item.parent_id,
  imageUrl: item.image_url,
  sortOrder: item.sort_order,
  isFeatured: item.is_featured,
  isActive: item.is_active,
  audience: item.audience || 'unisex',
  createdAt: item.created_at,
});

function normalizeAudience(value) {
  const raw = String(value || '').trim().toLowerCase();

  if (raw === 'men') return 'men';
  if (raw === 'women') return 'women';
  if (raw === 'unisex') return 'unisex';

  return null;
}

function getAudienceFilter(audience) {
  if (audience === 'men') {
    return ['men', 'unisex'];
  }

  if (audience === 'women') {
    return ['women', 'unisex'];
  }

  return ['men', 'women', 'unisex'];
}

const getTopCategories = async (req, res) => {
  try {
    const audience = normalizeAudience(req.query.audience);
    const allowedAudiences = getAudienceFilter(audience);

    const [rows] = await pool.query(
      `
      SELECT
        id,
        name,
        slug,
        parent_id,
        image_url,
        sort_order,
        is_featured,
        is_active,
        audience,
        created_at
      FROM categories
      WHERE is_active = 1
        AND parent_id IS NULL
        AND audience IN (?)
      ORDER BY sort_order ASC, id ASC
      `,
      [allowedAudiences]
    );

    res.json({
      success: true,
      categories: rows.map(mapCategory),
    });
  } catch (error) {
    console.error('GET TOP CATEGORIES ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching top categories',
      error: error.message,
    });
  }
};

const getSubcategories = async (req, res) => {
  try {
    const { parentId } = req.params;
    const audience = normalizeAudience(req.query.audience);
    const allowedAudiences = getAudienceFilter(audience);

    const [rows] = await pool.query(
      `
      SELECT
        id,
        name,
        slug,
        parent_id,
        image_url,
        sort_order,
        is_featured,
        is_active,
        audience,
        created_at
      FROM categories
      WHERE is_active = 1
        AND parent_id = ?
        AND audience IN (?)
      ORDER BY sort_order ASC, id ASC
      `,
      [parentId, allowedAudiences]
    );

    res.json({
      success: true,
      categories: rows.map(mapCategory),
    });
  } catch (error) {
    console.error('GET SUBCATEGORIES ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching subcategories',
      error: error.message,
    });
  }
};

module.exports = {
  getTopCategories,
  getSubcategories,
};