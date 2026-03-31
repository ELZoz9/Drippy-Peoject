const pool = require('../config/db');

const getHomeBanners = async (req, res) => {
  try {
    const audience = String(req.query.audience || 'women').toLowerCase();

    if (!['women', 'men'].includes(audience)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audience',
      });
    }

    const [rows] = await pool.query(
      `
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
        hb.ends_at
      FROM home_banners hb
      LEFT JOIN collections c ON c.id = hb.collection_id
      WHERE hb.is_active = 1
        AND (
  hb.audience = ?
  OR hb.audience IS NULL
  OR TRIM(hb.audience) = ''
  OR hb.audience = 'all'
  OR hb.audience = 'unisex'
)
        AND (hb.starts_at IS NULL OR hb.starts_at <= NOW())
        AND (hb.ends_at IS NULL OR hb.ends_at >= NOW())
      ORDER BY hb.placement ASC, hb.sort_order ASC, hb.id DESC
      `,
      [audience]
    );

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
      })),
    });
  } catch (error) {
    console.error('GET HOME BANNERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching home banners',
      error: error.message,
    });
  }
};

const getHomeCollections = async (req, res) => {
  try {
    const audience = String(req.query.audience || 'women').toLowerCase();

    if (!['women', 'men'].includes(audience)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audience',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        c.id,
        c.name,
        c.description,
        c.collection_type,
        c.audience,
        c.show_on_home,
        c.is_active,
        c.sort_order,
        c.starts_at,
        c.ends_at,
        COUNT(DISTINCT ci.id) AS items_count
      FROM collections c
      LEFT JOIN collection_items ci ON ci.collection_id = c.id
      WHERE c.is_active = 1
        AND c.show_on_home = 1
        AND (
          c.audience IS NULL
          OR TRIM(c.audience) = ''
          OR c.audience = 'all'
          OR c.audience = ?
          OR c.audience = 'unisex'
        )
        AND (c.starts_at IS NULL OR c.starts_at <= NOW())
        AND (c.ends_at IS NULL OR c.ends_at >= NOW())
      GROUP BY
        c.id,
        c.name,
        c.description,
        c.collection_type,
        c.audience,
        c.show_on_home,
        c.is_active,
        c.sort_order,
        c.starts_at,
        c.ends_at
      ORDER BY c.sort_order ASC, c.id DESC
      `,
      [audience]
    );

    return res.json({
      success: true,
      collections: rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        collectionType: row.collection_type,
        audience: row.audience,
        showOnHome: Number(row.show_on_home || 0),
        isActive: Number(row.is_active || 0),
        sortOrder: Number(row.sort_order || 0),
        itemsCount: Number(row.items_count || 0),
        startsAt: row.starts_at,
        endsAt: row.ends_at,
      })),
    });
  } catch (error) {
    console.error('GET HOME COLLECTIONS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching home collections',
      error: error.message,
    });
  }
};

module.exports = {
  getHomeBanners,
  getHomeCollections,
};