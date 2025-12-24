const express = require('express');
const router = express.Router();
const Category = require('../models/Category');

// =============================================
// CATEGORY TYPES - Loại danh mục
// =============================================

/**
 * GET /api/categories/types
 * Lấy danh sách tất cả loại danh mục
 */
router.get('/types', async (req, res) => {
  try {
    const types = await Category.getAllTypes();
    res.json(types);
  } catch (error) {
    // Nếu bảng chưa tồn tại, trả về mảng rỗng
    if (error.message && error.message.includes('Invalid object name')) {
      console.log('CategoryTypes table not exists yet. Run: backend/database/categories.sql');
      return res.json([]);
    }
    console.error('Error fetching category types:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách loại danh mục' });
  }
});

/**
 * GET /api/categories/types/:id
 * Lấy loại danh mục theo ID
 */
router.get('/types/:id', async (req, res) => {
  try {
    const type = await Category.getTypeById(req.params.id);
    if (!type) {
      return res.status(404).json({ error: 'Không tìm thấy loại danh mục' });
    }
    res.json(type);
  } catch (error) {
    console.error('Error fetching category type:', error);
    res.status(500).json({ error: 'Lỗi khi lấy loại danh mục' });
  }
});

/**
 * POST /api/categories/types
 * Tạo loại danh mục mới
 */
router.post('/types', async (req, res) => {
  try {
    const { name, code } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Tên loại danh mục là bắt buộc' });
    }
    
    // Kiểm tra code đã tồn tại chưa
    if (code) {
      const existing = await Category.getTypeByCode(code);
      if (existing) {
        return res.status(400).json({ error: 'Mã loại danh mục đã tồn tại' });
      }
    }
    
    const type = await Category.createType(req.body);
    res.status(201).json(type);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      console.log('CategoryTypes table not exists. Run: backend/database/categories.sql');
      return res.status(400).json({ 
        error: 'Bảng danh mục chưa được tạo. Vui lòng chạy SQL script: backend/database/categories.sql' 
      });
    }
    console.error('Error creating category type:', error);
    res.status(500).json({ error: 'Lỗi khi tạo loại danh mục' });
  }
});

/**
 * PUT /api/categories/types/:id
 * Cập nhật loại danh mục
 */
router.put('/types/:id', async (req, res) => {
  try {
    const type = await Category.updateType(req.params.id, req.body);
    if (!type) {
      return res.status(404).json({ error: 'Không tìm thấy loại danh mục' });
    }
    res.json(type);
  } catch (error) {
    console.error('Error updating category type:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật loại danh mục' });
  }
});

/**
 * DELETE /api/categories/types/:id
 * Xóa loại danh mục
 */
router.delete('/types/:id', async (req, res) => {
  try {
    await Category.deleteType(req.params.id);
    res.json({ message: 'Đã xóa loại danh mục' });
  } catch (error) {
    console.error('Error deleting category type:', error);
    res.status(400).json({ error: error.message || 'Lỗi khi xóa loại danh mục' });
  }
});

// =============================================
// CATEGORIES - Danh mục
// =============================================

/**
 * GET /api/categories
 * Lấy danh sách danh mục (có thể filter theo typeId hoặc typeCode)
 */
router.get('/', async (req, res) => {
  try {
    const { typeId, typeCode } = req.query;
    
    let categories;
    if (typeCode) {
      categories = await Category.getByTypeCode(typeCode);
    } else {
      categories = await Category.getAll(typeId);
    }
    
    res.json(categories);
  } catch (error) {
    // Nếu bảng chưa tồn tại, trả về mảng rỗng
    if (error.message && error.message.includes('Invalid object name')) {
      console.log('Categories table not exists yet. Run: backend/database/categories.sql');
      return res.json([]);
    }
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách danh mục' });
  }
});

/**
 * GET /api/categories/departments
 * Shortcut: Lấy danh sách bộ phận
 */
router.get('/departments', async (req, res) => {
  try {
    const departments = await Category.getDepartments();
    res.json(departments);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      return res.json([]);
    }
    console.error('Error fetching departments:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách bộ phận' });
  }
});

/**
 * GET /api/categories/positions
 * Shortcut: Lấy danh sách chức vụ
 */
router.get('/positions', async (req, res) => {
  try {
    const positions = await Category.getPositions();
    res.json(positions);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      return res.json([]);
    }
    console.error('Error fetching positions:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách chức vụ' });
  }
});

/**
 * GET /api/categories/project-types
 * Shortcut: Lấy danh sách loại dự án
 */
router.get('/project-types', async (req, res) => {
  try {
    const types = await Category.getProjectTypes();
    res.json(types);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      return res.json([]);
    }
    console.error('Error fetching project types:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách loại dự án' });
  }
});

/**
 * GET /api/categories/priorities
 * Shortcut: Lấy danh sách mức độ ưu tiên
 */
router.get('/priorities', async (req, res) => {
  try {
    const priorities = await Category.getPriorities();
    res.json(priorities);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      return res.json([]);
    }
    console.error('Error fetching priorities:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách mức độ ưu tiên' });
  }
});

/**
 * GET /api/categories/:id
 * Lấy danh mục theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const category = await Category.getById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh mục' });
  }
});

/**
 * POST /api/categories
 * Tạo danh mục mới
 */
router.post('/', async (req, res) => {
  try {
    const { typeId, name } = req.body;
    
    if (!typeId) {
      return res.status(400).json({ error: 'Loại danh mục là bắt buộc' });
    }
    if (!name) {
      return res.status(400).json({ error: 'Tên danh mục là bắt buộc' });
    }
    
    const category = await Category.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    if (error.message && error.message.includes('Invalid object name')) {
      return res.status(400).json({ 
        error: 'Bảng danh mục chưa được tạo. Vui lòng chạy SQL script: backend/database/categories.sql' 
      });
    }
    console.error('Error creating category:', error);
    res.status(500).json({ error: error.message || 'Lỗi khi tạo danh mục' });
  }
});

/**
 * PUT /api/categories/:id
 * Cập nhật danh mục
 */
router.put('/:id', async (req, res) => {
  try {
    const category = await Category.update(req.params.id, req.body);
    if (!category) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật danh mục' });
  }
});

/**
 * DELETE /api/categories/:id
 * Xóa danh mục
 */
router.delete('/:id', async (req, res) => {
  try {
    await Category.delete(req.params.id);
    res.json({ message: 'Đã xóa danh mục' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(400).json({ error: error.message || 'Lỗi khi xóa danh mục' });
  }
});

module.exports = router;





