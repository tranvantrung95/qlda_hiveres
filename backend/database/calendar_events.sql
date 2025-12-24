-- =============================================
-- Bảng CalendarEvents - Sự kiện lịch
-- =============================================

-- Xóa bảng cũ nếu tồn tại (để tạo lại)
IF EXISTS (SELECT * FROM sysobjects WHERE name='EventParticipants' AND xtype='U')
    DROP TABLE EventParticipants;
GO

IF EXISTS (SELECT * FROM sysobjects WHERE name='CalendarEvents' AND xtype='U')
    DROP TABLE CalendarEvents;
GO

CREATE TABLE CalendarEvents (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    title NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX),
    type NVARCHAR(20) NOT NULL CHECK (type IN ('meeting', 'deadline', 'reminder', 'event', 'task')),
    startDate DATETIME NOT NULL,
    endDate DATETIME NOT NULL,
    color NVARCHAR(20) DEFAULT '#8b5cf6',
    isAllDay BIT DEFAULT 0,
    location NVARCHAR(255),
    projectId NVARCHAR(50) NULL,
    taskId NVARCHAR(50) NULL,
    recurrence NVARCHAR(20) DEFAULT 'none' CHECK (recurrence IN ('none', 'daily', 'weekly', 'monthly')),
    reminder INT DEFAULT 15, -- minutes before
    createdBy NVARCHAR(50) NULL,
    createdAt DATETIME DEFAULT GETDATE(),
    updatedAt DATETIME DEFAULT GETDATE(),
    -- Foreign keys without cascade to avoid multiple cascade paths
    CONSTRAINT FK_CalendarEvents_Project FOREIGN KEY (projectId) REFERENCES Projects(id) ON DELETE NO ACTION,
    CONSTRAINT FK_CalendarEvents_Task FOREIGN KEY (taskId) REFERENCES Tasks(id) ON DELETE NO ACTION,
    CONSTRAINT FK_CalendarEvents_Creator FOREIGN KEY (createdBy) REFERENCES Users(id) ON DELETE NO ACTION
);
GO

-- =============================================
-- Bảng EventParticipants - Người tham gia sự kiện
-- =============================================
CREATE TABLE EventParticipants (
    id NVARCHAR(50) PRIMARY KEY DEFAULT NEWID(),
    eventId NVARCHAR(50) NOT NULL,
    userId NVARCHAR(50) NOT NULL,
    status NVARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    CONSTRAINT FK_EventParticipants_Event FOREIGN KEY (eventId) REFERENCES CalendarEvents(id) ON DELETE CASCADE,
    CONSTRAINT FK_EventParticipants_User FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE NO ACTION,
    CONSTRAINT UQ_EventParticipants UNIQUE(eventId, userId)
);
GO

-- =============================================
-- Index cho CalendarEvents
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CalendarEvents_StartDate')
    CREATE INDEX IX_CalendarEvents_StartDate ON CalendarEvents(startDate);
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CalendarEvents_Type')
    CREATE INDEX IX_CalendarEvents_Type ON CalendarEvents(type);
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CalendarEvents_ProjectId')
    CREATE INDEX IX_CalendarEvents_ProjectId ON CalendarEvents(projectId);
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_CalendarEvents_CreatedBy')
    CREATE INDEX IX_CalendarEvents_CreatedBy ON CalendarEvents(createdBy);
GO

-- =============================================
-- Insert dữ liệu mẫu cho CalendarEvents
-- =============================================

-- Cuộc họp
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, location, projectId, recurrence, reminder, createdBy) VALUES
('evt_1', N'Họp Daily Standup', N'Cuộc họp hàng ngày để cập nhật tiến độ công việc của team', 'meeting', 
    DATEADD(HOUR, 9, CAST(CAST(GETDATE() AS DATE) AS DATETIME)), 
    DATEADD(MINUTE, 30, DATEADD(HOUR, 9, CAST(CAST(GETDATE() AS DATE) AS DATETIME))), 
    '#8b5cf6', 0, N'Phòng họp A1', '1', 'daily', 15, '1'),

('evt_2', N'Họp Sprint Planning', N'Lên kế hoạch công việc cho sprint mới', 'meeting',
    DATEADD(HOUR, 14, DATEADD(DAY, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 16, DATEADD(DAY, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#8b5cf6', 0, N'Phòng họp B2', '1', 'weekly', 30, '1'),

('evt_3', N'Họp Review với Khách hàng', N'Demo sản phẩm và nhận feedback từ khách hàng', 'meeting',
    DATEADD(HOUR, 10, DATEADD(DAY, 3, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 12, DATEADD(DAY, 3, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#8b5cf6', 0, 'Google Meet', '1', 'none', 60, '1'),

('evt_4', N'One-on-One với Team Lead', N'Trao đổi cá nhân về career development', 'meeting',
    DATEADD(HOUR, 15, DATEADD(DAY, 5, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 16, DATEADD(DAY, 5, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#8b5cf6', 0, 'Zoom', NULL, 'monthly', 15, '1');
GO

-- Deadline
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, projectId, taskId, reminder, createdBy) VALUES
('evt_5', N'Deadline: Thiết kế UI Homepage', N'Hoàn thành thiết kế giao diện trang chủ', 'deadline',
    DATEADD(HOUR, 17, DATEADD(DAY, 2, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 17, DATEADD(DAY, 2, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#ef4444', 0, '1', '1', 120, '1'),

('evt_6', N'Deadline: Báo cáo tháng', N'Nộp báo cáo tiến độ dự án tháng này', 'deadline',
    DATEADD(MINUTE, 59, DATEADD(HOUR, 23, DATEADD(DAY, 28 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    DATEADD(MINUTE, 59, DATEADD(HOUR, 23, DATEADD(DAY, 28 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    '#ef4444', 0, '1', NULL, 1440, '1'),

('evt_7', N'Deadline: Release MVP', N'Ra mắt phiên bản MVP cho mobile app', 'deadline',
    DATEADD(HOUR, 18, DATEADD(DAY, 15, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    DATEADD(HOUR, 18, DATEADD(DAY, 15, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    '#ef4444', 0, '3', NULL, 2880, '1');
GO

-- Nhắc nhở
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, recurrence, reminder, createdBy) VALUES
('evt_8', N'Nhắc nhở: Cập nhật status task', N'Nhớ cập nhật trạng thái công việc trên board', 'reminder',
    DATEADD(HOUR, 16, CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    DATEADD(HOUR, 16, CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    '#f59e0b', 0, 'daily', 0, '1'),

('evt_9', N'Nhắc nhở: Backup database', N'Chạy backup database định kỳ', 'reminder',
    DATEADD(HOUR, 2, DATEADD(DAY, 15 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 2, DATEADD(DAY, 15 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#f59e0b', 0, 'monthly', 60, '1');
GO

-- Sự kiện nhóm
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, location, reminder, createdBy) VALUES
('evt_10', N'Team Building: Bowling Night', N'Hoạt động team building cuối tháng', 'event',
    DATEADD(HOUR, 18, DATEADD(DAY, 25 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 21, DATEADD(DAY, 25 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#ec4899', 0, N'Vincom Mega Mall', 1440, '1'),

('evt_11', N'Workshop: React Advanced Patterns', N'Buổi workshop nội bộ về React patterns', 'event',
    DATEADD(HOUR, 14, DATEADD(DAY, 7, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 17, DATEADD(DAY, 7, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#ec4899', 0, 'Training Room', 60, '1'),

('evt_12', N'Sinh nhật Trần Thị B', N'Tổ chức sinh nhật cho thành viên team', 'event',
    DATEADD(DAY, 20 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    DATEADD(DAY, 20 - DAY(GETDATE()), CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    '#ec4899', 1, NULL, 1440, '1');
GO

-- Task liên quan
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, projectId, taskId, createdBy) VALUES
('evt_13', N'Task: Setup CI/CD Pipeline', N'Cấu hình GitHub Actions cho deployment tự động', 'task',
    DATEADD(DAY, -2, CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    DATEADD(DAY, 4, CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    '#22c55e', 1, '1', '4', '1'),

('evt_14', N'Task: Code Review - Auth Module', N'Review code cho module authentication', 'task',
    DATEADD(HOUR, 10, DATEADD(DAY, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(HOUR, 12, DATEADD(DAY, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#22c55e', 0, '1', '5', '1'),

('evt_15', N'Task: Design System Update', N'Cập nhật design system cho dark mode', 'task',
    CAST(CAST(GETDATE() AS DATE) AS DATETIME),
    DATEADD(DAY, 6, CAST(CAST(GETDATE() AS DATE) AS DATETIME)),
    '#22c55e', 1, '1', '1', '1');
GO

-- Sự kiện tháng sau
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, location, reminder, createdBy) VALUES
('evt_16', N'Họp Kickoff Q1 2025', N'Lên kế hoạch hoạt động cho quý mới', 'meeting',
    DATEADD(HOUR, 9, DATEADD(DAY, 5, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    DATEADD(HOUR, 12, DATEADD(DAY, 5, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    '#8b5cf6', 0, 'Conference Room', 1440, '1'),

('evt_17', N'Annual Company Trip', N'Du lịch công ty năm 2025 - Đà Lạt', 'event',
    DATEADD(DAY, 20, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(DAY, 22, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#f97316', 1, N'Đà Lạt', 10080, '1'),

('evt_18', N'Deadline: Performance Review', N'Nộp đánh giá hiệu suất cuối năm', 'deadline',
    DATEADD(HOUR, 18, DATEADD(DAY, 10, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    DATEADD(HOUR, 18, DATEADD(DAY, 10, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME)))),
    '#ef4444', 0, NULL, 2880, '1');
GO

-- Thêm task testing cho tháng sau
INSERT INTO CalendarEvents (id, title, description, type, startDate, endDate, color, isAllDay, projectId, createdBy) VALUES
('evt_19', N'Task: Mobile App Testing', N'Test toàn bộ chức năng mobile app trước release', 'task',
    DATEADD(DAY, 8, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    DATEADD(DAY, 14, DATEADD(MONTH, 1, CAST(CAST(GETDATE() AS DATE) AS DATETIME))),
    '#22c55e', 1, '3', '1');
GO

-- Thêm participants cho các events
INSERT INTO EventParticipants (eventId, userId, status) VALUES
-- Event 1: Daily Standup - tất cả thành viên
('evt_1', '1', 'accepted'),
('evt_1', '2', 'accepted'),
('evt_1', '3', 'accepted'),
('evt_1', '4', 'accepted'),
('evt_1', '5', 'accepted'),
-- Event 2: Sprint Planning
('evt_2', '1', 'accepted'),
('evt_2', '2', 'accepted'),
('evt_2', '3', 'accepted'),
-- Event 3: Customer Review
('evt_3', '1', 'accepted'),
('evt_3', '2', 'accepted'),
-- Event 4: One-on-One
('evt_4', '1', 'accepted'),
('evt_4', '3', 'accepted'),
-- Event 10: Team Building
('evt_10', '1', 'accepted'),
('evt_10', '2', 'accepted'),
('evt_10', '3', 'accepted'),
('evt_10', '4', 'accepted'),
('evt_10', '5', 'accepted'),
-- Event 11: Workshop
('evt_11', '2', 'accepted'),
('evt_11', '3', 'accepted'),
('evt_11', '5', 'accepted'),
-- Event 12: Birthday
('evt_12', '1', 'accepted'),
('evt_12', '2', 'accepted'),
('evt_12', '3', 'accepted'),
('evt_12', '4', 'accepted'),
('evt_12', '5', 'accepted'),
-- Event 13: CI/CD Task
('evt_13', '5', 'accepted'),
-- Event 14: Code Review
('evt_14', '3', 'accepted'),
('evt_14', '4', 'accepted'),
-- Event 15: Design System
('evt_15', '2', 'accepted'),
-- Event 16: Kickoff Q1
('evt_16', '1', 'accepted'),
('evt_16', '2', 'accepted'),
('evt_16', '3', 'accepted'),
('evt_16', '4', 'accepted'),
('evt_16', '5', 'accepted'),
-- Event 17: Company Trip
('evt_17', '1', 'accepted'),
('evt_17', '2', 'accepted'),
('evt_17', '3', 'accepted'),
('evt_17', '4', 'accepted'),
('evt_17', '5', 'accepted'),
-- Event 19: Mobile Testing
('evt_19', '3', 'accepted'),
('evt_19', '4', 'accepted');
GO

PRINT N'✅ Bảng CalendarEvents và dữ liệu mẫu đã được tạo thành công!';
PRINT N'📊 Tổng quan:';
PRINT N'   - 19 Calendar Events';
PRINT N'   - 42 Event Participants';
GO
