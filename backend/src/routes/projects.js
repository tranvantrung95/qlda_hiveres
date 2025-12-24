const express = require('express');
const router = express.Router();
const Project = require('../models/Project');

/**
 * GET /api/projects
 * Lấy danh sách tất cả projects
 */
router.get('/', async (req, res) => {
  try {
    const projects = await Project.findAll();
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách dự án' });
  }
});

/**
 * GET /api/projects/:id
 * Lấy thông tin project theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Không tìm thấy dự án' });
    }
    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông tin dự án' });
  }
});

/**
 * POST /api/projects
 * Tạo project mới
 */
router.post('/', async (req, res) => {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Lỗi khi tạo dự án' });
  }
});

/**
 * PUT /api/projects/:id
 * Cập nhật thông tin project
 */
router.put('/:id', async (req, res) => {
  try {
    const project = await Project.update(req.params.id, req.body);
    if (!project) {
      return res.status(404).json({ error: 'Không tìm thấy dự án' });
    }
    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật dự án' });
  }
});

/**
 * DELETE /api/projects/:id
 * Xóa project
 */
router.delete('/:id', async (req, res) => {
  try {
    await Project.delete(req.params.id);
    res.json({ message: 'Đã xóa dự án' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Lỗi khi xóa dự án' });
  }
});

/**
 * GET /api/projects/:id/members
 * Lấy danh sách thành viên của project
 */
router.get('/:id/members', async (req, res) => {
  try {
    const members = await Project.getMembers(req.params.id);
    res.json(members);
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách thành viên' });
  }
});

/**
 * POST /api/projects/:id/members
 * Thêm thành viên vào project
 */
router.post('/:id/members', async (req, res) => {
  try {
    const { userId, role } = req.body;
    const members = await Project.addMember(req.params.id, userId, role);
    res.json(members);
  } catch (error) {
    console.error('Error adding member:', error);
    res.status(500).json({ error: 'Lỗi khi thêm thành viên' });
  }
});

/**
 * DELETE /api/projects/:id/members/:userId
 * Xóa thành viên khỏi project
 */
router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const members = await Project.removeMember(req.params.id, req.params.userId);
    res.json(members);
  } catch (error) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Lỗi khi xóa thành viên' });
  }
});

/**
 * GET /api/projects/:id/columns
 * Lấy danh sách columns của project
 */
router.get('/:id/columns', async (req, res) => {
  try {
    const columns = await Project.getColumns(req.params.id);
    res.json(columns);
  } catch (error) {
    console.error('Error fetching columns:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách cột' });
  }
});

/**
 * POST /api/projects/:id/columns
 * Thêm column mới
 */
router.post('/:id/columns', async (req, res) => {
  try {
    const columns = await Project.addColumn(req.params.id, req.body);
    res.json(columns);
  } catch (error) {
    console.error('Error adding column:', error);
    res.status(500).json({ error: 'Lỗi khi thêm cột' });
  }
});

/**
 * PUT /api/projects/:id/columns/:columnId
 * Cập nhật column
 */
router.put('/:id/columns/:columnId', async (req, res) => {
  try {
    await Project.updateColumn(req.params.columnId, req.body);
    const columns = await Project.getColumns(req.params.id);
    res.json(columns);
  } catch (error) {
    console.error('Error updating column:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật cột' });
  }
});

/**
 * DELETE /api/projects/:id/columns/:columnId
 * Xóa column
 */
router.delete('/:id/columns/:columnId', async (req, res) => {
  try {
    await Project.deleteColumn(req.params.columnId);
    const columns = await Project.getColumns(req.params.id);
    res.json(columns);
  } catch (error) {
    console.error('Error deleting column:', error);
    res.status(500).json({ error: 'Lỗi khi xóa cột' });
  }
});

module.exports = router;





