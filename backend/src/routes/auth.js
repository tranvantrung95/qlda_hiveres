/**
 * Authentication Routes
 * - Login
 * - Logout
 * - Register
 * - Change Password
 * - Forgot Password
 * - Reset Password
 * - Refresh Token
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../utils/auth');
const { authenticate } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * Đăng nhập
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email là bắt buộc' });
    }

    // Xác thực
    const result = await User.authenticate(email, password || '123456');
    
    if (!result.success) {
      return res.status(401).json({ error: result.error });
    }

    // Tạo tokens
    const accessToken = generateToken(result.user);
    const refreshToken = generateRefreshToken(result.user);

    // Lưu refresh token vào database
    await User.saveRefreshToken(result.user.id, refreshToken);

    // Cập nhật trạng thái online
    await User.updateStatus(result.user.id, 'online');

    res.json({
      success: true,
      user: result.user,
      accessToken,
      refreshToken,
      requirePasswordChange: result.requirePasswordChange || false,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Lỗi đăng nhập' });
  }
});

/**
 * POST /api/auth/logout
 * Đăng xuất
 */
router.post('/logout', authenticate, async (req, res) => {
  try {
    // Xóa refresh token
    await User.removeRefreshToken(req.user.id);
    
    // Cập nhật trạng thái offline
    await User.updateStatus(req.user.id, 'offline');

    res.json({ success: true, message: 'Đăng xuất thành công' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Lỗi đăng xuất' });
  }
});

/**
 * POST /api/auth/register
 * Đăng ký tài khoản mới
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, department, position } = req.body;
    
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ 
        error: 'Vui lòng điền đầy đủ thông tin bắt buộc' 
      });
    }

    // Kiểm tra email đã tồn tại
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Tạo user mới
    const newUser = await User.create({
      email,
      password,
      firstName,
      lastName,
      department,
      position,
      role: 'member',
    });

    // Tạo tokens
    const accessToken = generateToken(newUser);
    const refreshToken = generateRefreshToken(newUser);

    await User.saveRefreshToken(newUser.id, refreshToken);

    res.status(201).json({
      success: true,
      user: newUser,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Lỗi đăng ký' });
  }
});

/**
 * POST /api/auth/change-password
 * Đổi mật khẩu
 */
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ 
        error: 'Mật khẩu mới phải có ít nhất 6 ký tự' 
      });
    }

    const result = await User.changePassword(req.user.id, currentPassword, newPassword);
    
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json(result);
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Lỗi đổi mật khẩu' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Quên mật khẩu - gửi email reset
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email là bắt buộc' });
    }

    const result = await User.createResetPasswordToken(email);
    
    if (!result.success) {
      // Không tiết lộ email có tồn tại hay không vì lý do bảo mật
      return res.json({ 
        success: true, 
        message: 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu' 
      });
    }

    // TODO: Gửi email với link reset password
    // Trong production, cần integrate với email service (SendGrid, AWS SES, etc.)
    console.log(`Reset password token for ${email}: ${result.token}`);

    res.json({ 
      success: true, 
      message: 'Đã gửi hướng dẫn đặt lại mật khẩu đến email của bạn',
      // Chỉ trả về token trong development
      ...(process.env.NODE_ENV === 'development' && { token: result.token })
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Lỗi xử lý yêu cầu' });
  }
});

/**
 * POST /api/auth/reset-password
 * Đặt lại mật khẩu bằng token
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token và mật khẩu mới là bắt buộc' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const result = await User.resetPassword(token, newPassword);
    
    if (!result.success) {
      return res.status(400).json({ error: result.error });
    }

    res.json(result);
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Lỗi đặt lại mật khẩu' });
  }
});

/**
 * POST /api/auth/refresh-token
 * Làm mới access token
 */
router.post('/refresh-token', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token là bắt buộc' });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({ error: 'Refresh token không hợp lệ' });
    }

    // Lấy user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Người dùng không tồn tại' });
    }

    // Tạo access token mới
    const newAccessToken = generateToken(user);

    res.json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({ error: 'Lỗi làm mới token' });
  }
});

/**
 * GET /api/auth/me
 * Lấy thông tin user hiện tại
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'Người dùng không tồn tại' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Lỗi lấy thông tin người dùng' });
  }
});

module.exports = router;




