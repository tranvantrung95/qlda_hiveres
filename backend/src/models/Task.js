const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

class Task {
  /**
   * Đảm bảo các cột điểm đánh giá tồn tại
   */
  static async ensureScoreColumns() {
    const columns = [
      { name: 'selfScore', type: 'DECIMAL(3,1)' },
      { name: 'managerScore', type: 'DECIMAL(3,1)' },
      { name: 'finalScore', type: 'DECIMAL(3,1)' },
      { name: 'selfScoredBy', type: 'NVARCHAR(50)' },
      { name: 'managerScoredBy', type: 'NVARCHAR(50)' },
      { name: 'finalScoredBy', type: 'NVARCHAR(50)' },
    ];

    for (const col of columns) {
      const check = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Tasks') AND name = '${col.name}'
      `);

      if (check.recordset.length === 0) {
        await db.query(`ALTER TABLE Tasks ADD ${col.name} ${col.type} NULL`);
        console.log(`[Task] Added column ${col.name}`);
      }
    }
  }
  /**
   * Đảm bảo các cột điểm đánh giá tồn tại
   */
  static async ensureScoreColumns() {
    const columns = [
      { name: 'selfScore', type: 'DECIMAL(3,1)' },
      { name: 'managerScore', type: 'DECIMAL(3,1)' },
      { name: 'finalScore', type: 'DECIMAL(3,1)' },
      { name: 'selfScoredBy', type: 'NVARCHAR(50)' },
      { name: 'managerScoredBy', type: 'NVARCHAR(50)' },
      { name: 'finalScoredBy', type: 'NVARCHAR(50)' },
    ];

    for (const col of columns) {
      try {
        const check = await db.query(`
          SELECT 1 FROM sys.columns 
          WHERE object_id = OBJECT_ID('Tasks') AND name = '${col.name}'
        `);
        
        if (check.recordset.length === 0) {
          await db.query(`ALTER TABLE Tasks ADD ${col.name} ${col.type} NULL`);
          console.log(`Added column ${col.name} to Tasks table`);
        }
      } catch (err) {
        console.error(`Error checking/adding column ${col.name}:`, err.message);
      }
    }
  }
  /**
   * Lấy tất cả tasks (không bao gồm đã xóa)
   */
  static async findAll(projectId = null, includeDeleted = false) {
    await this.ensureScoreColumns();
    try {
      // Try with extended columns
      let query = `
        SELECT 
          t.*,
          u.firstName as assigneeFirstName,
          u.lastName as assigneeLastName,
          u.avatar as assigneeAvatar,
          c.firstName as creatorFirstName,
          c.lastName as creatorLastName,
          upd.firstName as updatedByFirstName,
          upd.lastName as updatedByLastName,
          del.firstName as deletedByFirstName,
          del.lastName as deletedByLastName
        FROM Tasks t
        LEFT JOIN Users u ON t.assigneeId = u.id
        LEFT JOIN Users c ON t.creatorId = c.id
        LEFT JOIN Users upd ON t.updatedBy = upd.id
        LEFT JOIN Users del ON t.deletedBy = del.id
      `;
      
      const conditions = [];
      if (projectId) {
        conditions.push('t.projectId = @projectId');
      }
      if (!includeDeleted) {
        conditions.push('(t.isDeleted = 0 OR t.isDeleted IS NULL)');
      }
      
      if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(' AND ')}`;
      }
      
      query += ` ORDER BY t.[order], t.createdAt DESC`;
      
      const result = await db.query(query, { projectId });
      return await this.enrichTasks(result.recordset);
    } catch (err) {
      // Fallback to simple query without extended columns
      if (err.message && err.message.includes('Invalid column name')) {
        let query = `
          SELECT 
            t.*,
            u.firstName as assigneeFirstName,
            u.lastName as assigneeLastName,
            u.avatar as assigneeAvatar
          FROM Tasks t
          LEFT JOIN Users u ON t.assigneeId = u.id
        `;
        
        if (projectId) {
          query += ` WHERE t.projectId = @projectId`;
        }
        
        query += ` ORDER BY t.createdAt DESC`;
        
        const result = await db.query(query, { projectId });
        return await this.enrichTasks(result.recordset);
      }
      throw err;
    }
  }

  /**
   * Enrich tasks with tags, subtasks, etc.
   */
  static async enrichTasks(tasks) {
    return Promise.all(tasks.map(async (task) => {
      let tags = [], subtasks = [], attachments = [], comments = [];
      try {
        tags = await this.getTags(task.id);
      } catch (e) { /* ignore */ }
      try {
        subtasks = await this.getSubtasks(task.id);
      } catch (e) { /* ignore */ }
      try {
        attachments = await this.getAttachments(task.id);
      } catch (e) { /* ignore */ }
      try {
        comments = await this.getComments(task.id);
      } catch (e) { /* ignore */ }
      
      return {
        ...task,
        tags,
        subtasks,
        attachments,
        comments,
      };
    }));
  }

  /**
   * Tìm task theo ID
   */
  static async findById(id, includeDeleted = false) {
    await this.ensureScoreColumns();
    try {
      let query = `
        SELECT 
          t.*,
          u.firstName as assigneeFirstName,
          u.lastName as assigneeLastName,
          u.avatar as assigneeAvatar,
          c.firstName as creatorFirstName,
          c.lastName as creatorLastName,
          upd.firstName as updatedByFirstName,
          upd.lastName as updatedByLastName,
          del.firstName as deletedByFirstName,
          del.lastName as deletedByLastName
        FROM Tasks t
        LEFT JOIN Users u ON t.assigneeId = u.id
        LEFT JOIN Users c ON t.creatorId = c.id
        LEFT JOIN Users upd ON t.updatedBy = upd.id
        LEFT JOIN Users del ON t.deletedBy = del.id
        WHERE t.id = @id
      `;
      
      if (!includeDeleted) {
        query += ` AND (t.isDeleted = 0 OR t.isDeleted IS NULL)`;
      }
      
      const result = await db.query(query, { id });
      
      if (!result.recordset[0]) return null;
      
      const task = result.recordset[0];
      const enriched = await this.enrichTasks([task]);
      return enriched[0];
    } catch (err) {
      if (err.message && err.message.includes('Invalid column name')) {
        // Fallback to simple query
        const query = `
          SELECT 
            t.*,
            u.firstName as assigneeFirstName,
            u.lastName as assigneeLastName,
            u.avatar as assigneeAvatar
          FROM Tasks t
          LEFT JOIN Users u ON t.assigneeId = u.id
          WHERE t.id = @id
        `;
        
        const result = await db.query(query, { id });
        if (!result.recordset[0]) return null;
        
        const enriched = await this.enrichTasks([result.recordset[0]]);
        return enriched[0];
      }
      throw err;
    }
  }

  /**
   * Lấy tasks theo project
   */
  static async findByProject(projectId) {
    return this.findAll(projectId);
  }

  /**
   * Lấy tasks con
   */
  static async findChildren(parentId) {
    const result = await db.query(`
      SELECT 
        t.*,
        u.firstName as assigneeFirstName,
        u.lastName as assigneeLastName,
        u.avatar as assigneeAvatar
      FROM Tasks t
      LEFT JOIN Users u ON t.assigneeId = u.id
      WHERE t.parentId = @parentId
      ORDER BY t.[order], t.createdAt
    `, { parentId });
    return result.recordset;
  }

  /**
   * Lấy tags của task
   */
  static async getTags(taskId) {
    const result = await db.query(`
      SELECT tg.id, tg.name, tg.color
      FROM TaskTags tt
      JOIN Tags tg ON tt.tagId = tg.id
      WHERE tt.taskId = @taskId
    `, { taskId });
    return result.recordset;
  }

  /**
   * Lấy subtasks (checklist)
   */
  static async getSubtasks(taskId) {
    const result = await db.query(`
      SELECT id, title, completed, [order]
      FROM Subtasks
      WHERE taskId = @taskId
      ORDER BY [order]
    `, { taskId });
    return result.recordset;
  }

  /**
   * Lấy attachments
   */
  static async getAttachments(taskId) {
    const result = await db.query(`
      SELECT id, name, url, type, size, uploadedAt
      FROM Attachments
      WHERE taskId = @taskId
      ORDER BY uploadedAt DESC
    `, { taskId });
    return result.recordset;
  }

  /**
   * Lấy comments
   */
  static async getComments(taskId) {
    const result = await db.query(`
      SELECT 
        c.*,
        u.firstName, u.lastName, u.avatar
      FROM Comments c
      JOIN Users u ON c.userId = u.id
      WHERE c.taskId = @taskId
      ORDER BY c.createdAt DESC
    `, { taskId });
    return result.recordset;
  }

  /**
   * Tạo task mới
   */
  static async create(taskData) {
    await this.ensureScoreColumns();
    const id = uuidv4();
    const {
      title,
      description,
      projectId,
      columnId,
      parentId,
      assigneeId,
      creatorId,
      priority,
      difficulty,
      startDate,
      dueDate,
      estimatedHours,
      tags,
      // Scores
      selfScore,
      managerScore,
      finalScore,
      selfScoredBy,
      managerScoredBy,
      finalScoredBy,
    } = taskData;
    
    await db.query(`
      INSERT INTO Tasks (
        id, title, description, projectId, columnId, parentId, 
        assigneeId, creatorId, priority, difficulty, 
        startDate, dueDate, estimatedHours, 
        selfScore, managerScore, finalScore, 
        selfScoredBy, managerScoredBy, finalScoredBy,
        createdAt, updatedAt
      )
      VALUES (
        @id, @title, @description, @projectId, @columnId, @parentId,
        @assigneeId, @creatorId, @priority, @difficulty,
        @startDate, @dueDate, @estimatedHours,
        @selfScore, @managerScore, @finalScore,
        @selfScoredBy, @managerScoredBy, @finalScoredBy,
        GETDATE(), GETDATE()
      )
    `, {
      id,
      title,
      description,
      projectId,
      columnId: columnId || 'backlog',
      parentId,
      assigneeId,
      creatorId,
      priority: priority || 'medium',
      difficulty: difficulty || 'medium',
      startDate,
      dueDate,
      estimatedHours,
      selfScore: selfScore !== undefined ? selfScore : null,
      managerScore: managerScore !== undefined ? managerScore : null,
      finalScore: finalScore !== undefined ? finalScore : null,
      selfScoredBy: selfScoredBy || null,
      managerScoredBy: managerScoredBy || null,
      finalScoredBy: finalScoredBy || null,
    });
    
    // Thêm tags
    if (tags && tags.length > 0) {
      for (const tagId of tags) {
        await db.query(`
          INSERT INTO TaskTags (id, taskId, tagId)
          VALUES (@ttId, @taskId, @tagId)
        `, { ttId: uuidv4(), taskId: id, tagId });
      }
    }
    
    return this.findById(id);
  }

  /**
   * Cập nhật task
   */
  static async update(id, taskData) {
    // Đảm bảo các cột điểm tồn tại
    await this.ensureScoreColumns();
    
    const {
      title,
      description,
      columnId,
      parentId,
      assigneeId,
      priority,
      difficulty,
      startDate,
      dueDate,
      estimatedHours,
      completedAt,
      order,
      updatedBy,
      // Điểm đánh giá
      selfScore,
      managerScore,
      finalScore,
      selfScoredBy,
      managerScoredBy,
      finalScoredBy,
    } = taskData;
    
    await db.query(`
      UPDATE Tasks
      SET title = COALESCE(@title, title),
          description = COALESCE(@description, description),
          columnId = COALESCE(@columnId, columnId),
          parentId = @parentId,
          assigneeId = @assigneeId,
          priority = COALESCE(@priority, priority),
          difficulty = COALESCE(@difficulty, difficulty),
          startDate = @startDate,
          dueDate = @dueDate,
          estimatedHours = @estimatedHours,
          completedAt = @completedAt,
          [order] = COALESCE(@order, [order]),
          updatedAt = GETDATE(),
          updatedBy = @updatedBy,
          selfScore = COALESCE(@selfScore, selfScore),
          managerScore = COALESCE(@managerScore, managerScore),
          finalScore = COALESCE(@finalScore, finalScore),
          selfScoredBy = COALESCE(@selfScoredBy, selfScoredBy),
          managerScoredBy = COALESCE(@managerScoredBy, managerScoredBy),
          finalScoredBy = COALESCE(@finalScoredBy, finalScoredBy)
      WHERE id = @id AND (isDeleted = 0 OR isDeleted IS NULL)
    `, {
      id,
      title,
      description,
      columnId,
      parentId,
      assigneeId,
      priority,
      difficulty,
      startDate,
      dueDate,
      estimatedHours,
      completedAt,
      order,
      updatedBy,
      selfScore: selfScore !== undefined ? selfScore : null,
      managerScore: managerScore !== undefined ? managerScore : null,
      finalScore: finalScore !== undefined ? finalScore : null,
      selfScoredBy: selfScoredBy || null,
      managerScoredBy: managerScoredBy || null,
      finalScoredBy: finalScoredBy || null,
    });
    
    return this.findById(id);
  }

  /**
   * Di chuyển task (đổi column)
   */
  static async move(id, columnId, order = null) {
    await db.query(`
      UPDATE Tasks
      SET columnId = @columnId,
          [order] = COALESCE(@order, [order]),
          completedAt = CASE WHEN @columnId = 'done' THEN GETDATE() ELSE NULL END,
          updatedAt = GETDATE()
      WHERE id = @id
    `, { id, columnId, order });
    
    return this.findById(id);
  }

  /**
   * Xóa mềm task (soft delete)
   */
  static async delete(id, deletedBy = null) {
    // Soft delete tasks con trước
    await db.query(`
      UPDATE Tasks 
      SET isDeleted = 1, 
          deletedAt = GETDATE(), 
          deletedBy = @deletedBy 
      WHERE parentId = @id
    `, { id, deletedBy });
    
    // Soft delete task chính
    await db.query(`
      UPDATE Tasks 
      SET isDeleted = 1, 
          deletedAt = GETDATE(), 
          deletedBy = @deletedBy 
      WHERE id = @id
    `, { id, deletedBy });
    
    return true;
  }

  /**
   * Xóa vĩnh viễn task (hard delete)
   */
  static async hardDelete(id) {
    // Xóa tasks con trước
    await db.query(`DELETE FROM Tasks WHERE parentId = @id`, { id });
    // Xóa task chính
    await db.query(`DELETE FROM Tasks WHERE id = @id`, { id });
    return true;
  }

  /**
   * Khôi phục task đã xóa
   */
  static async restore(id) {
    // Khôi phục tasks con
    await db.query(`
      UPDATE Tasks 
      SET isDeleted = 0, 
          deletedAt = NULL, 
          deletedBy = NULL 
      WHERE parentId = @id
    `, { id });
    
    // Khôi phục task chính
    await db.query(`
      UPDATE Tasks 
      SET isDeleted = 0, 
          deletedAt = NULL, 
          deletedBy = NULL 
      WHERE id = @id
    `, { id });
    
    return this.findById(id);
  }

  /**
   * Thêm subtask
   */
  static async addSubtask(taskId, title) {
    const id = uuidv4();
    const orderResult = await db.query(`
      SELECT ISNULL(MAX([order]), 0) + 1 as nextOrder FROM Subtasks WHERE taskId = @taskId
    `, { taskId });
    const order = orderResult.recordset[0].nextOrder;
    
    await db.query(`
      INSERT INTO Subtasks (id, taskId, title, completed, [order])
      VALUES (@id, @taskId, @title, 0, @order)
    `, { id, taskId, title, order });
    
    return this.getSubtasks(taskId);
  }

  /**
   * Toggle subtask completed
   */
  static async toggleSubtask(subtaskId) {
    await db.query(`
      UPDATE Subtasks SET completed = 1 - completed WHERE id = @subtaskId
    `, { subtaskId });
  }

  /**
   * Xóa subtask
   */
  static async deleteSubtask(subtaskId) {
    await db.query(`DELETE FROM Subtasks WHERE id = @subtaskId`, { subtaskId });
  }

  /**
   * Thêm comment
   */
  static async addComment(taskId, userId, content) {
    const id = uuidv4();
    await db.query(`
      INSERT INTO Comments (id, taskId, userId, content, createdAt)
      VALUES (@id, @taskId, @userId, @content, GETDATE())
    `, { id, taskId, userId, content });
    
    return this.getComments(taskId);
  }

  /**
   * Xóa comment
   */
  static async deleteComment(commentId) {
    await db.query(`DELETE FROM Comments WHERE id = @commentId`, { commentId });
  }

  /**
   * Thêm tag vào task
   */
  static async addTag(taskId, tagId) {
    const id = uuidv4();
    await db.query(`
      IF NOT EXISTS (SELECT 1 FROM TaskTags WHERE taskId = @taskId AND tagId = @tagId)
      INSERT INTO TaskTags (id, taskId, tagId) VALUES (@id, @taskId, @tagId)
    `, { id, taskId, tagId });
    return this.getTags(taskId);
  }

  /**
   * Xóa tag khỏi task
   */
  static async removeTag(taskId, tagId) {
    await db.query(`
      DELETE FROM TaskTags WHERE taskId = @taskId AND tagId = @tagId
    `, { taskId, tagId });
    return this.getTags(taskId);
  }
}

module.exports = Task;





