const pool = require('../config/db');

const mapProductRow = (item) => ({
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
  status: item.status,
  isActive: item.is_active,
  createdAt: item.created_at,
  imageUrl: item.main_image_url,
  availableSizes: item.sizes_csv
    ? item.sizes_csv.split(',').map((e) => e.trim()).filter(Boolean)
    : [],
  tagIds: item.tag_ids_csv
    ? item.tag_ids_csv.split(',').map((e) => Number(e)).filter(Boolean)
    : [],
});

const getAllProducts = async (req, res) => {
  try {
    const [rows] = await pool.query(`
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
        (
          SELECT pi.image_url
          FROM product_images pi
          WHERE pi.product_id = p.id
          ORDER BY pi.is_main DESC, pi.sort_order ASC, pi.id ASC
          LIMIT 1
        ) AS main_image_url,
        GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR ',') AS sizes_csv,
        GROUP_CONCAT(DISTINCT pti.tag_id ORDER BY pti.tag_id SEPARATOR ',') AS tag_ids_csv
      FROM products p
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN users u ON u.id = s.user_id
      LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_active = 1
      LEFT JOIN product_tag_items pti ON pti.product_id = p.id
      WHERE p.is_active = 1
        AND p.status = 'approved'
        AND COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
      GROUP BY p.id
      ORDER BY p.sort_order ASC, p.id DESC
    `);

    return res.json({
      success: true,
      products: rows.map(mapProductRow),
    });
  } catch (error) {
    console.error('GET PRODUCTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching products',
      error: error.message,
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const [products] = await pool.query(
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
        p.created_at
      FROM products p
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN users u ON u.id = s.user_id
      WHERE p.id = ?
        AND p.is_active = 1
        AND p.status = 'approved'
        AND COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
      LIMIT 1
      `,
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const product = products[0];

    const [images] = await pool.query(
      `
      SELECT image_url, is_main, sort_order
      FROM product_images
      WHERE product_id = ?
      ORDER BY is_main DESC, sort_order ASC, id ASC
      `,
      [id]
    );

    const [variants] = await pool.query(
      `
      SELECT id, size, color, stock, sku, is_active
      FROM product_variants
      WHERE product_id = ? AND is_active = 1
      ORDER BY id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        basePrice: Number(product.base_price),
        compareAtPrice: product.compare_at_price
          ? Number(product.compare_at_price)
          : null,
        department: product.department,
        brandId: product.brand_id,
        brand: product.brand,
        categoryId: product.category_id,
        status: product.status,
        isActive: product.is_active,
        createdAt: product.created_at,
      },
      images: images.map((img) => ({
        imageUrl: img.image_url,
        isMain: img.is_main,
        sortOrder: img.sort_order,
      })),
      variants: variants.map((variant) => ({
        id: variant.id,
        size: variant.size,
        color: variant.color,
        stock: variant.stock,
        sku: variant.sku,
        isActive: variant.is_active,
      })),
    });
  } catch (error) {
    console.error('GET PRODUCT DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching product details',
      error: error.message,
    });
  }
};

const getProductsByCategoryTree = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const department = (req.query.department || '').toString().toLowerCase();

    let departmentSql = '';

    if (department === 'women') {
      departmentSql = ` AND p.department IN ('women', 'unisex') `;
    } else if (department === 'men') {
      departmentSql = ` AND p.department IN ('men', 'unisex') `;
    }

const [rows] = await pool.query(
  `
  WITH RECURSIVE category_tree AS (
    SELECT id, parent_id, name
    FROM categories
    WHERE id = ?

    UNION ALL

    SELECT c.id, c.parent_id, c.name
    FROM categories c
    INNER JOIN category_tree ct ON c.parent_id = ct.id
    WHERE c.is_active = 1
  )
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
      WHEN current_cat.parent_id = ? THEN current_cat.id
      ELSE parent_cat.id
    END AS subcategory_id,
    CASE
      WHEN current_cat.parent_id = ? THEN current_cat.name
      ELSE parent_cat.name
    END AS subcategory_name,
    CASE
      WHEN current_cat.parent_id = ? THEN NULL
      ELSE current_cat.id
    END AS type_id,
    CASE
      WHEN current_cat.parent_id = ? THEN NULL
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
    COALESCE(SUM(CASE WHEN pv.is_active = 1 THEN pv.stock ELSE 0 END), 0) AS total_stock
  FROM products p
  LEFT JOIN brands b ON b.id = p.brand_id
  LEFT JOIN sellers s ON s.id = p.seller_id
  LEFT JOIN users u ON u.id = s.user_id
  LEFT JOIN product_variants pv ON pv.product_id = p.id
  LEFT JOIN product_tag_items pti ON pti.product_id = p.id
  LEFT JOIN categories current_cat ON current_cat.id = p.category_id
  LEFT JOIN categories parent_cat ON parent_cat.id = current_cat.parent_id
  WHERE p.is_active = 1
    AND p.status = 'approved'
    AND COALESCE(b.is_active, 1) = 1
    AND s.status = 'approved'
    AND u.status = 'active'
    AND p.category_id IN (SELECT id FROM category_tree)
    ${departmentSql}
  GROUP BY p.id
  ORDER BY p.sort_order ASC, p.id DESC
  `,
  [categoryId, categoryId, categoryId, categoryId, categoryId]
);

    const [subcategories] = await pool.query(
      `
      SELECT id, name
      FROM categories
      WHERE parent_id = ? AND is_active = 1
      ORDER BY sort_order ASC, id ASC
      `,
      [categoryId]
    );

    const [brands] = await pool.query(
      `
      WITH RECURSIVE category_tree AS (
        SELECT id, parent_id
        FROM categories
        WHERE id = ?

        UNION ALL

        SELECT c.id, c.parent_id
        FROM categories c
        INNER JOIN category_tree ct ON c.parent_id = ct.id
        WHERE c.is_active = 1
      )
      SELECT DISTINCT b.id, b.name
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN users u ON u.id = s.user_id
      WHERE p.is_active = 1
        AND p.status = 'approved'
        AND COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
        AND p.category_id IN (SELECT id FROM category_tree)
        ${departmentSql}
      ORDER BY b.name ASC
      `,
      [categoryId]
    );

    const [sizes] = await pool.query(
      `
      WITH RECURSIVE category_tree AS (
        SELECT id, parent_id
        FROM categories
        WHERE id = ?

        UNION ALL

        SELECT c.id, c.parent_id
        FROM categories c
        INNER JOIN category_tree ct ON c.parent_id = ct.id
        WHERE c.is_active = 1
      )
      SELECT DISTINCT pv.size
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN users u ON u.id = s.user_id
      WHERE pv.is_active = 1
        AND p.is_active = 1
        AND p.status = 'approved'
        AND COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
        AND p.category_id IN (SELECT id FROM category_tree)
        ${departmentSql}
        AND pv.size IS NOT NULL
        AND pv.size <> ''
      ORDER BY pv.size ASC
      `,
      [categoryId]
    );

    const [collections] = await pool.query(
      `
      WITH RECURSIVE category_tree AS (
        SELECT id, parent_id
        FROM categories
        WHERE id = ?

        UNION ALL

        SELECT c.id, c.parent_id
        FROM categories c
        INNER JOIN category_tree ct ON c.parent_id = ct.id
        WHERE c.is_active = 1
      )
      SELECT DISTINCT pt.id, pt.name
      FROM product_tags pt
      JOIN product_tag_items pti ON pti.tag_id = pt.id
      JOIN products p ON p.id = pti.product_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN sellers s ON s.id = p.seller_id
      LEFT JOIN users u ON u.id = s.user_id
      WHERE p.is_active = 1
        AND p.status = 'approved'
        AND COALESCE(b.is_active, 1) = 1
        AND s.status = 'approved'
        AND u.status = 'active'
        AND p.category_id IN (SELECT id FROM category_tree)
        ${departmentSql}
      ORDER BY pt.name ASC
      `,
      [categoryId]
    );

  const subcategoryMap = new Map();
  const typeMap = new Map();
  const brandMap = new Map();
  const sizeSet = new Set();
  const collectionMap = new Map();

for (const item of rows) {

  if (item.subcategory_id && item.subcategory_name) {
    subcategoryMap.set(item.subcategory_id, {
      id: Number(item.subcategory_id),
      name: item.subcategory_name,
    });
  }

  if (item.type_id && item.type_name) {
    typeMap.set(item.type_id, {
      id: Number(item.type_id),
      name: item.type_name,
      subcategoryId: Number(item.subcategory_id),
    });
  }

  if (item.tag_ids_csv) {
  item.tag_ids_csv
    .split(',')
    .map((id) => Number(id))
    .filter(Boolean)
    .forEach((id) => {
      const match = collections.find((c) => Number(c.id) === id);
      if (match) {
        collectionMap.set(Number(match.id), {
          id: Number(match.id),
          name: match.name,
        });
      }
    });
}

  if (item.brand_id && item.brand) {
    brandMap.set(item.brand_id, {
      id: Number(item.brand_id),
      name: item.brand,
    });
  }

  if (item.sizes_csv) {
    item.sizes_csv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => sizeSet.add(s));
  }
}

    return res.json({
  success: true,
  products: rows.map(mapProductRow),
  filters: {
    subcategories: Array.from(subcategoryMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
    types: Array.from(typeMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
    collections: Array.from(collectionMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  ),
    brands: Array.from(brandMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
    sizes: Array.from(sizeSet).sort(),
  },
});

  } 
  
  catch (error) {
    console.error('GET PRODUCTS BY CATEGORY TREE ERROR:', error);  
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching category products',
      error: error.message,
    });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  getProductsByCategoryTree,
};