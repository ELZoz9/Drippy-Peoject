const pool = require('../config/db');

exports.listDeletionRequests = async (req, res) => {
  try {
    const status = (req.query.status || '').toString().trim().toLowerCase();

    let sql = `
      SELECT
        adr.id,
        adr.user_id,
        adr.reason,
        adr.status,
        adr.admin_note,
        adr.requested_at,
        adr.reviewed_at,
        u.full_name,
        u.email,
        u.phone_number
      FROM account_deletion_requests adr
      INNER JOIN users u ON u.id = adr.user_id
    `;

    const params = [];

    if (status && ['pending', 'approved', 'rejected', 'cancelled'].includes(status)) {
      sql += ` WHERE adr.status = ? `;
      params.push(status);
    }

    sql += ` ORDER BY adr.id DESC `;

    const [rows] = await pool.query(sql, params);

    return res.json({
      success: true,
      requests: rows,
    });
  } catch (error) {
    console.error('LIST ACCOUNT DELETION REQUESTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching deletion requests',
      error: error.message,
    });
  }
};

exports.reviewDeletionRequest = async (req, res) => {
  const conn = await pool.getConnection();

  try {
    const adminId = req.user?.id || null;
    const requestId = Number(req.params.id || 0);
    const { action, admin_note } = req.body || {};

    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: 'Valid request id is required',
      });
    }

    const normalizedAction = (action || '').toString().trim().toLowerCase();

    if (!['approve', 'reject'].includes(normalizedAction)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be approve or reject',
      });
    }

    await conn.beginTransaction();

    const [requestRows] = await conn.query(
      `
      SELECT id, user_id, status
      FROM account_deletion_requests
      WHERE id = ?
      LIMIT 1
      `,
      [requestId]
    );

    if (requestRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Deletion request not found',
      });
    }

    const deletionRequest = requestRows[0];

    if (deletionRequest.status !== 'pending') {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: 'This request has already been reviewed',
      });
    }

    if (normalizedAction === 'reject') {
      await conn.query(
        `
        UPDATE account_deletion_requests
        SET
          status = 'rejected',
          admin_note = ?,
          reviewed_at = NOW()
        WHERE id = ?
        `,
        [admin_note ? String(admin_note).trim() : null, requestId]
      );

      await conn.commit();

      return res.json({
        success: true,
        message: 'Deletion request rejected successfully',
      });
    }

    // approve -> delete account فعليًا
    const userId = deletionRequest.user_id;

    // اختياري: log
    await conn.query(
      `
      UPDATE account_deletion_requests
      SET
        status = 'approved',
        admin_note = ?,
        reviewed_at = NOW()
      WHERE id = ?
      `,
      [admin_note ? String(admin_note).trim() : null, requestId]
    );


    await conn.query(
      `
      DELETE FROM users
      WHERE id = ?
      `,
      [userId]
    );

    await conn.commit();

    return res.json({
      success: true,
      message: 'Deletion request approved and account deleted successfully',
      reviewed_by_admin_id: adminId,
    });
  } catch (error) {
    await conn.rollback();
    console.error('REVIEW ACCOUNT DELETION REQUEST ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while reviewing deletion request',
      error: error.message,
    });
  } finally {
    conn.release();
  }
};