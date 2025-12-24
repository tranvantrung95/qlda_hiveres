-- Script tạo bảng Departments (Bộ phận)
-- Chạy script này để tạo bảng quản lý bộ phận

USE qlda;
GO

-- Xóa bảng cũ nếu tồn tại
IF OBJECT_ID('Departments', 'U') IS NOT NULL
BEGIN
    DROP TABLE Departments;
    PRINT N'Đã xóa bảng Departments cũ';
END
GO

-- Tạo bảng Departments
CREATE TABLE Departments (
    id NVARCHAR(50) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL,
    code NVARCHAR(20) NOT NULL UNIQUE,
    description NVARCHAR(500) NULL,
    color NVARCHAR(20) DEFAULT '#6366f1',
    icon NVARCHAR(50) DEFAULT 'Building2',
    managerId NVARCHAR(50) NULL,
    parentId NVARCHAR(50) NULL,
    [order] INT DEFAULT 0,
    isActive BIT DEFAULT 1,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE(),
    createdBy NVARCHAR(50) NULL,
    
    CONSTRAINT FK_Departments_Manager FOREIGN KEY (managerId) REFERENCES Users(id) ON DELETE SET NULL,
    CONSTRAINT FK_Departments_Parent FOREIGN KEY (parentId) REFERENCES Departments(id) ON DELETE NO ACTION
);
GO

-- Tạo index
CREATE INDEX IX_Departments_Code ON Departments(code);
CREATE INDEX IX_Departments_ParentId ON Departments(parentId);
CREATE INDEX IX_Departments_IsActive ON Departments(isActive);
GO

-- Thêm dữ liệu mẫu với mã tự động tăng (BP001, BP002, ...)
INSERT INTO Departments (id, name, code, description, color, icon, [order]) VALUES
('dept-engineering', N'Kỹ thuật / Engineering', 'BP001', N'Phòng phát triển phần mềm và kỹ thuật', '#3b82f6', 'Code', 1),
('dept-design', N'Thiết kế / Design', 'BP002', N'Phòng thiết kế UI/UX và đồ họa', '#8b5cf6', 'Palette', 2),
('dept-product', N'Sản phẩm / Product', 'BP003', N'Phòng quản lý sản phẩm', '#06b6d4', 'Package', 3),
('dept-marketing', N'Marketing', 'BP004', N'Phòng marketing và truyền thông', '#f59e0b', 'Megaphone', 4),
('dept-sales', N'Kinh doanh / Sales', 'BP005', N'Phòng kinh doanh và bán hàng', '#22c55e', 'TrendingUp', 5),
('dept-hr', N'Nhân sự / HR', 'BP006', N'Phòng nhân sự và tuyển dụng', '#ec4899', 'Users', 6),
('dept-finance', N'Tài chính / Finance', 'BP007', N'Phòng tài chính kế toán', '#14b8a6', 'DollarSign', 7),
('dept-operations', N'Vận hành / Operations', 'BP008', N'Phòng vận hành và hỗ trợ', '#f97316', 'Settings', 8),
('dept-support', N'Hỗ trợ / Support', 'BP009', N'Phòng hỗ trợ khách hàng', '#6366f1', 'Headphones', 9),
('dept-management', N'Ban lãnh đạo', 'BP010', N'Ban giám đốc và quản lý cấp cao', '#dc2626', 'Crown', 10);
GO

-- Cập nhật department cho users hiện có (nếu chưa có)
UPDATE Users SET department = 'BP001' WHERE department IS NULL OR department = '';
GO

PRINT N'';
PRINT N'✅ Bảng Departments đã được tạo thành công!';
PRINT N'';
PRINT N'📊 Danh sách bộ phận:';

SELECT id, name, code, color, [order] FROM Departments WHERE isActive = 1 ORDER BY [order];
GO





