const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const createToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};
    
exports.register = async (req, res) => {
  try {
    const {
      full_name,
      email,
      password,
      phone_number,
      phone_country_code,
      gender,
      country_code,
      country_name,
      role,
    } = req.body || {};

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'full_name, email and password are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const normalizedRole =
      role && ['admin', 'seller', 'user'].includes(role) ? role : 'user';

    const normalizedGender =
      gender && ['male', 'female'].includes(String(gender).toLowerCase())
        ? String(gender).toLowerCase()
        : null;

    const safeCountryCode = country_code ? String(country_code).trim().toUpperCase() : null;
    const safeCountryName = country_name ? String(country_name).trim() : null;
    const safePhoneCountryCode = phone_country_code
      ? String(phone_country_code).trim()
      : null;

    const safePhoneNumber = phone_number ? String(phone_number).trim() : null;

    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    if (safePhoneNumber) {
      const [existingPhones] = await pool.query(
        'SELECT id FROM users WHERE phone_number = ? LIMIT 1',
        [safePhoneNumber]
      );

      if (existingPhones.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Phone number already exists',
        });
      }
    }

    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `
      INSERT INTO users (
        full_name,
        email,
        password_hash,
        phone_number,
        phone_country_code,
        role,
        status,
        gender,
        country_code,
        country_name
      )
      VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)
      `,
      [
        full_name.trim(),
        normalizedEmail,
        password_hash,
        safePhoneNumber,
        safePhoneCountryCode,
        normalizedRole,
        normalizedGender,
        safeCountryCode,
        safeCountryName,
      ]
    );

    const [newUsers] = await pool.query(
      `
      SELECT
        id,
        full_name,
        email,
        phone_number,
        phone_country_code,
        role,
        status,
        gender,
        country_code,
        country_name,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [result.insertId]
    );

    const user = newUsers[0];
    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registered successfully',
      token,
      user,
    });
  } catch (error) {
    console.error('REGISTER ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during register',
      error: error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'email and password are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await pool.query(
      `
      SELECT id, full_name, email, password_hash, phone_number, gender, role, status
      FROM users
      WHERE email = ?
      LIMIT 1
      `,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is not active',
      });
    }

    await pool.query(
      'UPDATE users SET last_login_at = NOW() WHERE id = ?',
      [user.id]
    );

    const token = createToken(user);

    delete user.password_hash;

    return res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      user,
    });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login',
      error: error.message,
    });
  }
};


exports.changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { current_password, new_password } = req.body || {};

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (!current_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    const [users] = await pool.query(
      `
      SELECT id, password_hash
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(current_password, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    if (current_password === new_password) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
      });
    }

    const newPasswordHash = await bcrypt.hash(new_password, 10);

    await pool.query(
      `
      UPDATE users
      SET password_hash = ?, updated_at = NOW()
      WHERE id = ?
      `,
      [newPasswordHash, userId]
    );

    return res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('CHANGE PASSWORD ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while changing password',
      error: error.message,
    });
  }
};

exports.me = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const [users] = await pool.query(
      `
      SELECT
        id,
        full_name,
        email,
        phone_number,
        phone_country_code,
        role,
        status,
        gender,
        country_code,
        country_name,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      user: users[0],
    });
  } catch (error) {
    console.error('AUTH ME ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching current user',
      error: error.message,
    });
  }
};