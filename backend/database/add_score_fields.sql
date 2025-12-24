-- =============================================
-- Thêm các cột điểm đánh giá vào bảng Tasks
-- =============================================

-- Điểm tự đánh giá của người thực hiện (0-10)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'selfScore')
BEGIN
    ALTER TABLE Tasks ADD selfScore DECIMAL(3,1) NULL;
    PRINT N'Đã thêm cột selfScore';
END
GO

-- Điểm đánh giá của trưởng phòng/phó phòng (0-10)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'managerScore')
BEGIN
    ALTER TABLE Tasks ADD managerScore DECIMAL(3,1) NULL;
    PRINT N'Đã thêm cột managerScore';
END
GO

-- Điểm đánh giá cuối cùng của quản lý dự án/ban giám đốc (0-10)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'finalScore')
BEGIN
    ALTER TABLE Tasks ADD finalScore DECIMAL(3,1) NULL;
    PRINT N'Đã thêm cột finalScore';
END
GO

-- ID người đánh giá tự đánh giá
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'selfScoredBy')
BEGIN
    ALTER TABLE Tasks ADD selfScoredBy NVARCHAR(50) NULL;
    PRINT N'Đã thêm cột selfScoredBy';
END
GO

-- ID trưởng phòng đánh giá
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'managerScoredBy')
BEGIN
    ALTER TABLE Tasks ADD managerScoredBy NVARCHAR(50) NULL;
    PRINT N'Đã thêm cột managerScoredBy';
END
GO

-- ID người đánh giá cuối cùng (QLDA/BGĐ)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Tasks') AND name = 'finalScoredBy')
BEGIN
    ALTER TABLE Tasks ADD finalScoredBy NVARCHAR(50) NULL;
    PRINT N'Đã thêm cột finalScoredBy';
END
GO

PRINT N'=== Hoàn tất thêm các cột điểm đánh giá ===';





