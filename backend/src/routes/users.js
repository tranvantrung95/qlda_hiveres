const express = require('express');
const router = express.Router();
const User = require('../models/User');

/**
 * GET /api/users
 * Lấy danh sách tất cả users
 */
router.get('/', async (req, res) => {
  try {
    const users = await User.findAll();
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách người dùng' });
  }
});

/**
 * GET /api/users/:id
 * Lấy thông tin user theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy người dùng' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông tin người dùng' });
  }
});

/**
 * POST /api/users
 * Tạo user mới
 */
router.post('/', async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Lỗi khi tạo người dùng' });
  }
});

/**
 * PUT /api/users/:id
 * Cập nhật thông tin user
 */
router.put('/:id', async (req, res) => {
  try {
    const user = await User.update(req.params.id, req.body);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy người dùng' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật người dùng' });
  }
});

/**
 * DELETE /api/users/:id
 * Xóa user (soft delete)
 */
router.delete('/:id', async (req, res) => {
  try {
    await User.delete(req.params.id);
    res.json({ message: 'Đã xóa người dùng' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Lỗi khi xóa người dùng' });
  }
});

/**
 * PATCH /api/users/:id/status
 * Cập nhật trạng thái online
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const user = await User.updateStatus(req.params.id, status);
    res.json(user);
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật trạng thái' });
  }
});

module.exports = router;





