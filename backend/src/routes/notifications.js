const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

/**
 * GET /api/notifications
 * Lấy danh sách tất cả notifications
 */
router.get('/', async (req, res) => {
  try {
    const { userId } = req.query;
    let query = `
      SELECT 
        n.*,
        u.firstName, u.lastName, u.avatar
      FROM Notifications n
      LEFT JOIN Users u ON n.userId = u.id
    `;
    
    if (userId) {
      query += ` WHERE n.userId = @userId`;
    }
    
    query += ` ORDER BY n.createdAt DESC`;
    
    const result = await db.query(query, { userId });
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách thông báo' });
  }
});

/**
 * GET /api/notifications/:id
 * Lấy thông tin notification theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT * FROM Notifications WHERE id = @id
    `, { id: req.params.id });
    
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Không tìm thấy thông báo' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error fetching notification:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông báo' });
  }
});

/**
 * POST /api/notifications
 * Tạo notification mới
 */
router.post('/', async (req, res) => {
  try {
    const id = uuidv4();
    const { userId, type, title, message, actionUrl } = req.body;
    
    await db.query(`
      INSERT INTO Notifications (id, userId, type, title, message, actionUrl, [read], createdAt)
      VALUES (@id, @userId, @type, @title, @message, @actionUrl, 0, GETDATE())
    `, { id, userId, type, title, message, actionUrl });
    
    const result = await db.query(`SELECT * FROM Notifications WHERE id = @id`, { id });
    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ error: 'Lỗi khi tạo thông báo' });
  }
});

/**
 * PATCH /api/notifications/:id/read
 * Đánh dấu đã đọc
 */
router.patch('/:id/read', async (req, res) => {
  try {
    await db.query(`
      UPDATE Notifications SET [read] = 1 WHERE id = @id
    `, { id: req.params.id });
    
    const result = await db.query(`SELECT * FROM Notifications WHERE id = @id`, { id: req.params.id });
    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật thông báo' });
  }
});

/**
 * PATCH /api/notifications/read-all
 * Đánh dấu tất cả đã đọc cho user
 */
router.patch('/read-all', async (req, res) => {
  try {
    const { userId } = req.query;
    
    await db.query(`
      UPDATE Notifications SET [read] = 1 WHERE userId = @userId
    `, { userId });
    
    res.json({ message: 'Đã đánh dấu tất cả thông báo là đã đọc' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật thông báo' });
  }
});

/**
 * DELETE /api/notifications/:id
 * Xóa notification
 */
router.delete('/:id', async (req, res) => {
  try {
    await db.query(`DELETE FROM Notifications WHERE id = @id`, { id: req.params.id });
    res.json({ message: 'Đã xóa thông báo' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Lỗi khi xóa thông báo' });
  }
});

module.exports = router;





