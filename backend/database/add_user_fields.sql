-- Script thêm các trường mới cho bảng Users
-- Chạy script này để hỗ trợ tính năng quản lý bộ phận và thông tin mở rộng

USE qlda;
GO

-- Kiểm tra và thêm cột department
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'department')
BEGIN
    ALTER TABLE Users ADD department NVARCHAR(50) NULL;
    PRINT N'✅ Đã thêm cột department';
END
ELSE
BEGIN
    PRINT N'ℹ️ Cột department đã tồn tại';
END
GO

-- Kiểm tra và thêm cột phone
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'phone')
BEGIN
    ALTER TABLE Users ADD phone NVARCHAR(20) NULL;
    PRINT N'✅ Đã thêm cột phone';
END
ELSE
BEGIN
    PRINT N'ℹ️ Cột phone đã tồn tại';
END
GO

-- Kiểm tra và thêm cột position
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'position')
BEGIN
    ALTER TABLE Users ADD position NVARCHAR(100) NULL;
    PRINT N'✅ Đã thêm cột position';
END
ELSE
BEGIN
    PRINT N'ℹ️ Cột position đã tồn tại';
END
GO

-- Cập nhật dữ liệu mẫu cho các user hiện có
UPDATE Users SET department = 'engineering', position = 'Senior Developer' WHERE id = '1' AND department IS NULL;
UPDATE Users SET department = 'design', position = 'UI/UX Designer' WHERE id = '2' AND department IS NULL;
UPDATE Users SET department = 'engineering', position = 'Backend Developer' WHERE id = '3' AND department IS NULL;
UPDATE Users SET department = 'product', position = 'Product Manager' WHERE id = '4' AND department IS NULL;
UPDATE Users SET department = 'engineering', position = 'Full Stack Developer' WHERE id = '5' AND department IS NULL;

PRINT N'';
PRINT N'✅ Script hoàn thành!';
PRINT N'';
PRINT N'📊 Kiểm tra dữ liệu:';

SELECT id, firstName, lastName, department, position, phone, role, status
FROM Users
WHERE isActive = 1;
GO





