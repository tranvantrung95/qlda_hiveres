const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const { hashPassword, comparePassword } = require('../utils/auth');

class User {
  static columnsChecked = false;

  /**
   * Tự động thêm các cột mới nếu chưa tồn tại
   */
  static async ensureColumns() {
    if (this.columnsChecked) return;
    
    try {
      // Check and add department column
      const deptCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'department'
      `);
      if (deptCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD department NVARCHAR(50) NULL`);
        console.log('✅ Added department column to Users');
      }

      // Check and add phone column
      const phoneCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'phone'
      `);
      if (phoneCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD phone NVARCHAR(20) NULL`);
        console.log('✅ Added phone column to Users');
      }

      // Check and add position column
      const posCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'position'
      `);
      if (posCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD position NVARCHAR(100) NULL`);
        console.log('✅ Added position column to Users');
      }

      // Check and add refreshToken column
      const tokenCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'refreshToken'
      `);
      if (tokenCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD refreshToken NVARCHAR(500) NULL`);
        console.log('✅ Added refreshToken column to Users');
      }

      // Check and add passwordChangedAt column
      const pwdChangeCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'passwordChangedAt'
      `);
      if (pwdChangeCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD passwordChangedAt DATETIME NULL`);
        console.log('✅ Added passwordChangedAt column to Users');
      }

      // Check and add resetPasswordToken column
      const resetTokenCheck = await db.query(`
        SELECT 1 FROM sys.columns 
        WHERE object_id = OBJECT_ID('Users') AND name = 'resetPasswordToken'
      `);
      if (resetTokenCheck.recordset.length === 0) {
        await db.query(`ALTER TABLE Users ADD resetPasswordToken NVARCHAR(255) NULL`);
        await db.query(`ALTER TABLE Users ADD resetPasswordExpires DATETIME NULL`);
        console.log('✅ Added reset password columns to Users');
      }

      this.columnsChecked = true;
    } catch (err) {
      console.error('Error ensuring columns:', err);
      // Continue even if column check fails
    }
  }

  /**
   * Lấy tất cả users (không trả về password)
   */
  static async findAll() {
    await this.ensureColumns();
    const result = await db.query(`
      SELECT id, firstName, lastName, email, avatar, role, bio, status, 
             department, phone, position, createdAt, lastActive
      FROM Users
      WHERE isActive = 1
      ORDER BY firstName, lastName
    `);
    return result.recordset;
  }

  /**
   * Tìm user theo ID (không trả về password)
   */
  static async findById(id) {
    await this.ensureColumns();
    const result = await db.query(`
      SELECT id, firstName, lastName, email, avatar, role, bio, status, 
             department, phone, position, createdAt, lastActive
      FROM Users
      WHERE id = @id AND isActive = 1
    `, { id });
    return result.recordset[0];
  }

  /**
   * Tìm user theo email (bao gồm password để xác thực)
   */
  static async findByEmail(email) {
    await this.ensureColumns();
    const result = await db.query(`
      SELECT id, firstName, lastName, email, password, avatar, role, bio, status, 
             department, phone, position, createdAt, lastActive
      FROM Users
      WHERE email = @email AND isActive = 1
    `, { email });
    return result.recordset[0];
  }

  /**
   * Xác thực đăng nhập
   */
  static async authenticate(email, password) {
    const user = await this.findByEmail(email);
    
    if (!user) {
      return { success: false, error: 'Email không tồn tại' };
    }

    // Nếu chưa có password (user cũ), cho phép đăng nhập và yêu cầu đổi mật khẩu
    if (!user.password || user.password === '') {
      // Tự động set password mặc định (123456) cho user cũ
      const hashedPassword = await hashPassword('123456');
      await db.query(`UPDATE Users SET password = @password WHERE id = @id`, { 
        password: hashedPassword, 
        id: user.id 
      });
      
      // Xác thực với password vừa nhập
      if (password === '123456') {
        const { password: _, ...userWithoutPassword } = user;
        return { 
          success: true, 
          user: userWithoutPassword,
          requirePasswordChange: true // Yêu cầu đổi mật khẩu
        };
      }
    }

    // So sánh password
    const isMatch = await comparePassword(password, user.password);
    
    if (!isMatch) {
      return { success: false, error: 'Mật khẩu không đúng' };
    }

    // Trả về user không có password
    const { password: _, ...userWithoutPassword } = user;
    return { success: true, user: userWithoutPassword };
  }

  /**
   * Tạo user mới với password đã hash
   */
  static async create(userData) {
    await this.ensureColumns();
    const id = uuidv4();
    const { firstName, lastName, email, password, avatar, role, bio, department, phone, position } = userData;
    
    // Hash password nếu có
    const hashedPassword = password ? await hashPassword(password) : null;
    
    await db.query(`
      INSERT INTO Users (id, firstName, lastName, email, password, avatar, role, bio, status, department, phone, position, createdAt)
      VALUES (@id, @firstName, @lastName, @email, @password, @avatar, @role, @bio, 'offline', @department, @phone, @position, GETDATE())
    `, { 
      id, firstName, lastName, email, 
      password: hashedPassword || '', 
      avatar, 
      role: role || 'member', 
      bio, department, phone, position 
    });
    
    return this.findById(id);
  }

  /**
   * Cập nhật user
   */
  static async update(id, userData) {
    await this.ensureColumns();
    const { firstName, lastName, email, password, avatar, role, bio, status, department, phone, position } = userData;
    
    // Nếu có password mới, hash nó
    let updatePasswordQuery = '';
    let params = { id, firstName, lastName, email, avatar, role, bio, status, department, phone, position };
    
    if (password) {
      const hashedPassword = await hashPassword(password);
      updatePasswordQuery = ', password = @password, passwordChangedAt = GETDATE()';
      params.password = hashedPassword;
    }
    
    await db.query(`
      UPDATE Users
      SET firstName = COALESCE(@firstName, firstName),
          lastName = COALESCE(@lastName, lastName),
          email = COALESCE(@email, email),
          avatar = COALESCE(@avatar, avatar),
          role = COALESCE(@role, role),
          bio = COALESCE(@bio, bio),
          status = COALESCE(@status, status),
          department = COALESCE(@department, department),
          phone = COALESCE(@phone, phone),
          position = COALESCE(@position, position),
          lastActive = GETDATE()
          ${updatePasswordQuery}
      WHERE id = @id
    `, params);
    
    return this.findById(id);
  }

  /**
   * Đổi mật khẩu
   */
  static async changePassword(id, currentPassword, newPassword) {
    await this.ensureColumns();
    
    // Lấy user với password
    const result = await db.query(`
      SELECT id, password FROM Users WHERE id = @id AND isActive = 1
    `, { id });
    
    const user = result.recordset[0];
    if (!user) {
      return { success: false, error: 'Người dùng không tồn tại' };
    }

    // Kiểm tra mật khẩu hiện tại
    if (user.password && user.password !== '') {
      const isMatch = await comparePassword(currentPassword, user.password);
      if (!isMatch) {
        return { success: false, error: 'Mật khẩu hiện tại không đúng' };
      }
    }

    // Hash và lưu mật khẩu mới
    const hashedPassword = await hashPassword(newPassword);
    await db.query(`
      UPDATE Users 
      SET password = @password, passwordChangedAt = GETDATE() 
      WHERE id = @id
    `, { id, password: hashedPassword });

    return { success: true, message: 'Đổi mật khẩu thành công' };
  }

  /**
   * Tạo token reset password
   */
  static async createResetPasswordToken(email) {
    const user = await this.findByEmail(email);
    if (!user) {
      return { success: false, error: 'Email không tồn tại' };
    }

    // Tạo token ngẫu nhiên
    const resetToken = uuidv4();
    const expires = new Date(Date.now() + 3600000); // 1 hour

    await db.query(`
      UPDATE Users 
      SET resetPasswordToken = @token, resetPasswordExpires = @expires 
      WHERE id = @id
    `, { id: user.id, token: resetToken, expires });

    return { success: true, token: resetToken, userId: user.id };
  }

  /**
   * Reset password bằng token
   */
  static async resetPassword(token, newPassword) {
    await this.ensureColumns();
    
    const result = await db.query(`
      SELECT id FROM Users 
      WHERE resetPasswordToken = @token 
        AND resetPasswordExpires > GETDATE() 
        AND isActive = 1
    `, { token });

    const user = result.recordset[0];
    if (!user) {
      return { success: false, error: 'Token không hợp lệ hoặc đã hết hạn' };
    }

    const hashedPassword = await hashPassword(newPassword);
    await db.query(`
      UPDATE Users 
      SET password = @password, 
          passwordChangedAt = GETDATE(),
          resetPasswordToken = NULL,
          resetPasswordExpires = NULL
      WHERE id = @id
    `, { id: user.id, password: hashedPassword });

    return { success: true, message: 'Đặt lại mật khẩu thành công' };
  }

  /**
   * Lưu refresh token
   */
  static async saveRefreshToken(id, refreshToken) {
    await db.query(`
      UPDATE Users SET refreshToken = @refreshToken WHERE id = @id
    `, { id, refreshToken });
  }

  /**
   * Xóa refresh token (logout)
   */
  static async removeRefreshToken(id) {
    await db.query(`
      UPDATE Users SET refreshToken = NULL WHERE id = @id
    `, { id });
  }

  /**
   * Xóa user (soft delete)
   */
  static async delete(id) {
    await db.query(`
      UPDATE Users SET isActive = 0 WHERE id = @id
    `, { id });
    return true;
  }

  /**
   * Cập nhật trạng thái online
   */
  static async updateStatus(id, status) {
    await db.query(`
      UPDATE Users
      SET status = @status, lastActive = GETDATE()
      WHERE id = @id
    `, { id, status });
    return this.findById(id);
  }
}

module.exports = User;




