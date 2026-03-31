const pool = require('../config/db');

exports.inviteFriend = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { invitee_email } = req.body || {};

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (!invitee_email || !String(invitee_email).includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Valid invitee email is required',
      });
    }

    const normalizedEmail = String(invitee_email).trim().toLowerCase();

    const [existingUser] = await pool.query(
      `
      SELECT id
      FROM users
      WHERE email = ?
      LIMIT 1
      `,
      [normalizedEmail]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered',
      });
    }

    const [existingInvite] = await pool.query(
      `
      SELECT id
      FROM referral_invites
      WHERE inviter_user_id = ? AND invitee_email = ?
      LIMIT 1
      `,
      [userId, normalizedEmail]
    );

    if (existingInvite.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You already invited this email',
      });
    }

    await pool.query(
      `
      INSERT INTO referral_invites (
        inviter_user_id,
        invitee_email,
        status
      )
      VALUES (?, ?, 'pending')
      `,
      [userId, normalizedEmail]
    );

    return res.json({
      success: true,
      message: 'Invitation submitted successfully',
    });
  } catch (error) {
    console.error('INVITE FRIEND ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while sending invitation',
      error: error.message,
    });
  }
};