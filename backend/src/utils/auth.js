/**
 * Authentication Utilities
 * - Password hashing with bcrypt
 * - JWT token management
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Secret key cho JWT (trong production nên dùng environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_secret_key_2024_very_secure';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;

/**
 * Hash password với bcrypt
 */
async function hashPassword(password) {
  if (!password) return null;
  return await bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * So sánh password với hash
 */
async function comparePassword(password, hashedPassword) {
  if (!password || !hashedPassword) return false;
  return await bcrypt.compare(password, hashedPassword);
}

/**
 * Tạo JWT token
 */
function generateToken(user) {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    department: user.department,
    position: user.position,
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify JWT token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Decode token without verification (để lấy thông tin)
 */
function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
}

/**
 * Generate refresh token
 */
function generateRefreshToken(user) {
  const payload = { id: user.id };
  return jwt.sign(payload, JWT_SECRET + '_refresh', { expiresIn: '30d' });
}

/**
 * Verify refresh token
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET + '_refresh');
  } catch (error) {
    return null;
  }
}

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  decodeToken,
  generateRefreshToken,
  verifyRefreshToken,
  JWT_SECRET,
};




