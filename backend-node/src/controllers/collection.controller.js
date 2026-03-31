const pool = require('../config/db');

const mapCollectionProductRow = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description,
  department: row.department,
  imageUrl: row.image_url,
  basePrice: Number(row.base_price || 0),
  compareAtPrice:
    row.compare_at_price != null ? Number(row.compare_at_price) : null,
  brandId: row.brand_id ? Number(row.brand_id) : null,
  brand: row.brand_name || null,
  categoryId: row.category_id ? Number(row.category_id) : null,
  subcategoryId: row.subcategory_id ? Number(row.subcategory_id) : null,
  subcategoryName: row.subcategory_name || null,
  typeId: row.type_id ? Number(row.type_id) : null,
  typeName: row.type_name || null,
  inStock: Number(row.total_stock || 0) > 0,
  availableSizes: row.sizes_csv
    ? row.sizes_csv.split(',').map((e) => e.trim()).filter(Boolean)
    : [],
  tagIds: row.tag_ids_csv
    ? row.tag_ids_csv.split(',').map((e) => Number(e)).filter(Boolean)
    : [],
  status: row.status,
  createdAt: row.created_at,
  publishedAt: row.published_at,
  categoryName: row.category_name || null,
});

const getCollectionProducts = async (req, res) => {
  try {
    const { id } = req.params;

    const [collections] = await pool.query(
      `
      SELECT
        id,
        name,
        is_active,
        audience,
        category_id,
        subcategory_id,
        type_category_id,
        only_in_stock,
        only_discounted,
        only_new_arrivals,
        new_arrivals_days,
        starts_at,
        ends_at
      FROM collections
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (collections.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Collection not found',
      });
    }

    const collection = collections[0];

    if (Number(collection.is_active) !== 1) {
      return res.status(404).json({
        success: false,
        message: 'Collection not available',
      });
    }

    const [manualRows] = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.slug,
        p.description,
        p.department,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.created_at,
        p.published_at,
        p.brand_id,
        b.name AS brand_name,
        p.category_id,
        c.name AS category_name,
        parent_cat.id AS parent_category_id,
        parent_cat.name AS parent_category_name,
        CASE
          WHEN c.parent_id = col.category_id THEN c.id
          ELSE parent_cat.id
        END AS subcategory_id,
        CASE
          WHEN c.parent_id = col.category_id THEN c.name
          ELSE parent_cat.name
        END AS subcategory_name,
        CASE
          WHEN c.parent_id = col.category_id THEN NULL
          ELSE c.id
        END AS type_id,
        CASE
          WHEN c.parent_id = col.category_id THEN NULL
          ELSE c.name
        END AS type_name,
        (
          SELECT pi.image_url
          FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) AS image_url,
        GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR ',') AS sizes_csv,
        GROUP_CONCAT(DISTINCT pti.tag_id ORDER BY pti.tag_id SEPARATOR ',') AS tag_ids_csv,
        COALESCE(SUM(CASE WHEN pv.is_active = 1 THEN pv.stock ELSE 0 END), 0) AS total_stock
      FROM collection_items ci
      INNER JOIN collections col ON col.id = ci.collection_id
      INNER JOIN products p ON p.id = ci.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories parent_cat ON parent_cat.id = c.parent_id
      LEFT JOIN product_variants pv ON pv.product_id = p.id
      LEFT JOIN product_tag_items pti ON pti.product_id = p.id
      WHERE ci.collection_id = ?
        AND p.status = 'approved'
      GROUP BY p.id
      ORDER BY ci.sort_order ASC, ci.id ASC
      `,
      [id]
    );

    let rows = manualRows;

    if (rows.length === 0) {
      const conditions = [`p.status = 'approved'`];
      const params = [];

      if (collection.audience && collection.audience !== 'all') {
        if (collection.audience === 'women') {
          conditions.push(`(p.department = 'women' OR p.department = 'unisex')`);
        } else if (collection.audience === 'men') {
          conditions.push(`(p.department = 'men' OR p.department = 'unisex')`);
        } else if (collection.audience === 'unisex') {
          conditions.push(`p.department = 'unisex'`);
        }
      }

      const finalCategoryId =
        collection.type_category_id ||
        collection.subcategory_id ||
        collection.category_id;

      if (finalCategoryId) {
        conditions.push(`p.category_id = ?`);
        params.push(Number(finalCategoryId));
      }

      if (Number(collection.only_discounted || 0) === 1) {
        conditions.push(`p.compare_at_price IS NOT NULL`);
        conditions.push(`p.compare_at_price > p.base_price`);
      }

      if (Number(collection.only_new_arrivals || 0) === 1) {
        const days = Number(collection.new_arrivals_days || 30);
        conditions.push(`p.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`);
        params.push(days);
      }

      if (Number(collection.only_in_stock || 0) === 1) {
        conditions.push(`
          EXISTS (
            SELECT 1
            FROM product_variants pv_stock
            WHERE pv_stock.product_id = p.id
              AND pv_stock.is_active = 1
              AND pv_stock.stock > 0
          )
        `);
      }

      const query = `
        SELECT
          p.id,
          p.name,
          p.slug,
          p.description,
          p.department,
          p.base_price,
          p.compare_at_price,
          p.status,
          p.created_at,
          p.published_at,
          p.brand_id,
          b.name AS brand_name,
          p.category_id,
          c.name AS category_name,
          parent_cat.id AS parent_category_id,
          parent_cat.name AS parent_category_name,
          CASE
            WHEN c.parent_id = ? THEN c.id
            ELSE parent_cat.id
          END AS subcategory_id,
          CASE
            WHEN c.parent_id = ? THEN c.name
            ELSE parent_cat.name
          END AS subcategory_name,
          CASE
            WHEN c.parent_id = ? THEN NULL
            ELSE c.id
          END AS type_id,
          CASE
            WHEN c.parent_id = ? THEN NULL
            ELSE c.name
          END AS type_name,
          (
            SELECT pi.image_url
            FROM product_images pi
            WHERE pi.product_id = p.id
            ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC
            LIMIT 1
          ) AS image_url,
          GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR ',') AS sizes_csv,
          GROUP_CONCAT(DISTINCT pti.tag_id ORDER BY pti.tag_id SEPARATOR ',') AS tag_ids_csv,
          COALESCE(SUM(CASE WHEN pv.is_active = 1 THEN pv.stock ELSE 0 END), 0) AS total_stock
        FROM products p
        LEFT JOIN brands b ON b.id = p.brand_id
        LEFT JOIN categories c ON c.id = p.category_id
        LEFT JOIN categories parent_cat ON parent_cat.id = c.parent_id
        LEFT JOIN product_variants pv ON pv.product_id = p.id
        LEFT JOIN product_tag_items pti ON pti.product_id = p.id
        WHERE ${conditions.join('\n AND ')}
        GROUP BY p.id
        ORDER BY p.created_at DESC, p.id DESC
      `;

      const [dynamicRows] = await pool.query(query, [
        Number(collection.category_id || 0),
        Number(collection.category_id || 0),
        Number(collection.category_id || 0),
        Number(collection.category_id || 0),
        ...params,
      ]);

      rows = dynamicRows;
    }

    return res.json({
      success: true,
      collection: {
        id: collection.id,
        name: collection.name,
      },
      products: rows.map(mapCollectionProductRow),
    });
  } catch (error) {
    console.error('GET COLLECTION PRODUCTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching collection products',
      error: error.message,
    });
  }
};

module.exports = {
  getCollectionProducts,
};