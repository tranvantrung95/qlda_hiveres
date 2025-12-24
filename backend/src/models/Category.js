const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

class Category {
  /**
   * Tự động tạo bảng nếu chưa tồn tại
   */
  static async ensureTablesExist() {
    try {
      // Kiểm tra bảng CategoryTypes
      await db.query(`SELECT TOP 1 id FROM CategoryTypes`);
    } catch (err) {
      if (err.message && err.message.includes('Invalid object name')) {
        console.log('Creating CategoryTypes and Categories tables...');
        
        // Tạo bảng CategoryTypes
        await db.query(`
          CREATE TABLE CategoryTypes (
            id NVARCHAR(50) PRIMARY KEY,
            name NVARCHAR(100) NOT NULL,
            code NVARCHAR(50) NOT NULL UNIQUE,
            description NVARCHAR(500) NULL,
            icon NVARCHAR(50) DEFAULT 'Folder',
            prefix NVARCHAR(10) DEFAULT 'DM',
            canAdd BIT DEFAULT 1,
            canEdit BIT DEFAULT 1,
            canDelete BIT DEFAULT 1,
            isSystem BIT DEFAULT 0,
            [order] INT DEFAULT 0,
            isActive BIT DEFAULT 1,
            createdAt DATETIME DEFAULT GETDATE()
          )
        `);
        
        // Tạo bảng Categories
        await db.query(`
          CREATE TABLE Categories (
            id NVARCHAR(50) PRIMARY KEY,
            typeId NVARCHAR(50) NOT NULL,
            name NVARCHAR(200) NOT NULL,
            code NVARCHAR(50) NOT NULL,
            description NVARCHAR(500) NULL,
            color NVARCHAR(20) DEFAULT '#6366f1',
            icon NVARCHAR(50) DEFAULT 'Circle',
            parentId NVARCHAR(50) NULL,
            metadata NVARCHAR(MAX) NULL,
            [order] INT DEFAULT 0,
            isActive BIT DEFAULT 1,
            createdAt DATETIME DEFAULT GETDATE(),
            updatedAt DATETIME DEFAULT GETDATE(),
            createdBy NVARCHAR(50) NULL,
            CONSTRAINT FK_Categories_Type FOREIGN KEY (typeId) REFERENCES CategoryTypes(id) ON DELETE CASCADE
          )
        `);
        
        // Thêm loại danh mục mặc định
        await db.query(`
          INSERT INTO CategoryTypes (id, name, code, description, icon, prefix, isSystem, [order]) VALUES
          ('type-department', N'Bộ phận / Phòng ban', 'department', N'Quản lý các bộ phận, phòng ban', 'Building2', 'BP', 1, 1),
          ('type-position', N'Chức vụ', 'position', N'Quản lý các chức vụ', 'Briefcase', 'CV', 0, 2),
          ('type-project-type', N'Loại dự án', 'project_type', N'Phân loại dự án', 'FolderKanban', 'DA', 0, 3)
        `);

        // Thêm dữ liệu mẫu cho chức vụ
        await db.query(`
          INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
          ('pos-1', 'type-position', N'Giám đốc', 'CV001', N'Giám đốc điều hành', '#ef4444', 'Crown', 1),
          ('pos-2', 'type-position', N'Phó giám đốc', 'CV002', N'Phó giám đốc', '#f97316', 'Star', 2),
          ('pos-3', 'type-position', N'Trưởng phòng', 'CV003', N'Trưởng phòng ban', '#eab308', 'Award', 3),
          ('pos-4', 'type-position', N'Phó phòng', 'CV004', N'Phó phòng ban', '#84cc16', 'UserCog', 4),
          ('pos-5', 'type-position', N'Trưởng nhóm', 'CV005', N'Trưởng nhóm/Team Lead', '#22c55e', 'Users', 5),
          ('pos-6', 'type-position', N'Senior Developer', 'CV006', N'Lập trình viên cao cấp', '#14b8a6', 'Code', 6),
          ('pos-7', 'type-position', N'Junior Developer', 'CV007', N'Lập trình viên', '#06b6d4', 'Code', 7),
          ('pos-8', 'type-position', N'Nhân viên', 'CV008', N'Nhân viên', '#6366f1', 'User', 8),
          ('pos-9', 'type-position', N'Thực tập sinh', 'CV009', N'Thực tập sinh', '#8b5cf6', 'GraduationCap', 9)
        `);
        
        console.log('✅ Tables created successfully!');
      } else {
        throw err;
      }
    }
  }
  // =============================================
  // CATEGORY TYPES - Loại danh mục
  // =============================================
  
  /**
   * Lấy tất cả loại danh mục
   */
  static async getAllTypes() {
    await this.ensureTablesExist();
    const result = await db.query(`
      SELECT ct.*, 
             (SELECT COUNT(*) FROM Categories c WHERE c.typeId = ct.id AND c.isActive = 1) as itemCount
      FROM CategoryTypes ct
      WHERE ct.isActive = 1
      ORDER BY ct.[order], ct.name
    `);
    return result.recordset;
  }

  /**
   * Lấy loại danh mục theo ID
   */
  static async getTypeById(id) {
    const result = await db.query(`
      SELECT * FROM CategoryTypes WHERE id = @id AND isActive = 1
    `, { id });
    return result.recordset[0];
  }

  /**
   * Lấy loại danh mục theo code
   */
  static async getTypeByCode(code) {
    const result = await db.query(`
      SELECT * FROM CategoryTypes WHERE code = @code AND isActive = 1
    `, { code });
    return result.recordset[0];
  }

  /**
   * Tạo loại danh mục mới
   */
  static async createType(data) {
    const id = `type-${uuidv4().substring(0, 8)}`;
    const { name, code, description, icon, prefix, canAdd, canEdit, canDelete } = data;
    
    await db.query(`
      INSERT INTO CategoryTypes (id, name, code, description, icon, prefix, canAdd, canEdit, canDelete, createdAt)
      VALUES (@id, @name, @code, @description, @icon, @prefix, @canAdd, @canEdit, @canDelete, GETDATE())
    `, { 
      id, name, 
      code: code || name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      description, 
      icon: icon || 'Folder',
      prefix: prefix || 'DM',
      canAdd: canAdd !== false ? 1 : 0,
      canEdit: canEdit !== false ? 1 : 0,
      canDelete: canDelete !== false ? 1 : 0
    });
    
    return this.getTypeById(id);
  }

  /**
   * Cập nhật loại danh mục
   */
  static async updateType(id, data) {
    const { name, description, icon, prefix, canAdd, canEdit, canDelete, order } = data;
    
    await db.query(`
      UPDATE CategoryTypes
      SET name = COALESCE(@name, name),
          description = COALESCE(@description, description),
          icon = COALESCE(@icon, icon),
          prefix = COALESCE(@prefix, prefix),
          canAdd = COALESCE(@canAdd, canAdd),
          canEdit = COALESCE(@canEdit, canEdit),
          canDelete = COALESCE(@canDelete, canDelete),
          [order] = COALESCE(@order, [order])
      WHERE id = @id
    `, { id, name, description, icon, prefix, canAdd, canEdit, canDelete, order });
    
    return this.getTypeById(id);
  }

  /**
   * Xóa loại danh mục
   */
  static async deleteType(id) {
    // Kiểm tra có phải danh mục hệ thống không
    const type = await this.getTypeById(id);
    if (type?.isSystem) {
      throw new Error('Không thể xóa danh mục hệ thống');
    }
    
    // Kiểm tra còn items không
    const countResult = await db.query(`
      SELECT COUNT(*) as count FROM Categories WHERE typeId = @id AND isActive = 1
    `, { id });
    
    if (countResult.recordset[0].count > 0) {
      throw new Error('Không thể xóa loại danh mục đang có dữ liệu');
    }
    
    await db.query(`UPDATE CategoryTypes SET isActive = 0 WHERE id = @id`, { id });
    return true;
  }

  // =============================================
  // CATEGORIES - Danh mục
  // =============================================

  /**
   * Lấy tất cả danh mục (có thể lọc theo typeId)
   */
  static async getAll(typeId = null) {
    await this.ensureTablesExist();
    let query = `
      SELECT c.*, ct.name as typeName, ct.code as typeCode, ct.prefix
      FROM Categories c
      INNER JOIN CategoryTypes ct ON c.typeId = ct.id
      WHERE c.isActive = 1
    `;
    
    const params = {};
    if (typeId) {
      query += ` AND c.typeId = @typeId`;
      params.typeId = typeId;
    }
    
    query += ` ORDER BY c.[order], c.name`;
    
    const result = await db.query(query, params);
    return result.recordset;
  }

  /**
   * Lấy danh mục theo loại (by type code)
   */
  static async getByTypeCode(typeCode) {
    const result = await db.query(`
      SELECT c.*, ct.name as typeName, ct.code as typeCode, ct.prefix
      FROM Categories c
      INNER JOIN CategoryTypes ct ON c.typeId = ct.id
      WHERE ct.code = @typeCode AND c.isActive = 1
      ORDER BY c.[order], c.name
    `, { typeCode });
    return result.recordset;
  }

  /**
   * Lấy danh mục theo ID
   */
  static async getById(id) {
    const result = await db.query(`
      SELECT c.*, ct.name as typeName, ct.code as typeCode, ct.prefix
      FROM Categories c
      INNER JOIN CategoryTypes ct ON c.typeId = ct.id
      WHERE c.id = @id AND c.isActive = 1
    `, { id });
    return result.recordset[0];
  }

  /**
   * Lấy mã tiếp theo cho loại danh mục
   */
  static async getNextCode(typeId) {
    // Lấy prefix của type
    const type = await this.getTypeById(typeId);
    if (!type) throw new Error('Loại danh mục không tồn tại');
    
    const prefix = type.prefix || 'DM';
    
    const result = await db.query(`
      SELECT TOP 1 code FROM Categories 
      WHERE typeId = @typeId AND code LIKE @pattern
      ORDER BY CAST(SUBSTRING(code, LEN(@prefix) + 1, LEN(code)) AS INT) DESC
    `, { typeId, pattern: `${prefix}%`, prefix });
    
    if (result.recordset.length === 0) {
      return `${prefix}001`;
    }
    
    const lastCode = result.recordset[0].code;
    const lastNum = parseInt(lastCode.substring(prefix.length), 10);
    const nextNum = lastNum + 1;
    return `${prefix}${nextNum.toString().padStart(3, '0')}`;
  }

  /**
   * Tạo danh mục mới
   */
  static async create(data) {
    const id = `cat-${uuidv4().substring(0, 8)}`;
    const { typeId, name, description, color, icon, parentId, metadata, order, createdBy } = data;
    
    // Tự động sinh mã
    const code = await this.getNextCode(typeId);
    
    await db.query(`
      INSERT INTO Categories (id, typeId, name, code, description, color, icon, parentId, metadata, [order], createdBy, createdAt, updatedAt)
      VALUES (@id, @typeId, @name, @code, @description, @color, @icon, @parentId, @metadata, @order, @createdBy, GETDATE(), GETDATE())
    `, { 
      id, typeId, name, code,
      description: description || null,
      color: color || '#6366f1',
      icon: icon || 'Circle',
      parentId: parentId || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
      order: order || 0,
      createdBy: createdBy || null
    });
    
    return this.getById(id);
  }

  /**
   * Cập nhật danh mục
   */
  static async update(id, data) {
    const { name, description, color, icon, parentId, metadata, order } = data;
    
    await db.query(`
      UPDATE Categories
      SET name = COALESCE(@name, name),
          description = COALESCE(@description, description),
          color = COALESCE(@color, color),
          icon = COALESCE(@icon, icon),
          parentId = @parentId,
          metadata = COALESCE(@metadata, metadata),
          [order] = COALESCE(@order, [order]),
          updatedAt = GETDATE()
      WHERE id = @id
    `, { 
      id, name, description, color, icon, 
      parentId: parentId || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
      order 
    });
    
    return this.getById(id);
  }

  /**
   * Xóa danh mục
   */
  static async delete(id) {
    // Kiểm tra có con không
    const childCount = await db.query(`
      SELECT COUNT(*) as count FROM Categories WHERE parentId = @id AND isActive = 1
    `, { id });
    
    if (childCount.recordset[0].count > 0) {
      throw new Error('Không thể xóa danh mục đang có danh mục con');
    }
    
    await db.query(`UPDATE Categories SET isActive = 0, updatedAt = GETDATE() WHERE id = @id`, { id });
    return true;
  }

  // =============================================
  // HELPER METHODS
  // =============================================

  /**
   * Lấy danh mục bộ phận (shortcut)
   */
  static async getDepartments() {
    return this.getByTypeCode('department');
  }

  /**
   * Lấy danh mục chức vụ (shortcut)
   */
  static async getPositions() {
    return this.getByTypeCode('position');
  }

  /**
   * Lấy danh mục loại dự án (shortcut)
   */
  static async getProjectTypes() {
    return this.getByTypeCode('project_type');
  }

  /**
   * Lấy danh mục mức độ ưu tiên (shortcut)
   */
  static async getPriorities() {
    return this.getByTypeCode('priority');
  }
}

module.exports = Category;





