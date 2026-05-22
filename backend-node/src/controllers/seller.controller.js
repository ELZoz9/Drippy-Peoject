const { get } = require('../app');
const pool = require('../config/db');
const path = require('path');
const { normalizeProductImageForDisplay } = require('../services/product_image_normalizer.service');

function normalizeOptionalText(value) {
  if (value === undefined || value === null) return null;

  const normalized = String(value).trim();
  return normalized ? normalized : null;
}

function normalizeNullableNumber(value) {
  if (value === undefined || value === null || value === '') return null;

  if (typeof value === 'string' && value.trim() === '') return null;

  const normalized = Number(value);
  if (!Number.isFinite(normalized)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return normalized;
}

function mapSizeChartRow(row) {
  return {
    id: row.id,
    productId: row.product_id,
    size_label: row.size_label,
    chest_cm: row.chest_cm !== null ? Number(row.chest_cm) : null,
    waist_cm: row.waist_cm !== null ? Number(row.waist_cm) : null,
    hip_cm: row.hip_cm !== null ? Number(row.hip_cm) : null,
    shoulder_cm: row.shoulder_cm !== null ? Number(row.shoulder_cm) : null,
    sleeve_cm: row.sleeve_cm !== null ? Number(row.sleeve_cm) : null,
    length_cm: row.length_cm !== null ? Number(row.length_cm) : null,
    inseam_cm: row.inseam_cm !== null ? Number(row.inseam_cm) : null,
    sort_order: Number(row.sort_order || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    measurements: row.measurements || [],
  };
}

function mapSizeChartMeasurement(row) {
  return {
    id: row.id,
    sizeChartRowId: row.size_chart_row_id,
    measurement_key: row.measurement_key,
    measurement_label: row.measurement_label,
    value_cm: row.value_cm !== null ? Number(row.value_cm) : null,
    sort_order: Number(row.sort_order || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeSizeChartMeasurements(measurements, rowIndex) {
  if (measurements === undefined || measurements === null) return [];

  if (!Array.isArray(measurements)) {
    throw new Error(`measurements must be an array for row ${rowIndex + 1}`);
  }

  return measurements.map((measurement, index) => {
    const current = measurement || {};
    const measurementKey = normalizeOptionalText(current.measurement_key);

    if (!measurementKey) {
      throw new Error(
        `measurement_key is required for row ${rowIndex + 1}, measurement ${index + 1}`
      );
    }

    const sortOrder =
      current.sort_order === undefined ||
      current.sort_order === null ||
      current.sort_order === ''
        ? index
        : Number(current.sort_order);

    if (!Number.isFinite(sortOrder)) {
      throw new Error(
        `measurement sort_order must be numeric for row ${rowIndex + 1}, measurement ${index + 1}`
      );
    }

    return {
      measurement_key: measurementKey,
      measurement_label:
        normalizeOptionalText(current.measurement_label) || measurementKey,
      value_cm: normalizeNullableNumber(current.value_cm),
      sort_order: sortOrder,
    };
  });
}

function normalizeSizeChartRows(rows) {
  if (!Array.isArray(rows)) {
    throw new Error('rows must be an array');
  }

  return rows.map((row, index) => {
    const current = row || {};
    const sizeLabel = normalizeOptionalText(current.size_label);

    if (!sizeLabel) {
      throw new Error(`size_label is required for row ${index + 1}`);
    }

    const sortOrder =
      current.sort_order === undefined ||
      current.sort_order === null ||
      current.sort_order === ''
        ? index
        : Number(current.sort_order);

    if (!Number.isFinite(sortOrder)) {
      throw new Error(`sort_order must be numeric for row ${index + 1}`);
    }

    return {
      size_label: sizeLabel,
      chest_cm: normalizeNullableNumber(current.chest_cm),
      waist_cm: normalizeNullableNumber(current.waist_cm),
      hip_cm: normalizeNullableNumber(current.hip_cm),
      shoulder_cm: normalizeNullableNumber(current.shoulder_cm),
      sleeve_cm: normalizeNullableNumber(current.sleeve_cm),
      length_cm: normalizeNullableNumber(current.length_cm),
      inseam_cm: normalizeNullableNumber(current.inseam_cm),
      sort_order: sortOrder,
      measurements: normalizeSizeChartMeasurements(current.measurements, index),
    };
  });
}

async function getOwnedProductId(productId, sellerId) {
  const [rows] = await pool.query(
    `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
    [productId, sellerId]
  );

  return rows.length > 0 ? rows[0].id : null;
}

async function fetchProductSizeChartRows(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      product_id,
      size_label,
      chest_cm,
      waist_cm,
      hip_cm,
      shoulder_cm,
      sleeve_cm,
      length_cm,
      inseam_cm,
      sort_order,
      created_at,
      updated_at
    FROM product_size_chart_rows
    WHERE product_id = ?
    ORDER BY sort_order ASC, id ASC
    `,
    [productId]
  );

  if (rows.length === 0) return [];

  const rowIds = rows.map((row) => row.id);
  const [measurements] = await pool.query(
    `
    SELECT
      id,
      size_chart_row_id,
      measurement_key,
      measurement_label,
      value_cm,
      sort_order,
      created_at,
      updated_at
    FROM product_size_chart_measurements
    WHERE size_chart_row_id IN (?)
    ORDER BY sort_order ASC, id ASC
    `,
    [rowIds]
  );

  const measurementsByRowId = new Map();

  measurements.forEach((measurement) => {
    const rowId = measurement.size_chart_row_id;
    const current = measurementsByRowId.get(rowId) || [];
    current.push(mapSizeChartMeasurement(measurement));
    measurementsByRowId.set(rowId, current);
  });

  return rows.map((row) =>
    mapSizeChartRow({
      ...row,
      measurements: measurementsByRowId.get(row.id) || [],
    })
  );
}

const getMySellerProfile = async (req, res) => {
  try {
    const userId = req.user.id;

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
        b.id AS brand_id,
        b.name AS brand_name,
        b.slug AS brand_slug,
        b.logo_url AS brand_logo_url,
        b.cover_image_url,
        b.description AS brand_description,
        b.is_featured,
        b.is_active
      FROM sellers s
      LEFT JOIN brands b ON b.seller_id = s.id
      WHERE s.user_id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const seller = rows[0];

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
      },
    });
  } catch (error) {
    console.error('GET MY SELLER PROFILE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller profile',
      error: error.message,
    });
  }
};

const applySellerAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { store_name, description, logo_url, phone, brand_name, brand_slug } =
      req.body || {};

    if (!store_name || !phone || !brand_name) {
      return res.status(400).json({
        success: false,
        message: 'store_name, phone, and brand_name are required',
      });
    }

    const [existingSeller] = await pool.query(
      `SELECT id FROM sellers WHERE user_id = ? LIMIT 1`,
      [userId]
    );

    if (existingSeller.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Seller account already exists for this user',
      });
    }

    const [sellerResult] = await pool.query(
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
      VALUES (?, ?, ?, ?, ?, 'pending', NOW())
      `,
      [userId, store_name, description || null, logo_url || null, phone]
    );

    const sellerId = sellerResult.insertId;

    await pool.query(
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
        brand_name,
        brand_slug || null,
        logo_url || null,
        description || null,
        userId,
        sellerId,
      ]
    );

    await pool.query(
      `
      UPDATE users
      SET role = 'seller', status = 'pending'
      WHERE id = ?
      `,
      [userId]
    );

    return res.status(201).json({
      success: true,
      message: 'Seller application submitted successfully',
      sellerId,
    });
  } catch (error) {
    console.error('APPLY SELLER ACCOUNT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while applying for seller account',
      error: error.message,
    });
  }
};

const _getSellerAndBrand = async (userId) => {
  const [rows] = await pool.query(
    `
    SELECT s.id AS seller_id, s.status AS seller_status, b.id AS brand_id
    FROM sellers s
    LEFT JOIN brands b ON b.seller_id = s.id
    WHERE s.user_id = ?
    LIMIT 1
    `,
    [userId]
  );

  return rows.length ? rows[0] : null;
};


const _getCategoryById = async (categoryId) => {
  const [rows] = await pool.query(
    `
    SELECT
      c.id,
      c.parent_id,
      c.name,
      c.slug,
      c.is_active,
      EXISTS (
        SELECT 1
        FROM categories ch
        WHERE ch.parent_id = c.id
          AND ch.is_active = 1
      ) AS has_children
    FROM categories c
    WHERE c.id = ?
    LIMIT 1
    `,
    [categoryId]
  );

  return rows.length ? rows[0] : null;
};


const SELLER_ORDER_ITEM_STATUSES = [
  'Pending Payment',
  'Being Prepared',
  'Ready for Pickup',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function getOrderStatusStep(status) {
  switch (status) {
    case 'Pending Payment':
      return 0;
    case 'Being Prepared':
      return 1;
    case 'Ready for Pickup':
      return 2;
    case 'Shipped':
      return 3;
    case 'Delivered':
      return 4;
    case 'Cancelled':
      return 99;
    default:
      return -1;
  }
}

function canMoveSellerItemStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;

  if (currentStatus === 'Delivered' || currentStatus === 'Cancelled') {
    return false;
  }

  const allowedTransitions = {
    'Pending Payment': ['Being Prepared', 'Cancelled'],
    'Being Prepared': ['Ready for Pickup', 'Cancelled'],
    'Ready for Pickup': ['Shipped', 'Cancelled'],
    'Shipped': ['Delivered'],
  };

  return (allowedTransitions[currentStatus] || []).includes(nextStatus);
}

function computeOverallOrderStatus(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return 'Being Prepared';
  }

  const statuses = items.map((item) => item.status);

  if (statuses.every((status) => status === 'Cancelled')) {
    return 'Cancelled';
  }

  if (statuses.every((status) => status === 'Delivered')) {
    return 'Delivered';
  }

  if (statuses.some((status) => status === 'Shipped' || status === 'Delivered')) {
    return 'Shipped';
  }

  if (statuses.some((status) => status === 'Ready for Pickup')) {
    return 'Ready for Pickup';
  }

  if (statuses.some((status) => status === 'Pending Payment')) {
    return 'Pending Payment';
  }

  return 'Being Prepared';
}

async function syncParentOrderStatus(conn, orderId) {
  const [items] = await conn.query(
    `
    SELECT status
    FROM order_items
    WHERE order_id = ?
    `,
    [orderId]
  );

  const nextOrderStatus = computeOverallOrderStatus(items);

  await conn.query(
    `
    UPDATE orders
    SET status = ?, updated_at = NOW()
    WHERE id = ?
    `,
    [nextOrderStatus, orderId]
  );

  return nextOrderStatus;
}


const getSellerCategoriesTree = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        id,
        parent_id,
        name,
        slug,
        image_url,
        sort_order,
        is_featured,
        is_active
      FROM categories
      WHERE is_active = 1
      ORDER BY
        CASE WHEN parent_id IS NULL THEN 0 ELSE 1 END,
        sort_order ASC,
        name ASC
      `
    );

    const byId = new Map();

    rows.forEach((row) => {
      byId.set(row.id, {
        id: row.id,
        parentId: row.parent_id,
        name: row.name,
        slug: row.slug,
        imageUrl: row.image_url,
        sortOrder: row.sort_order,
        isFeatured: row.is_featured,
        isActive: row.is_active,
        children: [],
      });
    });

    const roots = [];

    rows.forEach((row) => {
      const node = byId.get(row.id);

      if (row.parent_id === null) {
        roots.push(node);
      } else {
        const parent = byId.get(row.parent_id);
        if (parent) {
          parent.children.push(node);
        }
      }
    });

    return res.json({
      success: true,
      categories: roots,
    });
  } catch (error) {
    console.error('GET SELLER CATEGORIES TREE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching categories tree',
      error: error.message,
    });
  }
};

const listMyProducts = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.fit_type,
        p.product_kind,
        p.stretch_level,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.created_at,

        c.name AS category_name,
        pc.id AS parent_category_id,
        pc.name AS parent_category_name,
        b.name AS brand_name,

        pi.image_url AS main_image,

        COUNT(DISTINCT pv.id) AS variant_count,
        COALESCE(SUM(pv.stock), 0) AS total_stock,
        GROUP_CONCAT(DISTINCT pv.size ORDER BY pv.size SEPARATOR '||') AS sizes_raw,
        GROUP_CONCAT(DISTINCT pv.color ORDER BY pv.color SEPARATOR '||') AS colors_raw

      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories pc ON pc.id = c.parent_id
      LEFT JOIN brands b ON b.id = p.brand_id
      LEFT JOIN product_images pi 
        ON pi.product_id = p.id AND pi.is_main = 1
      LEFT JOIN product_variants pv 
        ON pv.product_id = p.id

      WHERE p.seller_id = ?
      GROUP BY
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.fit_type,
        p.product_kind,
        p.stretch_level,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.created_at,
        c.name,
        pc.id,
        pc.name,
        b.name,
        pi.image_url
      ORDER BY p.id DESC
      `,
      [seller.seller_id]
    );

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
        fitType: p.fit_type,
        productKind: p.product_kind,
        stretchLevel: p.stretch_level,
        stretch_level: p.stretch_level,
        categoryId: p.category_id,
        categoryName: p.category_name,
        parentCategoryId: p.parent_category_id,
        parentCategoryName: p.parent_category_name,
        brandId: p.brand_id,
        brandName: p.brand_name,
        basePrice: Number(p.base_price),
        compareAtPrice: p.compare_at_price ? Number(p.compare_at_price) : null,
        status: p.status,
        createdAt: p.created_at,
        mainImage: p.main_image,
        image: p.main_image,
        variantCount: Number(p.variant_count || 0),
        totalStock: Number(p.total_stock || 0),
        sizes: p.sizes_raw
          ? p.sizes_raw.split('||').filter(Boolean)
          : [],
        colors: p.colors_raw
          ? p.colors_raw.split('||').filter(Boolean)
          : [],
      })),
    });
  } catch (error) {
    console.error('LIST MY PRODUCTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller products',
      error: error.message,
    });
  }
};

const createProduct = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    if (seller.seller_status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Seller account is not approved yet',
      });
    }

    const {
      name,
      slug,
      sku,
      description,
      department,
      season,
      fit_type,
      product_kind,
      stretch_level,
      category_id,
      base_price,
      compare_at_price,
      status,
    } = req.body || {};

    if (!name || !department || !season || !category_id || !base_price) {
      return res.status(400).json({
        success: false,
        message: 'name, department, season, category_id, and base_price are required',
      });
    }

    const category = await _getCategoryById(category_id);

    if (!category || Number(category.is_active) !== 1) {
      return res.status(400).json({
        success: false,
        message: 'Selected category is invalid or inactive',
      });
    }

    if (Number(category.has_children) === 1) {
      return res.status(400).json({
        success: false,
        message: 'You must select the final category level only',
      });
    }

    const safeStatus = ['draft', 'pending', 'approved', 'rejected', 'inactive'].includes(status)
      ? status
      : 'pending';

    const cleanName = String(name).trim();

    const slugBase = cleanName
      .toLowerCase()
      .replace(/['’"]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'product';

    let generatedSlug = String(slug || '').trim();
    if (!generatedSlug) {
      generatedSlug = slugBase;
    } else {
      generatedSlug = generatedSlug
        .toLowerCase()
        .replace(/['’"]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || slugBase;
    }

    const [slugRows] = await pool.query(
      `
      SELECT slug
      FROM products
      WHERE slug LIKE ?
      `,
      [`${generatedSlug}%`]
    );

    const existingSlugs = new Set(
      slugRows
        .map((row) => String(row.slug || '').trim().toLowerCase())
        .filter(Boolean)
    );

    if (existingSlugs.has(generatedSlug.toLowerCase())) {
      let slugCounter = 2;
      let candidateSlug = `${generatedSlug}-${slugCounter}`;

      while (existingSlugs.has(candidateSlug.toLowerCase())) {
        slugCounter += 1;
        candidateSlug = `${generatedSlug}-${slugCounter}`;
      }

      generatedSlug = candidateSlug;
    }

    const sellerCode = String(seller.brand_name || seller.store_name || seller.full_name || 'DRP')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 4) || 'DRP';

    const productCode = cleanName
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .split('-')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.slice(0, 4))
      .join('-') || 'ITEM';

    let generatedSku = String(sku || '').trim().toUpperCase();
    if (!generatedSku) {
      generatedSku = `${sellerCode}-${productCode}`;
    }

    const [skuRows] = await pool.query(
      `
      SELECT sku
      FROM products
      WHERE sku LIKE ?
      `,
      [`${generatedSku}%`]
    );

    const existingSkus = new Set(
      skuRows
        .map((row) => String(row.sku || '').trim().toUpperCase())
        .filter(Boolean)
    );

    if (existingSkus.has(generatedSku)) {
      let skuCounter = 1;
      let candidateSku = `${generatedSku}-${String(skuCounter).padStart(3, '0')}`;

      while (existingSkus.has(candidateSku)) {
        skuCounter += 1;
        candidateSku = `${generatedSku}-${String(skuCounter).padStart(3, '0')}`;
      }

      generatedSku = candidateSku;
    }

    const [result] = await pool.query(
      `
      INSERT INTO products (
        seller_id,
        name,
        slug,
        sku,
        description,
        department,
        season,
        fit_type,
        product_kind,
        stretch_level,
        category_id,
        brand_id,
        base_price,
        compare_at_price,
        status,
        is_active,
        published_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        seller.seller_id,
        cleanName,
        generatedSlug,
        generatedSku,
        description || null,
        department,
        season,
        normalizeOptionalText(fit_type),
        normalizeOptionalText(product_kind),
        normalizeOptionalText(stretch_level),
        Number(category_id),
        seller.brand_id || null,
        Number(base_price),
        compare_at_price ? Number(compare_at_price) : null,
        safeStatus,
        safeStatus === 'inactive' ? 0 : 1,
        safeStatus === 'approved' ? new Date() : null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      productId: result.insertId,
    });
  } catch (error) {
    console.error('CREATE PRODUCT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating product',
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const {
      name,
      slug,
      sku,
      description,
      department,
      season,
      fit_type,
      product_kind,
      stretch_level,
      category_id,
      base_price,
      compare_at_price,
      status,
    } = req.body || {};

    const [productRows] = await pool.query(
      `
      SELECT id, slug, sku, status
      FROM products
      WHERE id = ? AND seller_id = ?
      LIMIT 1
      `,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    if (category_id) {
      const category = await _getCategoryById(category_id);

      if (!category || Number(category.is_active) !== 1) {
        return res.status(400).json({
          success: false,
          message: 'Selected category is invalid or inactive',
        });
      }

      if (Number(category.has_children) === 1) {
        return res.status(400).json({
          success: false,
          message: 'You must select the final category level only',
        });
      }
    }

    let safeStatus = null;
    if (status) {
      safeStatus = ['draft', 'pending', 'approved', 'rejected', 'inactive'].includes(status)
        ? status
        : null;
    }

    let safeSlug = null;
    if (slug !== undefined && slug !== null && String(slug).trim() !== '') {
      safeSlug = String(slug)
        .trim()
        .toLowerCase()
        .replace(/['’"]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      if (!safeSlug) {
        safeSlug = null;
      }
    }

    if (safeSlug) {
      const [slugRows] = await pool.query(
        `
        SELECT slug
        FROM products
        WHERE id <> ?
          AND slug LIKE ?
        `,
        [id, `${safeSlug}%`]
      );

      const existingSlugs = new Set(
        slugRows
          .map((row) => String(row.slug || '').trim().toLowerCase())
          .filter(Boolean)
      );

      if (existingSlugs.has(safeSlug.toLowerCase())) {
        let slugCounter = 2;
        let candidateSlug = `${safeSlug}-${slugCounter}`;

        while (existingSlugs.has(candidateSlug.toLowerCase())) {
          slugCounter += 1;
          candidateSlug = `${safeSlug}-${slugCounter}`;
        }

        safeSlug = candidateSlug;
      }
    }

    let safeSku = null;
    if (sku !== undefined && sku !== null && String(sku).trim() !== '') {
      safeSku = String(sku).trim().toUpperCase();
    }

    if (safeSku) {
      const [skuRows] = await pool.query(
        `
        SELECT sku
        FROM products
        WHERE id <> ?
          AND sku LIKE ?
        `,
        [id, `${safeSku}%`]
      );

      const existingSkus = new Set(
        skuRows
          .map((row) => String(row.sku || '').trim().toUpperCase())
          .filter(Boolean)
      );

      if (existingSkus.has(safeSku)) {
        let skuCounter = 1;
        let candidateSku = `${safeSku}-${String(skuCounter).padStart(3, '0')}`;

        while (existingSkus.has(candidateSku)) {
          skuCounter += 1;
          candidateSku = `${safeSku}-${String(skuCounter).padStart(3, '0')}`;
        }

        safeSku = candidateSku;
      }
    }

    const [result] = await pool.query(
      `
      UPDATE products
      SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        sku = COALESCE(?, sku),
        description = COALESCE(?, description),
        department = COALESCE(?, department),
        season = COALESCE(?, season),
        fit_type = CASE WHEN ? = 1 THEN ? ELSE fit_type END,
        product_kind = CASE WHEN ? = 1 THEN ? ELSE product_kind END,
        stretch_level = CASE WHEN ? = 1 THEN ? ELSE stretch_level END,
        category_id = COALESCE(?, category_id),
        base_price = COALESCE(?, base_price),
        compare_at_price = ?,
        status = COALESCE(?, status),
        is_active = CASE
          WHEN COALESCE(?, status) = 'inactive' THEN 0
          ELSE is_active
        END,
        published_at = CASE
          WHEN COALESCE(?, status) = 'approved' AND published_at IS NULL THEN NOW()
          WHEN COALESCE(?, status) = 'rejected' THEN NULL
          ELSE published_at
        END
      WHERE id = ? AND seller_id = ?
      `,
      [
        name ? String(name).trim() : null,
        safeSlug,
        safeSku,
        description || null,
        department || null,
        season || null,
        fit_type !== undefined ? 1 : 0,
        normalizeOptionalText(fit_type),
        product_kind !== undefined ? 1 : 0,
        normalizeOptionalText(product_kind),
        stretch_level !== undefined ? 1 : 0,
        normalizeOptionalText(stretch_level),
        category_id || null,
        base_price ? Number(base_price) : null,
        compare_at_price ? Number(compare_at_price) : null,
        safeStatus,
        safeStatus,
        safeStatus,
        safeStatus,
        id,
        seller.seller_id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    return res.json({
      success: true,
      message: 'Product updated successfully',
    });
  } catch (error) {
    console.error('UPDATE PRODUCT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating product',
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [result] = await pool.query(
      `DELETE FROM products WHERE id = ? AND seller_id = ?`,
      [id, seller.seller_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    return res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('DELETE PRODUCT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting product',
      error: error.message,
    });
  }
};

const uploadProductImages = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { is_main, sort_order } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const files = req.files || [];

    if (!files.length) {
      return res.status(400).json({
        success: false,
        message: 'No image files uploaded',
      });
    }

    const insertedImages = [];

    if (Number(is_main) === 1) {
      await pool.query(
        `UPDATE product_images SET is_main = 0 WHERE product_id = ?`,
        [id]
      );
    }

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const originalImageUrl = `/uploads/products/${file.filename}`;
      let imageUrl = originalImageUrl;
      const imageIsMain = Number(is_main) === 1 && index === 0 ? 1 : 0;
      const imageSortOrder = Number(sort_order || 0) + index;

      if (imageIsMain === 1) {
        try {
          const normalized = await normalizeProductImageForDisplay({
            inputPath: file.path,
            outputDir: path.join(__dirname, '..', '..', 'uploads', 'products', 'display'),
            baseName: path.parse(file.filename).name,
          });

          imageUrl = `/uploads/products/display/${normalized.outputFileName}`;
        } catch (normalizationError) {
          console.warn(
            `PRODUCT IMAGE NORMALIZATION WARNING [${file.filename}]: ${normalizationError.message}`
          );
        }
      }

      const [result] = await pool.query(
        `
        INSERT INTO product_images (
          product_id,
          image_url,
          is_main,
          sort_order,
          created_at
        )
        VALUES (?, ?, ?, ?, NOW())
        `,
        [id, imageUrl, imageIsMain, imageSortOrder]
      );

      insertedImages.push({
        id: result.insertId,
        imageUrl,
        isMain: imageIsMain,
        sortOrder: imageSortOrder,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Product images uploaded successfully',
      images: insertedImages,
    });
  } catch (error) {
    console.error('UPLOAD PRODUCT IMAGES ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading product images',
      error: error.message,
    });
  }
};

const addProductImage = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { image_url, is_main, sort_order } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    if (!image_url) {
      return res.status(400).json({
        success: false,
        message: 'image_url is required',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    if (is_main) {
      await pool.query(
        `UPDATE product_images SET is_main = 0 WHERE product_id = ?`,
        [id]
      );
    }

    const [result] = await pool.query(
      `
      INSERT INTO product_images (
        product_id,
        image_url,
        is_main,
        sort_order,
        created_at
      )
      VALUES (?, ?, ?, ?, NOW())
      `,
      [id, image_url, is_main ? 1 : 0, Number(sort_order || 0)]
    );

    return res.status(201).json({
      success: true,
      message: 'Product image added successfully',
      imageId: result.insertId,
    });
  } catch (error) {
    console.error('ADD PRODUCT IMAGE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding product image',
      error: error.message,
    });
  }
};

const getMyProductImages = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [images] = await pool.query(
      `
      SELECT
        id,
        image_url,
        is_main,
        sort_order
      FROM product_images
      WHERE product_id = ?
      ORDER BY is_main DESC, sort_order ASC, id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      images: images.map((img) => ({
        id: img.id,
        imageUrl: img.image_url,
        isMain: img.is_main,
        sortOrder: img.sort_order,
      })),
    });
  } catch (error) {
    console.error('GET MY PRODUCT IMAGES ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching product images',
      error: error.message,
    });
  }
};

const deleteProductImage = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id, imageId } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [imageRows] = await pool.query(
      `SELECT id, image_url FROM product_images WHERE id = ? AND product_id = ? LIMIT 1`,
      [imageId, id]
    );

    if (imageRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Image not found for this product',
      });
    }

    await pool.query(
      `DELETE FROM product_images WHERE id = ? AND product_id = ?`,
      [imageId, id]
    );

    return res.json({
      success: true,
      message: 'Product image deleted successfully',
      deletedImageId: Number(imageId),
    });
  } catch (error) {
    console.error('DELETE PRODUCT IMAGE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting product image',
      error: error.message,
    });
  }
};

const setProductMainImage = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id, imageId } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [imageRows] = await pool.query(
      `SELECT id, image_url FROM product_images WHERE id = ? AND product_id = ? LIMIT 1`,
      [imageId, id]
    );

    if (imageRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Image not found for this product',
      });
    }

    const selectedImage = imageRows[0];
    const originalImageUrl = selectedImage.image_url || '';
    let normalizedImageUrl = originalImageUrl;
    let normalizationRan = false;
    let fallbackReason = '';

    console.info(
      `SET PRODUCT MAIN IMAGE [imageId=${imageId}] original_image_url=${originalImageUrl || 'N/A'}`
    );

    if (!originalImageUrl) {
      fallbackReason = 'missing_image_url';
    } else if (!originalImageUrl.startsWith('/uploads/products/')) {
      fallbackReason = 'non_local_image_url';
    } else if (originalImageUrl.startsWith('/uploads/products/display/')) {
      fallbackReason = 'already_normalized';
    } else {
      normalizationRan = true;

      try {
        const normalized = await normalizeProductImageForDisplay({
          inputPath: path.join(__dirname, '..', '..', originalImageUrl.replace(/^\/+/, '')),
          outputDir: path.join(__dirname, '..', '..', 'uploads', 'products', 'display'),
          baseName: path.parse(originalImageUrl).name,
        });

        normalizedImageUrl = `/uploads/products/display/${normalized.outputFileName}`;

        await pool.query(
          `
          UPDATE product_images
          SET image_url = ?
          WHERE id = ? AND product_id = ?
          `,
          [normalizedImageUrl, imageId, id]
        );

        console.info(
          `SET PRODUCT MAIN IMAGE [imageId=${imageId}] normalization_ran=true processed_image_url=${normalizedImageUrl}`
        );
      } catch (normalizationError) {
        fallbackReason = normalizationError.message;
        normalizedImageUrl = originalImageUrl;

        console.warn(
          `SET PRODUCT MAIN IMAGE WARNING [imageId=${imageId}] normalization_ran=true fallback_reason=${fallbackReason}`
        );
      }
    }

    if (!normalizationRan) {
      console.info(
        `SET PRODUCT MAIN IMAGE [imageId=${imageId}] normalization_ran=false fallback_reason=${fallbackReason || 'skipped'}`
      );
    }

    await pool.query(
      `UPDATE product_images SET is_main = 0 WHERE product_id = ?`,
      [id]
    );

    const [result] = await pool.query(
      `
      UPDATE product_images
      SET is_main = 1
      WHERE id = ? AND product_id = ?
      `,
      [imageId, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Image not found or not updated',
      });
    }

    return res.json({
      success: true,
      message: 'Main product image updated successfully',
      imageId: Number(imageId),
    });
  } catch (error) {
    console.error('SET PRODUCT MAIN IMAGE ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating main product image',
      error: error.message,
    });
  }
};


const reorderProductImages = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { images } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    if (!Array.isArray(images) || images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'images array is required',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const imageIds = images.map((img) => Number(img.id)).filter(Boolean);

    if (imageIds.length !== images.length) {
      return res.status(400).json({
        success: false,
        message: 'Each image must have a valid id',
      });
    }

    const [existingImages] = await pool.query(
      `
      SELECT id
      FROM product_images
      WHERE product_id = ?
      AND id IN (?)
      `,
      [id, imageIds]
    );

    if (existingImages.length !== imageIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more images do not belong to this product',
      });
    }

    for (const img of images) {
      await pool.query(
        `
        UPDATE product_images
        SET sort_order = ?
        WHERE id = ? AND product_id = ?
        `,
        [Number(img.sort_order || 0), Number(img.id), id]
      );
    }

    return res.json({
      success: true,
      message: 'Product images reordered successfully',
    });
  } catch (error) {
    console.error('REORDER PRODUCT IMAGES ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while reordering product images',
      error: error.message,
    });
  }
};


const getMyProductVariants = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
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
    console.error('GET MY PRODUCT VARIANTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching product variants',
      error: error.message,
    });
  }
};

const addProductVariant = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { sku, size, color, price, stock, is_active } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO product_variants (
        product_id,
        sku,
        size,
        color,
        price,
        stock,
        is_active,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `,
      [
        id,
        sku || null,
        size || null,
        color || null,
        price ? Number(price) : null,
        Number(stock || 0),
        is_active === 0 ? 0 : 1,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Product variant added successfully',
      variantId: result.insertId,
    });
  } catch (error) {
    console.error('ADD PRODUCT VARIANT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while adding product variant',
      error: error.message,
    });
  }
};

const deleteProductVariant = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id, variantId } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [variantRows] = await pool.query(
      `SELECT id FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1`,
      [variantId, id]
    );

    if (variantRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found for this product',
      });
    }

    const [result] = await pool.query(
      `DELETE FROM product_variants WHERE id = ? AND product_id = ?`,
      [variantId, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found or not deleted',
      });
    }

    return res.json({
      success: true,
      message: 'Product variant deleted successfully',
      deletedVariantId: Number(variantId),
    });
  } catch (error) {
    console.error('DELETE PRODUCT VARIANT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting product variant',
      error: error.message,
    });
  }
};

const updateProductVariant = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id, variantId } = req.params;
    const { sku, size, color, price, stock, is_active } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [productRows] = await pool.query(
      `SELECT id FROM products WHERE id = ? AND seller_id = ? LIMIT 1`,
      [id, seller.seller_id]
    );

    if (productRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const [variantRows] = await pool.query(
      `SELECT id FROM product_variants WHERE id = ? AND product_id = ? LIMIT 1`,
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
      variantId: Number(variantId),
    });
  } catch (error) {
    console.error('UPDATE PRODUCT VARIANT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating product variant',
      error: error.message,
    });
  }
};


const _mapOrderItemStatusToShipmentStatus = (status) => {
  switch (status) {
    case 'Being Prepared':
      return 'draft';
    case 'Ready For Pickup':
      return 'ready_for_pickup';
    case 'Shipped':
      return 'in_transit';
    case 'Delivered':
      return 'delivered';
    case 'Cancelled':
      return 'cancelled';
    default:
      return 'draft';
  }
};

const _syncOrderOverallStatus = async (orderId) => {
  const [rows] = await pool.query(
    `
    SELECT status
    FROM order_items
    WHERE order_id = ?
    `,
    [orderId]
  );

  if (!rows.length) return;

  const statuses = rows.map((row) => row.status);

  let nextStatus = 'Being Prepared';

  if (statuses.every((status) => status === 'Cancelled')) {
    nextStatus = 'Cancelled';
  } else if (statuses.every((status) => status === 'Delivered')) {
    nextStatus = 'Delivered';
  } else if (statuses.some((status) => status === 'Shipped' || status === 'Delivered')) {
    nextStatus = 'Shipped';
  }

  await pool.query(
    `
    UPDATE orders
    SET status = ?
    WHERE id = ?
    `,
    [nextStatus, orderId]
  );
};

const listSellerOrders = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.payment_method,
        COUNT(oi.id) AS items_count,
        COALESCE(SUM(oi.line_total), 0) AS seller_total,

        CASE
          WHEN COUNT(oi.id) > 0 AND SUM(CASE WHEN oi.status = 'Cancelled' THEN 1 ELSE 0 END) = COUNT(oi.id)
            THEN 'Cancelled'
          WHEN COUNT(oi.id) > 0 AND SUM(CASE WHEN oi.status = 'Delivered' THEN 1 ELSE 0 END) = COUNT(oi.id)
            THEN 'Delivered'
          WHEN SUM(CASE WHEN oi.status IN ('Shipped', 'Delivered') THEN 1 ELSE 0 END) > 0
            THEN 'Shipped'
          ELSE 'Being Prepared'
        END AS overall_status

      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE oi.seller_id = ?
      GROUP BY
        o.id,
        o.order_number,
        o.created_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.payment_method
      ORDER BY o.id DESC
      `,
      [seller.seller_id]
    );

    return res.json({
      success: true,
      orders: rows.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        date: o.created_at,
        fullName: o.full_name,
        phone: o.phone,
        city: o.city,
        deliveryAddress: o.delivery_address,
        paymentMethod: o.payment_method,
        status: o.overall_status,
        itemsCount: Number(o.items_count || 0),
        total: Number(o.seller_total || 0),
      })),
    });
  } catch (error) {
    console.error('LIST SELLER ORDERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller orders',
      error: error.message,
    });
  }
};


const getSellerOrderDetails = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [orders] = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.full_name,
        o.phone,
        o.city,
        o.delivery_address,
        o.notes,
        o.payment_method
      FROM orders o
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

        s.id AS shipment_id,
        s.carrier_name,
        s.service_type,
        s.tracking_number,
        s.shipping_label_url,
        s.pickup_reference,
        s.shipment_status,
        s.pickup_scheduled_at,
        s.picked_up_at,
        s.shipped_at,
        s.out_for_delivery_at,
        s.delivered_at,
        s.failed_at,
        s.cancelled_at,
        s.last_tracking_update_at,
        s.notes AS shipment_notes

      FROM order_items oi
      LEFT JOIN shipments s
        ON s.order_item_id = oi.id
      WHERE oi.order_id = ? AND oi.seller_id = ?
      ORDER BY oi.id ASC
      `,
      [id, seller.seller_id]
    );

    return res.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        date: order.created_at,
        fullName: order.full_name,
        phone: order.phone,
        city: order.city,
        deliveryAddress: order.delivery_address,
        notes: order.notes,
        paymentMethod: order.payment_method,
        items: items.map((item) => ({
          id: item.id,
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
            id: item.shipment_id || null,
            carrierName: item.carrier_name || null,
            serviceType: item.service_type || null,
            trackingNumber: item.tracking_number || null,
            shippingLabelUrl: item.shipping_label_url || null,
            pickupReference: item.pickup_reference || null,
            shipmentStatus: item.shipment_status || null,
            pickupScheduledAt: item.pickup_scheduled_at || null,
            pickedUpAt: item.picked_up_at || null,
            shippedAt: item.shipped_at || null,
            outForDeliveryAt: item.out_for_delivery_at || null,
            deliveredAt: item.delivered_at || null,
            failedAt: item.failed_at || null,
            cancelledAt: item.cancelled_at || null,
            lastTrackingUpdateAt: item.last_tracking_update_at || null,
            notes: item.shipment_notes || null,
          },
        })),
      },
    });
  } catch (error) {
    console.error('GET SELLER ORDER DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller order details',
      error: error.message,
    });
  }
};


const updateSellerOrderItemStatus = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { status } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    if (!['Being Prepared', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order item status',
      });
    }

    const [result] = await pool.query(
      `
      UPDATE order_items
      SET status = ?
      WHERE id = ? AND seller_id = ?
      `,
      [status, id, seller.seller_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order item not found or not owned by seller',
      });
    }

    return res.json({
      success: true,
      message: 'Order item status updated successfully',
    });
  } catch (error) {
    console.error('UPDATE SELLER ORDER ITEM STATUS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating order item status',
      error: error.message,
    });
  }
};

const listSellerVariants = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        pv.id,
        pv.product_id,
        pv.sku,
        pv.size,
        pv.color,
        pv.price,
        pv.stock,
        pv.is_active,
        pv.created_at,
        pv.updated_at,
        p.name AS product_name
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE p.seller_id = ?
      ORDER BY pv.id DESC
      `,
      [seller.seller_id]
    );

    return res.json({
      success: true,
      variants: rows.map((v) => ({
        id: v.id,
        productId: v.product_id,
        productName: v.product_name,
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
    console.error('LIST SELLER VARIANTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller variants',
      error: error.message,
    });
  }
};





const updateSellerVariantStock = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const { stock, price, is_active } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [result] = await pool.query(
      `
      UPDATE product_variants pv
      JOIN products p ON p.id = pv.product_id
      SET
        pv.stock = COALESCE(?, pv.stock),
        pv.price = COALESCE(?, pv.price),
        pv.is_active = COALESCE(?, pv.is_active),
        pv.updated_at = NOW()
      WHERE pv.id = ? AND p.seller_id = ?
      `,
      [
        stock !== undefined ? Number(stock) : null,
        price !== undefined ? Number(price) : null,
        is_active !== undefined ? Number(is_active) : null,
        id,
        seller.seller_id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Variant not found or not owned by seller',
      });
    }

    return res.json({
      success: true,
      message: 'Variant stock updated successfully',
    });
  } catch (error) {
    console.error('UPDATE SELLER VARIANT STOCK ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating variant stock',
      error: error.message,
    });
  }
};

const getSellerDashboardStats = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [[productsCountRow]] = await pool.query(
      `SELECT COUNT(*) AS total_products FROM products WHERE seller_id = ?`,
      [seller.seller_id]
    );

    const [[ordersCountRow]] = await pool.query(
      `SELECT COUNT(DISTINCT order_id) AS total_orders FROM order_items WHERE seller_id = ?`,
      [seller.seller_id]
    );

    const [[revenueRow]] = await pool.query(
      `
      SELECT COALESCE(SUM(line_total), 0) AS total_revenue
      FROM order_items
      WHERE seller_id = ? AND status IN ('Being Prepared', 'Shipped', 'Delivered')
      `,
      [seller.seller_id]
    );

    const [[lowStockRow]] = await pool.query(
      `
      SELECT COUNT(*) AS low_stock_items
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE p.seller_id = ? AND pv.stock <= 5
      `,
      [seller.seller_id]
    );

    return res.json({
      success: true,
      stats: {
        totalProducts: Number(productsCountRow.total_products || 0),
        totalOrders: Number(ordersCountRow.total_orders || 0),
        totalRevenue: Number(revenueRow.total_revenue || 0),
        lowStockItems: Number(lowStockRow.low_stock_items || 0),
      },
    });
  } catch (error) {
    console.error('GET SELLER DASHBOARD STATS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller dashboard stats',
      error: error.message,
    });
  }
};


const getMyProductDetails = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [products] = await pool.query(
      `
      SELECT
        p.id,
        p.seller_id,
        p.name,
        p.slug,
        p.sku,
        p.description,
        p.department,
        p.season,
        p.fit_type,
        p.product_kind,
        p.stretch_level,
        p.category_id,
        p.brand_id,
        p.base_price,
        p.compare_at_price,
        p.status,
        p.created_at,
        c.name AS category_name,
        pc.id AS parent_category_id,
        pc.name AS parent_category_name,
        b.name AS brand_name
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN categories pc ON pc.id = c.parent_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE p.id = ? AND p.seller_id = ?
      LIMIT 1
      `,
      [id, seller.seller_id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const product = products[0];

    const [images] = await pool.query(
      `
      SELECT
        id,
        image_url,
        is_main,
        sort_order,
        created_at
      FROM product_images
      WHERE product_id = ?
      ORDER BY is_main DESC, sort_order ASC, id ASC
      `,
      [id]
    );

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

    const sizeChartRows = await fetchProductSizeChartRows(id);

    const totalStock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
    const sizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
    const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];

    return res.json({
      success: true,
      product: {
        id: product.id,
        sellerId: product.seller_id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        description: product.description,
        department: product.department,
        season: product.season,
        fitType: product.fit_type,
        productKind: product.product_kind,
        stretchLevel: product.stretch_level,
        fit_type: product.fit_type,
        product_kind: product.product_kind,
        stretch_level: product.stretch_level,
        categoryId: product.category_id,
        categoryName: product.category_name,
        parentCategoryId: product.parent_category_id,
        parentCategoryName: product.parent_category_name,
        brandId: product.brand_id,
        brandName: product.brand_name,
        basePrice: Number(product.base_price),
        compareAtPrice: product.compare_at_price
          ? Number(product.compare_at_price)
          : null,
        status: product.status,
        createdAt: product.created_at,
        totalStock,
        sizes,
        colors,
      },
      images: images.map((img) => ({
        id: img.id,
        imageUrl: img.image_url,
        isMain: img.is_main,
        sortOrder: img.sort_order,
        createdAt: img.created_at,
      })),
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
      size_chart_rows: sizeChartRows,
    });
  } catch (error) {
    console.error('GET MY PRODUCT DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller product details',
      error: error.message,
    });
  }
};

const getMyProductSizeChart = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const ownedProductId = await getOwnedProductId(id, seller.seller_id);

    if (!ownedProductId) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    const rows = await fetchProductSizeChartRows(ownedProductId);

    return res.json({
      success: true,
      productId: Number(ownedProductId),
      size_chart_rows: rows,
    });
  } catch (error) {
    console.error('GET MY PRODUCT SIZE CHART ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching product size chart',
      error: error.message,
    });
  }
};

const replaceMyProductSizeChart = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { id } = req.params;
    const inputRows = Array.isArray(req.body) ? req.body : req.body?.rows;
    const normalizedRows = normalizeSizeChartRows(inputRows || []);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const ownedProductId = await getOwnedProductId(id, seller.seller_id);

    if (!ownedProductId) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or not owned by seller',
      });
    }

    await conn.beginTransaction();

    await conn.query(
      `DELETE FROM product_size_chart_rows WHERE product_id = ?`,
      [ownedProductId]
    );

    for (const row of normalizedRows) {
      const [insertResult] = await conn.query(
        `
        INSERT INTO product_size_chart_rows (
          product_id,
          size_label,
          chest_cm,
          waist_cm,
          hip_cm,
          shoulder_cm,
          sleeve_cm,
          length_cm,
          inseam_cm,
          sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          ownedProductId,
          row.size_label,
          row.chest_cm,
          row.waist_cm,
          row.hip_cm,
          row.shoulder_cm,
          row.sleeve_cm,
          row.length_cm,
          row.inseam_cm,
          row.sort_order,
        ]
      );

      const sizeChartRowId = insertResult.insertId;

      for (const measurement of row.measurements) {
        await conn.query(
          `
          INSERT INTO product_size_chart_measurements (
            size_chart_row_id,
            measurement_key,
            measurement_label,
            value_cm,
            sort_order
          )
          VALUES (?, ?, ?, ?, ?)
          `,
          [
            sizeChartRowId,
            measurement.measurement_key,
            measurement.measurement_label,
            measurement.value_cm,
            measurement.sort_order,
          ]
        );
      }
    }

    await conn.commit();

    const rows = await fetchProductSizeChartRows(ownedProductId);

    return res.json({
      success: true,
      message: 'Product size chart updated successfully',
      productId: Number(ownedProductId),
      size_chart_rows: rows,
    });
  } catch (error) {
    await conn.rollback();

    const isValidationError =
      error.message &&
      (error.message.includes('rows must be an array') ||
        error.message.includes('measurements must be an array') ||
        error.message.includes('size_label is required') ||
        error.message.includes('measurement_key is required') ||
        error.message.includes('Invalid numeric value') ||
        error.message.includes('sort_order must be numeric') ||
        error.message.includes('measurement sort_order must be numeric'));

    console.error('REPLACE MY PRODUCT SIZE CHART ERROR:', error);
    return res.status(isValidationError ? 400 : 500).json({
      success: false,
      message: isValidationError
        ? error.message
        : 'Server error while updating product size chart',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};


const updateSellerOrderItemStatusByItem = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);
    const { itemId } = req.params;
    const { status } = req.body || {};

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const allowedStatuses = [
      'Being Prepared',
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
      SELECT
        oi.id,
        oi.order_id,
        oi.seller_id
      FROM order_items oi
      WHERE oi.id = ? AND oi.seller_id = ?
      LIMIT 1
      `,
      [itemId, seller.seller_id]
    );

    if (itemRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order item not found or not owned by seller',
      });
    }

    const orderItem = itemRows[0];
    const shipmentStatus = _mapOrderItemStatusToShipmentStatus(status);
    const now = new Date();

    await pool.query(
      `
      UPDATE order_items
      SET status = ?
      WHERE id = ? AND seller_id = ?
      `,
      [status, itemId, seller.seller_id]
    );

    await pool.query(
      `
      INSERT INTO shipments (
        order_id,
        order_item_id,
        seller_id,
        shipment_status,
        last_tracking_update_at,
        pickup_scheduled_at,
        shipped_at,
        delivered_at,
        cancelled_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        shipment_status = VALUES(shipment_status),
        last_tracking_update_at = VALUES(last_tracking_update_at),
        pickup_scheduled_at = VALUES(pickup_scheduled_at),
        shipped_at = VALUES(shipped_at),
        delivered_at = VALUES(delivered_at),
        cancelled_at = VALUES(cancelled_at),
        updated_at = CURRENT_TIMESTAMP
      `,
      [
        orderItem.order_id,
        orderItem.id,
        seller.seller_id,
        shipmentStatus,
        now,
        status === 'Ready For Pickup' ? now : null,
        status === 'Shipped' ? now : null,
        status === 'Delivered' ? now : null,
        status === 'Cancelled' ? now : null,
      ]
    );

    await _syncOrderOverallStatus(orderItem.order_id);

    return res.json({
      success: true,
      message: 'Order item status updated successfully',
    });
  } catch (error) {
    console.error('UPDATE SELLER ORDER ITEM STATUS BY ITEM ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating order item status',
      error: error.message,
    });
  }
};


const listMyCoupons = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    const [rows] = await pool.query(
      `
      SELECT
        id,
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
        campaign_id
      FROM coupons
      WHERE created_by = ?
      ORDER BY id DESC
      `,
      [req.user.id]
    );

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
        campaign_id: coupon.campaign_id,
      })),
    });
  } catch (error) {
    console.error('LIST MY COUPONS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching seller coupons',
      error: error.message,
    });
  }
};

const createMyCoupon = async (req, res) => {
  try {
    const seller = await _getSellerAndBrand(req.user.id);

    if (!seller) {
      return res.status(404).json({
        success: false,
        message: 'Seller profile not found',
      });
    }

    if (seller.seller_status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Seller account is not approved yet',
      });
    }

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

    if (!code || !discount_type || discount_value === undefined || discount_value === null) {
      return res.status(400).json({
        success: false,
        message: 'code, discount_type, and discount_value are required',
      });
    }

    if (!['percentage', 'fixed'].includes(discount_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount type',
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();

    const [existingRows] = await pool.query(
      'SELECT id FROM coupons WHERE code = ? LIMIT 1',
      [normalizedCode]
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Coupon code already exists',
      });
    }

    const numericDiscountValue = Number(discount_value);

    if (!Number.isFinite(numericDiscountValue) || numericDiscountValue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'discount_value must be greater than 0',
      });
    }

    if (discount_type === 'percentage' && numericDiscountValue > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot be more than 100',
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
        created_at,
        campaign_id
      )
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 0, ?, NOW(), NULL)
      `,
      [
        normalizedCode,
        description || null,
        discount_type,
        numericDiscountValue,
        max_uses !== undefined && max_uses !== null && max_uses !== ''
          ? Number(max_uses)
          : null,
        min_order_amount !== undefined &&
        min_order_amount !== null &&
        min_order_amount !== ''
          ? Number(min_order_amount)
          : null,
        valid_from || null,
        valid_to || null,
        req.user.id,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Coupon created successfully and submitted for admin approval',
      couponId: result.insertId,
    });
  } catch (error) {
    console.error('CREATE MY COUPON ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating seller coupon',
      error: error.message,
    });
  }
};

module.exports = {
  getMySellerProfile,
  applySellerAccount,
  getSellerCategoriesTree,
  listMyProducts,
  getMyProductDetails,
  getMyProductSizeChart,
  replaceMyProductSizeChart,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProductImages,
  addProductImage,
  uploadProductImages,
  deleteProductImage,
  setProductMainImage,
  reorderProductImages,
  getMyProductVariants,
  addProductVariant,
  updateProductVariant,
  deleteProductVariant,
  listSellerOrders,
  getSellerOrderDetails,
  updateSellerOrderItemStatus,
  updateSellerOrderItemStatusByItem,
  listSellerVariants,
  updateSellerVariantStock,
  listMyCoupons,
  createMyCoupon,
  getSellerDashboardStats,
};
