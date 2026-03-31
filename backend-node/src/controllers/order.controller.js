const pool = require('../config/db');

function makeOrderNumber() {
  const now = Date.now().toString();
  return `DRP-${now.slice(-8)}`;
}

function normalizePaymentMethod(value) {
  const method = (value || '').toString().trim();
  if (method === 'Visa') return 'Visa';
  return 'Cash On Delivery';
}

function getInitialOrderStatus(paymentMethod) {
  return paymentMethod === 'Visa' ? 'Pending Payment' : 'Being Prepared';
}

function getInitialPaymentStatus(paymentMethod) {
  return paymentMethod === 'Visa' ? 'pending' : 'cod';
}

async function reserveVariantStock(conn, variantId, qty) {
  const [variantRows] = await conn.query(
    `
    SELECT id, product_id, stock, is_active
    FROM product_variants
    WHERE id = ?
    LIMIT 1
    `,
    [variantId]
  );

  if (variantRows.length === 0) {
    throw new Error(`Variant ${variantId} not found`);
  }

  const variant = variantRows[0];

  if (Number(variant.is_active) !== 1) {
    throw new Error(`Variant ${variantId} is inactive`);
  }

  if (Number(variant.stock || 0) < qty) {
    throw new Error(`Insufficient stock for variant ${variantId}`);
  }

  await conn.query(
    `
    UPDATE product_variants
    SET stock = stock - ?, updated_at = NOW()
    WHERE id = ?
    `,
    [qty, variantId]
  );

  return variant;
}

const createOrder = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id || null;

    const {
      full_name,
      email,
      phone,
      city,
      country,
      postal_code,
      street_number,
      apartment_number,
      delivery_address,
      notes,
      payment_method,
      shipment,
      discount,
      items,
    } = req.body || {};

    if (
      !userId ||
      !full_name ||
      !phone ||
      !city ||
      !delivery_address ||
      !payment_method ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Missing required order data',
      });
    }

    await conn.beginTransaction();

    const normalizedPaymentMethod = normalizePaymentMethod(payment_method);
    const initialStatus = getInitialOrderStatus(normalizedPaymentMethod);
    const initialPaymentStatus = getInitialPaymentStatus(normalizedPaymentMethod);

    let calculatedSubtotal = 0;

    const normalizedItems = [];

    for (const rawItem of items) {
      const productId = Number(rawItem.product_id || 0);
      const qty = Number(rawItem.qty ?? 1);
      const unitPrice = Number(rawItem.price ?? 0);
      const variantId = rawItem.variant_id ? Number(rawItem.variant_id) : null;

      if (!productId || qty <= 0 || unitPrice < 0) {
        throw new Error('Invalid order item data');
      }

      const lineTotal = qty * unitPrice;

      const [productRows] = await conn.query(
        `
        SELECT id, seller_id, name, is_active, status
        FROM products
        WHERE id = ?
        LIMIT 1
        `,
        [productId]
      );

      if (productRows.length === 0) {
        throw new Error(`Product ${productId} not found`);
      }

      const product = productRows[0];

      if (Number(product.is_active) !== 1 || product.status !== 'approved') {
        throw new Error(`Product ${productId} is not available`);
      }

      if (variantId) {
        const variant = await reserveVariantStock(conn, variantId, qty);

        if (Number(variant.product_id) !== productId) {
          throw new Error(`Variant ${variantId} does not belong to product ${productId}`);
        }
      }

      calculatedSubtotal += lineTotal;

      normalizedItems.push({
        sellerId: product.seller_id || null,
        productId,
        qty,
        size: rawItem.size || null,
        color: rawItem.color || null,
        lineTotal,
        name: rawItem.name || product.name || '',
        image: rawItem.image || null,
        unitPrice,
        variantId,
        variantLabel: rawItem.variant_label || null,
        status: initialStatus,
      });
    }

    const shipmentAmount = Number(shipment || 0);
    const discountAmount = Number(discount || 0);
    const grandTotal = calculatedSubtotal + shipmentAmount - discountAmount;

    const orderNumber = makeOrderNumber();

    const [orderResult] = await conn.query(
      `
      INSERT INTO orders (
  user_id,
  order_number,
  status,
  full_name,
  phone,
  city,
  shipping_postcode,
  delivery_address,
  notes,
  payment_method,
  payment_status,
  subtotal,
  shipment,
  discount,
  grand_total
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
  userId,
  orderNumber,
  initialStatus,
  full_name,
  phone,
  city,
  postal_code || null,
  delivery_address,
  notes || null,
  normalizedPaymentMethod,
  initialPaymentStatus,
  calculatedSubtotal,
  shipmentAmount,
  discountAmount,
  grandTotal,
]
    );

    const orderId = orderResult.insertId;

    for (const item of normalizedItems) {
      await conn.query(
        `
        INSERT INTO order_items (
          order_id,
          seller_id,
          product_id,
          qty,
          quantity,
          size_value,
          color_value,
          line_total,
          product_name,
          product_image,
          unit_price,
          price,
          variant_id,
          variant_label,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          orderId,
          item.sellerId,
          item.productId,
          item.qty,
          item.qty,
          item.size,
          item.color,
          item.lineTotal,
          item.name,
          item.image,
          item.unitPrice,
          item.unitPrice,
          item.variantId,
          item.variantLabel,
          item.status,
        ]
      );
    }

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: 'Order created successfully',
      orderId,
      orderNumber,
    });
  } catch (error) {
    await conn.rollback();
    console.error('CREATE ORDER ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating order',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const listOrders = async (req, res) => {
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
        o.id,
        o.order_number,
        o.status,
        o.created_at,
        o.grand_total,
        COUNT(oi.id) AS products_count,
        (
          SELECT oi2.product_image
          FROM order_items oi2
          WHERE oi2.order_id = o.id
          ORDER BY oi2.id ASC
          LIMIT 1
        ) AS first_item_image
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = ?
      GROUP BY o.id
      ORDER BY o.id DESC
      `,
      [userId]
    );

    return res.json({
      success: true,
      orders: rows.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        status: o.status,
        date: o.created_at,
        total: Number(o.grand_total || 0),
        productsCount: Number(o.products_count || 0),
        imageUrl: o.first_item_image || null,
      })),
    });
  } catch (error) {
    console.error('LIST ORDERS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching orders',
      error: error.message,
    });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const [orders] = await pool.query(
      `
      SELECT *
      FROM orders
      WHERE id = ? AND user_id = ?
      LIMIT 1
      `,
      [id, userId]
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
        id,
        product_id,
        product_name,
        product_image,
        unit_price,
        qty,
        size_value,
        color_value,
        line_total,
        variant_id,
        variant_label,
        status
      FROM order_items
      WHERE order_id = ?
      ORDER BY id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        status: order.status,
        date: order.created_at,
        fullName: order.full_name,
        phone: order.phone,
        city: order.city,
        shippingPostcode: order.shipping_postcode,
        deliveryAddress: order.delivery_address,
        notes: order.notes,
        paymentMethod: order.payment_method,
        subtotal: Number(order.subtotal || 0),
        shipment: Number(order.shipment || 0),
        discount: Number(order.discount || 0),
        grandTotal: Number(order.grand_total || 0),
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
          variantId: item.variant_id,
          variantLabel: item.variant_label,
          status: item.status,
        })),
      },
    });
  } catch (error) {
    console.error('ORDER DETAILS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching order details',
      error: error.message,
    });
  }
};

module.exports = {
  createOrder,
  listOrders,
  getOrderDetails,
};