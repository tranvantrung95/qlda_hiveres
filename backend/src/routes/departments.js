const express = require('express');
const router = express.Router();
const Department = require('../models/Department');

/**
 * GET /api/departments
 * Lấy danh sách tất cả departments
 */
router.get('/', async (req, res) => {
  try {
    const departments = await Department.findAll();
    
    // Thêm số lượng nhân viên cho mỗi department
    const departmentsWithCount = await Promise.all(
      departments.map(async (dept) => {
        const memberCount = await Department.countMembers(dept.code);
        return { ...dept, memberCount };
      })
    );
    
    res.json(departmentsWithCount);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách bộ phận' });
  }
});

/**
 * GET /api/departments/:id
 * Lấy thông tin department theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ error: 'Không tìm thấy bộ phận' });
    }
    
    // Thêm số lượng và danh sách nhân viên
    department.memberCount = await Department.countMembers(department.code);
    department.members = await Department.getMembers(department.code);
    
    res.json(department);
  } catch (error) {
    console.error('Error fetching department:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông tin bộ phận' });
  }
});

/**
 * POST /api/departments
 * Tạo department mới
 */
router.post('/', async (req, res) => {
  try {
    const { name, code } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Tên bộ phận là bắt buộc' });
    }
    
    // Kiểm tra code đã tồn tại chưa
    if (code) {
      const existing = await Department.findByCode(code);
      if (existing) {
        return res.status(400).json({ error: 'Mã bộ phận đã tồn tại' });
      }
    }
    
    const department = await Department.create(req.body);
    res.status(201).json(department);
  } catch (error) {
    console.error('Error creating department:', error);
    res.status(500).json({ error: 'Lỗi khi tạo bộ phận' });
  }
});

/**
 * PUT /api/departments/:id
 * Cập nhật department
 */
router.put('/:id', async (req, res) => {
  try {
    const department = await Department.update(req.params.id, req.body);
    if (!department) {
      return res.status(404).json({ error: 'Không tìm thấy bộ phận' });
    }
    res.json(department);
  } catch (error) {
    console.error('Error updating department:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật bộ phận' });
  }
});

/**
 * DELETE /api/departments/:id
 * Xóa department (soft delete)
 */
router.delete('/:id', async (req, res) => {
  try {
    await Department.delete(req.params.id);
    res.json({ message: 'Đã xóa bộ phận' });
  } catch (error) {
    console.error('Error deleting department:', error);
    res.status(400).json({ error: error.message || 'Lỗi khi xóa bộ phận' });
  }
});

/**
 * GET /api/departments/:id/members
 * Lấy danh sách nhân viên trong department
 */
router.get('/:id/members', async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ error: 'Không tìm thấy bộ phận' });
    }
    
    const members = await Department.getMembers(department.code);
    res.json(members);
  } catch (error) {
    console.error('Error fetching department members:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách nhân viên' });
  }
});

module.exports = router;





