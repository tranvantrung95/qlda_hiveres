-- =============================================
-- Database Schema cho Ứng dụng Quản lý Dự án
-- SQL Server
-- =============================================

-- Tạo Database (chạy riêng nếu cần)
-- CREATE DATABASE QLDA;
-- GO
-- USE QLDA;
-- GO

-- =============================================
-- Bảng Users - Người dùng
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
CREATE TABLE Users (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    firstName NVARCHAR(100) NOT NULL,
    lastName NVARCHAR(100) NOT NULL,
    email NVARCHAR(255) NOT NULL UNIQUE,
    password NVARCHAR(255), -- Hash password
    avatar NVARCHAR(500),
    role NVARCHAR(20) DEFAULT 'member' CHECK (role IN ('admin', 'member', 'viewer')),
    bio NVARCHAR(500),
    status NVARCHAR(20) DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'away', 'busy')),
    createdAt DATETIME DEFAULT GETDATE(),
    lastActive DATETIME,
    isActive BIT DEFAULT 1
);
GO

-- =============================================
-- Bảng Projects - Dự án
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Projects' AND xtype='U')
CREATE TABLE Projects (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX),
    status NVARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'on_hold', 'cancelled')),
    startDate DATE,
    endDate DATE,
    managerId NVARCHAR(50) FOREIGN KEY REFERENCES Users(id),
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng ProjectMembers - Thành viên dự án
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ProjectMembers' AND xtype='U')
CREATE TABLE ProjectMembers (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    projectId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Projects(id) ON DELETE CASCADE,
    userId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    role NVARCHAR(20) DEFAULT 'member',
    joinedAt DATETIME DEFAULT GETDATE(),
    UNIQUE(projectId, userId)
);
GO

-- =============================================
-- Bảng Columns - Cột Kanban
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Columns' AND xtype='U')
CREATE TABLE Columns (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    projectId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Projects(id) ON DELETE CASCADE,
    name NVARCHAR(100) NOT NULL,
    color NVARCHAR(20) DEFAULT '#6b7280',
    [order] INT DEFAULT 0,
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng Tags - Thẻ
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tags' AND xtype='U')
CREATE TABLE Tags (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    name NVARCHAR(50) NOT NULL,
    color NVARCHAR(20) DEFAULT '#3b82f6',
    projectId NVARCHAR(50) FOREIGN KEY REFERENCES Projects(id) ON DELETE CASCADE
);
GO

-- =============================================
-- Bảng Tasks - Công việc
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tasks' AND xtype='U')
CREATE TABLE Tasks (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    title NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX),
    projectId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Projects(id) ON DELETE CASCADE,
    columnId NVARCHAR(50) FOREIGN KEY REFERENCES Columns(id),
    parentId NVARCHAR(50) FOREIGN KEY REFERENCES Tasks(id), -- Công việc cha (phân cấp)
    assigneeId NVARCHAR(50) FOREIGN KEY REFERENCES Users(id),
    creatorId NVARCHAR(50) FOREIGN KEY REFERENCES Users(id),
    priority NVARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    difficulty NVARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
    startDate DATE,
    dueDate DATE,
    estimatedHours DECIMAL(10,2),
    completedAt DATETIME,
    [order] INT DEFAULT 0,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng TaskTags - Liên kết Task và Tag
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='TaskTags' AND xtype='U')
CREATE TABLE TaskTags (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    taskId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Tasks(id) ON DELETE CASCADE,
    tagId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Tags(id) ON DELETE CASCADE,
    UNIQUE(taskId, tagId)
);
GO

-- =============================================
-- Bảng Subtasks - Công việc con (checklist)
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Subtasks' AND xtype='U')
CREATE TABLE Subtasks (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    taskId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Tasks(id) ON DELETE CASCADE,
    title NVARCHAR(255) NOT NULL,
    completed BIT DEFAULT 0,
    [order] INT DEFAULT 0,
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng Attachments - Tệp đính kèm
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Attachments' AND xtype='U')
CREATE TABLE Attachments (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    taskId NVARCHAR(50) FOREIGN KEY REFERENCES Tasks(id) ON DELETE CASCADE,
    projectId NVARCHAR(50) FOREIGN KEY REFERENCES Projects(id),
    name NVARCHAR(255) NOT NULL,
    url NVARCHAR(500) NOT NULL,
    type NVARCHAR(50) DEFAULT 'other',
    size NVARCHAR(50),
    uploadedBy NVARCHAR(50) FOREIGN KEY REFERENCES Users(id),
    uploadedAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng Comments - Bình luận
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Comments' AND xtype='U')
CREATE TABLE Comments (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    taskId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Tasks(id) ON DELETE CASCADE,
    userId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Users(id),
    content NVARCHAR(MAX) NOT NULL,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME
);
GO

-- =============================================
-- Bảng Notifications - Thông báo
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Notifications' AND xtype='U')
CREATE TABLE Notifications (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    userId NVARCHAR(50) NOT NULL FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    type NVARCHAR(50) NOT NULL CHECK (type IN ('task_assigned', 'deadline', 'mention', 'system', 'task_completed')),
    title NVARCHAR(255) NOT NULL,
    message NVARCHAR(MAX),
    [read] BIT DEFAULT 0,
    actionUrl NVARCHAR(500),
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng ActivityLogs - Lịch sử hoạt động
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ActivityLogs' AND xtype='U')
CREATE TABLE ActivityLogs (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    userId NVARCHAR(50) FOREIGN KEY REFERENCES Users(id),
    action NVARCHAR(100) NOT NULL,
    details NVARCHAR(MAX),
    entityType NVARCHAR(50) CHECK (entityType IN ('task', 'project', 'user', 'system')),
    entityId NVARCHAR(50),
    createdAt DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- Bảng UserSettings - Cài đặt người dùng
-- =============================================
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='UserSettings' AND xtype='U')
CREATE TABLE UserSettings (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    userId NVARCHAR(50) NOT NULL UNIQUE FOREIGN KEY REFERENCES Users(id) ON DELETE CASCADE,
    theme NVARCHAR(20) DEFAULT 'dark',
    language NVARCHAR(10) DEFAULT 'vi',
    timezone NVARCHAR(50) DEFAULT 'Asia/Ho_Chi_Minh',
    emailNotifications BIT DEFAULT 1,
    pushNotifications BIT DEFAULT 1,
    marketingEmails BIT DEFAULT 0
);
GO

-- =============================================
-- Indexes để tối ưu query
-- =============================================
CREATE INDEX IX_Tasks_ProjectId ON Tasks(projectId);
CREATE INDEX IX_Tasks_ColumnId ON Tasks(columnId);
CREATE INDEX IX_Tasks_ParentId ON Tasks(parentId);
CREATE INDEX IX_Tasks_AssigneeId ON Tasks(assigneeId);
CREATE INDEX IX_ProjectMembers_ProjectId ON ProjectMembers(projectId);
CREATE INDEX IX_ProjectMembers_UserId ON ProjectMembers(userId);
CREATE INDEX IX_Notifications_UserId ON Notifications(userId);
CREATE INDEX IX_ActivityLogs_UserId ON ActivityLogs(userId);
GO

-- =============================================
-- Insert dữ liệu mẫu
-- =============================================

-- Thêm User mẫu
INSERT INTO Users (id, firstName, lastName, email, role, status, bio) VALUES
('1', N'Nguyễn', N'Văn A', 'nguyen.a@example.com', 'admin', 'online', N'Product Designer đam mê công nghệ'),
('2', N'Trần', N'Thị B', 'tran.b@example.com', 'member', 'online', NULL),
('3', N'Lê', N'Văn C', 'le.c@example.com', 'member', 'away', NULL),
('4', N'Phạm', N'Thị D', 'pham.d@example.com', 'viewer', 'offline', NULL),
('5', N'Hoàng', N'Minh E', 'hoang.e@example.com', 'member', 'online', NULL);
GO

-- Thêm Project mẫu
INSERT INTO Projects (id, name, description, status, startDate, endDate, managerId) VALUES
('1', N'Redesign Website E-commerce', N'Xây dựng hệ thống quản lý công việc đa nền tảng', 'active', '2023-10-20', '2024-01-30', '1'),
('2', N'Chiến dịch Marketing Mùa Thu', N'Chiến dịch marketing cho sản phẩm mới', 'active', '2023-09-01', '2023-12-31', '1'),
('3', N'Ứng dụng Mobile Banking', N'Phát triển ứng dụng mobile banking thế hệ mới', 'active', '2023-11-01', '2024-02-28', '1');
GO

-- Thêm Columns mẫu cho Project 1
INSERT INTO Columns (id, projectId, name, color, [order]) VALUES
('backlog', '1', N'Cần làm', '#6b7280', 0),
('in_progress', '1', N'Đang thực hiện', '#3b82f6', 1),
('review', '1', N'Đang review', '#f59e0b', 2),
('done', '1', N'Hoàn thành', '#22c55e', 3);
GO

-- Thêm Tags mẫu
INSERT INTO Tags (id, name, color, projectId) VALUES
('1', 'DESIGN', '#8b5cf6', '1'),
('2', 'FRONTEND', '#3b82f6', '1'),
('3', 'BACKEND', '#22c55e', '1'),
('4', 'DEVOPS', '#f59e0b', '1'),
('5', 'MOBILE', '#ec4899', '1'),
('6', N'ƯU TIÊN CAO', '#ef4444', '1');
GO

-- Thêm ProjectMembers
INSERT INTO ProjectMembers (projectId, userId, role) VALUES
('1', '1', 'owner'),
('1', '2', 'member'),
('1', '3', 'member'),
('1', '4', 'viewer'),
('1', '5', 'member');
GO

-- Thêm Tasks mẫu
INSERT INTO Tasks (id, title, description, projectId, columnId, assigneeId, creatorId, priority, difficulty, startDate, dueDate) VALUES
('1', N'Cập nhật design system cho dark mode', N'Thiết kế và cập nhật toàn bộ design system', '1', 'backlog', '2', '1', 'medium', 'medium', '2023-12-01', '2023-12-15'),
('2', N'Triển khai luồng xác thực mới với Auth0', N'Tích hợp Auth0 cho hệ thống xác thực', '1', 'backlog', '3', '1', 'high', 'hard', NULL, '2023-12-20'),
('3', N'Sửa lỗi nghiêm trọng API cổng thanh toán', N'Khắc phục lỗi timeout khi gọi API thanh toán', '1', 'in_progress', '1', '1', 'urgent', 'hard', NULL, '2023-12-10'),
('4', N'Thiết lập pipeline CI/CD cho staging', N'Cấu hình GitHub Actions để tự động deploy', '1', 'in_progress', '5', '1', 'medium', 'medium', NULL, NULL),
('5', N'Code review cấu trúc điều hướng React Native', N'Review và tối ưu cấu trúc navigation', '1', 'review', '4', '1', 'low', 'easy', NULL, NULL),
('6', N'Nghiên cứu thị trường', N'Phân tích đối thủ cạnh tranh', '1', 'review', '2', '1', 'medium', 'medium', '2023-12-20', '2023-12-25'),
('7', N'Wireframe UX', N'Thiết kế wireframe cho các màn hình chính', '1', 'review', '2', '1', 'high', 'medium', '2023-12-26', '2023-12-28'),
('8', N'Thiết kế UI System', N'Xây dựng design system hoàn chỉnh', '1', 'done', '2', '1', 'high', 'hard', '2023-12-27', '2024-01-05');
GO

-- Thêm Tasks con (phân cấp)
INSERT INTO Tasks (id, title, description, projectId, columnId, parentId, assigneeId, creatorId, priority, difficulty, startDate, dueDate) VALUES
('9', N'Phân tích màu sắc hiện tại', N'Đánh giá palette màu hiện tại', '1', 'backlog', '1', '2', '1', 'medium', 'easy', '2023-12-01', '2023-12-05'),
('10', N'Thiết kế palette màu dark', N'Xây dựng bảng màu tối phù hợp', '1', 'in_progress', '1', '2', '1', 'high', 'medium', '2023-12-06', '2023-12-10'),
('11', N'Cập nhật components', N'Áp dụng dark theme cho UI components', '1', 'backlog', '1', '3', '1', 'medium', 'hard', '2023-12-11', '2023-12-15'),
('12', N'Cấu hình Auth0 tenant', N'Thiết lập tenant trên Auth0', '1', 'done', '2', '3', '1', 'high', 'medium', NULL, '2023-12-08'),
('13', N'Implement login flow', N'Xây dựng luồng đăng nhập', '1', 'in_progress', '2', '3', '1', 'high', 'hard', '2023-12-09', '2023-12-15'),
('14', N'Implement logout và session', N'Xử lý đăng xuất và quản lý session', '1', 'backlog', '2', '5', '3', 'medium', 'medium', '2023-12-16', '2023-12-20');
GO

-- Tasks cấp 3 (con của task 13)
INSERT INTO Tasks (id, title, description, projectId, columnId, parentId, assigneeId, creatorId, priority, difficulty, dueDate) VALUES
('15', N'Thiết kế UI login form', N'Thiết kế giao diện form đăng nhập', '1', 'done', '13', '2', '3', 'medium', 'easy', '2023-12-10'),
('16', N'Tích hợp Auth0 SDK', N'Cài đặt và cấu hình Auth0 React SDK', '1', 'in_progress', '13', '3', '3', 'high', 'medium', '2023-12-13');
GO

-- =============================================
-- Thêm Columns cho Project 2 (Marketing)
-- =============================================
INSERT INTO Columns (id, projectId, name, color, [order]) VALUES
('p2_backlog', '2', N'Ý tưởng', '#6b7280', 0),
('p2_planning', '2', N'Lên kế hoạch', '#8b5cf6', 1),
('p2_in_progress', '2', N'Đang thực hiện', '#3b82f6', 2),
('p2_review', '2', N'Chờ duyệt', '#f59e0b', 3),
('p2_done', '2', N'Hoàn thành', '#22c55e', 4);
GO

-- Thêm Columns cho Project 3 (Mobile Banking)
INSERT INTO Columns (id, projectId, name, color, [order]) VALUES
('p3_backlog', '3', N'Backlog', '#6b7280', 0),
('p3_design', '3', N'Thiết kế', '#8b5cf6', 1),
('p3_development', '3', N'Phát triển', '#3b82f6', 2),
('p3_testing', '3', N'Testing', '#f59e0b', 3),
('p3_done', '3', N'Hoàn thành', '#22c55e', 4);
GO

-- =============================================
-- Thêm Tags cho Project 2
-- =============================================
INSERT INTO Tags (id, name, color, projectId) VALUES
('7', 'SOCIAL', '#ec4899', '2'),
('8', 'EMAIL', '#06b6d4', '2'),
('9', 'ADS', '#f59e0b', '2'),
('10', 'CONTENT', '#8b5cf6', '2'),
('11', 'SEO', '#22c55e', '2');
GO

-- Thêm Tags cho Project 3
INSERT INTO Tags (id, name, color, projectId) VALUES
('12', 'IOS', '#6b7280', '3'),
('13', 'ANDROID', '#22c55e', '3'),
('14', 'API', '#3b82f6', '3'),
('15', 'SECURITY', '#ef4444', '3'),
('16', 'UI/UX', '#8b5cf6', '3');
GO

-- =============================================
-- Thêm ProjectMembers cho Project 2 và 3
-- =============================================
INSERT INTO ProjectMembers (projectId, userId, role) VALUES
('2', '1', 'owner'),
('2', '2', 'member'),
('2', '4', 'member'),
('3', '1', 'owner'),
('3', '3', 'member'),
('3', '5', 'member');
GO

-- =============================================
-- Thêm thêm Users
-- =============================================
INSERT INTO Users (id, firstName, lastName, email, role, status, bio, avatar) VALUES
('6', N'Vũ', N'Thị F', 'vu.f@example.com', 'member', 'online', N'Frontend Developer với 5 năm kinh nghiệm', 'https://api.dicebear.com/7.x/avataaars/svg?seed=6'),
('7', N'Đặng', N'Văn G', 'dang.g@example.com', 'member', 'away', N'Backend Developer chuyên về Node.js', 'https://api.dicebear.com/7.x/avataaars/svg?seed=7'),
('8', N'Bùi', N'Thị H', 'bui.h@example.com', 'admin', 'online', N'Project Manager với kinh nghiệm Agile/Scrum', 'https://api.dicebear.com/7.x/avataaars/svg?seed=8'),
('9', N'Đỗ', N'Văn I', 'do.i@example.com', 'member', 'offline', N'DevOps Engineer', 'https://api.dicebear.com/7.x/avataaars/svg?seed=9'),
('10', N'Ngô', N'Thị K', 'ngo.k@example.com', 'viewer', 'online', N'Business Analyst', 'https://api.dicebear.com/7.x/avataaars/svg?seed=10');
GO

-- =============================================
-- Thêm Tasks cho Project 2 (Marketing)
-- =============================================
INSERT INTO Tasks (id, title, description, projectId, columnId, assigneeId, creatorId, priority, difficulty, startDate, dueDate, estimatedHours) VALUES
('17', N'Xây dựng chiến lược content Q4', N'Lập kế hoạch nội dung cho quý 4', '2', 'p2_done', '2', '1', 'high', 'medium', '2023-09-01', '2023-09-15', 40),
('18', N'Thiết kế banner quảng cáo', N'Tạo các banner cho chiến dịch Facebook Ads', '2', 'p2_in_progress', '4', '1', 'medium', 'easy', '2023-09-16', '2023-09-25', 16),
('19', N'Viết blog posts SEO', N'Tạo 10 bài viết tối ưu SEO', '2', 'p2_in_progress', '2', '1', 'high', 'hard', '2023-09-20', '2023-10-20', 80),
('20', N'Chạy A/B testing landing page', N'Test 2 phiên bản landing page', '2', 'p2_planning', '4', '1', 'medium', 'medium', '2023-10-01', '2023-10-15', 24),
('21', N'Phân tích báo cáo tháng 9', N'Tổng hợp và phân tích kết quả marketing', '2', 'p2_done', '2', '1', 'low', 'easy', '2023-10-01', '2023-10-05', 8);
GO

-- =============================================
-- Thêm Tasks cho Project 3 (Mobile Banking)
-- =============================================
INSERT INTO Tasks (id, title, description, projectId, columnId, assigneeId, creatorId, priority, difficulty, startDate, dueDate, estimatedHours) VALUES
('22', N'Thiết kế màn hình đăng nhập', N'UI/UX cho màn hình login với biometric', '3', 'p3_done', '3', '1', 'high', 'medium', '2023-11-01', '2023-11-10', 24),
('23', N'Implement xác thực sinh trắc học', N'Tích hợp Face ID và Touch ID', '3', 'p3_development', '5', '1', 'urgent', 'hard', '2023-11-11', '2023-11-25', 60),
('24', N'API chuyển tiền nội bộ', N'Xây dựng API transfer giữa các tài khoản', '3', 'p3_development', '3', '1', 'high', 'hard', '2023-11-15', '2023-12-01', 80),
('25', N'UI màn hình dashboard', N'Thiết kế giao diện tổng quan tài khoản', '3', 'p3_design', '5', '1', 'medium', 'medium', '2023-11-20', '2023-12-05', 32),
('26', N'Testing bảo mật', N'Penetration testing cho ứng dụng', '3', 'p3_testing', '3', '1', 'urgent', 'hard', '2023-12-01', '2023-12-15', 40),
('27', N'Tích hợp Push Notification', N'Thông báo giao dịch realtime', '3', 'p3_backlog', '5', '1', 'medium', 'medium', NULL, '2023-12-20', 20);
GO

-- =============================================
-- Thêm TaskTags - Liên kết Task và Tag
-- =============================================
INSERT INTO TaskTags (id, taskId, tagId) VALUES
(NEWID(), '1', '1'),   -- Task 1 có tag DESIGN
(NEWID(), '1', '2'),   -- Task 1 có tag FRONTEND
(NEWID(), '2', '3'),   -- Task 2 có tag BACKEND
(NEWID(), '2', '6'),   -- Task 2 có tag ƯU TIÊN CAO
(NEWID(), '3', '3'),   -- Task 3 có tag BACKEND
(NEWID(), '3', '6'),   -- Task 3 có tag ƯU TIÊN CAO
(NEWID(), '4', '4'),   -- Task 4 có tag DEVOPS
(NEWID(), '5', '5'),   -- Task 5 có tag MOBILE
(NEWID(), '6', '1'),   -- Task 6 có tag DESIGN
(NEWID(), '7', '1'),   -- Task 7 có tag DESIGN
(NEWID(), '8', '1'),   -- Task 8 có tag DESIGN
(NEWID(), '8', '2'),   -- Task 8 có tag FRONTEND
(NEWID(), '17', '10'), -- Marketing: Task 17 có tag CONTENT
(NEWID(), '18', '9'),  -- Marketing: Task 18 có tag ADS
(NEWID(), '19', '11'), -- Marketing: Task 19 có tag SEO
(NEWID(), '19', '10'), -- Marketing: Task 19 có tag CONTENT
(NEWID(), '22', '16'), -- Mobile: Task 22 có tag UI/UX
(NEWID(), '23', '15'), -- Mobile: Task 23 có tag SECURITY
(NEWID(), '23', '12'), -- Mobile: Task 23 có tag IOS
(NEWID(), '23', '13'), -- Mobile: Task 23 có tag ANDROID
(NEWID(), '24', '14'), -- Mobile: Task 24 có tag API
(NEWID(), '24', '15'), -- Mobile: Task 24 có tag SECURITY
(NEWID(), '26', '15'); -- Mobile: Task 26 có tag SECURITY
GO

-- =============================================
-- Thêm Subtasks - Checklist cho các tasks
-- =============================================
INSERT INTO Subtasks (id, taskId, title, completed, [order]) VALUES
-- Subtasks cho Task 1 (Design System)
(NEWID(), '1', N'Phân tích design system hiện tại', 1, 1),
(NEWID(), '1', N'Tạo color palette cho dark mode', 1, 2),
(NEWID(), '1', N'Cập nhật typography', 0, 3),
(NEWID(), '1', N'Thiết kế icons cho dark mode', 0, 4),
(NEWID(), '1', N'Cập nhật documentation', 0, 5),

-- Subtasks cho Task 2 (Auth0)
(NEWID(), '2', N'Tạo Auth0 tenant', 1, 1),
(NEWID(), '2', N'Cấu hình callback URLs', 1, 2),
(NEWID(), '2', N'Implement login flow', 0, 3),
(NEWID(), '2', N'Implement logout flow', 0, 4),
(NEWID(), '2', N'Test với các providers', 0, 5),

-- Subtasks cho Task 3 (API Payment)
(NEWID(), '3', N'Debug lỗi timeout', 1, 1),
(NEWID(), '3', N'Tăng timeout config', 1, 2),
(NEWID(), '3', N'Thêm retry mechanism', 0, 3),
(NEWID(), '3', N'Test với môi trường production', 0, 4),

-- Subtasks cho Task 22 (Login Screen)
(NEWID(), '22', N'Wireframe màn hình', 1, 1),
(NEWID(), '22', N'Design UI chi tiết', 1, 2),
(NEWID(), '22', N'Tạo prototype', 1, 3),
(NEWID(), '22', N'Review với team', 1, 4),

-- Subtasks cho Task 23 (Biometric)
(NEWID(), '23', N'Nghiên cứu Face ID API', 1, 1),
(NEWID(), '23', N'Nghiên cứu Touch ID API', 1, 2),
(NEWID(), '23', N'Implement cho iOS', 0, 3),
(NEWID(), '23', N'Implement cho Android', 0, 4),
(NEWID(), '23', N'Testing trên các devices', 0, 5);
GO

-- =============================================
-- Thêm Attachments - Tệp đính kèm
-- =============================================
INSERT INTO Attachments (id, taskId, projectId, name, url, type, size, uploadedBy) VALUES
-- Attachments cho Tasks
(NEWID(), '1', '1', N'Design_System_v2.fig', 'https://drive.google.com/file/d/design-system', 'figma', '15.2 MB', '2'),
(NEWID(), '1', '1', N'Color_Palette_Dark.png', 'https://drive.google.com/file/d/color-palette', 'image', '2.1 MB', '2'),
(NEWID(), '2', '1', N'Auth0_Integration_Guide.pdf', 'https://drive.google.com/file/d/auth0-guide', 'pdf', '1.5 MB', '1'),
(NEWID(), '3', '1', N'API_Error_Logs.txt', 'https://drive.google.com/file/d/error-logs', 'text', '156 KB', '1'),
(NEWID(), '7', '1', N'Wireframes_v1.sketch', 'https://drive.google.com/file/d/wireframes', 'sketch', '8.3 MB', '2'),
(NEWID(), '8', '1', N'UI_Kit_Final.fig', 'https://drive.google.com/file/d/ui-kit', 'figma', '22.5 MB', '2'),
(NEWID(), '17', '2', N'Content_Strategy_Q4.docx', 'https://drive.google.com/file/d/content-q4', 'document', '3.2 MB', '2'),
(NEWID(), '18', '2', N'Banner_Designs.zip', 'https://drive.google.com/file/d/banners', 'archive', '45.6 MB', '4'),
(NEWID(), '22', '3', N'Login_Screen_Design.fig', 'https://drive.google.com/file/d/login-design', 'figma', '5.8 MB', '3'),
(NEWID(), '24', '3', N'API_Documentation.md', 'https://drive.google.com/file/d/api-docs', 'document', '890 KB', '3'),

-- Attachments cho Projects (không gắn với task)
(NEWID(), NULL, '1', N'Project_Requirements.pdf', 'https://drive.google.com/file/d/requirements', 'pdf', '2.8 MB', '1'),
(NEWID(), NULL, '1', N'Technical_Specs.docx', 'https://drive.google.com/file/d/tech-specs', 'document', '1.9 MB', '1'),
(NEWID(), NULL, '2', N'Marketing_Budget_2023.xlsx', 'https://drive.google.com/file/d/budget', 'spreadsheet', '520 KB', '1'),
(NEWID(), NULL, '3', N'Security_Requirements.pdf', 'https://drive.google.com/file/d/security', 'pdf', '4.2 MB', '1');
GO

-- =============================================
-- Thêm Comments - Bình luận
-- =============================================
INSERT INTO Comments (id, taskId, userId, content, createdAt) VALUES
-- Comments cho Task 1
(NEWID(), '1', '1', N'Nhớ đảm bảo contrast ratio đủ cao cho dark mode nhé!', '2023-12-02 09:30:00'),
(NEWID(), '1', '2', N'Đã kiểm tra, tất cả đều đạt WCAG AA standard.', '2023-12-02 14:15:00'),
(NEWID(), '1', '3', N'Tôi có góp ý về màu accent, có thể tham khảo thêm không?', '2023-12-03 10:00:00'),

-- Comments cho Task 2
(NEWID(), '2', '1', N'Đã tạo tenant trên Auth0, credentials đã gửi qua Slack.', '2023-12-05 08:00:00'),
(NEWID(), '2', '3', N'Nhận được rồi, đang bắt đầu integrate.', '2023-12-05 09:30:00'),

-- Comments cho Task 3
(NEWID(), '3', '1', N'Bug này cần fix gấp, đang ảnh hưởng production!', '2023-12-08 07:00:00'),
(NEWID(), '3', '5', N'Đã tìm ra nguyên nhân, do timeout quá ngắn.', '2023-12-08 11:30:00'),
(NEWID(), '3', '1', N'Tốt lắm! Deploy fix lên staging trước nhé.', '2023-12-08 14:00:00'),

-- Comments cho Task 22
(NEWID(), '22', '1', N'Design này rất đẹp, approve!', '2023-11-08 16:00:00'),
(NEWID(), '22', '3', N'Cảm ơn anh, em sẽ chuyển qua phase dev.', '2023-11-09 09:00:00'),

-- Comments cho Task 23
(NEWID(), '23', '5', N'Face ID implementation khá phức tạp, cần thêm thời gian.', '2023-11-15 10:00:00'),
(NEWID(), '23', '1', N'Có thể gia hạn thêm 3 ngày nếu cần.', '2023-11-15 14:30:00');
GO

-- =============================================
-- Thêm Notifications - Thông báo
-- =============================================
INSERT INTO Notifications (id, userId, type, title, message, [read], actionUrl, createdAt) VALUES
-- Notifications cho User 1
(NEWID(), '1', 'task_assigned', N'Được giao công việc mới', N'Bạn đã được giao "Sửa lỗi nghiêm trọng API cổng thanh toán"', 1, '/projects/1', '2023-12-08 07:00:00'),
(NEWID(), '1', 'deadline', N'Deadline sắp đến', N'Công việc "API chuyển tiền nội bộ" sẽ đến hạn trong 3 ngày', 0, '/projects/3', '2023-11-28 08:00:00'),
(NEWID(), '1', 'task_completed', N'Công việc hoàn thành', N'"Thiết kế màn hình đăng nhập" đã được đánh dấu hoàn thành', 0, '/projects/3', '2023-11-10 16:30:00'),

-- Notifications cho User 2
(NEWID(), '2', 'task_assigned', N'Được giao công việc mới', N'Bạn đã được giao "Cập nhật design system cho dark mode"', 1, '/projects/1', '2023-12-01 09:00:00'),
(NEWID(), '2', 'mention', N'Được nhắc đến', N'Nguyễn Văn A đã nhắc đến bạn trong comment', 0, '/projects/1', '2023-12-03 10:05:00'),
(NEWID(), '2', 'deadline', N'Deadline sắp đến', N'Công việc "Viết blog posts SEO" sẽ đến hạn trong 7 ngày', 0, '/projects/2', '2023-10-13 08:00:00'),

-- Notifications cho User 3
(NEWID(), '3', 'task_assigned', N'Được giao công việc mới', N'Bạn đã được giao "Implement login flow"', 1, '/projects/1', '2023-12-09 10:00:00'),
(NEWID(), '3', 'system', N'Cập nhật hệ thống', N'Ứng dụng sẽ bảo trì từ 2:00 - 4:00 AM ngày 15/12', 0, NULL, '2023-12-14 09:00:00'),

-- Notifications cho User 4
(NEWID(), '4', 'task_assigned', N'Được giao công việc mới', N'Bạn đã được giao "Thiết kế banner quảng cáo"', 1, '/projects/2', '2023-09-16 08:00:00'),

-- Notifications cho User 5
(NEWID(), '5', 'task_assigned', N'Được giao công việc mới', N'Bạn đã được giao "Implement xác thực sinh trắc học"', 0, '/projects/3', '2023-11-11 09:00:00'),
(NEWID(), '5', 'deadline', N'Deadline sắp đến', N'Công việc "Implement xác thực sinh trắc học" sẽ đến hạn trong 5 ngày', 0, '/projects/3', '2023-11-20 08:00:00');
GO

-- =============================================
-- Thêm ActivityLogs - Lịch sử hoạt động
-- =============================================
INSERT INTO ActivityLogs (id, userId, action, details, entityType, entityId, createdAt) VALUES
-- Hoạt động của User 1
(NEWID(), '1', 'created_project', N'Tạo dự án "Redesign Website E-commerce"', 'project', '1', '2023-10-20 09:00:00'),
(NEWID(), '1', 'created_project', N'Tạo dự án "Chiến dịch Marketing Mùa Thu"', 'project', '2', '2023-09-01 08:00:00'),
(NEWID(), '1', 'created_project', N'Tạo dự án "Ứng dụng Mobile Banking"', 'project', '3', '2023-11-01 09:00:00'),
(NEWID(), '1', 'created_task', N'Tạo công việc "Sửa lỗi nghiêm trọng API cổng thanh toán"', 'task', '3', '2023-12-07 15:00:00'),
(NEWID(), '1', 'assigned_task', N'Giao "Cập nhật design system" cho Trần Thị B', 'task', '1', '2023-12-01 09:05:00'),
(NEWID(), '1', 'commented', N'Bình luận vào task "Design System"', 'task', '1', '2023-12-02 09:30:00'),

-- Hoạt động của User 2
(NEWID(), '2', 'updated_task', N'Cập nhật trạng thái "Design System" → Đang thực hiện', 'task', '1', '2023-12-02 10:00:00'),
(NEWID(), '2', 'uploaded_file', N'Tải lên "Design_System_v2.fig"', 'task', '1', '2023-12-03 11:00:00'),
(NEWID(), '2', 'completed_subtask', N'Hoàn thành "Phân tích design system hiện tại"', 'task', '1', '2023-12-03 16:00:00'),
(NEWID(), '2', 'completed_task', N'Hoàn thành "Thiết kế UI System"', 'task', '8', '2024-01-05 17:00:00'),

-- Hoạt động của User 3
(NEWID(), '3', 'started_task', N'Bắt đầu làm "Implement login flow"', 'task', '13', '2023-12-09 10:30:00'),
(NEWID(), '3', 'moved_task', N'Di chuyển "Cấu hình Auth0 tenant" → Hoàn thành', 'task', '12', '2023-12-08 15:00:00'),
(NEWID(), '3', 'completed_task', N'Hoàn thành "Thiết kế màn hình đăng nhập"', 'task', '22', '2023-11-10 16:00:00'),

-- Hoạt động của User 5
(NEWID(), '5', 'created_task', N'Tạo subtask "Implement logout và session"', 'task', '14', '2023-12-10 09:00:00'),
(NEWID(), '5', 'started_task', N'Bắt đầu làm "Implement xác thực sinh trắc học"', 'task', '23', '2023-11-12 08:30:00'),

-- Hoạt động hệ thống
(NEWID(), NULL, 'system_backup', N'Sao lưu database tự động', 'system', NULL, '2023-12-14 02:00:00'),
(NEWID(), NULL, 'system_maintenance', N'Bảo trì hệ thống định kỳ', 'system', NULL, '2023-12-01 03:00:00');
GO

-- =============================================
-- Thêm UserSettings - Cài đặt người dùng
-- =============================================
INSERT INTO UserSettings (id, userId, theme, language, timezone, emailNotifications, pushNotifications, marketingEmails) VALUES
(NEWID(), '1', 'dark', 'vi', 'Asia/Ho_Chi_Minh', 1, 1, 0),
(NEWID(), '2', 'dark', 'vi', 'Asia/Ho_Chi_Minh', 1, 1, 1),
(NEWID(), '3', 'dark', 'en', 'Asia/Ho_Chi_Minh', 1, 0, 0),
(NEWID(), '4', 'light', 'vi', 'Asia/Ho_Chi_Minh', 0, 1, 0),
(NEWID(), '5', 'dark', 'vi', 'Asia/Bangkok', 1, 1, 0),
(NEWID(), '6', 'dark', 'vi', 'Asia/Ho_Chi_Minh', 1, 1, 1),
(NEWID(), '7', 'dark', 'en', 'UTC', 1, 0, 0),
(NEWID(), '8', 'dark', 'vi', 'Asia/Ho_Chi_Minh', 1, 1, 0),
(NEWID(), '9', 'system', 'vi', 'Asia/Ho_Chi_Minh', 1, 1, 0),
(NEWID(), '10', 'light', 'vi', 'Asia/Ho_Chi_Minh', 0, 0, 0);
GO

-- =============================================
-- Thêm thêm Tasks với estimatedHours để có dữ liệu báo cáo
-- =============================================
UPDATE Tasks SET estimatedHours = 24 WHERE id = '1';
UPDATE Tasks SET estimatedHours = 40 WHERE id = '2';
UPDATE Tasks SET estimatedHours = 16 WHERE id = '3';
UPDATE Tasks SET estimatedHours = 20 WHERE id = '4';
UPDATE Tasks SET estimatedHours = 8 WHERE id = '5';
UPDATE Tasks SET estimatedHours = 16 WHERE id = '6';
UPDATE Tasks SET estimatedHours = 12 WHERE id = '7';
UPDATE Tasks SET estimatedHours = 32 WHERE id = '8';
UPDATE Tasks SET estimatedHours = 4 WHERE id = '9';
UPDATE Tasks SET estimatedHours = 8 WHERE id = '10';
UPDATE Tasks SET estimatedHours = 12 WHERE id = '11';
UPDATE Tasks SET estimatedHours = 8 WHERE id = '12';
UPDATE Tasks SET estimatedHours = 20 WHERE id = '13';
UPDATE Tasks SET estimatedHours = 12 WHERE id = '14';
UPDATE Tasks SET estimatedHours = 4 WHERE id = '15';
UPDATE Tasks SET estimatedHours = 8 WHERE id = '16';
GO

-- =============================================
-- Cập nhật completedAt cho các tasks đã hoàn thành
-- =============================================
UPDATE Tasks SET completedAt = '2024-01-05 17:00:00' WHERE id = '8' AND columnId = 'done';
UPDATE Tasks SET completedAt = '2023-12-08 15:00:00' WHERE id = '12' AND columnId = 'done';
UPDATE Tasks SET completedAt = '2023-12-10 16:30:00' WHERE id = '15' AND columnId = 'done';
UPDATE Tasks SET completedAt = '2023-09-15 18:00:00' WHERE id = '17';
UPDATE Tasks SET completedAt = '2023-10-05 12:00:00' WHERE id = '21';
UPDATE Tasks SET completedAt = '2023-11-10 16:00:00' WHERE id = '22';
GO

PRINT N'✅ Database schema và dữ liệu mẫu đã được tạo thành công!';
PRINT N'📊 Tổng quan dữ liệu:';
PRINT N'   - 10 Users';
PRINT N'   - 3 Projects với columns riêng';
PRINT N'   - 27 Tasks (bao gồm tasks phân cấp)';
PRINT N'   - 16 Tags';
PRINT N'   - 23 Subtasks';
PRINT N'   - 14 Attachments';
PRINT N'   - 12 Comments';
PRINT N'   - 11 Notifications';
PRINT N'   - 17 Activity Logs';
PRINT N'   - 10 User Settings';
GO





