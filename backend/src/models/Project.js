const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

class Project {
  /**
   * Lấy tất cả projects
   */
  static async findAll() {
    const result = await db.query(`
      SELECT 
        p.*,
        u.firstName as managerFirstName,
        u.lastName as managerLastName,
        u.avatar as managerAvatar,
        (SELECT COUNT(*) FROM Tasks WHERE projectId = p.id) as taskCount,
        (SELECT COUNT(*) FROM Tasks WHERE projectId = p.id AND columnId = 'done') as completedTaskCount
      FROM Projects p
      LEFT JOIN Users u ON p.managerId = u.id
      ORDER BY p.createdAt DESC
    `);
    
    // Lấy members cho mỗi project
    const projects = await Promise.all(result.recordset.map(async (project) => {
      const members = await this.getMembers(project.id);
      const columns = await this.getColumns(project.id);
      return {
        ...project,
        members: members.map(m => m.userId),
        columns,
      };
    }));
    
    return projects;
  }

  /**
   * Tìm project theo ID
   */
  static async findById(id) {
    const result = await db.query(`
      SELECT 
        p.*,
        u.firstName as managerFirstName,
        u.lastName as managerLastName,
        u.avatar as managerAvatar
      FROM Projects p
      LEFT JOIN Users u ON p.managerId = u.id
      WHERE p.id = @id
    `, { id });
    
    if (!result.recordset[0]) return null;
    
    const project = result.recordset[0];
    const members = await this.getMembers(id);
    const columns = await this.getColumns(id);
    const attachments = await this.getAttachments(id);
    
    return {
      ...project,
      members: members.map(m => m.userId),
      columns,
      attachments,
    };
  }

  /**
   * Lấy members của project
   */
  static async getMembers(projectId) {
    const result = await db.query(`
      SELECT 
        pm.*,
        u.firstName, u.lastName, u.email, u.avatar, u.role as userRole, u.status
      FROM ProjectMembers pm
      JOIN Users u ON pm.userId = u.id
      WHERE pm.projectId = @projectId
    `, { projectId });
    return result.recordset;
  }

  /**
   * Lấy columns của project
   */
  static async getColumns(projectId) {
    const result = await db.query(`
      SELECT id, name, color, [order]
      FROM Columns
      WHERE projectId = @projectId
      ORDER BY [order]
    `, { projectId });
    return result.recordset;
  }

  /**
   * Lấy attachments của project
   */
  static async getAttachments(projectId) {
    const result = await db.query(`
      SELECT id, name, url, type, size, uploadedAt
      FROM Attachments
      WHERE projectId = @projectId AND taskId IS NULL
      ORDER BY uploadedAt DESC
    `, { projectId });
    return result.recordset;
  }

  /**
   * Tạo project mới
   */
  static async create(projectData) {
    const id = uuidv4();
    const { name, description, status, startDate, endDate, managerId, members } = projectData;
    
    await db.query(`
      INSERT INTO Projects (id, name, description, status, startDate, endDate, managerId, createdAt, updatedAt)
      VALUES (@id, @name, @description, @status, @startDate, @endDate, @managerId, GETDATE(), GETDATE())
    `, { id, name, description, status: status || 'active', startDate, endDate, managerId });
    
    // Tạo default columns
    const defaultColumns = [
      { id: `${id}_backlog`, name: 'Cần làm', color: '#6b7280', order: 0 },
      { id: `${id}_in_progress`, name: 'Đang thực hiện', color: '#3b82f6', order: 1 },
      { id: `${id}_review`, name: 'Đang review', color: '#f59e0b', order: 2 },
      { id: `${id}_done`, name: 'Hoàn thành', color: '#22c55e', order: 3 },
    ];
    
    for (const col of defaultColumns) {
      await db.query(`
        INSERT INTO Columns (id, projectId, name, color, [order])
        VALUES (@colId, @projectId, @name, @color, @order)
      `, { colId: col.id, projectId: id, name: col.name, color: col.color, order: col.order });
    }
    
    // Thêm members
    if (members && members.length > 0) {
      for (const userId of members) {
        await db.query(`
          INSERT INTO ProjectMembers (id, projectId, userId, role)
          VALUES (@pmId, @projectId, @userId, 'member')
        `, { pmId: uuidv4(), projectId: id, userId });
      }
    }
    
    // Thêm manager vào members nếu chưa có
    if (managerId) {
      await db.query(`
        IF NOT EXISTS (SELECT 1 FROM ProjectMembers WHERE projectId = @projectId AND userId = @managerId)
        INSERT INTO ProjectMembers (id, projectId, userId, role)
        VALUES (@pmId, @projectId, @managerId, 'owner')
      `, { pmId: uuidv4(), projectId: id, managerId });
    }
    
    return this.findById(id);
  }

  /**
   * Cập nhật project
   */
  static async update(id, projectData) {
    const { name, description, status, startDate, endDate, managerId } = projectData;
    
    await db.query(`
      UPDATE Projects
      SET name = COALESCE(@name, name),
          description = COALESCE(@description, description),
          status = COALESCE(@status, status),
          startDate = COALESCE(@startDate, startDate),
          endDate = COALESCE(@endDate, endDate),
          managerId = COALESCE(@managerId, managerId),
          updatedAt = GETDATE()
      WHERE id = @id
    `, { id, name, description, status, startDate, endDate, managerId });
    
    return this.findById(id);
  }

  /**
   * Xóa project
   */
  static async delete(id) {
    await db.query(`DELETE FROM Projects WHERE id = @id`, { id });
    return true;
  }

  /**
   * Thêm member vào project
   */
  static async addMember(projectId, userId, role = 'member') {
    const pmId = uuidv4();
    await db.query(`
      IF NOT EXISTS (SELECT 1 FROM ProjectMembers WHERE projectId = @projectId AND userId = @userId)
      INSERT INTO ProjectMembers (id, projectId, userId, role)
      VALUES (@pmId, @projectId, @userId, @role)
    `, { pmId, projectId, userId, role });
    return this.getMembers(projectId);
  }

  /**
   * Xóa member khỏi project
   */
  static async removeMember(projectId, userId) {
    await db.query(`
      DELETE FROM ProjectMembers WHERE projectId = @projectId AND userId = @userId
    `, { projectId, userId });
    return this.getMembers(projectId);
  }

  /**
   * Cập nhật column
   */
  static async updateColumn(columnId, columnData) {
    const { name, color, order } = columnData;
    await db.query(`
      UPDATE Columns
      SET name = COALESCE(@name, name),
          color = COALESCE(@color, color),
          [order] = COALESCE(@order, [order])
      WHERE id = @columnId
    `, { columnId, name, color, order });
  }

  /**
   * Thêm column mới
   */
  static async addColumn(projectId, columnData) {
    const id = uuidv4();
    const { name, color, order } = columnData;
    await db.query(`
      INSERT INTO Columns (id, projectId, name, color, [order])
      VALUES (@id, @projectId, @name, @color, @order)
    `, { id, projectId, name, color: color || '#6b7280', order: order || 0 });
    return this.getColumns(projectId);
  }

  /**
   * Xóa column
   */
  static async deleteColumn(columnId) {
    await db.query(`DELETE FROM Columns WHERE id = @columnId`, { columnId });
  }
}

module.exports = Project;





