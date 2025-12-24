-- Script tạo hệ thống Danh mục linh hoạt
-- Có thể mở rộng thêm nhiều loại danh mục khác nhau

USE qlda;
GO

-- =============================================
-- Bảng 1: CategoryTypes - Loại danh mục
-- =============================================
IF OBJECT_ID('Categories', 'U') IS NOT NULL DROP TABLE Categories;
IF OBJECT_ID('CategoryTypes', 'U') IS NOT NULL DROP TABLE CategoryTypes;
GO

CREATE TABLE CategoryTypes (
    id NVARCHAR(50) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL,
    code NVARCHAR(50) NOT NULL UNIQUE,
    description NVARCHAR(500) NULL,
    icon NVARCHAR(50) DEFAULT 'Folder',
    prefix NVARCHAR(10) DEFAULT 'DM',        -- Prefix cho mã tự động (VD: BP, CV, DA, ...)
    canAdd BIT DEFAULT 1,                     -- Cho phép thêm mới
    canEdit BIT DEFAULT 1,                    -- Cho phép sửa
    canDelete BIT DEFAULT 1,                  -- Cho phép xóa
    isSystem BIT DEFAULT 0,                   -- Danh mục hệ thống (không xóa được)
    [order] INT DEFAULT 0,
    isActive BIT DEFAULT 1,
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng 2: Categories - Danh mục chung
-- =============================================
CREATE TABLE Categories (
    id NVARCHAR(50) PRIMARY KEY,
    typeId NVARCHAR(50) NOT NULL,             -- Loại danh mục
    name NVARCHAR(200) NOT NULL,
    code NVARCHAR(50) NOT NULL,               -- Mã tự động tăng theo prefix của type
    description NVARCHAR(500) NULL,
    color NVARCHAR(20) DEFAULT '#6366f1',
    icon NVARCHAR(50) DEFAULT 'Circle',
    parentId NVARCHAR(50) NULL,               -- Hỗ trợ danh mục cha-con
    metadata NVARCHAR(MAX) NULL,              -- JSON cho dữ liệu mở rộng
    [order] INT DEFAULT 0,
    isActive BIT DEFAULT 1,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE(),
    createdBy NVARCHAR(50) NULL,
    
    CONSTRAINT FK_Categories_Type FOREIGN KEY (typeId) REFERENCES CategoryTypes(id) ON DELETE CASCADE,
    CONSTRAINT FK_Categories_Parent FOREIGN KEY (parentId) REFERENCES Categories(id) ON DELETE NO ACTION,
    CONSTRAINT UQ_Categories_TypeCode UNIQUE (typeId, code)
);
GO

-- Tạo indexes
CREATE INDEX IX_Categories_TypeId ON Categories(typeId);
CREATE INDEX IX_Categories_Code ON Categories(code);
CREATE INDEX IX_Categories_ParentId ON Categories(parentId);
CREATE INDEX IX_Categories_IsActive ON Categories(isActive);
GO

-- =============================================
-- Thêm các loại danh mục mặc định
-- =============================================
INSERT INTO CategoryTypes (id, name, code, description, icon, prefix, isSystem, [order]) VALUES
('type-department', N'Bộ phận / Phòng ban', 'department', N'Quản lý các bộ phận, phòng ban trong tổ chức', 'Building2', 'BP', 1, 1),
('type-position', N'Chức vụ / Vị trí', 'position', N'Quản lý các chức vụ, vị trí công việc', 'Briefcase', 'CV', 1, 2),
('type-project-type', N'Loại dự án', 'project_type', N'Phân loại các loại dự án', 'FolderKanban', 'DA', 0, 3),
('type-priority', N'Mức độ ưu tiên', 'priority', N'Các mức độ ưu tiên cho công việc', 'Flag', 'UT', 1, 4),
('type-task-status', N'Trạng thái công việc', 'task_status', N'Các trạng thái của công việc', 'CheckCircle', 'TT', 1, 5),
('type-skill', N'Kỹ năng', 'skill', N'Danh sách kỹ năng của nhân viên', 'Award', 'KN', 0, 6),
('type-tag', N'Nhãn / Tag', 'tag', N'Các nhãn để phân loại', 'Tag', 'TG', 0, 7);
GO

-- =============================================
-- Thêm dữ liệu mẫu cho Bộ phận
-- =============================================
INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
('dept-001', 'type-department', N'Kỹ thuật / Engineering', 'BP001', N'Phòng phát triển phần mềm và kỹ thuật', '#3b82f6', 'Code', 1),
('dept-002', 'type-department', N'Thiết kế / Design', 'BP002', N'Phòng thiết kế UI/UX và đồ họa', '#8b5cf6', 'Palette', 2),
('dept-003', 'type-department', N'Sản phẩm / Product', 'BP003', N'Phòng quản lý sản phẩm', '#06b6d4', 'Package', 3),
('dept-004', 'type-department', N'Marketing', 'BP004', N'Phòng marketing và truyền thông', '#f59e0b', 'Megaphone', 4),
('dept-005', 'type-department', N'Kinh doanh / Sales', 'BP005', N'Phòng kinh doanh và bán hàng', '#22c55e', 'TrendingUp', 5),
('dept-006', 'type-department', N'Nhân sự / HR', 'BP006', N'Phòng nhân sự và tuyển dụng', '#ec4899', 'Users', 6),
('dept-007', 'type-department', N'Tài chính / Finance', 'BP007', N'Phòng tài chính kế toán', '#14b8a6', 'DollarSign', 7),
('dept-008', 'type-department', N'Vận hành / Operations', 'BP008', N'Phòng vận hành và hỗ trợ', '#f97316', 'Settings', 8),
('dept-009', 'type-department', N'Hỗ trợ / Support', 'BP009', N'Phòng hỗ trợ khách hàng', '#6366f1', 'Headphones', 9),
('dept-010', 'type-department', N'Ban lãnh đạo', 'BP010', N'Ban giám đốc và quản lý cấp cao', '#dc2626', 'Crown', 10);
GO

-- =============================================
-- Thêm dữ liệu mẫu cho Chức vụ
-- =============================================
INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
('pos-001', 'type-position', N'Giám đốc', 'CV001', N'Giám đốc điều hành', '#dc2626', 'Crown', 1),
('pos-002', 'type-position', N'Phó Giám đốc', 'CV002', N'Phó Giám đốc', '#f97316', 'Crown', 2),
('pos-003', 'type-position', N'Trưởng phòng', 'CV003', N'Trưởng phòng ban', '#f59e0b', 'UserCog', 3),
('pos-004', 'type-position', N'Phó phòng', 'CV004', N'Phó phòng ban', '#eab308', 'UserCog', 4),
('pos-005', 'type-position', N'Team Lead', 'CV005', N'Trưởng nhóm', '#22c55e', 'Users', 5),
('pos-006', 'type-position', N'Senior', 'CV006', N'Nhân viên cấp cao', '#3b82f6', 'User', 6),
('pos-007', 'type-position', N'Junior', 'CV007', N'Nhân viên', '#8b5cf6', 'User', 7),
('pos-008', 'type-position', N'Intern', 'CV008', N'Thực tập sinh', '#6b7280', 'UserPlus', 8);
GO

-- =============================================
-- Thêm dữ liệu mẫu cho Loại dự án
-- =============================================
INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
('pt-001', 'type-project-type', N'Phát triển phần mềm', 'DA001', N'Dự án phát triển ứng dụng, website', '#3b82f6', 'Code', 1),
('pt-002', 'type-project-type', N'Thiết kế', 'DA002', N'Dự án thiết kế UI/UX, đồ họa', '#8b5cf6', 'Palette', 2),
('pt-003', 'type-project-type', N'Marketing', 'DA003', N'Chiến dịch marketing, quảng cáo', '#f59e0b', 'Megaphone', 3),
('pt-004', 'type-project-type', N'Nghiên cứu', 'DA004', N'Dự án nghiên cứu và phát triển', '#06b6d4', 'Search', 4),
('pt-005', 'type-project-type', N'Nội bộ', 'DA005', N'Dự án nội bộ công ty', '#22c55e', 'Building', 5),
('pt-006', 'type-project-type', N'Khách hàng', 'DA006', N'Dự án cho khách hàng', '#ec4899', 'Users', 6);
GO

-- =============================================
-- Thêm dữ liệu mẫu cho Mức độ ưu tiên
-- =============================================
INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
('pri-001', 'type-priority', N'Khẩn cấp', 'UT001', N'Cần xử lý ngay lập tức', '#dc2626', 'AlertTriangle', 1),
('pri-002', 'type-priority', N'Cao', 'UT002', N'Ưu tiên cao', '#f97316', 'ArrowUp', 2),
('pri-003', 'type-priority', N'Trung bình', 'UT003', N'Ưu tiên bình thường', '#f59e0b', 'Minus', 3),
('pri-004', 'type-priority', N'Thấp', 'UT004', N'Ưu tiên thấp', '#22c55e', 'ArrowDown', 4);
GO

-- =============================================
-- Thêm dữ liệu mẫu cho Trạng thái công việc
-- =============================================
INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
('st-001', 'type-task-status', N'Chờ xử lý', 'TT001', N'Công việc mới, chưa bắt đầu', '#6b7280', 'Clock', 1),
('st-002', 'type-task-status', N'Đang thực hiện', 'TT002', N'Đang trong quá trình xử lý', '#3b82f6', 'Play', 2),
('st-003', 'type-task-status', N'Đang review', 'TT003', N'Đang chờ kiểm tra, đánh giá', '#f59e0b', 'Eye', 3),
('st-004', 'type-task-status', N'Hoàn thành', 'TT004', N'Đã hoàn thành', '#22c55e', 'CheckCircle', 4),
('st-005', 'type-task-status', N'Tạm dừng', 'TT005', N'Tạm thời dừng lại', '#f97316', 'Pause', 5),
('st-006', 'type-task-status', N'Hủy bỏ', 'TT006', N'Đã hủy', '#dc2626', 'XCircle', 6);
GO

-- Cập nhật department cho users
UPDATE Users SET department = 'BP001' WHERE department IS NULL OR department = '' OR department = 'engineering';
GO

PRINT N'';
PRINT N'✅ Hệ thống danh mục đã được tạo thành công!';
PRINT N'';
PRINT N'📊 Các loại danh mục:';
SELECT id, name, code, prefix, isSystem FROM CategoryTypes ORDER BY [order];

PRINT N'';
PRINT N'📊 Tổng số danh mục theo loại:';
SELECT ct.name as [Loại danh mục], COUNT(c.id) as [Số lượng]
FROM CategoryTypes ct
LEFT JOIN Categories c ON ct.id = c.typeId AND c.isActive = 1
GROUP BY ct.name, ct.[order]
ORDER BY ct.[order];
GO





