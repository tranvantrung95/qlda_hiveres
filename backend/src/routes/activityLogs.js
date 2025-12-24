const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

/**
 * GET /api/activity-logs
 * Lấy danh sách activity logs
 */
router.get('/', async (req, res) => {
  try {
    const { userId, entityType, limit } = req.query;
    let query = `
      SELECT TOP ${parseInt(limit) || 100}
        a.*,
        u.firstName, u.lastName, u.avatar
      FROM ActivityLogs a
      LEFT JOIN Users u ON a.userId = u.id
      WHERE 1=1
    `;
    
    const params = {};
    
    if (userId) {
      query += ` AND a.userId = @userId`;
      params.userId = userId;
    }
    
    if (entityType) {
      query += ` AND a.entityType = @entityType`;
      params.entityType = entityType;
    }
    
    query += ` ORDER BY a.createdAt DESC`;
    
    const result = await db.query(query, params);
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    res.status(500).json({ error: 'Lỗi khi lấy lịch sử hoạt động' });
  }
});

/**
 * POST /api/activity-logs
 * Tạo activity log mới
 */
router.post('/', async (req, res) => {
  try {
    const id = uuidv4();
    const { userId, action, details, entityType, entityId } = req.body;
    
    await db.query(`
      INSERT INTO ActivityLogs (id, userId, action, details, entityType, entityId, createdAt)
      VALUES (@id, @userId, @action, @details, @entityType, @entityId, GETDATE())
    `, { id, userId, action, details, entityType, entityId });
    
    const result = await db.query(`
      SELECT a.*, u.firstName, u.lastName, u.avatar
      FROM ActivityLogs a
      LEFT JOIN Users u ON a.userId = u.id
      WHERE a.id = @id
    `, { id });
    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error('Error creating activity log:', error);
    res.status(500).json({ error: 'Lỗi khi tạo lịch sử hoạt động' });
  }
});

module.exports = router;





