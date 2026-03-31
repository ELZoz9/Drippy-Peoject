const pool = require('../config/db');

const listAddresses = async (req, res) => {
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
        id,
        user_id,
        first_name,
        last_name,
        email,
        full_name,
        phone,
        country,
        city,
        area,
        address_line_1,
        address_line_2,
        street_number,
        apartment_number,
        postal_code,
        notes,
        is_default,
        created_at,
        updated_at
      FROM user_addresses
      WHERE user_id = ?
      ORDER BY is_default DESC, id DESC
      `,
      [userId]
    );

    return res.json({
      success: true,
      addresses: rows.map((row) => ({
        id: row.id,
        first_name: row.first_name || '',
        last_name: row.last_name || '',
        email: row.email || '',
        full_name: row.full_name || '',
        phone: row.phone || '',
        country: row.country || 'Egypt',
        governorate: row.city || '',
        area: row.area || '',
        address: row.address_line_1 || '',
        address_line_2: row.address_line_2 || '',
        street_number: row.street_number || '',
        apartment_number: row.apartment_number || '',
        postal_code: row.postal_code || '',
        notes: row.notes || '',
        is_default: Number(row.is_default) === 1,
      })),
    });
  } catch (error) {
    console.error('LIST ADDRESSES ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching addresses',
      error: error.message,
    });
  }
};

const createAddress = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const {
      first_name,
      last_name,
      email,
      phone,
      country,
      governorate,
      address,
      address_line_2,
      street_number,
      apartment_number,
      postal_code,
      notes,
      is_default,
    } = req.body || {};

    if (!first_name || !last_name || !email || !phone || !governorate || !address) {
      return res.status(400).json({
        success: false,
        message: 'Missing required address fields',
      });
    }

    await conn.beginTransaction();

    if (is_default) {
      await conn.query(
        `UPDATE user_addresses SET is_default = 0 WHERE user_id = ?`,
        [userId]
      );
    }

    const fullName = `${first_name} ${last_name}`.trim();

    const [result] = await conn.query(
      `
      INSERT INTO user_addresses (
        user_id,
        first_name,
        last_name,
        email,
        full_name,
        phone,
        country,
        city,
        address_line_1,
        address_line_2,
        street_number,
        apartment_number,
        postal_code,
        notes,
        is_default
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        first_name,
        last_name,
        email,
        fullName,
        phone,
        country || 'Egypt',
        governorate,
        address,
        address_line_2 || null,
        street_number || null,
        apartment_number || null,
        postal_code || null,
        notes || null,
        is_default ? 1 : 0,
      ]
    );

    if (!is_default) {
      const [defaults] = await conn.query(
        `SELECT id FROM user_addresses WHERE user_id = ? AND is_default = 1 LIMIT 1`,
        [userId]
      );

      if (defaults.length === 0) {
        await conn.query(
          `UPDATE user_addresses SET is_default = 1 WHERE id = ?`,
          [result.insertId]
        );
      }
    }

    await conn.commit();

    return res.status(201).json({
      success: true,
      message: 'Address created successfully',
      addressId: result.insertId,
    });
  } catch (error) {
    await conn.rollback();
    console.error('CREATE ADDRESS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating address',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const updateAddress = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const {
      first_name,
      last_name,
      email,
      phone,
      country,
      governorate,
      address,
      address_line_2,
      street_number,
      apartment_number,
      postal_code,
      notes,
      is_default,
    } = req.body || {};

    if (!first_name || !last_name || !email || !phone || !governorate || !address) {
      return res.status(400).json({
        success: false,
        message: 'Missing required address fields',
      });
    }

    await conn.beginTransaction();

    const [existing] = await conn.query(
      `SELECT id FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId]
    );

    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    if (is_default) {
      await conn.query(
        `UPDATE user_addresses SET is_default = 0 WHERE user_id = ?`,
        [userId]
      );
    }

    const fullName = `${first_name} ${last_name}`.trim();

    await conn.query(
      `
      UPDATE user_addresses
      SET
        first_name = ?,
        last_name = ?,
        email = ?,
        full_name = ?,
        phone = ?,
        country = ?,
        city = ?,
        address_line_1 = ?,
        address_line_2 = ?,
        street_number = ?,
        apartment_number = ?,
        postal_code = ?,
        notes = ?,
        is_default = ?
      WHERE id = ? AND user_id = ?
      `,
      [
        first_name,
        last_name,
        email,
        fullName,
        phone,
        country || 'Egypt',
        governorate,
        address,
        address_line_2 || null,
        street_number || null,
        apartment_number || null,
        postal_code || null,
        notes || null,
        is_default ? 1 : 0,
        id,
        userId,
      ]
    );

    await conn.commit();

    return res.json({
      success: true,
      message: 'Address updated successfully',
    });
  } catch (error) {
    await conn.rollback();
    console.error('UPDATE ADDRESS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating address',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const deleteAddress = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT id, is_default FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    const deletedWasDefault = Number(rows[0].is_default) === 1;

    await conn.query(
      `DELETE FROM user_addresses WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    if (deletedWasDefault) {
      const [remaining] = await conn.query(
        `SELECT id FROM user_addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
        [userId]
      );

      if (remaining.length > 0) {
        await conn.query(
          `UPDATE user_addresses SET is_default = 1 WHERE id = ?`,
          [remaining[0].id]
        );
      }
    }

    await conn.commit();

    return res.json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error) {
    await conn.rollback();
    console.error('DELETE ADDRESS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting address',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

const setDefaultAddress = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT id FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, userId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    await conn.query(
      `UPDATE user_addresses SET is_default = 0 WHERE user_id = ?`,
      [userId]
    );

    await conn.query(
      `UPDATE user_addresses SET is_default = 1 WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    await conn.commit();

    return res.json({
      success: true,
      message: 'Default address updated successfully',
    });
  } catch (error) {
    await conn.rollback();
    console.error('SET DEFAULT ADDRESS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating default address',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};

module.exports = {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};