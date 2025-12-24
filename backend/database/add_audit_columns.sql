-- =============================================
-- Script thêm các cột audit cho bảng Tasks
-- Chạy script này để cập nhật database
-- =============================================

USE QLDA;
GO

-- Thêm cột updatedBy (người sửa)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'updatedBy')
BEGIN
    ALTER TABLE Tasks ADD updatedBy NVARCHAR(50) NULL;
    ALTER TABLE Tasks ADD CONSTRAINT FK_Tasks_UpdatedBy FOREIGN KEY (updatedBy) REFERENCES Users(id);
    PRINT 'Added column: updatedBy';
END
GO

-- Thêm cột deletedAt (thời gian xóa - soft delete)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'deletedAt')
BEGIN
    ALTER TABLE Tasks ADD deletedAt DATETIME NULL;
    PRINT 'Added column: deletedAt';
END
GO

-- Thêm cột deletedBy (người xóa)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'deletedBy')
BEGIN
    ALTER TABLE Tasks ADD deletedBy NVARCHAR(50) NULL;
    ALTER TABLE Tasks ADD CONSTRAINT FK_Tasks_DeletedBy FOREIGN KEY (deletedBy) REFERENCES Users(id);
    PRINT 'Added column: deletedBy';
END
GO

-- Thêm cột isDeleted (flag xóa mềm)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'isDeleted')
BEGIN
    ALTER TABLE Tasks ADD isDeleted BIT DEFAULT 0 NOT NULL;
    PRINT 'Added column: isDeleted';
END
GO

PRINT 'All audit columns added successfully!';
GO





