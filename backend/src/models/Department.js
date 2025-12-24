const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

class Department {
  /**
   * Lấy tất cả departments
   */
  static async findAll() {
    const result = await db.query(`
      SELECT d.id, d.name, d.code, d.description, d.color, d.icon,
             d.managerId, d.parentId, d.[order], d.isActive, d.createdAt, d.updatedAt,
             m.firstName + ' ' + m.lastName as managerName
      FROM Departments d
      LEFT JOIN Users m ON d.managerId = m.id
      WHERE d.isActive = 1
      ORDER BY d.[order], d.name
    `);
    return result.recordset;
  }

  /**
   * Tìm department theo ID
   */
  static async findById(id) {
    const result = await db.query(`
      SELECT d.id, d.name, d.code, d.description, d.color, d.icon,
             d.managerId, d.parentId, d.[order], d.isActive, d.createdAt, d.updatedAt,
             m.firstName + ' ' + m.lastName as managerName
      FROM Departments d
      LEFT JOIN Users m ON d.managerId = m.id
      WHERE d.id = @id AND d.isActive = 1
    `, { id });
    return result.recordset[0];
  }

  /**
   * Tìm department theo code
   */
  static async findByCode(code) {
    const result = await db.query(`
      SELECT id, name, code, description, color, icon, managerId, parentId, [order]
      FROM Departments
      WHERE code = @code AND isActive = 1
    `, { code });
    return result.recordset[0];
  }

  /**
   * Lấy mã bộ phận tiếp theo (tự động tăng)
   */
  static async getNextCode() {
    const result = await db.query(`
      SELECT TOP 1 code FROM Departments 
      WHERE code LIKE 'BP%' 
      ORDER BY CAST(SUBSTRING(code, 3, LEN(code)) AS INT) DESC
    `);
    
    if (result.recordset.length === 0) {
      return 'BP001';
    }
    
    const lastCode = result.recordset[0].code;
    const lastNum = parseInt(lastCode.substring(2), 10);
    const nextNum = lastNum + 1;
    return `BP${nextNum.toString().padStart(3, '0')}`;
  }

  /**
   * Tạo department mới
   */
  static async create(data) {
    const id = data.id || `dept-${uuidv4().substring(0, 8)}`;
    const { name, description, color, icon, managerId, parentId, order } = data;
    
    // Tự động sinh mã bộ phận
    const code = await this.getNextCode();
    
    await db.query(`
      INSERT INTO Departments (id, name, code, description, color, icon, managerId, parentId, [order], createdAt)
      VALUES (@id, @name, @code, @description, @color, @icon, @managerId, @parentId, @order, GETDATE())
    `, { 
      id, 
      name, 
      code,
      description, 
      color: color || '#6366f1', 
      icon: icon || 'Building2',
      managerId: managerId || null,
      parentId: parentId || null,
      order: order || 0
    });
    
    return this.findById(id);
  }

  /**
   * Cập nhật department
   */
  static async update(id, data) {
    const { name, code, description, color, icon, managerId, parentId, order } = data;
    
    await db.query(`
      UPDATE Departments
      SET name = COALESCE(@name, name),
          code = COALESCE(@code, code),
          description = COALESCE(@description, description),
          color = COALESCE(@color, color),
          icon = COALESCE(@icon, icon),
          managerId = @managerId,
          parentId = @parentId,
          [order] = COALESCE(@order, [order]),
          updatedAt = GETDATE()
      WHERE id = @id
    `, { id, name, code, description, color, icon, managerId, parentId, order });
    
    return this.findById(id);
  }

  /**
   * Xóa department (soft delete)
   */
  static async delete(id) {
    // Kiểm tra có user nào thuộc department này không
    const usersCount = await db.query(`
      SELECT COUNT(*) as count FROM Users WHERE department = (SELECT code FROM Departments WHERE id = @id)
    `, { id });
    
    if (usersCount.recordset[0].count > 0) {
      throw new Error('Không thể xóa bộ phận đang có nhân viên');
    }
    
    await db.query(`
      UPDATE Departments SET isActive = 0, updatedAt = GETDATE() WHERE id = @id
    `, { id });
    return true;
  }

  /**
   * Đếm số nhân viên trong department
   */
  static async countMembers(code) {
    const result = await db.query(`
      SELECT COUNT(*) as count FROM Users WHERE department = @code AND isActive = 1
    `, { code });
    return result.recordset[0].count;
  }

  /**
   * Lấy danh sách nhân viên trong department
   */
  static async getMembers(code) {
    const result = await db.query(`
      SELECT id, firstName, lastName, email, avatar, role, position, status
      FROM Users 
      WHERE department = @code AND isActive = 1
      ORDER BY firstName, lastName
    `, { code });
    return result.recordset;
  }
}

module.exports = Department;





