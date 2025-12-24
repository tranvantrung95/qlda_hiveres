const express = require('express');
const router = express.Router();
const Task = require('../models/Task');

/**
 * GET /api/tasks
 * Lấy danh sách tất cả tasks (có thể filter theo projectId)
 */
router.get('/', async (req, res) => {
  try {
    const { projectId } = req.query;
    const tasks = await Task.findAll(projectId);
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách công việc' });
  }
});

/**
 * GET /api/tasks/:id
 * Lấy thông tin task theo ID
 */
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Không tìm thấy công việc' });
    }
    res.json(task);
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Lỗi khi lấy thông tin công việc' });
  }
});

/**
 * GET /api/tasks/:id/children
 * Lấy danh sách tasks con
 */
router.get('/:id/children', async (req, res) => {
  try {
    const children = await Task.findChildren(req.params.id);
    res.json(children);
  } catch (error) {
    console.error('Error fetching children:', error);
    res.status(500).json({ error: 'Lỗi khi lấy công việc con' });
  }
});

/**
 * POST /api/tasks
 * Tạo task mới
 */
router.post('/', async (req, res) => {
  try {
    const task = await Task.create(req.body);
    res.status(201).json(task);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Lỗi khi tạo công việc' });
  }
});

/**
 * PUT /api/tasks/:id
 * Cập nhật thông tin task
 */
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.update(req.params.id, req.body);
    if (!task) {
      return res.status(404).json({ error: 'Không tìm thấy công việc' });
    }
    res.json(task);
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Lỗi khi cập nhật công việc' });
  }
});

/**
 * PATCH /api/tasks/:id/move
 * Di chuyển task sang column khác
 */
router.patch('/:id/move', async (req, res) => {
  try {
    const { columnId, order } = req.body;
    const task = await Task.move(req.params.id, columnId, order);
    res.json(task);
  } catch (error) {
    console.error('Error moving task:', error);
    res.status(500).json({ error: 'Lỗi khi di chuyển công việc' });
  }
});

/**
 * DELETE /api/tasks/:id
 * Xóa mềm task (soft delete)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { deletedBy } = req.body;
    await Task.delete(req.params.id, deletedBy);
    res.json({ message: 'Đã xóa công việc' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Lỗi khi xóa công việc' });
  }
});

/**
 * PATCH /api/tasks/:id/restore
 * Khôi phục task đã xóa
 */
router.patch('/:id/restore', async (req, res) => {
  try {
    const task = await Task.restore(req.params.id);
    res.json(task);
  } catch (error) {
    console.error('Error restoring task:', error);
    res.status(500).json({ error: 'Lỗi khi khôi phục công việc' });
  }
});

/**
 * DELETE /api/tasks/:id/permanent
 * Xóa vĩnh viễn task (hard delete)
 */
router.delete('/:id/permanent', async (req, res) => {
  try {
    await Task.hardDelete(req.params.id);
    res.json({ message: 'Đã xóa vĩnh viễn công việc' });
  } catch (error) {
    console.error('Error hard deleting task:', error);
    res.status(500).json({ error: 'Lỗi khi xóa vĩnh viễn công việc' });
  }
});

// ============== Subtasks ==============

/**
 * GET /api/tasks/:id/subtasks
 * Lấy danh sách subtasks
 */
router.get('/:id/subtasks', async (req, res) => {
  try {
    const subtasks = await Task.getSubtasks(req.params.id);
    res.json(subtasks);
  } catch (error) {
    console.error('Error fetching subtasks:', error);
    res.status(500).json({ error: 'Lỗi khi lấy danh sách subtasks' });
  }
});

/**
 * POST /api/tasks/:id/subtasks
 * Thêm subtask mới
 */
router.post('/:id/subtasks', async (req, res) => {
  try {
    const { title } = req.body;
    const subtasks = await Task.addSubtask(req.params.id, title);
    res.json(subtasks);
  } catch (error) {
    console.error('Error adding subtask:', error);
    res.status(500).json({ error: 'Lỗi khi thêm subtask' });
  }
});

/**
 * PATCH /api/tasks/:id/subtasks/:subtaskId/toggle
 * Toggle trạng thái subtask
 */
router.patch('/:id/subtasks/:subtaskId/toggle', async (req, res) => {
  try {
    await Task.toggleSubtask(req.params.subtaskId);
    const subtasks = await Task.getSubtasks(req.params.id);
    res.json(subtasks);
  } catch (error) {
    console.error('Error toggling subtask:', error);
    res.status(500).json({ error: 'Lỗi khi toggle subtask' });
  }
});

/**
 * DELETE /api/tasks/:id/subtasks/:subtaskId
 * Xóa subtask
 */
router.delete('/:id/subtasks/:subtaskId', async (req, res) => {
  try {
    await Task.deleteSubtask(req.params.subtaskId);
    const subtasks = await Task.getSubtasks(req.params.id);
    res.json(subtasks);
  } catch (error) {
    console.error('Error deleting subtask:', error);
    res.status(500).json({ error: 'Lỗi khi xóa subtask' });
  }
});

// ============== Comments ==============

/**
 * GET /api/tasks/:id/comments
 * Lấy danh sách comments
 */
router.get('/:id/comments', async (req, res) => {
  try {
    const comments = await Task.getComments(req.params.id);
    res.json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Lỗi khi lấy comments' });
  }
});

/**
 * POST /api/tasks/:id/comments
 * Thêm comment mới
 */
router.post('/:id/comments', async (req, res) => {
  try {
    const { userId, content } = req.body;
    const comments = await Task.addComment(req.params.id, userId, content);
    res.json(comments);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Lỗi khi thêm comment' });
  }
});

/**
 * DELETE /api/tasks/:id/comments/:commentId
 * Xóa comment
 */
router.delete('/:id/comments/:commentId', async (req, res) => {
  try {
    await Task.deleteComment(req.params.commentId);
    const comments = await Task.getComments(req.params.id);
    res.json(comments);
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Lỗi khi xóa comment' });
  }
});

// ============== Tags ==============

/**
 * POST /api/tasks/:id/tags
 * Thêm tag vào task
 */
router.post('/:id/tags', async (req, res) => {
  try {
    const { tagId } = req.body;
    const tags = await Task.addTag(req.params.id, tagId);
    res.json(tags);
  } catch (error) {
    console.error('Error adding tag:', error);
    res.status(500).json({ error: 'Lỗi khi thêm tag' });
  }
});

/**
 * DELETE /api/tasks/:id/tags/:tagId
 * Xóa tag khỏi task
 */
router.delete('/:id/tags/:tagId', async (req, res) => {
  try {
    const tags = await Task.removeTag(req.params.id, req.params.tagId);
    res.json(tags);
  } catch (error) {
    console.error('Error removing tag:', error);
    res.status(500).json({ error: 'Lỗi khi xóa tag' });
  }
});

module.exports = router;





