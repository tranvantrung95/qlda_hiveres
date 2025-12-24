/**
 * File Upload Routes
 * Upload files và attachments
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Create subdirectories by date
    const dateDir = new Date().toISOString().split('T')[0];
    const targetDir = path.join(uploadsDir, dateDir);
    
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv',
    'application/zip',
    'application/x-rar-compressed',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Loại file không được hỗ trợ'), false);
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

/**
 * Ensure Attachments table has all required columns
 */
async function ensureAttachmentsTable() {
  try {
    // Check if table exists
    const tableExists = await db.query(`
      SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Attachments'
    `);
    
    if (tableExists.recordset.length === 0) {
      // Create table if not exists
      await db.query(`
        CREATE TABLE Attachments (
          id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
          taskId NVARCHAR(50) NULL,
          projectId NVARCHAR(50) NULL,
          name NVARCHAR(255) NOT NULL,
          originalName NVARCHAR(255),
          url NVARCHAR(500) NOT NULL,
          path NVARCHAR(500),
          type NVARCHAR(50) DEFAULT 'other',
          mimeType NVARCHAR(100),
          size NVARCHAR(50),
          sizeBytes BIGINT,
          uploadedBy NVARCHAR(50),
          uploadedAt DATETIME DEFAULT GETDATE()
        )
      `);
      console.log('✅ Created Attachments table');
    }

    // Add missing columns
    const columns = [
      { name: 'originalName', type: 'NVARCHAR(255)' },
      { name: 'path', type: 'NVARCHAR(500)' },
      { name: 'mimeType', type: 'NVARCHAR(100)' },
      { name: 'sizeBytes', type: 'BIGINT' },
    ];

    for (const col of columns) {
      const colExists = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Attachments') AND name = '${col.name}'
      `);
      if (colExists.recordset.length === 0) {
        await db.query(`ALTER TABLE Attachments ADD ${col.name} ${col.type} NULL`);
        console.log(`✅ Added ${col.name} column to Attachments`);
      }
    }
  } catch (err) {
    console.error('Error ensuring Attachments table:', err);
  }
}

// Initialize table
ensureAttachmentsTable();

/**
 * Get file type from mimetype
 */
function getFileType(mimetype) {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype === 'application/pdf') return 'pdf';
  if (mimetype.includes('word') || mimetype.includes('document')) return 'document';
  if (mimetype.includes('excel') || mimetype.includes('spreadsheet')) return 'spreadsheet';
  if (mimetype.includes('powerpoint') || mimetype.includes('presentation')) return 'presentation';
  if (mimetype.includes('zip') || mimetype.includes('rar')) return 'archive';
  if (mimetype.startsWith('text/')) return 'text';
  return 'other';
}

/**
 * Format file size
 */
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

/**
 * POST /api/uploads
 * Upload single file
 */
router.post('/', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Không có file được upload' });
    }

    const { taskId, projectId } = req.body;
    const file = req.file;
    const id = uuidv4();
    
    // Construct URL
    const relativePath = path.relative(uploadsDir, file.path).replace(/\\/g, '/');
    const url = `/uploads/${relativePath}`;

    // Save to database
    await db.query(`
      INSERT INTO Attachments (id, taskId, projectId, name, originalName, url, path, type, mimeType, size, sizeBytes, uploadedBy, uploadedAt)
      VALUES (@id, @taskId, @projectId, @name, @originalName, @url, @path, @type, @mimeType, @size, @sizeBytes, @uploadedBy, GETDATE())
    `, {
      id,
      taskId: taskId || null,
      projectId: projectId || null,
      name: file.originalname,
      originalName: file.originalname,
      url,
      path: file.path,
      type: getFileType(file.mimetype),
      mimeType: file.mimetype,
      size: formatFileSize(file.size),
      sizeBytes: file.size,
      uploadedBy: req.user?.id || null,
    });

    res.json({
      id,
      name: file.originalname,
      url,
      type: getFileType(file.mimetype),
      size: formatFileSize(file.size),
      mimeType: file.mimetype,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Lỗi upload file' });
  }
});

/**
 * POST /api/uploads/multiple
 * Upload multiple files
 */
router.post('/multiple', authenticate, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Không có file được upload' });
    }

    const { taskId, projectId } = req.body;
    const results = [];

    for (const file of req.files) {
      const id = uuidv4();
      const relativePath = path.relative(uploadsDir, file.path).replace(/\\/g, '/');
      const url = `/uploads/${relativePath}`;

      await db.query(`
        INSERT INTO Attachments (id, taskId, projectId, name, originalName, url, path, type, mimeType, size, sizeBytes, uploadedBy, uploadedAt)
        VALUES (@id, @taskId, @projectId, @name, @originalName, @url, @path, @type, @mimeType, @size, @sizeBytes, @uploadedBy, GETDATE())
      `, {
        id,
        taskId: taskId || null,
        projectId: projectId || null,
        name: file.originalname,
        originalName: file.originalname,
        url,
        path: file.path,
        type: getFileType(file.mimetype),
        mimeType: file.mimetype,
        size: formatFileSize(file.size),
        sizeBytes: file.size,
        uploadedBy: req.user?.id || null,
      });

      results.push({
        id,
        name: file.originalname,
        url,
        type: getFileType(file.mimetype),
        size: formatFileSize(file.size),
      });
    }

    res.json(results);
  } catch (error) {
    console.error('Upload multiple error:', error);
    res.status(500).json({ error: 'Lỗi upload files' });
  }
});

/**
 * GET /api/uploads
 * List all attachments
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const { taskId, projectId } = req.query;
    
    let query = 'SELECT * FROM Attachments WHERE 1=1';
    const params = {};
    
    if (taskId) {
      query += ' AND taskId = @taskId';
      params.taskId = taskId;
    }
    
    if (projectId) {
      query += ' AND projectId = @projectId';
      params.projectId = projectId;
    }
    
    query += ' ORDER BY uploadedAt DESC';
    
    const result = await db.query(query, params);
    res.json(result.recordset);
  } catch (error) {
    console.error('Get attachments error:', error);
    res.status(500).json({ error: 'Lỗi lấy danh sách file' });
  }
});

/**
 * GET /api/uploads/:id
 * Get single attachment info
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM Attachments WHERE id = @id',
      { id: req.params.id }
    );
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'File không tồn tại' });
    }
    
    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get attachment error:', error);
    res.status(500).json({ error: 'Lỗi lấy thông tin file' });
  }
});

/**
 * DELETE /api/uploads/:id
 * Delete attachment
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    // Get file info first
    const result = await db.query(
      'SELECT * FROM Attachments WHERE id = @id',
      { id: req.params.id }
    );
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'File không tồn tại' });
    }
    
    const attachment = result.recordset[0];
    
    // Delete from filesystem
    if (attachment.path && fs.existsSync(attachment.path)) {
      fs.unlinkSync(attachment.path);
    }
    
    // Delete from database
    await db.query('DELETE FROM Attachments WHERE id = @id', { id: req.params.id });
    
    res.json({ success: true, message: 'Đã xóa file' });
  } catch (error) {
    console.error('Delete attachment error:', error);
    res.status(500).json({ error: 'Lỗi xóa file' });
  }
});

module.exports = router;




